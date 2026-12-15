package com.findingroots.frdaily.hiring.domain;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "candidates")
public class Candidate {

    @Id
    private String id;

    private String tenantId;

    private String requisitionId;

    private String jobTitle;

    private String fullName;

    private String email;

    private String phone;

    /**
     * APPLIED, SCREENING, INTERVIEW, OFFER, HIRED, REJECTED
     */
    @Builder.Default
    private String currentStage = "APPLIED";

    private Double experienceYears;

    @Builder.Default
    private Double rating = 0.0;

    private String notes;

    private String resumeUrl;

    private Instant appliedDate;

    private Instant updatedAt;
}

