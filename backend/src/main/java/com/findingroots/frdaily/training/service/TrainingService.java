package com.findingroots.frdaily.training.service;

import com.findingroots.frdaily.document.service.StorageService;
import com.findingroots.frdaily.tenant.TenantContext;
import com.findingroots.frdaily.training.domain.TrainingCourse;
import com.findingroots.frdaily.training.domain.TrainingCourse.TrainingAttachment;
import com.findingroots.frdaily.training.dto.TrainingDtos.*;
import com.findingroots.frdaily.training.repository.TrainingCourseRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Paths;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class TrainingService {

    private static final long MAX_ATTACHMENT_BYTES = 15L * 1024 * 1024;
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".pdf", ".doc", ".docx");

    private final TrainingCourseRepository courseRepository;
    private final StorageService storageService;

    public List<TrainingCourse> listCourses() {
        List<TrainingCourse> existing = courseRepository.findAllByOrderByCreatedAtDesc();
        if (existing.isEmpty()) {
            return seedDefaultCourses();
        }
        return existing;
    }

    public TrainingCourse createCourse(SaveCourseRequest request) {
        String title = request.getTitle() == null ? "" : request.getTitle().trim();
        if (title.isEmpty()) {
            throw new IllegalArgumentException("Course title is required");
        }

        int progress = clampProgress(request.getProgress() != null ? request.getProgress() : 0);
        String status = resolveStatus(progress, request.getStatus());

        TrainingCourse course = TrainingCourse.builder()
                .title(title)
                .category(defaultString(request.getCategory(), "Customer Care"))
                .duration(defaultString(request.getDuration(), "1 Hour"))
                .enrolled(request.getEnrolled() != null && request.getEnrolled() > 0 ? request.getEnrolled() : 1)
                .progress(progress)
                .status(status)
                .description(defaultString(request.getDescription(), "Staff learning module for daily job improvement."))
                .courseUrl(normalizeUrl(request.getCourseUrl()))
                .attachments(sanitizeAttachments(request.getAttachments()))
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        return courseRepository.save(course);
    }

    public TrainingCourse updateCourse(String id, SaveCourseRequest request) {
        TrainingCourse course = courseRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Training course not found: " + id));

        String title = request.getTitle() == null ? "" : request.getTitle().trim();
        if (title.isEmpty()) {
            throw new IllegalArgumentException("Course title is required");
        }

        int progress = request.getProgress() != null ? clampProgress(request.getProgress()) : course.getProgress();
        String status = resolveStatus(progress, request.getStatus());

        course.setTitle(title);
        course.setCategory(defaultString(request.getCategory(), course.getCategory()));
        course.setDuration(defaultString(request.getDuration(), course.getDuration()));
        if (request.getEnrolled() != null && request.getEnrolled() > 0) {
            course.setEnrolled(request.getEnrolled());
        }
        course.setProgress(progress);
        course.setStatus(status);
        course.setDescription(defaultString(request.getDescription(), course.getDescription()));
        course.setCourseUrl(normalizeUrl(request.getCourseUrl()));
        if (request.getAttachments() != null) {
            course.setAttachments(sanitizeAttachments(request.getAttachments()));
        }
        course.setUpdatedAt(Instant.now());

        return courseRepository.save(course);
    }

    public TrainingCourse updateProgress(String id, UpdateProgressRequest request) {
        TrainingCourse course = courseRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Training course not found: " + id));

        int nextProgress = request.getProgress() != null
                ? clampProgress(request.getProgress())
                : (course.getProgress() == 100 ? 50 : 100);

        course.setProgress(nextProgress);
        course.setStatus(resolveStatus(nextProgress, request.getStatus()));
        course.setUpdatedAt(Instant.now());
        return courseRepository.save(course);
    }

    public TrainingCourse incrementEnrolled(String id) {
        TrainingCourse course = courseRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Training course not found: " + id));
        course.setEnrolled(Math.max(1, course.getEnrolled() + 1));
        course.setUpdatedAt(Instant.now());
        return courseRepository.save(course);
    }

    public void deleteCourse(String id) {
        if (!courseRepository.existsById(id)) {
            throw new IllegalArgumentException("Training course not found: " + id);
        }
        courseRepository.deleteById(id);
    }

    public TrainingAttachment uploadAttachment(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a Word (.doc, .docx) or PDF (.pdf) file to attach.");
        }
        if (file.getSize() > MAX_ATTACHMENT_BYTES) {
            throw new IllegalArgumentException("File exceeds the 15 MB maximum limit.");
        }

        String rawName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document.pdf";
        String cleanName = Paths.get(rawName).getFileName().toString().trim();
        if (cleanName.isEmpty()) {
            cleanName = "training_material.pdf";
        }

        int dotIdx = cleanName.lastIndexOf('.');
        String ext = dotIdx >= 0 ? cleanName.substring(dotIdx).toLowerCase(Locale.ROOT) : "";
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new IllegalArgumentException("Only PDF (.pdf) and Word (.doc, .docx) documents are supported.");
        }

        String resolvedContentType = resolveContentType(ext, file.getContentType());
        String tenantId = TenantContext.getTenantId();
        String storageKey;
        try (InputStream inputStream = file.getInputStream()) {
            storageKey = storageService.storeFile(tenantId, cleanName, resolvedContentType, inputStream, file.getSize());
        } catch (IOException e) {
            throw new RuntimeException("Failed to read uploaded attachment", e);
        }

        String id = UUID.randomUUID().toString();
        String downloadUrl = "/tenant/training/attachments/download/" + storageKey;
        log.info("Stored training attachment [{}] ({} bytes) in tenant [{}]", cleanName, file.getSize(), tenantId);

        return TrainingAttachment.builder()
                .id(id)
                .fileName(cleanName)
                .contentType(resolvedContentType)
                .fileSize(file.getSize())
                .storageKey(storageKey)
                .downloadUrl(downloadUrl)
                .uploadedAt(Instant.now())
                .build();
    }

    public byte[] retrieveAttachment(String tenantId, String fileName) {
        String activeTenant = TenantContext.getTenantId();
        if (tenantId == null || fileName == null || tenantId.contains("..") || fileName.contains("..")
                || fileName.contains("/") || fileName.contains("\\")) {
            throw new IllegalArgumentException("Invalid attachment path.");
        }
        if (!tenantId.equals(activeTenant)) {
            throw new SecurityException("Cross-tenant attachment download denied.");
        }
        return storageService.retrieveFile(tenantId + "/" + fileName);
    }

    private List<TrainingCourse> seedDefaultCourses() {
        Instant now = Instant.now();
        List<TrainingCourse> defaults = List.of(
                TrainingCourse.builder()
                        .title("Customer Service & Politeness")
                        .category("Customer Care")
                        .duration("1 Hour")
                        .enrolled(12)
                        .progress(85)
                        .status("In Progress")
                        .description("Learn how to greet customers warmly, speak politely, and help with simple questions.")
                        .attachments(new ArrayList<>())
                        .createdAt(now.minusSeconds(30))
                        .updatedAt(now.minusSeconds(30))
                        .build(),
                TrainingCourse.builder()
                        .title("Workplace Safety & First Aid")
                        .category("Safety")
                        .duration("2 Hours")
                        .enrolled(18)
                        .progress(100)
                        .status("Completed")
                        .description("Basic safety rules, fire escape paths, safe heavy-box lifting, and emergency help.")
                        .attachments(new ArrayList<>())
                        .createdAt(now.minusSeconds(60))
                        .updatedAt(now.minusSeconds(60))
                        .build(),
                TrainingCourse.builder()
                        .title("Delivery & Package Handling")
                        .category("Operations")
                        .duration("45 Mins")
                        .enrolled(6)
                        .progress(40)
                        .status("In Progress")
                        .description("Proper carton packing, avoiding parcel damage, and quick delivery handovers.")
                        .attachments(new ArrayList<>())
                        .createdAt(now.minusSeconds(90))
                        .updatedAt(now.minusSeconds(90))
                        .build()
        );
        return courseRepository.saveAll(defaults);
    }

    private String normalizeUrl(String rawUrl) {
        if (rawUrl == null) {
            return null;
        }
        String trimmed = rawUrl.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        String lower = trimmed.toLowerCase(Locale.ROOT);
        if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
            throw new IllegalArgumentException("Unsupported URL scheme. Use http:// or https://.");
        }
        if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
            return "https://" + trimmed;
        }
        return trimmed;
    }

    private List<TrainingAttachment> sanitizeAttachments(List<TrainingAttachment> incoming) {
        if (incoming == null) {
            return new ArrayList<>();
        }
        List<TrainingAttachment> list = new ArrayList<>();
        for (TrainingAttachment item : incoming) {
            if (item == null || item.getFileName() == null || item.getFileName().isBlank()) {
                continue;
            }
            if (item.getId() == null || item.getId().isBlank()) {
                item.setId(UUID.randomUUID().toString());
            }
            if (item.getUploadedAt() == null) {
                item.setUploadedAt(Instant.now());
            }
            list.add(item);
        }
        return list;
    }

    private String resolveContentType(String ext, String fallbackContentType) {
        return switch (ext) {
            case ".pdf" -> "application/pdf";
            case ".doc" -> "application/msword";
            case ".docx" -> "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            default -> fallbackContentType != null ? fallbackContentType : "application/octet-stream";
        };
    }

    private int clampProgress(int progress) {
        return Math.max(0, Math.min(100, progress));
    }

    private String resolveStatus(int progress, String requestedStatus) {
        if (progress == 100) {
            return "Completed";
        }
        if (requestedStatus != null && !requestedStatus.isBlank()) {
            return requestedStatus;
        }
        return "In Progress";
    }

    private String defaultString(String value, String fallback) {
        return (value == null || value.trim().isEmpty()) ? fallback : value.trim();
    }
}

