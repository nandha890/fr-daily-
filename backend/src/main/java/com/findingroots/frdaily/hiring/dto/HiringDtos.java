package com.findingroots.frdaily.hiring.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;

public class HiringDtos {

    @Data
    public static class CreateRequisitionRequest {
        @NotBlank(message = "Job title is required")
        private String title;

        @NotBlank(message = "Department is required")
        private String department;

        private int openings = 1;

        private String experienceLevel;

        private String location;

        private String salaryRange;

        private String jobDescription;
    }

    @Data
    public static class AddCandidateRequest {
        @NotBlank(message = "Requisition ID is required")
        private String requisitionId;

        private String jobTitle;

        @NotBlank(message = "Candidate name is required")
        private String fullName;

        @NotBlank(message = "Candidate email is required")
        private String email;

        private String phone;

        private Double experienceYears;

        private String notes;

        private String resumeUrl;
    }

    @Data
    public static class UpdateStageRequest {
        /**
         * APPLIED, SCREENING, INTERVIEW, OFFER, HIRED, REJECTED
         */
        @NotBlank(message = "Stage is required")
        private String stage;

        private Double rating;

        private String notes;
    }

    @Data
    @Builder
    public static class RequisitionResponse {
        private String id;
        private String title;
        private String department;
        private int openings;
        private String status;
        private String experienceLevel;
        private String location;
        private String salaryRange;
        private String jobDescription;
        private long candidateCount;
        private Instant createdAt;
    }

    @Data
    @Builder
    public static class CandidateResponse {
        private String id;
        private String requisitionId;
        private String jobTitle;
        private String fullName;
        private String email;
        private String phone;
        private String currentStage;
        private Double experienceYears;
        private Double rating;
        private String notes;
        private String resumeUrl;
        private Instant appliedDate;
    }
}

