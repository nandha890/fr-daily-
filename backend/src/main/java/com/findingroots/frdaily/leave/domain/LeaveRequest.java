package com.findingroots.frdaily.leave.domain;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "leave_requests")
public class LeaveRequest {

    @Id
    private String id;

    private String tenantId;

    private String employeeId;

    private String employeeName;

    /**
     * CASUAL, SICK, EARNED, UNPAID
     */
    private String leaveType;

    private LocalDate startDate;

    private LocalDate endDate;

    private Double daysCount;

    private String reason;

    /**
     * PENDING_RM1, PENDING_RM2, APPROVED, REJECTED, CANCELLED
     */
    private String status;

    private String reviewedByRm1;
    private Instant reviewedAtRm1;

    private String reviewedByRm2;
    private Instant reviewedAtRm2;

    private String rejectionReason;

    private Instant createdAt;
    private Instant updatedAt;
}
