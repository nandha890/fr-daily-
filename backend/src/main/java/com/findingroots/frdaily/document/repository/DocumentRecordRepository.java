package com.findingroots.frdaily.document.repository;

import com.findingroots.frdaily.document.domain.DocumentRecord;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DocumentRecordRepository extends MongoRepository<DocumentRecord, String> {
    List<DocumentRecord> findByEmployeeId(String employeeId);
    List<DocumentRecord> findByVerificationStatus(String status);
    List<DocumentRecord> findByEmployeeIdAndVerificationStatus(String employeeId, String status);
}

