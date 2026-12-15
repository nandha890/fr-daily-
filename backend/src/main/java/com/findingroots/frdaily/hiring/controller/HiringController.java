package com.findingroots.frdaily.hiring.controller;

import com.findingroots.frdaily.common.ApiResponse;
import com.findingroots.frdaily.hiring.dto.HiringDtos.*;
import com.findingroots.frdaily.hiring.service.HiringService;
import com.findingroots.frdaily.subscription.annotation.RequiresModule;
import com.findingroots.frdaily.subscription.domain.ModuleType;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/tenant/hiring")
@RequiredArgsConstructor
@RequiresModule(ModuleType.HIRING)
@Tag(name = "Hiring & Recruitment", description = "Endpoints for job requisitions, candidate pipeline tracking, and hiring stages")
public class HiringController {

    private final HiringService hiringService;

    @PostMapping("/jobs")
    @PreAuthorize("@perm.can(authentication, 'HIRING', 'EDIT')")
    @Operation(summary = "Create Job Requisition", description = "Opens a new hiring position for a department")
    public ResponseEntity<ApiResponse<RequisitionResponse>> createJob(@Valid @RequestBody CreateRequisitionRequest request) {
        RequisitionResponse response = hiringService.createRequisition(request);
        return ResponseEntity.ok(ApiResponse.ok("Job requisition created successfully", response));
    }

    @GetMapping("/jobs")
    @PreAuthorize("@perm.can(authentication, 'HIRING', 'VIEW')")
    @Operation(summary = "List Job Requisitions", description = "Retrieves job openings filtered by status")
    public ResponseEntity<ApiResponse<List<RequisitionResponse>>> listJobs(@RequestParam(required = false) String status) {
        List<RequisitionResponse> jobs = hiringService.listRequisitions(status);
        return ResponseEntity.ok(ApiResponse.ok(jobs));
    }

    @PostMapping("/candidates")
    @PreAuthorize("@perm.can(authentication, 'HIRING', 'EDIT')")
    @Operation(summary = "Add Candidate", description = "Adds a new applicant into the hiring pipeline")
    public ResponseEntity<ApiResponse<CandidateResponse>> addCandidate(@Valid @RequestBody AddCandidateRequest request) {
        CandidateResponse response = hiringService.addCandidate(request);
        return ResponseEntity.ok(ApiResponse.ok("Candidate added successfully", response));
    }

    @GetMapping("/candidates")
    @PreAuthorize("@perm.can(authentication, 'HIRING', 'VIEW')")
    @Operation(summary = "List Candidates", description = "Retrieves candidate pipeline filtered by job requisition or stage")
    public ResponseEntity<ApiResponse<List<CandidateResponse>>> listCandidates(
            @RequestParam(required = false) String requisitionId,
            @RequestParam(required = false) String stage) {
        List<CandidateResponse> candidates = hiringService.listCandidates(requisitionId, stage);
        return ResponseEntity.ok(ApiResponse.ok(candidates));
    }

    @PatchMapping("/candidates/{id}/stage")
    @PreAuthorize("@perm.can(authentication, 'HIRING', 'EDIT')")
    @Operation(summary = "Update Candidate Stage", description = "Progresses candidate through pipeline stages (Applied, Screening, Interview, Offer, Hired, Rejected)")
    public ResponseEntity<ApiResponse<CandidateResponse>> updateStage(
            @PathVariable String id,
            @Valid @RequestBody UpdateStageRequest request) {
        CandidateResponse response = hiringService.updateCandidateStage(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Candidate stage updated successfully", response));
    }
}

