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
@Document(collection = "hr_relation_cases")
public class EmployeeRelationCase {

    @Id
    private String id;

    private String caseCode;

    @Indexed
    private String employeeId;

    private String employeeName;
    private String department;

    private String category; // WORKPLACE_ISSUE, COMPLAINT, CONFLICT, POLICY_BREACH, SUPPORT_REQUEST
    private String title;
    private String description;
    private String priority; // LOW, MEDIUM, HIGH
    private String status;   // OPEN, IN_REVIEW, RESOLVED, CLOSED

    private String assignedHrName;
    private String resolutionNotes;

    private Instant createdAt;
    private Instant updatedAt;
}

