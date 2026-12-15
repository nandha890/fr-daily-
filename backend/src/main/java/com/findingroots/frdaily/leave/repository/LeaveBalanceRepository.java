package com.findingroots.frdaily.leave.repository;

import com.findingroots.frdaily.leave.domain.LeaveBalance;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface LeaveBalanceRepository extends MongoRepository<LeaveBalance, String> {

    Optional<LeaveBalance> findByEmployeeIdAndYear(String employeeId, int year);
}

