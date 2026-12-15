package com.findingroots.frdaily.leave.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.time.LocalDate;

public class LeaveDtos {

    @Data
    public static class ApplyLeaveRequest {
        @NotBlank(message = "Leave type is required (CASUAL, SICK, EARNED, UNPAID)")
        private String leaveType;

        @NotNull(message = "Start date is required")
        private LocalDate startDate;

        @NotNull(message = "End date is required")
        private LocalDate endDate;

        @NotNull(message = "Days count is required")
        private Double daysCount;

        @NotBlank(message = "Reason is required")
        private String reason;
    }

    @Data
    public static class ReviewLeaveRequest {
        @NotBlank(message = "Action is required (APPROVE, REJECT)")
        private String action;

        private String notes;
    }

    @Data
    public static class AuditRmLeaveRequest {
        @NotBlank(message = "Action is required (ACKNOWLEDGE, FLAG)")
        private String action;

        private String notes;
    }

    @Data
    @Builder
    public static class LeaveResponse {
        private String id;
        private String employeeId;
        private String employeeName;
        private String applicantRole;
        private String leaveType;
        private LocalDate startDate;
        private LocalDate endDate;
        private Double daysCount;
        private String reason;
        private String status;
        private String reviewedByRm1;
        private Instant reviewedAtRm1;
        private String reviewedByRm2;
        private Instant reviewedAtRm2;
        private String rmAccountabilityNote;
        private String rmAccountabilityStatus;
        private String managerAuditNote;
        private String managerAuditedBy;
        private Instant managerAuditedAt;
        private String rejectionReason;
        private Instant createdAt;
    }

    @Data
    @Builder
    public static class LeaveBalanceResponse {
        private String employeeId;
        private int year;
        private Double casualAvailable;
        private Double casualUsed;
        private Double sickAvailable;
        private Double sickUsed;
        private Double earnedAvailable;
        private Double earnedUsed;
    }
}

