package com.findingroots.frdaily.leave.service;

import com.findingroots.frdaily.leave.domain.LeaveBalance;
import com.findingroots.frdaily.leave.domain.LeaveRequest;
import com.findingroots.frdaily.leave.dto.LeaveDtos.*;
import com.findingroots.frdaily.leave.repository.LeaveBalanceRepository;
import com.findingroots.frdaily.leave.repository.LeaveRequestRepository;
import com.findingroots.frdaily.security.service.RoleHierarchyHelper;
import com.findingroots.frdaily.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class LeaveService {

    private final LeaveRequestRepository leaveRequestRepository;
    private final LeaveBalanceRepository leaveBalanceRepository;
    private final RoleHierarchyHelper roleHierarchyHelper;

    public LeaveResponse applyLeave(String employeeId, String employeeName, ApplyLeaveRequest request) {
        return applyLeave(employeeId, employeeName, null, request);
    }

    public LeaveResponse applyLeave(String employeeId, String employeeName, String callerRoleOverride,
            ApplyLeaveRequest request) {
        String tenantId = TenantContext.getTenantId();
        String applicantRole;
        if (callerRoleOverride != null && !callerRoleOverride.isBlank()) {
            applicantRole = callerRoleOverride;
        } else {
            applicantRole = roleHierarchyHelper.resolveEmployeeRole(employeeId);
        }

        String initialStatus = switch (applicantRole) {
            case RoleHierarchyHelper.ROLE_SUPER_ADMIN -> "APPROVED";
            case RoleHierarchyHelper.ROLE_MANAGER, "CLIENT_STAFF_ADMIN" -> "PENDING_SUPER_ADMIN";
            case RoleHierarchyHelper.ROLE_REPORTING_MANAGER -> "PENDING_RM2";
            default -> "PENDING_RM1";
        };

        LeaveRequest leave = LeaveRequest.builder()
                .tenantId(tenantId)
                .employeeId(employeeId)
                .employeeName(employeeName)
                .applicantRole(
                        "CLIENT_STAFF_ADMIN".equals(applicantRole) ? RoleHierarchyHelper.ROLE_MANAGER : applicantRole)
                .leaveType(request.getLeaveType().toUpperCase())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .daysCount(request.getDaysCount())
                .reason(request.getReason())
                .status(initialStatus)
                .reviewedByRm2(
                        RoleHierarchyHelper.ROLE_SUPER_ADMIN.equals(applicantRole) ? employeeName + " (Self-Recorded)"
                                : null)
                .reviewedAtRm2(RoleHierarchyHelper.ROLE_SUPER_ADMIN.equals(applicantRole) ? Instant.now() : null)
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        leave = leaveRequestRepository.save(leave);
        if ("APPROVED".equals(initialStatus)) {
            deductLeaveBalance(employeeId, leave.getLeaveType(), leave.getDaysCount());
        }
        log.info("Leave request created [{}] for employee [{}] (role={}, status={}) in tenant [{}]",
                leave.getId(), employeeId, applicantRole, initialStatus, tenantId);
        return mapToResponse(leave);
    }

    public LeaveResponse reviewLeave(String leaveId, String reviewerRole, String reviewerName,
            ReviewLeaveRequest request) {
        return reviewLeave(leaveId, null, reviewerRole, reviewerName, request);
    }

    public LeaveResponse reviewLeave(String leaveId, String reviewerEmpId, String reviewerRole, String reviewerName,
            ReviewLeaveRequest request) {
        LeaveRequest leave = leaveRequestRepository.findById(leaveId)
                .orElseThrow(() -> new IllegalArgumentException("Leave request not found with ID: " + leaveId));

        String callerRole = roleHierarchyHelper.normalizeRoleName(reviewerRole);
        String applicantRole = leave.getApplicantRole() != null
                ? roleHierarchyHelper.normalizeRoleName(leave.getApplicantRole())
                : roleHierarchyHelper.resolveEmployeeRole(leave.getEmployeeId());

        if (!roleHierarchyHelper.canApproveLeave(reviewerEmpId, callerRole, leave.getEmployeeId(), applicantRole)) {
            String ruleMessage = switch (callerRole) {
                case RoleHierarchyHelper.ROLE_SUPER_ADMIN ->
                    "Client Super Admin can only approve or reject leaves for Managers.";
                case RoleHierarchyHelper.ROLE_MANAGER ->
                    "Managers can only approve or reject leaves for Reporting Managers.";
                case RoleHierarchyHelper.ROLE_REPORTING_MANAGER ->
                    "Reporting Managers can only approve or reject leaves for Employees.";
                default -> "You do not have authority to approve or reject leave requests.";
            };
            throw new AccessDeniedException(ruleMessage);
        }

        boolean isApprove = "APPROVE".equalsIgnoreCase(request.getAction());

        if (!isApprove) {
            leave.setStatus("REJECTED");
            leave.setRejectionReason(request.getNotes() != null && !request.getNotes().isBlank()
                    ? request.getNotes().trim()
                    : "Rejected by " + reviewerName);
            leave.setUpdatedAt(Instant.now());
            leave = leaveRequestRepository.save(leave);
            log.info("Leave [{}] REJECTED by [{}] ({})", leaveId, reviewerName, callerRole);
            return mapToResponse(leave);
        }

        // Strict single-tier approval per hierarchy tree:
        // Employee -> Reporting Manager (Option 1: immediately APPROVED + answers to
        // Manager)
        // Reporting Manager -> Manager (APPROVED)
        // Manager -> Client Super Admin (APPROVED)
        if (RoleHierarchyHelper.ROLE_REPORTING_MANAGER.equals(callerRole)) {
            String accountabilityReason = request.getNotes() != null ? request.getNotes().trim() : "";
            if (accountabilityReason.isBlank()) {
                throw new IllegalArgumentException(
                        "Reporting Manager must enter an accountability reason/answer for the Manager when accepting an Employee leave.");
            }
            leave.setReviewedByRm1(reviewerName);
            leave.setReviewedAtRm1(Instant.now());
            leave.setRmAccountabilityNote(accountabilityReason);
            leave.setRmAccountabilityStatus("PENDING_MANAGER_REVIEW");
        } else if (RoleHierarchyHelper.ROLE_MANAGER.equals(callerRole)) {
            leave.setReviewedByRm2(reviewerName);
            leave.setReviewedAtRm2(Instant.now());
        } else {
            leave.setReviewedByRm2(reviewerName + " (Client Super Admin)");
            leave.setReviewedAtRm2(Instant.now());
        }

        leave.setStatus("APPROVED");
        deductLeaveBalance(leave.getEmployeeId(), leave.getLeaveType(), leave.getDaysCount());
        leave.setUpdatedAt(Instant.now());
        leave = leaveRequestRepository.save(leave);
        log.info("Leave [{}] APPROVED by [{}] ({}) -> accountability={}",
                leaveId, reviewerName, callerRole, leave.getRmAccountabilityStatus());
        return mapToResponse(leave);
    }

    public LeaveResponse auditRmLeaveDecision(String leaveId, String auditorRole, String auditorName,
            AuditRmLeaveRequest request) {
        String callerRole = roleHierarchyHelper.normalizeRoleName(auditorRole);
        if (!RoleHierarchyHelper.ROLE_MANAGER.equals(callerRole)
                && !RoleHierarchyHelper.ROLE_SUPER_ADMIN.equals(callerRole)) {
            throw new AccessDeniedException(
                    "Only Manager or Client Super Admin can audit Reporting Manager leave approvals.");
        }

        LeaveRequest leave = leaveRequestRepository.findById(leaveId)
                .orElseThrow(() -> new IllegalArgumentException("Leave request not found with ID: " + leaveId));

        String action = request.getAction() != null ? request.getAction().trim().toUpperCase() : "ACKNOWLEDGE";
        leave.setRmAccountabilityStatus("FLAG".equals(action) ? "FLAGGED_BY_MANAGER" : "ACKNOWLEDGED_BY_MANAGER");
        leave.setManagerAuditNote(request.getNotes() != null && !request.getNotes().isBlank()
                ? request.getNotes().trim()
                : ("FLAG".equals(action) ? "Manager requested further explanation from Reporting Manager."
                        : "Acknowledged by Manager."));
        leave.setManagerAuditedBy(auditorName);
        leave.setManagerAuditedAt(Instant.now());
        leave.setUpdatedAt(Instant.now());

        leave = leaveRequestRepository.save(leave);
        log.info("RM Leave Accountability [{}] marked [{}] by [{}]", leaveId, leave.getRmAccountabilityStatus(),
                auditorName);
        return mapToResponse(leave);
    }

    public List<LeaveResponse> getMyLeaves(String employeeId) {
        return leaveRequestRepository.findByEmployeeIdOrderByCreatedAtDesc(employeeId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<LeaveResponse> getVisibleLeaves(String callerEmpId, String callerRole, String status) {
        String normalizedRole = roleHierarchyHelper.normalizeRoleName(callerRole);
        List<LeaveRequest> source = (status != null && !status.isBlank())
                ? leaveRequestRepository.findByStatusOrderByCreatedAtDesc(status.toUpperCase())
                : leaveRequestRepository.findAllByOrderByCreatedAtDesc();

        return source.stream()
                .filter(l -> {
                    String appRole = l.getApplicantRole() != null
                            ? roleHierarchyHelper.normalizeRoleName(l.getApplicantRole())
                            : roleHierarchyHelper.resolveEmployeeRole(l.getEmployeeId());
                    return roleHierarchyHelper.canMonitorTarget(callerEmpId, normalizedRole, l.getEmployeeId(),
                            appRole);
                })
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<LeaveResponse> getAllLeaves(String status) {
        if (status != null && !status.isBlank()) {
            return leaveRequestRepository.findByStatusOrderByCreatedAtDesc(status.toUpperCase()).stream()
                    .map(this::mapToResponse)
                    .collect(Collectors.toList());
        }
        return leaveRequestRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public LeaveBalanceResponse getLeaveBalance(String employeeId) {
        int currentYear = LocalDate.now().getYear();
        String tenantId = TenantContext.getTenantId();

        LeaveBalance balance = leaveBalanceRepository.findByEmployeeIdAndYear(employeeId, currentYear)
                .orElseGet(() -> {
                    LeaveBalance initial = LeaveBalance.builder()
                            .tenantId(tenantId)
                            .employeeId(employeeId)
                            .year(currentYear)
                            .casualLeave(12.0)
                            .sickLeave(10.0)
                            .earnedLeave(15.0)
                            .casualUsed(0.0)
                            .sickUsed(0.0)
                            .earnedUsed(0.0)
                            .build();
                    return leaveBalanceRepository.save(initial);
                });

        return LeaveBalanceResponse.builder()
                .employeeId(employeeId)
                .year(currentYear)
                .casualAvailable(balance.getCasualLeave() - balance.getCasualUsed())
                .casualUsed(balance.getCasualUsed())
                .sickAvailable(balance.getSickLeave() - balance.getSickUsed())
                .sickUsed(balance.getSickUsed())
                .earnedAvailable(balance.getEarnedLeave() - balance.getEarnedUsed())
                .earnedUsed(balance.getEarnedUsed())
                .build();
    }

    private void deductLeaveBalance(String employeeId, String leaveType, Double days) {
        if (days == null || days <= 0)
            return;
        int currentYear = LocalDate.now().getYear();
        leaveBalanceRepository.findByEmployeeIdAndYear(employeeId, currentYear).ifPresent(bal -> {
            switch (leaveType.toUpperCase()) {
                case "CASUAL" -> bal.setCasualUsed(bal.getCasualUsed() + days);
                case "SICK" -> bal.setSickUsed(bal.getSickUsed() + days);
                case "EARNED", "PAID" -> bal.setEarnedUsed(bal.getEarnedUsed() + days);
                default -> {
                }
            }
            leaveBalanceRepository.save(bal);
        });
    }

    private LeaveResponse mapToResponse(LeaveRequest l) {
        return LeaveResponse.builder()
                .id(l.getId())
                .employeeId(l.getEmployeeId())
                .employeeName(l.getEmployeeName())
                .applicantRole(l.getApplicantRole() != null ? l.getApplicantRole()
                        : roleHierarchyHelper.resolveEmployeeRole(l.getEmployeeId()))
                .leaveType(l.getLeaveType())
                .startDate(l.getStartDate())
                .endDate(l.getEndDate())
                .daysCount(l.getDaysCount())
                .reason(l.getReason())
                .status(l.getStatus())
                .reviewedByRm1(l.getReviewedByRm1())
                .reviewedAtRm1(l.getReviewedAtRm1())
                .reviewedByRm2(l.getReviewedByRm2())
                .reviewedAtRm2(l.getReviewedAtRm2())
                .rmAccountabilityNote(l.getRmAccountabilityNote())
                .rmAccountabilityStatus(l.getRmAccountabilityStatus())
                .managerAuditNote(l.getManagerAuditNote())
                .managerAuditedBy(l.getManagerAuditedBy())
                .managerAuditedAt(l.getManagerAuditedAt())
                .rejectionReason(l.getRejectionReason())
                .createdAt(l.getCreatedAt())
                .build();
    }
}
