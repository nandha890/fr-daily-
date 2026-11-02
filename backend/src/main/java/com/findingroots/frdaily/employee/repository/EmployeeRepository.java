package com.findingroots.frdaily.employee.repository;

import com.findingroots.frdaily.employee.domain.Employee;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EmployeeRepository extends MongoRepository<Employee, String> {
    Optional<Employee> findByEmployeeId(String employeeId);
    Optional<Employee> findByEmail(String email);
    List<Employee> findByDepartment(String department);
    List<Employee> findByReportingManagerId(String managerEmployeeId);
    boolean existsByEmployeeId(String employeeId);
    boolean existsByEmail(String email);
}

