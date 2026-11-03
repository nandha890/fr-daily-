package com.findingroots.frdaily.leave.controller;

import com.findingroots.frdaily.common.ApiResponse;
import com.findingroots.frdaily.leave.dto.LeaveDtos.*;
import com.findingroots.frdaily.leave.service.LeaveService;
import com.findingroots.frdaily.security.domain.Role;
import com.findingroots.frdaily.security.domain.UserPrincipal;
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
@Tag(name = "Leave Management", description = "Endpoints for employee leave applications, quota balances, and multi-tier manager approvals")
public class LeaveController {

    private final LeaveService leaveService;

    @PostMapping
    @PreAuthorize("@perm.can(authentication, 'ATTENDANCE_LEAVE', 'USE')")
    @Operation(summary = "Apply for Leave", description = "Submits a leave request with dates, leave type, and reason")
    public ResponseEntity<ApiResponse<LeaveResponse>> applyLeave(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ApplyLeaveRequest request) {
        String empId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        String name = principal.getFullName() != null ? principal.getFullName() : principal.getUsername();
        LeaveResponse response = leaveService.applyLeave(empId, name, request);
        return ResponseEntity.ok(ApiResponse.ok("Leave application submitted successfully", response));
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
    @Operation(summary = "List Organization Leaves", description = "Retrieves all leave applications across the organization filtered by status")
    public ResponseEntity<ApiResponse<List<LeaveResponse>>> listLeaves(
            @RequestParam(required = false) String status) {
        List<LeaveResponse> leaves = leaveService.getAllLeaves(status);
        return ResponseEntity.ok(ApiResponse.ok(leaves));
    }

    @PatchMapping("/{id}/review")
    @PreAuthorize("@perm.can(authentication, 'ATTENDANCE_LEAVE', 'EDIT')")
    @Operation(summary = "Review Leave Application", description = "Approve or reject a leave application with notes")
    public ResponseEntity<ApiResponse<LeaveResponse>> reviewLeave(
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ReviewLeaveRequest request) {
        String reviewerRole = "CLIENT_EMPLOYEE";
        if (principal.getRoles() != null && !principal.getRoles().isEmpty()) {
            Role first = principal.getRoles().iterator().next();
            reviewerRole = first.name();
        }
        String reviewerName = principal.getFullName() != null ? principal.getFullName() : principal.getUsername();
        LeaveResponse response = leaveService.reviewLeave(id, reviewerRole, reviewerName, request);
        return ResponseEntity.ok(ApiResponse.ok("Leave request processed successfully", response));
    }
}
