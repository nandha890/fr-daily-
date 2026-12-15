package com.findingroots.frdaily.attendance.service;

import com.findingroots.frdaily.attendance.domain.AttendanceRecord;
import com.findingroots.frdaily.attendance.dto.AttendanceDtos.*;
import com.findingroots.frdaily.attendance.repository.AttendanceRecordRepository;
import com.findingroots.frdaily.platform.domain.ClientOrganization;
import com.findingroots.frdaily.platform.repository.ClientOrganizationRepository;
import com.findingroots.frdaily.security.service.RoleHierarchyHelper;
import com.findingroots.frdaily.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final AttendanceRecordRepository attendanceRepository;
    private final ClientOrganizationRepository clientOrganizationRepository;
    private final RoleHierarchyHelper roleHierarchyHelper;

    public AttendanceResponse clockIn(String employeeId, ClockInRequest request) {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        String tenantId = TenantContext.getTenantId();

        // Enforce strict 1 clock-in per calendar day
        Optional<AttendanceRecord> existingOpt = attendanceRepository.findByEmployeeIdAndDate(employeeId, today);
        if (existingOpt.isPresent()) {
            AttendanceRecord existing = existingOpt.get();
            if (existing.getClockOut() != null) {
                throw new IllegalStateException("You have already completed your shift today. Only 1 clock-in and 1 clock-out is allowed per day.");
            }
            if (existing.getClockIn() != null) {
                throw new IllegalStateException("You have already clocked in today. Only 1 clock-in is allowed per day.");
            }
        }

        // Validate Geofence if enabled for this organization
        Double lat = request != null ? request.getLatitude() : null;
        Double lon = request != null ? request.getLongitude() : null;
        GeofenceValidationResult geoResult = validateGeofence(tenantId, lat, lon);

        AttendanceRecord record = AttendanceRecord.builder()
                .tenantId(tenantId)
                .employeeId(employeeId)
                .date(today)
                .clockIn(Instant.now())
                .status("PRESENT")
                .clockInLatitude(lat)
                .clockInLongitude(lon)
                .distanceFromOfficeMeters(geoResult.distanceMeters)
                .geofenceVerified(geoResult.verified)
                .geofenceStatus(geoResult.status)
                .build();

        if (request != null) {
            record.setIpAddress(request.getIpAddress() != null ? request.getIpAddress() : "127.0.0.1");
            record.setLocation(resolveLocationLabel(request.getLocation(), lat, lon));
            if (request.getNotes() != null) {
                record.setNotes(request.getNotes());
            }
        } else {
            record.setIpAddress("127.0.0.1");
            record.setLocation(resolveLocationLabel(null, lat, lon));
        }

        record = attendanceRepository.save(record);
        log.info("Employee [{}] clocked in for [{}] in tenant [{}] (location={}, status={})",
                employeeId, today, tenantId, record.getLocation(), geoResult.status);
        return mapToResponse(record);
    }

    public AttendanceResponse clockOut(String employeeId, ClockOutRequest request) {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        String tenantId = TenantContext.getTenantId();

        AttendanceRecord record = attendanceRepository.findByEmployeeIdAndDate(employeeId, today)
                .orElseThrow(() -> new IllegalArgumentException("No clock-in record found for today. Please clock in first."));

        // Enforce strict 1 clock-out per calendar day
        if (record.getClockOut() != null) {
            throw new IllegalStateException("You have already clocked out today. Only 1 clock-out is allowed per day.");
        }

        // Capture live GPS on clock-out while preserving the original login/clock-in location
        Double lat = request != null ? request.getLatitude() : null;
        Double lon = request != null ? request.getLongitude() : null;
        GeofenceValidationResult geoResult = validateGeofence(tenantId, lat, lon);

        record.setClockOut(Instant.now());
        record.setClockOutLatitude(lat);
        record.setClockOutLongitude(lon);
        String outLoc = resolveLocationLabel(request != null ? request.getLocation() : null, lat, lon);
        if (!"Location not shared".equals(outLoc)) {
            record.setClockOutLocation(outLoc);
        }
        if (record.getLocation() == null || record.getLocation().isBlank()) {
            record.setLocation(outLoc);
        }
        if (geoResult.distanceMeters != null) {
            record.setDistanceFromOfficeMeters(geoResult.distanceMeters);
        }
        if (record.getGeofenceVerified() == null) {
            record.setGeofenceVerified(geoResult.verified);
        }
        if (record.getGeofenceStatus() == null) {
            record.setGeofenceStatus(geoResult.status);
        }

        if (record.getClockIn() != null) {
            long minutes = Math.max(0, Duration.between(record.getClockIn(), record.getClockOut()).toMinutes());
            record.setDurationMinutes(minutes);

            if (minutes < 240) {
                record.setStatus("HALF_DAY");
            } else if (minutes > 540) {
                record.setStatus("OVERTIME");
            } else {
                record.setStatus("PRESENT");
            }
        }

        if (request != null && request.getNotes() != null) {
            record.setNotes(request.getNotes());
        }

        record = attendanceRepository.save(record);
        log.info("Employee [{}] clocked out for [{}] ({} mins worked)", employeeId, today, record.getDurationMinutes());
        return mapToResponse(record);
    }

    public GeofenceConfigDto getGeofenceConfig() {
        String tenantId = TenantContext.getTenantId();
        ClientOrganization org = findOrganization(tenantId).orElse(null);
        if (org == null) {
            return GeofenceConfigDto.builder()
                    .geofenceEnabled(false)
                    .officeLocationName("Main Office HQ")
                    .officeLatitude(17.3850)
                    .officeLongitude(78.4867)
                    .geofenceRadiusMeters(500.0)
                    .build();
        }
        double radius = org.getGeofenceRadiusMeters() > 0 ? org.getGeofenceRadiusMeters() : 500.0;
        double lat = org.getOfficeLatitude() != 0 ? org.getOfficeLatitude() : 17.3850;
        double lon = org.getOfficeLongitude() != 0 ? org.getOfficeLongitude() : 78.4867;
        return GeofenceConfigDto.builder()
                .geofenceEnabled(org.isGeofenceEnabled())
                .officeLocationName(org.getOfficeLocationName() != null ? org.getOfficeLocationName() : "Main Logistics HQ")
                .officeLatitude(lat)
                .officeLongitude(lon)
                .geofenceRadiusMeters(radius)
                .build();
    }

    public GeofenceConfigDto updateGeofenceConfig(GeofenceConfigDto dto) {
        String tenantId = TenantContext.getTenantId();
        String originalTenant = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            ClientOrganization org = findOrganizationInPlatform(tenantId)
                    .orElseThrow(() -> new IllegalArgumentException("Organization not found for tenant: " + tenantId));

            org.setGeofenceEnabled(dto.isGeofenceEnabled());
            if (dto.getOfficeLocationName() != null && !dto.getOfficeLocationName().isBlank()) {
                org.setOfficeLocationName(dto.getOfficeLocationName().trim());
            }
            org.setOfficeLatitude(dto.getOfficeLatitude());
            org.setOfficeLongitude(dto.getOfficeLongitude());
            org.setGeofenceRadiusMeters(dto.getGeofenceRadiusMeters() > 0 ? dto.getGeofenceRadiusMeters() : 500.0);
            org.setUpdatedAt(Instant.now());
            clientOrganizationRepository.save(org);

            log.info("Updated geofence config for tenant [{}]: enabled={}, lat={}, lon={}, radius={}m",
                    tenantId, org.isGeofenceEnabled(), org.getOfficeLatitude(), org.getOfficeLongitude(), org.getGeofenceRadiusMeters());
            return GeofenceConfigDto.builder()
                    .geofenceEnabled(org.isGeofenceEnabled())
                    .officeLocationName(org.getOfficeLocationName())
                    .officeLatitude(org.getOfficeLatitude())
                    .officeLongitude(org.getOfficeLongitude())
                    .geofenceRadiusMeters(org.getGeofenceRadiusMeters())
                    .build();
        } finally {
            TenantContext.setTenantId(originalTenant);
        }
    }

    private GeofenceValidationResult validateGeofence(String tenantId, Double lat, Double lon) {
        if (lat == null || lon == null) {
            // Allow working from anywhere; record location status without blocking punch
            return new GeofenceValidationResult(false, null, "LOCATION_NOT_SHARED");
        }

        Optional<ClientOrganization> orgOpt = findOrganization(tenantId);
        if (orgOpt.isEmpty()) {
            return new GeofenceValidationResult(true, null, "LIVE_GPS_SAVED");
        }

        ClientOrganization org = orgOpt.get();
        double officeLat = org.getOfficeLatitude() != 0 ? org.getOfficeLatitude() : 17.3850;
        double officeLon = org.getOfficeLongitude() != 0 ? org.getOfficeLongitude() : 78.4867;
        double radius = org.getGeofenceRadiusMeters() > 0 ? org.getGeofenceRadiusMeters() : 500.0;

        double distanceMeters = haversineMeters(lat, lon, officeLat, officeLon);
        double roundedDistance = Math.round(distanceMeters * 10.0) / 10.0;
        boolean insideOffice = distanceMeters <= radius;
        String status = insideOffice ? "INSIDE_OFFICE" : "REMOTE_LOCATION";

        return new GeofenceValidationResult(insideOffice, roundedDistance, status);
    }

    private Optional<ClientOrganization> findOrganization(String tenantId) {
        if (tenantId == null || TenantContext.PLATFORM_TENANT.equalsIgnoreCase(tenantId)) {
            return Optional.empty();
        }
        String originalTenant = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            return findOrganizationInPlatform(tenantId);
        } finally {
            TenantContext.setTenantId(originalTenant);
        }
    }

    private Optional<ClientOrganization> findOrganizationInPlatform(String tenantId) {
        Optional<ClientOrganization> org = clientOrganizationRepository.findBySlug(tenantId);
        if (org.isEmpty() && tenantId.contains("_")) {
            org = clientOrganizationRepository.findBySlug(tenantId.replace('_', '-'));
        }
        if (org.isEmpty() && tenantId.contains("-")) {
            org = clientOrganizationRepository.findBySlug(tenantId.replace('-', '_'));
        }
        return org;
    }

    private static double haversineMeters(double lat1, double lon1, double lat2, double lon2) {
        final double R = 6371000.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    private record GeofenceValidationResult(boolean verified, Double distanceMeters, String status) {}

    public AttendanceResponse getTodayAttendance(String employeeId) {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        return attendanceRepository.findByEmployeeIdAndDate(employeeId, today)
                .map(this::mapToResponse)
                .orElse(null);
    }

    public List<AttendanceResponse> getEmployeeHistory(String employeeId) {
        return attendanceRepository.findByEmployeeIdOrderByDateDesc(employeeId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<AttendanceResponse> getDailyLog(LocalDate date) {
        LocalDate target = date != null ? date : LocalDate.now(ZoneId.of("Asia/Kolkata"));
        return attendanceRepository.findByDate(target).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<AttendanceResponse> getVisibleDailyLog(String callerEmpId, String callerRole, LocalDate date) {
        String normalizedRole = roleHierarchyHelper.normalizeRoleName(callerRole);
        LocalDate target = date != null ? date : LocalDate.now(ZoneId.of("Asia/Kolkata"));
        return attendanceRepository.findByDate(target).stream()
                .filter(r -> {
                    String targetRole = roleHierarchyHelper.resolveEmployeeRole(r.getEmployeeId());
                    return roleHierarchyHelper.canMonitorTarget(callerEmpId, normalizedRole, r.getEmployeeId(), targetRole);
                })
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<AttendanceResponse> getAllLogs() {
        return attendanceRepository.findAllByOrderByDateDescClockInDesc().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<AttendanceResponse> getVisibleAllLogs(String callerEmpId, String callerRole) {
        String normalizedRole = roleHierarchyHelper.normalizeRoleName(callerRole);
        return attendanceRepository.findAllByOrderByDateDescClockInDesc().stream()
                .filter(r -> {
                    String targetRole = roleHierarchyHelper.resolveEmployeeRole(r.getEmployeeId());
                    return roleHierarchyHelper.canMonitorTarget(callerEmpId, normalizedRole, r.getEmployeeId(), targetRole);
                })
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private String resolveLocationLabel(String requestedLocation, Double lat, Double lon) {
        if (requestedLocation != null && !requestedLocation.isBlank()) {
            return requestedLocation.trim();
        }
        if (lat != null && lon != null) {
            return String.format(Locale.US, "Live GPS (%.4f, %.4f)", lat, lon);
        }
        return "Location not shared";
    }

    public AttendanceSummaryResponse getMonthlySummary(String employeeId, int year, int month) {
        LocalDate start = LocalDate.of(year, month, 1);
        LocalDate end = start.plusMonths(1).minusDays(1);

        List<AttendanceRecord> records = attendanceRepository.findByEmployeeIdAndDateBetween(employeeId, start, end);
        int present = 0;
        int halfDays = 0;
        int late = 0;
        long totalMinutes = 0;

        for (AttendanceRecord r : records) {
            if ("HALF_DAY".equals(r.getStatus())) {
                halfDays++;
            } else if ("LATE".equals(r.getStatus())) {
                late++;
            } else {
                present++;
            }
            if (r.getDurationMinutes() != null) {
                totalMinutes += r.getDurationMinutes();
            }
        }

        return AttendanceSummaryResponse.builder()
                .employeeId(employeeId)
                .totalPresent(present)
                .totalHalfDays(halfDays)
                .totalLate(late)
                .totalWorkMinutes(totalMinutes)
                .build();
    }

    private AttendanceResponse mapToResponse(AttendanceRecord r) {
        return AttendanceResponse.builder()
                .id(r.getId())
                .employeeId(r.getEmployeeId())
                .date(r.getDate())
                .clockIn(r.getClockIn())
                .clockOut(r.getClockOut())
                .durationMinutes(r.getDurationMinutes())
                .status(r.getStatus())
                .ipAddress(r.getIpAddress())
                .location(r.getLocation())
                .clockOutLocation(r.getClockOutLocation())
                .notes(r.getNotes())
                .clockInLatitude(r.getClockInLatitude())
                .clockInLongitude(r.getClockInLongitude())
                .clockOutLatitude(r.getClockOutLatitude())
                .clockOutLongitude(r.getClockOutLongitude())
                .distanceFromOfficeMeters(r.getDistanceFromOfficeMeters())
                .geofenceVerified(r.getGeofenceVerified())
                .geofenceStatus(r.getGeofenceStatus())
                .build();
    }
}

