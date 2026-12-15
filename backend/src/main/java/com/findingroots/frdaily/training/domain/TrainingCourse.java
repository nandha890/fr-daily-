package com.findingroots.frdaily.training.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Tenant-scoped training course inside Train & Accelerate, supporting external URLs
 * and attached Word (.doc, .docx) or PDF (.pdf) learning materials.
 */
@Document(collection = "training_courses")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TrainingCourse {

    @Id
    private String id;

    private String title;

    private String category;

    private String duration;

    @Builder.Default
    private int enrolled = 1;

    @Builder.Default
    private int progress = 0;

    @Builder.Default
    private String status = "In Progress";

    private String description;

    private String courseUrl;

    @Builder.Default
    private List<TrainingAttachment> attachments = new ArrayList<>();

    @Builder.Default
    private Instant createdAt = Instant.now();

    @Builder.Default
    private Instant updatedAt = Instant.now();

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TrainingAttachment {
        private String id;
        private String fileName;
        private String contentType;
        private long fileSize;
        private String storageKey;
        private String downloadUrl;
        @Builder.Default
        private Instant uploadedAt = Instant.now();
    }
}

