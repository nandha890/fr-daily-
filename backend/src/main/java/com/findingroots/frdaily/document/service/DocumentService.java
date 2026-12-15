package com.findingroots.frdaily.document.service;

import com.findingroots.frdaily.audit.service.AuditService;
import com.findingroots.frdaily.document.domain.DocumentRecord;
import com.findingroots.frdaily.document.dto.DocumentDtos.*;
import com.findingroots.frdaily.document.repository.DocumentRecordRepository;
import com.findingroots.frdaily.security.domain.UserPrincipal;
import com.findingroots.frdaily.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Paths;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.web.multipart.MultipartFile;

@Slf4j
@Service
@RequiredArgsConstructor
public class DocumentService {

    private final DocumentRecordRepository documentRecordRepository;
    private final StorageService storageService;
    private final AuditService auditService;

    public DocumentResponse uploadDocument(UploadDocumentRequest request) {
        String tenantId = TenantContext.getTenantId();
        byte[] bytes;

        if (request.getFileContentBase64() != null && !request.getFileContentBase64().isBlank()) {
            bytes = Base64.getDecoder().decode(request.getFileContentBase64());
        } else {
            // Default placeholder bytes if testing without attachment
            bytes = ("Document content for " + request.getTitle()).getBytes();
        }

        String fileName = (request.getFileName() != null && !request.getFileName().isBlank())
                ? request.getFileName()
                : request.getTitle().toLowerCase().replace(" ", "_") + ".pdf";

        String contentType = (request.getContentType() != null) ? request.getContentType() : "application/pdf";
        String storageKey;
        try (InputStream inputStream = new ByteArrayInputStream(bytes)) {
            storageKey = storageService.storeFile(tenantId, fileName, contentType, inputStream, bytes.length);
        } catch (IOException ex) {
            throw new RuntimeException("Failed to read document payload", ex);
        }
        String fileUrl = storageService.getFileUrl(storageKey);

        DocumentRecord record = DocumentRecord.builder()
                .employeeId(request.getEmployeeId())
                .title(request.getTitle())
                .documentType(request.getDocumentType())
                .storageKey(storageKey)
                .originalFileName(fileName)
                .fileUrl(fileUrl)
                .fileSize(bytes.length)
                .contentType(contentType)
                .uploadedAt(Instant.now())
                .verificationStatus("PENDING")
                .build();

        DocumentRecord saved = documentRecordRepository.save(record);
        log.info("Uploaded document [{}] for employee [{}] in tenant: {}", saved.getTitle(), saved.getEmployeeId(), tenantId);

        recordAudit("UPLOAD_DOCUMENT", "DOCUMENT", saved.getId(), "SUCCESS",
                "Uploaded " + saved.getTitle() + " for " + saved.getEmployeeId());

        return toResponse(saved);
    }

    public DocumentResponse uploadMultipartDocument(String employeeId, String documentType, String title, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a file to upload.");
        }
        String tenantId = TenantContext.getTenantId();
        String rawName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document.pdf";
        String cleanName = Paths.get(rawName).getFileName().toString().trim();
        if (cleanName.isEmpty()) {
            cleanName = "document.pdf";
        }
        String resolvedTitle = (title != null && !title.isBlank()) ? title.trim() : cleanName;
        String resolvedEmpId = (employeeId != null && !employeeId.isBlank()) ? employeeId.trim() : "UNASSIGNED";
        String resolvedDocType = (documentType != null && !documentType.isBlank()) ? documentType.trim() : "OTHER";
        String contentType = file.getContentType() != null ? file.getContentType() : "application/octet-stream";

        String storageKey;
        try (InputStream inputStream = file.getInputStream()) {
            storageKey = storageService.storeFile(tenantId, cleanName, contentType, inputStream, file.getSize());
        } catch (IOException ex) {
            throw new RuntimeException("Failed to read uploaded file", ex);
        }
        String fileUrl = storageService.getFileUrl(storageKey);

        DocumentRecord record = DocumentRecord.builder()
                .employeeId(resolvedEmpId)
                .title(resolvedTitle)
                .documentType(resolvedDocType)
                .storageKey(storageKey)
                .originalFileName(cleanName)
                .fileUrl(fileUrl)
                .fileSize(file.getSize())
                .contentType(contentType)
                .uploadedAt(Instant.now())
                .verificationStatus("PENDING")
                .build();

        DocumentRecord saved = documentRecordRepository.save(record);
        recordAudit("UPLOAD_DOCUMENT", "DOCUMENT", saved.getId(), "SUCCESS",
                "Uploaded " + saved.getTitle() + " for " + saved.getEmployeeId());
        return toResponse(saved);
    }

    public DocumentRecord getDocumentEntity(String id) {
        return documentRecordRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Document record not found: " + id));
    }

    public List<DocumentResponse> listDocuments(String employeeId, String status) {
        List<DocumentRecord> list;
        if (employeeId != null && !employeeId.isBlank() && status != null && !status.isBlank()) {
            list = documentRecordRepository.findByEmployeeIdAndVerificationStatus(employeeId, status);
        } else if (employeeId != null && !employeeId.isBlank()) {
            list = documentRecordRepository.findByEmployeeId(employeeId);
        } else if (status != null && !status.isBlank()) {
            list = documentRecordRepository.findByVerificationStatus(status);
        } else {
            list = documentRecordRepository.findAll();
        }

        return list.stream().map(this::toResponse).collect(Collectors.toList());
    }

    public DocumentResponse verifyDocument(String id, VerifyDocumentRequest request) {
        DocumentRecord doc = documentRecordRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Document record not found: " + id));

        String newStatus = request.getStatus().trim().toUpperCase();
        if (!newStatus.equals("VERIFIED") && !newStatus.equals("REJECTED")) {
            throw new IllegalArgumentException("Verification status must be either VERIFIED or REJECTED");
        }

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String verifier = "HR Admin";
        if (auth != null && auth.getPrincipal() instanceof UserPrincipal up) {
            verifier = up.getFullName() + " (" + up.getEmail() + ")";
        }

        doc.setVerificationStatus(newStatus);
        doc.setVerifiedBy(verifier);
        doc.setVerifiedAt(Instant.now());
        if (newStatus.equals("REJECTED")) {
            doc.setRejectionReason(request.getRejectionReason());
        } else {
            doc.setRejectionReason(null);
        }

        DocumentRecord saved = documentRecordRepository.save(doc);
        log.info("Document [{}] marked as [{}] by [{}]", doc.getTitle(), newStatus, verifier);

        recordAudit("VERIFY_DOCUMENT", "DOCUMENT", saved.getId(), "SUCCESS",
                "Document " + saved.getTitle() + " marked as " + newStatus);

        return toResponse(saved);
    }

    private void recordAudit(String action, String resourceType, String resourceId, String status, String details) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String userId = "system";
        String userEmail = "system@client.com";
        String userRole = "CLIENT_HR";

        if (auth != null && auth.getPrincipal() instanceof UserPrincipal up) {
            userId = up.getId();
            userEmail = up.getEmail();
            userRole = up.getRoles().toString();
        }

        auditService.recordAudit(TenantContext.getTenantId(), userId, userEmail, userRole,
                action, resourceType, resourceId, "127.0.0.1", status, details);
    }

    private DocumentResponse toResponse(DocumentRecord d) {
        String derivedName = d.getOriginalFileName();
        if (derivedName == null || derivedName.isBlank()) {
            derivedName = (d.getTitle() != null ? d.getTitle().replaceAll("\\s+", "_") : "document") + ".pdf";
        }
        return DocumentResponse.builder()
                .id(d.getId())
                .employeeId(d.getEmployeeId())
                .title(d.getTitle())
                .documentType(d.getDocumentType())
                .storageKey(d.getStorageKey())
                .originalFileName(derivedName)
                .fileUrl(d.getFileUrl())
                .fileSize(d.getFileSize())
                .fileSizeBytes(d.getFileSize())
                .contentType(d.getContentType())
                .uploadedAt(d.getUploadedAt())
                .verificationStatus(d.getVerificationStatus())
                .status(d.getVerificationStatus())
                .verifiedBy(d.getVerifiedBy())
                .verifiedAt(d.getVerifiedAt())
                .rejectionReason(d.getRejectionReason())
                .build();
    }
}

