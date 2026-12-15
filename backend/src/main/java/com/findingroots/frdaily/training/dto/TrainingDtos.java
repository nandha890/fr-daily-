package com.findingroots.frdaily.training.dto;

import com.findingroots.frdaily.training.domain.TrainingCourse.TrainingAttachment;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

public final class TrainingDtos {

    private TrainingDtos() {}

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SaveCourseRequest {
        @NotBlank(message = "Course title is required")
        private String title;
        private String category;
        private String duration;
        private Integer enrolled;
        private Integer progress;
        private String status;
        private String description;
        private String courseUrl;
        private List<TrainingAttachment> attachments;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UpdateProgressRequest {
        private Integer progress;
        private String status;
    }
}

