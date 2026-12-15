package com.findingroots.frdaily.document.controller;

import com.findingroots.frdaily.common.ApiResponse;
import com.findingroots.frdaily.document.domain.DocumentRecord;
import com.findingroots.frdaily.document.dto.DocumentDtos.*;
import com.findingroots.frdaily.document.service.DocumentService;
import com.findingroots.frdaily.document.service.StorageService;
import com.findingroots.frdaily.subscription.annotation.RequiresModule;
import com.findingroots.frdaily.subscription.domain.ModuleType;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/tenant/documents")
@RequiredArgsConstructor
@RequiresModule(ModuleType.ONBOARDING)
@Tag(name = "Document & KYC Verification", description = "Endpoints for uploading employee KYC documents and managing the verification workflow")
public class DocumentController {

    private final DocumentService documentService;
    private final StorageService storageService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("@perm.can(authentication, 'ONBOARDING', 'EDIT') or @perm.can(authentication, 'ONBOARDING', 'USE')")
    @Operation(summary = "Upload Multipart Employee Document")
    public ResponseEntity<ApiResponse<DocumentResponse>> uploadMultipartDocument(
            @RequestParam("file") MultipartFile file,
            @RequestParam(required = false, defaultValue = "UNASSIGNED") String employeeId,
            @RequestParam(required = false, defaultValue = "OTHER") String documentType,
            @RequestParam(required = false) String title) {
        DocumentResponse response = documentService.uploadMultipartDocument(employeeId, documentType, title, file);
        return ResponseEntity.ok(ApiResponse.ok("Document uploaded successfully", response));
    }

    @PostMapping("/upload")
    @PreAuthorize("@perm.can(authentication, 'ONBOARDING', 'EDIT')")
    @Operation(summary = "Upload Employee Document", description = "Uploads a KYC, contract, or certification document and initiates verification queue")
    public ResponseEntity<ApiResponse<DocumentResponse>> uploadDocument(@Valid @RequestBody UploadDocumentRequest request) {
        DocumentResponse response = documentService.uploadDocument(request);
        return ResponseEntity.ok(ApiResponse.ok("Document uploaded successfully", response));
    }

    @GetMapping
    @PreAuthorize("@perm.can(authentication, 'ONBOARDING', 'VIEW')")
    @Operation(summary = "List Documents", description = "Retrieves documents for the current tenant filtered by employee or verification status")
    public ResponseEntity<ApiResponse<List<DocumentResponse>>> listDocuments(
            @RequestParam(required = false) String employeeId,
            @RequestParam(required = false) String status) {
        List<DocumentResponse> documents = documentService.listDocuments(employeeId, status);
        return ResponseEntity.ok(ApiResponse.ok(documents));
    }

    @PatchMapping({"/{id}/verify", "/{id}/status"})
    @PreAuthorize("@perm.can(authentication, 'ONBOARDING', 'CHANGE') or @perm.can(authentication, 'ONBOARDING', 'EDIT')")
    @Operation(summary = "Verify or Reject Document", description = "HR or Admin approval action to mark document as VERIFIED or REJECTED with feedback")
    public ResponseEntity<ApiResponse<DocumentResponse>> verifyDocument(
            @PathVariable String id,
            @Valid @RequestBody VerifyDocumentRequest request) {
        DocumentResponse response = documentService.verifyDocument(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Document verification status updated", response));
    }

    @GetMapping("/{id}/file")
    @PreAuthorize("@perm.can(authentication, 'ONBOARDING', 'VIEW')")
    @Operation(summary = "Download Document by ID")
    public ResponseEntity<byte[]> downloadDocumentById(@PathVariable String id) {
        DocumentRecord doc = documentService.getDocumentEntity(id);
        byte[] data = doc.getStorageKey() != null ? storageService.retrieveFile(doc.getStorageKey()) : new byte[0];
        String name = (doc.getOriginalFileName() != null && !doc.getOriginalFileName().isBlank())
                ? doc.getOriginalFileName().replaceAll("[\"\\r\\n]", "")
                : "document.pdf";
        MediaType mt = MediaType.APPLICATION_OCTET_STREAM;
        if (doc.getContentType() != null && !doc.getContentType().isBlank()) {
            try {
                mt = MediaType.parseMediaType(doc.getContentType());
            } catch (Exception ignored) {}
        }
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + name + "\"")
                .contentType(mt)
                .body(data);
    }

    @GetMapping("/download/{tenantId}/{fileName}")
    @Operation(summary = "Download Stored Document", description = "Streams document binary from object store")
    public ResponseEntity<byte[]> downloadDocument(@PathVariable String tenantId, @PathVariable String fileName) {
        String storageKey = tenantId + "/" + fileName;
        byte[] data = storageService.retrieveFile(storageKey);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"")
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .body(data);
    }
}

