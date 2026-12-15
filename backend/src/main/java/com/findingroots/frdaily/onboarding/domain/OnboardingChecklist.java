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

    private String employeeName;

    @Builder.Default
    private boolean welcomeKitIssued = false;

    @Builder.Default
    private boolean systemAssetIssued = false;

    @Builder.Default
    private boolean idCardIssued = false;

    @Builder.Default
    private boolean mandatoryTrainingCompleted = false;

    @Builder.Default
    private boolean bankDetailsSubmitted = false;

    @Builder.Default
    private boolean emergencyContactSubmitted = false;

    @Builder.Default
    private int progressPercent = 0;

    @Builder.Default
    private String overallStatus = "NOT_STARTED"; // NOT_STARTED, IN_PROGRESS, COMPLETED

    @Builder.Default
    private Map<String, Boolean> checklistItems = new HashMap<>();

    @Builder.Default
    private double completionPercentage = 0.0;

    @Builder.Default
    private String status = "NOT_STARTED"; // NOT_STARTED, IN_PROGRESS, COMPLETED

    private Instant completedAt;

    @Builder.Default
    private Instant createdAt = Instant.now();

    @Builder.Default
    private Instant updatedAt = Instant.now();

    public void recalculate() {
        int count = 0;
        int total = 6;
        if (welcomeKitIssued) count++;
        if (systemAssetIssued) count++;
        if (idCardIssued) count++;
        if (mandatoryTrainingCompleted) count++;
        if (bankDetailsSubmitted) count++;
        if (emergencyContactSubmitted) count++;

        if (this.checklistItems == null) {
            this.checklistItems = new HashMap<>();
        }
        java.util.Set<String> standardKeys = java.util.Set.of(
                "welcomeKitIssued", "systemAssetIssued", "idCardIssued",
                "mandatoryTrainingCompleted", "bankDetailsSubmitted", "emergencyContactSubmitted"
        );
        for (Map.Entry<String, Boolean> entry : this.checklistItems.entrySet()) {
            if (!standardKeys.contains(entry.getKey())) {
                total++;
                if (Boolean.TRUE.equals(entry.getValue())) {
                    count++;
                }
            }
        }

        this.progressPercent = (int) Math.round(((double) count / total) * 100.0);
        this.completionPercentage = this.progressPercent;

        if (this.progressPercent >= 100) {
            this.overallStatus = "COMPLETED";
            this.status = "COMPLETED";
            this.completedAt = Instant.now();
        } else if (this.progressPercent > 0) {
            this.overallStatus = "IN_PROGRESS";
            this.status = "IN_PROGRESS";
            this.completedAt = null;
        } else {
            this.overallStatus = "NOT_STARTED";
            this.status = "NOT_STARTED";
            this.completedAt = null;
        }

        this.checklistItems.put("welcomeKitIssued", welcomeKitIssued);
        this.checklistItems.put("systemAssetIssued", systemAssetIssued);
        this.checklistItems.put("idCardIssued", idCardIssued);
        this.checklistItems.put("mandatoryTrainingCompleted", mandatoryTrainingCompleted);
        this.checklistItems.put("bankDetailsSubmitted", bankDetailsSubmitted);
        this.checklistItems.put("emergencyContactSubmitted", emergencyContactSubmitted);
    }

    public void updateTask(String taskKey, boolean completed) {
        if ("welcomeKitIssued".equalsIgnoreCase(taskKey)) {
            this.welcomeKitIssued = completed;
        } else if ("systemAssetIssued".equalsIgnoreCase(taskKey)) {
            this.systemAssetIssued = completed;
        } else if ("idCardIssued".equalsIgnoreCase(taskKey)) {
            this.idCardIssued = completed;
        } else if ("mandatoryTrainingCompleted".equalsIgnoreCase(taskKey)) {
            this.mandatoryTrainingCompleted = completed;
        } else if ("bankDetailsSubmitted".equalsIgnoreCase(taskKey)) {
            this.bankDetailsSubmitted = completed;
        } else if ("emergencyContactSubmitted".equalsIgnoreCase(taskKey)) {
            this.emergencyContactSubmitted = completed;
        } else {
            if (this.checklistItems == null) {
                this.checklistItems = new HashMap<>();
            }
            this.checklistItems.put(taskKey, completed);
        }
        recalculate();
        this.updatedAt = Instant.now();
    }

    public void recalculatePercentage() {
        if (checklistItems != null && !checklistItems.isEmpty()) {
            if (checklistItems.containsKey("welcomeKitIssued")) this.welcomeKitIssued = Boolean.TRUE.equals(checklistItems.get("welcomeKitIssued"));
            if (checklistItems.containsKey("systemAssetIssued")) this.systemAssetIssued = Boolean.TRUE.equals(checklistItems.get("systemAssetIssued"));
            if (checklistItems.containsKey("idCardIssued")) this.idCardIssued = Boolean.TRUE.equals(checklistItems.get("idCardIssued"));
            if (checklistItems.containsKey("mandatoryTrainingCompleted")) this.mandatoryTrainingCompleted = Boolean.TRUE.equals(checklistItems.get("mandatoryTrainingCompleted"));
            if (checklistItems.containsKey("bankDetailsSubmitted")) this.bankDetailsSubmitted = Boolean.TRUE.equals(checklistItems.get("bankDetailsSubmitted"));
            if (checklistItems.containsKey("emergencyContactSubmitted")) this.emergencyContactSubmitted = Boolean.TRUE.equals(checklistItems.get("emergencyContactSubmitted"));
        }
        recalculate();
    }
}
