package com.findingroots.frdaily.hiring.service;

import com.findingroots.frdaily.hiring.domain.Candidate;
import com.findingroots.frdaily.hiring.domain.JobRequisition;
import com.findingroots.frdaily.hiring.dto.HiringDtos.*;
import com.findingroots.frdaily.hiring.repository.CandidateRepository;
import com.findingroots.frdaily.hiring.repository.JobRequisitionRepository;
import com.findingroots.frdaily.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class HiringService {

    private final JobRequisitionRepository requisitionRepository;
    private final CandidateRepository candidateRepository;

    public RequisitionResponse createRequisition(CreateRequisitionRequest request) {
        String tenantId = TenantContext.getTenantId();

        JobRequisition req = JobRequisition.builder()
                .tenantId(tenantId)
                .title(request.getTitle())
                .department(request.getDepartment())
                .openings(request.getOpenings() > 0 ? request.getOpenings() : 1)
                .status("OPEN")
                .experienceLevel(request.getExperienceLevel() != null ? request.getExperienceLevel() : "Mid-Level")
                .location(request.getLocation() != null ? request.getLocation() : "Hybrid")
                .salaryRange(request.getSalaryRange() != null ? request.getSalaryRange() : "Competitive")
                .jobDescription(request.getJobDescription())
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        req = requisitionRepository.save(req);
        log.info("Job requisition created [{}] in tenant [{}]", req.getId(), tenantId);
        return mapToRequisitionResponse(req);
    }

    public List<RequisitionResponse> listRequisitions(String status) {
        List<JobRequisition> list = (status != null && !status.isBlank())
                ? requisitionRepository.findByStatusOrderByCreatedAtDesc(status.toUpperCase())
                : requisitionRepository.findAllByOrderByCreatedAtDesc();

        return list.stream().map(this::mapToRequisitionResponse).collect(Collectors.toList());
    }

    public CandidateResponse addCandidate(AddCandidateRequest request) {
        String tenantId = TenantContext.getTenantId();

        Candidate candidate = Candidate.builder()
                .tenantId(tenantId)
                .requisitionId(request.getRequisitionId())
                .jobTitle(request.getJobTitle() != null ? request.getJobTitle() : "Position")
                .fullName(request.getFullName())
                .email(request.getEmail())
                .phone(request.getPhone())
                .currentStage("APPLIED")
                .experienceYears(request.getExperienceYears() != null ? request.getExperienceYears() : 0.0)
                .notes(request.getNotes())
                .resumeUrl(request.getResumeUrl())
                .appliedDate(Instant.now())
                .updatedAt(Instant.now())
                .build();

        candidate = candidateRepository.save(candidate);
        log.info("Candidate added [{}] for job [{}] in tenant [{}]", candidate.getId(), request.getRequisitionId(), tenantId);
        return mapToCandidateResponse(candidate);
    }

    public CandidateResponse updateCandidateStage(String candidateId, UpdateStageRequest request) {
        Candidate candidate = candidateRepository.findById(candidateId)
                .orElseThrow(() -> new IllegalArgumentException("Candidate not found with ID: " + candidateId));

        candidate.setCurrentStage(request.getStage().toUpperCase());
        if (request.getRating() != null) {
            candidate.setRating(request.getRating());
        }
        if (request.getNotes() != null) {
            candidate.setNotes(request.getNotes());
        }
        candidate.setUpdatedAt(Instant.now());

        candidate = candidateRepository.save(candidate);
        log.info("Candidate [{}] moved to stage [{}]", candidateId, candidate.getCurrentStage());
        return mapToCandidateResponse(candidate);
    }

    public List<CandidateResponse> listCandidates(String requisitionId, String stage) {
        List<Candidate> candidates;
        if (requisitionId != null && !requisitionId.isBlank()) {
            candidates = candidateRepository.findByRequisitionIdOrderByAppliedDateDesc(requisitionId);
        } else if (stage != null && !stage.isBlank()) {
            candidates = candidateRepository.findByCurrentStageOrderByAppliedDateDesc(stage.toUpperCase());
        } else {
            candidates = candidateRepository.findAllByOrderByAppliedDateDesc();
        }

        return candidates.stream().map(this::mapToCandidateResponse).collect(Collectors.toList());
    }

    private RequisitionResponse mapToRequisitionResponse(JobRequisition r) {
        List<Candidate> candidates = candidateRepository.findByRequisitionIdOrderByAppliedDateDesc(r.getId());
        return RequisitionResponse.builder()
                .id(r.getId())
                .title(r.getTitle())
                .department(r.getDepartment())
                .openings(r.getOpenings())
                .status(r.getStatus())
                .experienceLevel(r.getExperienceLevel())
                .location(r.getLocation())
                .salaryRange(r.getSalaryRange())
                .jobDescription(r.getJobDescription())
                .candidateCount(candidates.size())
                .createdAt(r.getCreatedAt())
                .build();
    }

    private CandidateResponse mapToCandidateResponse(Candidate c) {
        return CandidateResponse.builder()
                .id(c.getId())
                .requisitionId(c.getRequisitionId())
                .jobTitle(c.getJobTitle())
                .fullName(c.getFullName())
                .email(c.getEmail())
                .phone(c.getPhone())
                .currentStage(c.getCurrentStage())
                .experienceYears(c.getExperienceYears())
                .rating(c.getRating())
                .notes(c.getNotes())
                .resumeUrl(c.getResumeUrl())
                .appliedDate(c.getAppliedDate())
                .build();
    }
}

