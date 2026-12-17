package com.findingroots.frdaily.hr.repository;

import com.findingroots.frdaily.hr.domain.PayrollRecord;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface PayrollRecordRepository extends MongoRepository<PayrollRecord, String> {
    List<PayrollRecord> findAllByOrderByCreatedAtDesc();
    List<PayrollRecord> findByEmployeeIdOrderByCreatedAtDesc(String employeeId);
    Optional<PayrollRecord> findByEmployeeIdAndPayPeriod(String employeeId, String payPeriod);
}

