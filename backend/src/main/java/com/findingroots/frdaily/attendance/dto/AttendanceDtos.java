package com.findingroots.frdaily.attendance.dto;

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
        private Double latitude;
        private Double longitude;
    }

    @Data
    public static class ClockOutRequest {
        private String location;
        private String notes;
        private Double latitude;
        private Double longitude;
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

    @Data
    @Builder
    public static class GeofenceConfigDto {
        private boolean geofenceEnabled;
        private String officeLocationName;
        private double officeLatitude;
        private double officeLongitude;
        private double geofenceRadiusMeters;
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

