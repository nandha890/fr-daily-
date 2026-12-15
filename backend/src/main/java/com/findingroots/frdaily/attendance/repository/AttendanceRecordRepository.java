package com.findingroots.frdaily.attendance.repository;

import com.findingroots.frdaily.attendance.domain.AttendanceRecord;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceRecordRepository extends MongoRepository<AttendanceRecord, String> {

    Optional<AttendanceRecord> findByEmployeeIdAndDate(String employeeId, LocalDate date);

    List<AttendanceRecord> findByEmployeeIdAndDateBetween(String employeeId, LocalDate start, LocalDate end);

    List<AttendanceRecord> findByDate(LocalDate date);

    List<AttendanceRecord> findByEmployeeIdOrderByDateDesc(String employeeId);

    List<AttendanceRecord> findAllByOrderByDateDescClockInDesc();
}

