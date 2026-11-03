package com.findingroots.frdaily.attendance.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.time.LocalDate;

public class AttendanceDtos {

    @Data
    public static class ClockInRequest {
        private String ipAddress;
        private String location;
        private String notes;
    }

    @Data
    public static class ClockOutRequest {
        private String notes;
    }

    @Data
    @Builder
    public static class AttendanceResponse {
        private String id;
        private String employeeId;
        private LocalDate date;
        private Instant clockIn;
        private Instant clockOut;
        private Long durationMinutes;
        private String status;
        private String ipAddress;
        private String location;
        private String notes;
    }

    @Data
    @Builder
    public static class AttendanceSummaryResponse {
        private String employeeId;
        private int totalPresent;
        private int totalHalfDays;
        private int totalLate;
        private long totalWorkMinutes;
    }
}
