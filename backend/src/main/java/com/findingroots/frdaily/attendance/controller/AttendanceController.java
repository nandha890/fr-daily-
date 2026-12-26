package com.findingroots.frdaily.attendance.controller;

import com.findingroots.frdaily.attendance.dto.AttendanceDtos.*;
import com.findingroots.frdaily.attendance.service.AttendanceService;
import com.findingroots.frdaily.common.ApiResponse;
import com.findingroots.frdaily.security.domain.UserPrincipal;
import com.findingroots.frdaily.security.service.RoleHierarchyHelper;
import com.findingroots.frdaily.subscription.annotation.RequiresModule;
import com.findingroots.frdaily.subscription.domain.ModuleType;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/tenant/attendance")
@RequiredArgsConstructor
@RequiresModule(ModuleType.ATTENDANCE_LEAVE)
@Tag(name = "Attendance Management", description = "Endpoints for employee shift tracking, daily clock-in/out, geofencing, and monthly attendance logs")
public class AttendanceController {

    private final AttendanceService attendanceService;
    private final RoleHierarchyHelper roleHierarchyHelper;

    @PostMapping("/clock-in")
    @PreAuthorize("@perm.can(authentication, 'ATTENDANCE_LEAVE', 'USE')")
    @Operation(summary = "Clock In", description = "Records clock-in timestamp, IP address, GPS geofence check, and location (max once per day)")
    public ResponseEntity<ApiResponse<AttendanceResponse>> clockIn(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody(required = false) ClockInRequest request) {
        String empId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        AttendanceResponse response = attendanceService.clockIn(empId, request);
        return ResponseEntity.ok(ApiResponse.ok("Clock-in recorded successfully", response));
    }

    @PostMapping("/clock-out")
    @PreAuthorize("@perm.can(authentication, 'ATTENDANCE_LEAVE', 'USE')")
    @Operation(summary = "Clock Out", description = "Records clock-out timestamp, verifies geofence, and calculates exact worked duration (max once per day)")
    public ResponseEntity<ApiResponse<AttendanceResponse>> clockOut(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody(required = false) ClockOutRequest request) {
        String empId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        AttendanceResponse response = attendanceService.clockOut(empId, request);
        return ResponseEntity.ok(ApiResponse.ok("Clock-out recorded successfully", response));
    }

    @GetMapping("/today")
    @PreAuthorize("@perm.can(authentication, 'ATTENDANCE_LEAVE', 'VIEW')")
    @Operation(summary = "Get Today's Attendance", description = "Retrieves attendance record for today for the authenticated employee")
    public ResponseEntity<ApiResponse<AttendanceResponse>> getTodayAttendance(
            @AuthenticationPrincipal UserPrincipal principal) {
        String empId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        AttendanceResponse response = attendanceService.getTodayAttendance(empId);
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @GetMapping("/my-history")
    @PreAuthorize("@perm.can(authentication, 'ATTENDANCE_LEAVE', 'VIEW')")
    @Operation(summary = "Get Attendance History", description = "Retrieves personal attendance records history")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> getMyHistory(
            @AuthenticationPrincipal UserPrincipal principal) {
        String empId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        List<AttendanceResponse> history = attendanceService.getEmployeeHistory(empId);
        return ResponseEntity.ok(ApiResponse.ok(history));
    }

    @GetMapping("/daily-log")
    @PreAuthorize("@perm.can(authentication, 'ATTENDANCE_LEAVE', 'VIEW')")
    @Operation(summary = "Get Organization Daily Log", description = "Retrieves daily attendance visible to the caller's role hierarchy")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> getDailyLog(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        String empId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        String callerRole = roleHierarchyHelper.resolvePrincipalRole(principal);
        List<AttendanceResponse> log = attendanceService.getVisibleDailyLog(empId, callerRole, date);
        return ResponseEntity.ok(ApiResponse.ok(log));
    }

    @GetMapping("/all-logs")
    @PreAuthorize("@perm.can(authentication, 'ATTENDANCE_LEAVE', 'VIEW')")
    @Operation(summary = "Get Organization All Attendance Logs", description = "Retrieves attendance records visible to the caller's role hierarchy across dates")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> getAllLogs(
            @AuthenticationPrincipal UserPrincipal principal) {
        String empId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        String callerRole = roleHierarchyHelper.resolvePrincipalRole(principal);
        return ResponseEntity.ok(ApiResponse.ok(attendanceService.getVisibleAllLogs(empId, callerRole)));
    }

    @GetMapping("/summary/{employeeId}")
    @PreAuthorize("@perm.isSelfOrCan(authentication, #employeeId, 'ATTENDANCE_LEAVE', 'VIEW')")
    @Operation(summary = "Get Monthly Summary", description = "Calculates monthly present days, half days, and overtime hours")
    public ResponseEntity<ApiResponse<AttendanceSummaryResponse>> getSummary(
            @PathVariable String employeeId,
            @RequestParam int year,
            @RequestParam int month) {
        AttendanceSummaryResponse summary = attendanceService.getMonthlySummary(employeeId, year, month);
        return ResponseEntity.ok(ApiResponse.ok(summary));
    }

    @GetMapping("/geofence")
    @PreAuthorize("@perm.can(authentication, 'ATTENDANCE_LEAVE', 'VIEW')")
    @Operation(summary = "Get Office Geofence Config", description = "Retrieves active GPS geofence settings for the tenant")
    public ResponseEntity<ApiResponse<GeofenceConfigDto>> getGeofenceConfig() {
        return ResponseEntity.ok(ApiResponse.ok(attendanceService.getGeofenceConfig()));
    }

    @PutMapping("/geofence")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_RM2', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Update Office Geofence Config", description = "Configures office coordinates, radius (meters), and geofencing enforcement")
    public ResponseEntity<ApiResponse<GeofenceConfigDto>> updateGeofenceConfig(@RequestBody GeofenceConfigDto config) {
        return ResponseEntity.ok(ApiResponse.ok("Geofence configuration updated", attendanceService.updateGeofenceConfig(config)));
    }
}
