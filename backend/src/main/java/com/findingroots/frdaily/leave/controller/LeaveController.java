package com.findingroots.frdaily.leave.controller;

import com.findingroots.frdaily.common.ApiResponse;
import com.findingroots.frdaily.leave.dto.LeaveDtos.*;
import com.findingroots.frdaily.leave.service.LeaveService;
import com.findingroots.frdaily.security.domain.UserPrincipal;
import com.findingroots.frdaily.security.service.RoleHierarchyHelper;
import com.findingroots.frdaily.subscription.annotation.RequiresModule;
import com.findingroots.frdaily.subscription.domain.ModuleType;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/tenant/leaves")
@RequiredArgsConstructor
@RequiresModule(ModuleType.ATTENDANCE_LEAVE)
@Tag(name = "Leave Management", description = "Endpoints for employee leave applications, quota balances, and strict tier approvals")
public class LeaveController {

    private final LeaveService leaveService;
    private final RoleHierarchyHelper roleHierarchyHelper;

    @PostMapping
    @PreAuthorize("@perm.can(authentication, 'ATTENDANCE_LEAVE', 'USE')")
    @Operation(summary = "Apply for Leave", description = "Submits a leave request with dates, leave type, and reason")
    public ResponseEntity<ApiResponse<LeaveResponse>> applyLeave(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ApplyLeaveRequest request) {
        String empId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        String name = principal.getFullName() != null ? principal.getFullName() : principal.getUsername();
        String principalRole = resolveApplyRole(principal);
        LeaveResponse response = leaveService.applyLeave(empId, name, principalRole, request);
        return ResponseEntity.ok(ApiResponse.ok("Leave application submitted successfully", response));
    }

    private String resolveApplyRole(UserPrincipal principal) {
        if (principal == null || principal.getRoles() == null) {
            return RoleHierarchyHelper.ROLE_EMPLOYEE;
        }
        var roles = principal.getRoles();
        if (roles.contains(com.findingroots.frdaily.security.domain.Role.CLIENT_SUPER_ADMIN)
                || roles.contains(com.findingroots.frdaily.security.domain.Role.FR_SUPER_ADMIN)) {
            return RoleHierarchyHelper.ROLE_SUPER_ADMIN;
        }
        if (roles.contains(com.findingroots.frdaily.security.domain.Role.CLIENT_RM2)
                || roles.contains(com.findingroots.frdaily.security.domain.Role.FR_MANAGER)) {
            return RoleHierarchyHelper.ROLE_MANAGER;
        }
        if (roles.contains(com.findingroots.frdaily.security.domain.Role.CLIENT_RM1)
                || roles.contains(com.findingroots.frdaily.security.domain.Role.FR_REPORTING_MANAGER)) {
            return RoleHierarchyHelper.ROLE_REPORTING_MANAGER;
        }
        if (roles.contains(com.findingroots.frdaily.security.domain.Role.CLIENT_ADMIN)
                || roles.contains(com.findingroots.frdaily.security.domain.Role.CLIENT_HR)
                || roles.contains(com.findingroots.frdaily.security.domain.Role.CLIENT_TECH_LOGIN)
                || roles.contains(com.findingroots.frdaily.security.domain.Role.FR_ADMIN)
                || roles.contains(com.findingroots.frdaily.security.domain.Role.FR_HR)
                || roles.contains(com.findingroots.frdaily.security.domain.Role.FR_TECH_LOGIN)) {
            return "CLIENT_STAFF_ADMIN";
        }
        return RoleHierarchyHelper.ROLE_EMPLOYEE;
    }

    @GetMapping("/my")
    @PreAuthorize("@perm.can(authentication, 'ATTENDANCE_LEAVE', 'VIEW')")
    @Operation(summary = "Get My Leave Applications", description = "Retrieves leave history and status for current authenticated employee")
    public ResponseEntity<ApiResponse<List<LeaveResponse>>> getMyLeaves(
            @AuthenticationPrincipal UserPrincipal principal) {
        String empId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        List<LeaveResponse> leaves = leaveService.getMyLeaves(empId);
        return ResponseEntity.ok(ApiResponse.ok(leaves));
    }

    @GetMapping("/balance")
    @PreAuthorize("@perm.can(authentication, 'ATTENDANCE_LEAVE', 'VIEW')")
    @Operation(summary = "Get My Leave Balance", description = "Retrieves remaining casual, sick, and earned leave balance")
    public ResponseEntity<ApiResponse<LeaveBalanceResponse>> getMyBalance(
            @AuthenticationPrincipal UserPrincipal principal) {
        String empId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        LeaveBalanceResponse balance = leaveService.getLeaveBalance(empId);
        return ResponseEntity.ok(ApiResponse.ok(balance));
    }

    @GetMapping
    @PreAuthorize("@perm.can(authentication, 'ATTENDANCE_LEAVE', 'VIEW')")
    @Operation(summary = "List Organization Leaves", description = "Retrieves leave applications visible to the authenticated role hierarchy")
    public ResponseEntity<ApiResponse<List<LeaveResponse>>> listLeaves(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String status) {
        String empId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        String callerRole = roleHierarchyHelper.resolvePrincipalRole(principal);
        List<LeaveResponse> leaves = leaveService.getVisibleLeaves(empId, callerRole, status);
        return ResponseEntity.ok(ApiResponse.ok(leaves));
    }

    @PatchMapping("/{id}/review")
    @PreAuthorize("@perm.can(authentication, 'ATTENDANCE_LEAVE', 'EDIT')")
    @Operation(summary = "Review Leave Application", description = "Approve or reject a leave application strictly within role approval authority")
    public ResponseEntity<ApiResponse<LeaveResponse>> reviewLeave(
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ReviewLeaveRequest request) {
        String reviewerEmpId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        String reviewerRole = roleHierarchyHelper.resolvePrincipalRole(principal);
        String reviewerName = principal.getFullName() != null ? principal.getFullName() : principal.getUsername();
        LeaveResponse response = leaveService.reviewLeave(id, reviewerEmpId, reviewerRole, reviewerName, request);
        return ResponseEntity.ok(ApiResponse.ok("Leave request processed successfully", response));
    }

    @PatchMapping("/{id}/audit")
    @PreAuthorize("hasAnyRole('CLIENT_RM2', 'CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN')")
    @Operation(summary = "Audit Reporting Manager Leave Decision", description = "Allows Manager to acknowledge or flag an Employee leave accepted by Reporting Manager")
    public ResponseEntity<ApiResponse<LeaveResponse>> auditRmDecision(
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AuditRmLeaveRequest request) {
        String auditorRole = roleHierarchyHelper.resolvePrincipalRole(principal);
        String auditorName = principal.getFullName() != null ? principal.getFullName() : principal.getUsername();
        LeaveResponse response = leaveService.auditRmLeaveDecision(id, auditorRole, auditorName, request);
        return ResponseEntity.ok(ApiResponse.ok("Leave accountability status updated", response));
    }
}

