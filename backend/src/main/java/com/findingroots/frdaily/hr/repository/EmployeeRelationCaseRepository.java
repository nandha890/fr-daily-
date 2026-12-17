package com.findingroots.frdaily.hr.repository;

import com.findingroots.frdaily.hr.domain.EmployeeRelationCase;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface EmployeeRelationCaseRepository extends MongoRepository<EmployeeRelationCase, String> {
    List<EmployeeRelationCase> findAllByOrderByCreatedAtDesc();
    List<EmployeeRelationCase> findByEmployeeIdOrderByCreatedAtDesc(String employeeId);
}

