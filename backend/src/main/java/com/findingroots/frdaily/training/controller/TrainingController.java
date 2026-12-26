package com.findingroots.frdaily.training.controller;

import com.findingroots.frdaily.common.ApiResponse;
import com.findingroots.frdaily.training.domain.TrainingCourse;
import com.findingroots.frdaily.training.domain.TrainingCourse.TrainingAttachment;
import com.findingroots.frdaily.training.dto.TrainingDtos.*;
import com.findingroots.frdaily.training.service.TrainingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/v1/tenant/training")
@RequiredArgsConstructor
@Tag(name = "Train & Accelerate", description = "Endpoints for company training courses, resource URLs, and Word/PDF learning attachments")
public class TrainingController {

    private final TrainingService trainingService;

    @GetMapping("/courses")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List Training Courses")
    public ResponseEntity<ApiResponse<List<TrainingCourse>>> listCourses() {
        return ResponseEntity.ok(ApiResponse.ok(trainingService.listCourses()));
    }

    @PostMapping("/courses")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_HR', 'CLIENT_RM1', 'CLIENT_RM2', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Create Training Course")
    public ResponseEntity<ApiResponse<TrainingCourse>> createCourse(@Valid @RequestBody SaveCourseRequest request) {
        TrainingCourse created = trainingService.createCourse(request);
        return ResponseEntity.ok(ApiResponse.ok("Training course created successfully", created));
    }

    @PutMapping("/courses/{id}")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_HR', 'CLIENT_RM1', 'CLIENT_RM2', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Update Training Course")
    public ResponseEntity<ApiResponse<TrainingCourse>> updateCourse(
            @PathVariable String id,
            @Valid @RequestBody SaveCourseRequest request) {
        TrainingCourse updated = trainingService.updateCourse(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Training course updated successfully", updated));
    }

    @PatchMapping("/courses/{id}/progress")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Update Course Progress")
    public ResponseEntity<ApiResponse<TrainingCourse>> updateProgress(
            @PathVariable String id,
            @RequestBody(required = false) UpdateProgressRequest request) {
        UpdateProgressRequest payload = request != null ? request : new UpdateProgressRequest();
        TrainingCourse updated = trainingService.updateProgress(id, payload);
        return ResponseEntity.ok(ApiResponse.ok("Course progress updated", updated));
    }

    @PatchMapping("/courses/{id}/enroll")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_HR', 'CLIENT_RM1', 'CLIENT_RM2', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Increment Course Learners")
    public ResponseEntity<ApiResponse<TrainingCourse>> incrementEnrolled(@PathVariable String id) {
        TrainingCourse updated = trainingService.incrementEnrolled(id);
        return ResponseEntity.ok(ApiResponse.ok("Learner added to course", updated));
    }

    @DeleteMapping("/courses/{id}")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_HR', 'CLIENT_RM2', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Delete Training Course")
    public ResponseEntity<ApiResponse<Void>> deleteCourse(@PathVariable String id) {
        trainingService.deleteCourse(id);
        return ResponseEntity.ok(ApiResponse.ok("Training course deleted", null));
    }

    @PostMapping(value = "/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_HR', 'CLIENT_RM1', 'CLIENT_RM2', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Upload Word or PDF Training Attachment")
    public ResponseEntity<ApiResponse<TrainingAttachment>> uploadAttachment(@RequestParam("file") MultipartFile file) {
        TrainingAttachment attachment = trainingService.uploadAttachment(file);
        return ResponseEntity.ok(ApiResponse.ok("Attachment uploaded successfully", attachment));
    }

    @GetMapping("/attachments/download/{tenantId}/{fileName}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Download Training Attachment")
    public ResponseEntity<byte[]> downloadAttachment(
            @PathVariable String tenantId,
            @PathVariable String fileName,
            @RequestParam(required = false) String name) {
        byte[] data;
        try {
            data = trainingService.retrieveAttachment(tenantId, fileName);
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        if (data == null || data.length == 0) {
            return ResponseEntity.notFound().build();
        }

        String displayName = (name != null && !name.isBlank()) ? name.replaceAll("[\"\\r\\n]", "") : fileName;
        String lower = displayName.toLowerCase(Locale.ROOT);
        MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
        String dispositionType = "attachment";
        if (lower.endsWith(".pdf")) {
            mediaType = MediaType.APPLICATION_PDF;
            dispositionType = "inline";
        } else if (lower.endsWith(".docx")) {
            mediaType = MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.wordprocessingml.document");
        } else if (lower.endsWith(".doc")) {
            mediaType = MediaType.parseMediaType("application/msword");
        }

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, dispositionType + "; filename=\"" + displayName + "\"")
                .contentType(mediaType)
                .body(data);
    }
}

