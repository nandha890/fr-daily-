package com.findingroots.frdaily.hr.repository;

import com.findingroots.frdaily.hr.domain.HrPolicyDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface HrPolicyDocumentRepository extends MongoRepository<HrPolicyDocument, String> {
    List<HrPolicyDocument> findAllByOrderByCreatedAtDesc();
}

