package com.findingroots.frdaily.hr.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "hr_policies")
public class HrPolicyDocument {

    @Id
    private String id;

    private String policyCode;
    private String title;
    private String category; // LABOUR_LAW, LEAVE_ATTENDANCE, CODE_OF_CONDUCT, SAFETY_COMPLIANCE, PAYROLL_BENEFITS
    private String summary;
    private String details;
    private String effectiveDate;

    private int acknowledgedCount;
    private int totalEmployees;

    private String complianceStatus; // COMPLIANT, REVIEW_DUE, ACTION_NEEDED
    private String updatedBy;

    private Instant createdAt;
    private Instant updatedAt;
}

