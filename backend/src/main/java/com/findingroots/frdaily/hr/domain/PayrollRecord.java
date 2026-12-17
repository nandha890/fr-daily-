package com.findingroots.frdaily.hr.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "hr_payroll_records")
public class PayrollRecord {

    @Id
    private String id;

    @Indexed
    private String employeeId;

    private String employeeName;
    private String department;
    private String designation;

    @Indexed
    private String payPeriod; // e.g., "December 2026" or "2026-12"

    private String payslipNumber;
    private double basicSalary;
    private double allowances;
    private double deductions;
    private double netSalary;

    private String paymentStatus; // DRAFT, PROCESSED, PAID
    private Instant paidAt;
    private String processedBy;
    private String notes;

    private Instant createdAt;
    private Instant updatedAt;
}

