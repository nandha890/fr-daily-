package com.findingroots.frdaily.onboarding.controller;

import com.findingroots.frdaily.common.ApiResponse;
import com.findingroots.frdaily.employee.domain.Employee;
import com.findingroots.frdaily.employee.repository.EmployeeRepository;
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
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/v1/tenant/onboarding")
@RequiredArgsConstructor
@RequiresModule(ModuleType.ONBOARDING)
@Tag(name = "Onboarding & Welcome Kit", description = "Endpoints for welcome kit distribution and employee onboarding checklist tracking")
public class OnboardingController {

    private final OnboardingChecklistRepository checklistRepository;
    private final EmployeeRepository employeeRepository;

    @GetMapping
    @PreAuthorize("@perm.can(authentication, 'ONBOARDING', 'VIEW')")
    @Operation(summary = "List Onboarding Checklists", description = "Retrieves all onboarding checklists for the tenant")
    public ResponseEntity<ApiResponse<List<OnboardingChecklist>>> getAllChecklists() {
        List<OnboardingChecklist> checklists = checklistRepository.findAll();
        return ResponseEntity.ok(ApiResponse.ok(checklists));
    }

    @PostMapping
    @PreAuthorize("@perm.can(authentication, 'ONBOARDING', 'EDIT')")
    @Operation(summary = "Initiate Employee Onboarding", description = "Initializes an onboarding checklist for a new employee")
    public ResponseEntity<ApiResponse<OnboardingChecklist>> initiateOnboarding(
            @RequestBody Map<String, Object> body) {
        String employeeId = body.get("employeeId") != null ? body.get("employeeId").toString().trim() : "";
        if (employeeId.isEmpty()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Employee ID is required"));
        }
        String employeeName = body.get("employeeName") != null ? body.get("employeeName").toString().trim() : "";

        Optional<OnboardingChecklist> existing = checklistRepository.findByEmployeeId(employeeId);
        if (existing.isPresent()) {
            return ResponseEntity.ok(ApiResponse.ok("Onboarding already initiated for this employee", existing.get()));
        }

        if (employeeName.isEmpty()) {
            Optional<Employee> emp = employeeRepository.findByEmployeeId(employeeId);
            if (emp.isPresent()) {
                employeeName = emp.get().getFirstName() + " " + emp.get().getLastName();
            } else {
                employeeName = employeeId;
            }
        }

        OnboardingChecklist checklist = OnboardingChecklist.builder()
                .employeeId(employeeId)
                .employeeName(employeeName)
                .welcomeKitIssued(false)
                .systemAssetIssued(false)
                .idCardIssued(false)
                .mandatoryTrainingCompleted(false)
                .bankDetailsSubmitted(false)
                .emergencyContactSubmitted(false)
                .progressPercent(0)
                .overallStatus("NOT_STARTED")
                .completionPercentage(0.0)
                .status("NOT_STARTED")
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        checklist.recalculate();
        OnboardingChecklist saved = checklistRepository.save(checklist);
        return ResponseEntity.ok(ApiResponse.ok("Onboarding initiated successfully", saved));
    }

    @PatchMapping("/{employeeId}/tasks")
    @PreAuthorize("@perm.can(authentication, 'ONBOARDING', 'EDIT')")
    @Operation(summary = "Update Onboarding Task Milestone", description = "Updates a specific onboarding task milestone")
    public ResponseEntity<ApiResponse<OnboardingChecklist>> updateTask(
            @PathVariable String employeeId,
            @RequestBody Map<String, Object> body) {
        String taskKey = body.get("taskKey") != null ? body.get("taskKey").toString() : "";
        boolean completed = body.get("completed") != null && Boolean.parseBoolean(body.get("completed").toString());

        OnboardingChecklist checklist = checklistRepository.findByEmployeeId(employeeId)
                .orElseGet(() -> initializeDefaultChecklist(employeeId, null));

        checklist.updateTask(taskKey, completed);
        OnboardingChecklist saved = checklistRepository.save(checklist);
        return ResponseEntity.ok(ApiResponse.ok("Onboarding task updated", saved));
    }

    @GetMapping("/{employeeId}")
    @PreAuthorize("@perm.isSelfOrCan(authentication, #employeeId, 'ONBOARDING', 'VIEW')")
    @Operation(summary = "Get Onboarding Checklist", description = "Retrieves checklist status and completion percentage for an employee")
    public ResponseEntity<ApiResponse<OnboardingChecklist>> getChecklist(@PathVariable String employeeId) {
        OnboardingChecklist checklist = checklistRepository.findByEmployeeId(employeeId)
                .orElseGet(() -> initializeDefaultChecklist(employeeId, null));
        return ResponseEntity.ok(ApiResponse.ok(checklist));
    }

    @PutMapping("/{employeeId}/items")
    @PreAuthorize("@perm.can(authentication, 'ONBOARDING', 'EDIT')")
    @Operation(summary = "Update Onboarding Items", description = "Updates welcome kit item completion state and automatically updates progress percentage")
    public ResponseEntity<ApiResponse<OnboardingChecklist>> updateChecklist(
            @PathVariable String employeeId,
            @RequestBody Map<String, Boolean> items) {
        OnboardingChecklist checklist = checklistRepository.findByEmployeeId(employeeId)
                .orElseGet(() -> initializeDefaultChecklist(employeeId, null));

        checklist.getChecklistItems().putAll(items);
        checklist.recalculatePercentage();
        checklist.setUpdatedAt(Instant.now());

        OnboardingChecklist saved = checklistRepository.save(checklist);
        return ResponseEntity.ok(ApiResponse.ok("Onboarding progress updated", saved));
    }

    private OnboardingChecklist initializeDefaultChecklist(String employeeId, String employeeName) {
        if (employeeName == null || employeeName.isBlank()) {
            Optional<Employee> emp = employeeRepository.findByEmployeeId(employeeId);
            if (emp.isPresent()) {
                employeeName = emp.get().getFirstName() + " " + emp.get().getLastName();
            } else {
                employeeName = employeeId;
            }
        }

        OnboardingChecklist checklist = OnboardingChecklist.builder()
                .employeeId(employeeId)
                .employeeName(employeeName)
                .welcomeKitIssued(false)
                .systemAssetIssued(false)
                .idCardIssued(false)
                .mandatoryTrainingCompleted(false)
                .bankDetailsSubmitted(false)
                .emergencyContactSubmitted(false)
                .progressPercent(0)
                .overallStatus("NOT_STARTED")
                .completionPercentage(0.0)
                .status("NOT_STARTED")
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        checklist.recalculate();
        return checklistRepository.save(checklist);
    }
}
