package com.findingroots.frdaily.task.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.time.LocalDate;

public class TaskDtos {

    @Data
    public static class CreateTaskRequest {
        @NotBlank(message = "Title is required")
        private String title;

        private String description;

        @NotBlank(message = "Assignee employeeId is required")
        private String assignedTo;

        private String assignedToName;

        /**
         * LOW, MED, HIGH, URGENT
         */
        private String priority;

        private LocalDate dueDate;
    }

    @Data
    public static class UpdateTaskStatusRequest {
        /**
         * TODO, IN_PROGRESS, REVIEW, DONE
         */
        @NotBlank(message = "Status is required")
        private String status;

        private Integer progressPercent;
    }

    @Data
    @Builder
    public static class TaskResponse {
        private String id;
        private String title;
        private String description;
        private String assignedTo;
        private String assignedToName;
        private String assignedBy;
        private String assignedByName;
        private String priority;
        private String status;
        private LocalDate dueDate;
        private int progressPercent;
        private Instant createdAt;
        private Instant updatedAt;
    }
}

