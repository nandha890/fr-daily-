package com.findingroots.frdaily.attendance.service;

import com.findingroots.frdaily.attendance.domain.AttendanceRecord;
import com.findingroots.frdaily.attendance.dto.AttendanceDtos.*;
import com.findingroots.frdaily.attendance.repository.AttendanceRecordRepository;
import com.findingroots.frdaily.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final AttendanceRecordRepository attendanceRepository;

    public AttendanceResponse clockIn(String employeeId, ClockInRequest request) {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        String tenantId = TenantContext.getTenantId();

        AttendanceRecord record = attendanceRepository.findByEmployeeIdAndDate(employeeId, today)
                .orElse(AttendanceRecord.builder()
                        .tenantId(tenantId)
                        .employeeId(employeeId)
                        .date(today)
                        .status("PRESENT")
                        .build());

        if (record.getClockIn() == null) {
            record.setClockIn(Instant.now());
        }
        if (request != null) {
            record.setIpAddress(request.getIpAddress() != null ? request.getIpAddress() : "127.0.0.1");
            record.setLocation(request.getLocation() != null ? request.getLocation() : "Headquarters");
            if (request.getNotes() != null) {
                record.setNotes(request.getNotes());
            }
        }

        record = attendanceRepository.save(record);
        log.info("Employee [{}] clocked in for [{}] in tenant [{}]", employeeId, today, tenantId);
        return mapToResponse(record);
    }

    public AttendanceResponse clockOut(String employeeId, ClockOutRequest request) {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        AttendanceRecord record = attendanceRepository.findByEmployeeIdAndDate(employeeId, today)
                .orElseThrow(() -> new IllegalArgumentException("No clock-in record found for today"));

        record.setClockOut(Instant.now());
        if (record.getClockIn() != null) {
            long minutes = Duration.between(record.getClockIn(), record.getClockOut()).toMinutes();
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
                .notes(r.getNotes())
                .build();
    }
}
