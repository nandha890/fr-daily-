package com.findingroots.frdaily.hiring.repository;

import com.findingroots.frdaily.hiring.domain.JobRequisition;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface JobRequisitionRepository extends MongoRepository<JobRequisition, String> {

    List<JobRequisition> findByStatusOrderByCreatedAtDesc(String status);

    List<JobRequisition> findAllByOrderByCreatedAtDesc();
}

