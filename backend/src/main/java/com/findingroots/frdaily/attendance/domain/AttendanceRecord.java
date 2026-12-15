package com.findingroots.frdaily.attendance.domain;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "attendance_records")
@CompoundIndex(name = "emp_date_idx", def = "{'employeeId': 1, 'date': 1}", unique = true)
public class AttendanceRecord {

    @Id
    private String id;

    private String tenantId;

    private String employeeId;

    private LocalDate date;

    private Instant clockIn;

    private Instant clockOut;

    private Long durationMinutes;

    /**
     * PRESENT, HALF_DAY, LATE, OVERTIME
     */
    private String status;

    private String ipAddress;

    private String location;

    private String clockOutLocation;

    private String notes;

    private Double clockInLatitude;

    private Double clockInLongitude;

    private Double clockOutLatitude;

    private Double clockOutLongitude;

    private Double distanceFromOfficeMeters;

    private Boolean geofenceVerified;

    private String geofenceStatus;
}

