package com.findingroots.frdaily.hiring.domain;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "job_requisitions")
public class JobRequisition {

    @Id
    private String id;

    private String tenantId;

    private String title;

    private String department;

    @Builder.Default
    private int openings = 1;

    /**
     * DRAFT, OPEN, FILLED, CANCELLED
     */
    @Builder.Default
    private String status = "OPEN";

    private String experienceLevel;

    private String location;

    private String salaryRange;

    private String jobDescription;

    private Instant createdAt;

    private Instant updatedAt;
}

