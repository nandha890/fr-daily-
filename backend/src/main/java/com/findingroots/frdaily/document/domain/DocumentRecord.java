package com.findingroots.frdaily.document.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "documents")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DocumentRecord {

    @Id
    private String id;

    @Indexed
    private String employeeId;

    private String title;

    @Indexed
    private String documentType; // ID_PROOF, OFFER_LETTER, EDUCATION_CERTIFICATE, EXPERIENCE_LETTER, TAX_DOCUMENT, PAYSLIP, OTHER

    private String storageKey;

    private String originalFileName;

    private String fileUrl;

    private long fileSize;

    private String contentType;

    @Builder.Default
    private Instant uploadedAt = Instant.now();

    @Indexed
    @Builder.Default
    private String verificationStatus = "PENDING"; // PENDING, VERIFIED, REJECTED

    private String verifiedBy; // Email/Name of verifying HR/Admin

    private Instant verifiedAt;

    private String rejectionReason;
}

