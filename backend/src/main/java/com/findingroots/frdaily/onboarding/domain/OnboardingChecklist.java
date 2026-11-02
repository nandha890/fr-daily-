package com.findingroots.frdaily.onboarding.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@Document(collection = "onboarding_checklists")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OnboardingChecklist {

    @Id
    private String id;

    @Indexed(unique = true)
    private String employeeId;

    @Builder.Default
    private Map<String, Boolean> checklistItems = new HashMap<>();

    @Builder.Default
    private double completionPercentage = 0.0;

    @Builder.Default
    private String status = "IN_PROGRESS"; // NOT_STARTED, IN_PROGRESS, COMPLETED

    private Instant completedAt;

    @Builder.Default
    private Instant createdAt = Instant.now();

    @Builder.Default
    private Instant updatedAt = Instant.now();

    public void recalculatePercentage() {
        if (checklistItems == null || checklistItems.isEmpty()) {
            this.completionPercentage = 0.0;
            this.status = "NOT_STARTED";
            return;
        }

        long completedCount = checklistItems.values().stream().filter(Boolean.TRUE::equals).count();
        this.completionPercentage = Math.round(((double) completedCount / checklistItems.size()) * 100.0);

        if (this.completionPercentage >= 100.0) {
            this.status = "COMPLETED";
            this.completedAt = Instant.now();
        } else if (this.completionPercentage > 0) {
            this.status = "IN_PROGRESS";
            this.completedAt = null;
        } else {
            this.status = "NOT_STARTED";
            this.completedAt = null;
        }
    }
}
