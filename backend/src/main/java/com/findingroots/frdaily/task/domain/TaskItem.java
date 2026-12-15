package com.findingroots.frdaily.task.domain;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "task_items")
public class TaskItem {

    @Id
    private String id;

    private String tenantId;

    private String title;

    private String description;

    private String assignedTo; // employeeId

    private String assignedToName;

    private String assignedBy; // employeeId / principalId

    private String assignedByName;

    /**
     * LOW, MED, HIGH, URGENT
     */
    private String priority;

    /**
     * TODO, IN_PROGRESS, REVIEW, DONE
     */
    private String status;

    private LocalDate dueDate;

    @Builder.Default
    private int progressPercent = 0;

    private Instant createdAt;

    private Instant updatedAt;
}

