package com.findingroots.frdaily.hiring.repository;

import com.findingroots.frdaily.hiring.domain.Candidate;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CandidateRepository extends MongoRepository<Candidate, String> {

    List<Candidate> findByRequisitionIdOrderByAppliedDateDesc(String requisitionId);

    List<Candidate> findByCurrentStageOrderByAppliedDateDesc(String currentStage);

    List<Candidate> findAllByOrderByAppliedDateDesc();
}

