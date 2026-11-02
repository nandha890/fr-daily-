package com.findingroots.frdaily.onboarding.controller;

import com.findingroots.frdaily.common.ApiResponse;
import com.findingroots.frdaily.onboarding.domain.OnboardingChecklist;
import com.findingroots.frdaily.onboarding.repository.OnboardingChecklistRepository;
import com.findingroots.frdaily.subscription.annotation.RequiresModule;
import com.findingroots.frdaily.subscription.domain.ModuleType;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/tenant/onboarding")
@RequiredArgsConstructor
@RequiresModule(ModuleType.ONBOARDING)
@Tag(name = "Onboarding & Welcome Kit", description = "Endpoints for welcome kit distribution and employee onboarding checklist tracking")
public class OnboardingController {

    private final OnboardingChecklistRepository checklistRepository;

    @GetMapping("/{employeeId}")
    @PreAuthorize("@perm.isSelfOrCan(authentication, #employeeId, 'ONBOARDING', 'VIEW')")
    @Operation(summary = "Get Onboarding Checklist", description = "Retrieves checklist status and completion percentage for an employee")
    public ResponseEntity<ApiResponse<OnboardingChecklist>> getChecklist(@PathVariable String employeeId) {
        OnboardingChecklist checklist = checklistRepository.findByEmployeeId(employeeId)
                .orElseGet(() -> initializeDefaultChecklist(employeeId));
        return ResponseEntity.ok(ApiResponse.ok(checklist));
    }

    @PutMapping("/{employeeId}/items")
    @PreAuthorize("@perm.can(authentication, 'ONBOARDING', 'EDIT')")
    @Operation(summary = "Update Onboarding Items", description = "Updates welcome kit item completion state and automatically updates progress percentage")
    public ResponseEntity<ApiResponse<OnboardingChecklist>> updateChecklist(
            @PathVariable String employeeId,
            @RequestBody Map<String, Boolean> items) {
        OnboardingChecklist checklist = checklistRepository.findByEmployeeId(employeeId)
                .orElseGet(() -> initializeDefaultChecklist(employeeId));

        checklist.getChecklistItems().putAll(items);
        checklist.recalculatePercentage();
        checklist.setUpdatedAt(Instant.now());

        OnboardingChecklist saved = checklistRepository.save(checklist);
        return ResponseEntity.ok(ApiResponse.ok("Onboarding progress updated", saved));
    }

    private OnboardingChecklist initializeDefaultChecklist(String employeeId) {
        Map<String, Boolean> defaults = new HashMap<>();
        defaults.put("Laptop & Hardware Provisioned", false);
        defaults.put("Corporate Email & Slack Setup", false);
        defaults.put("Security ID Access Card Issued", false);
        defaults.put("HR Welcome Kit & Swag Delivered", false);
        defaults.put("Orientation Session with Buddy Scheduled", false);

        OnboardingChecklist checklist = OnboardingChecklist.builder()
                .employeeId(employeeId)
                .checklistItems(defaults)
                .completionPercentage(0.0)
                .status("NOT_STARTED")
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        return checklistRepository.save(checklist);
    }
}

