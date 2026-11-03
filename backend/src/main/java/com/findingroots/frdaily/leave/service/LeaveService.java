package com.findingroots.frdaily.leave.service;

import com.findingroots.frdaily.leave.domain.LeaveBalance;
import com.findingroots.frdaily.leave.domain.LeaveRequest;
import com.findingroots.frdaily.leave.dto.LeaveDtos.*;
import com.findingroots.frdaily.leave.repository.LeaveBalanceRepository;
import com.findingroots.frdaily.leave.repository.LeaveRequestRepository;
import com.findingroots.frdaily.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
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

    public LeaveResponse applyLeave(String employeeId, String employeeName, ApplyLeaveRequest request) {
        String tenantId = TenantContext.getTenantId();

        LeaveRequest leave = LeaveRequest.builder()
                .tenantId(tenantId)
                .employeeId(employeeId)
                .employeeName(employeeName)
                .leaveType(request.getLeaveType().toUpperCase())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .daysCount(request.getDaysCount())
                .reason(request.getReason())
                .status("PENDING_RM1")
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        leave = leaveRequestRepository.save(leave);
        log.info("Leave request created [{}] for employee [{}] in tenant [{}]", leave.getId(), employeeId, tenantId);
        return mapToResponse(leave);
    }

    public LeaveResponse reviewLeave(String leaveId, String reviewerRole, String reviewerName, ReviewLeaveRequest request) {
        LeaveRequest leave = leaveRequestRepository.findById(leaveId)
                .orElseThrow(() -> new IllegalArgumentException("Leave request not found with ID: " + leaveId));

        boolean isApprove = "APPROVE".equalsIgnoreCase(request.getAction());

        if (!isApprove) {
            leave.setStatus("REJECTED");
            leave.setRejectionReason(request.getNotes() != null ? request.getNotes() : "Rejected by " + reviewerRole);
            leave.setUpdatedAt(Instant.now());
            leave = leaveRequestRepository.save(leave);
            log.info("Leave [{}] REJECTED by [{}]", leaveId, reviewerName);
            return mapToResponse(leave);
        }

        // Approval workflow
        if ("PENDING_RM1".equals(leave.getStatus())) {
            leave.setReviewedByRm1(reviewerName);
            leave.setReviewedAtRm1(Instant.now());

            // If reviewer is HR or CLIENT_SUPER_ADMIN or RM2, they can fast-track directly to APPROVED
            if ("CLIENT_HR".equals(reviewerRole) || "CLIENT_SUPER_ADMIN".equals(reviewerRole) || "CLIENT_ADMIN".equals(reviewerRole) || "CLIENT_RM2".equals(reviewerRole)) {
                leave.setStatus("APPROVED");
                deductLeaveBalance(leave.getEmployeeId(), leave.getLeaveType(), leave.getDaysCount());
            } else {
                leave.setStatus("PENDING_RM2");
            }
        } else if ("PENDING_RM2".equals(leave.getStatus())) {
            leave.setReviewedByRm2(reviewerName);
            leave.setReviewedAtRm2(Instant.now());
            leave.setStatus("APPROVED");
            deductLeaveBalance(leave.getEmployeeId(), leave.getLeaveType(), leave.getDaysCount());
        }

        leave.setUpdatedAt(Instant.now());
        leave = leaveRequestRepository.save(leave);
        log.info("Leave [{}] state updated to [{}] by [{}]", leaveId, leave.getStatus(), reviewerName);
        return mapToResponse(leave);
    }

    public List<LeaveResponse> getMyLeaves(String employeeId) {
        return leaveRequestRepository.findByEmployeeIdOrderByCreatedAtDesc(employeeId).stream()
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
        if (days == null || days <= 0) return;
        int currentYear = LocalDate.now().getYear();
        leaveBalanceRepository.findByEmployeeIdAndYear(employeeId, currentYear).ifPresent(bal -> {
            switch (leaveType.toUpperCase()) {
                case "CASUAL" -> bal.setCasualUsed(bal.getCasualUsed() + days);
                case "SICK" -> bal.setSickUsed(bal.getSickUsed() + days);
                case "EARNED" -> bal.setEarnedUsed(bal.getEarnedUsed() + days);
                default -> {}
            }
            leaveBalanceRepository.save(bal);
        });
    }

    private LeaveResponse mapToResponse(LeaveRequest l) {
        return LeaveResponse.builder()
                .id(l.getId())
                .employeeId(l.getEmployeeId())
                .employeeName(l.getEmployeeName())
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
                .rejectionReason(l.getRejectionReason())
                .createdAt(l.getCreatedAt())
                .build();
    }
}
