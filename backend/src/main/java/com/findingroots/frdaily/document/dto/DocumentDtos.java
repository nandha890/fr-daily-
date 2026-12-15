package com.findingroots.frdaily.document.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

public final class DocumentDtos {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UploadDocumentRequest {
        @NotBlank(message = "Employee ID is required")
        private String employeeId;

        @NotBlank(message = "Document title is required")
        private String title;

        @NotBlank(message = "Document type is required")
        private String documentType; // ID_PROOF, OFFER_LETTER, EDUCATION_CERTIFICATE, etc.

        private String fileName;
        private String contentType;
        private String fileContentBase64; // For simple API & testing
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class VerifyDocumentRequest {
        @NotBlank(message = "Status must be VERIFIED or REJECTED")
        private String status; // VERIFIED, REJECTED

        private String rejectionReason;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DocumentResponse {
        private String id;
        private String employeeId;
        private String title;
        private String documentType;
        private String storageKey;
        private String originalFileName;
        private String fileUrl;
        private long fileSize;
        private long fileSizeBytes;
        private String contentType;
        private Instant uploadedAt;
        private String verificationStatus;
        private String status;
        private String verifiedBy;
        private Instant verifiedAt;
        private String rejectionReason;
    }
}

