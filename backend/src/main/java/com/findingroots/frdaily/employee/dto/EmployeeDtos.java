package com.findingroots.frdaily.employee.dto;

import com.findingroots.frdaily.security.domain.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

public final class EmployeeDtos {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateEmployeeRequest {
        @NotBlank(message = "First name is required")
        private String firstName;

        private String lastName;

        @NotBlank(message = "Work email is required")
        @Email(message = "Invalid work email")
        private String email;

        private String phone;

        private LocalDate dateOfBirth;

        private LocalDate dateOfJoining;

        private String gender;

        @NotBlank(message = "Department is required")
        private String department;

        @NotBlank(message = "Designation is required")
        private String designation;

        private String reportingManagerId;

        private String secondaryManagerId;

        private Set<Role> roles;

        private String employmentType;

        private double annualCtc;

        private String initialPassword;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UpdateEmployeeRequest {
        private String firstName;
        private String lastName;
        private String phone;
        private String department;
        private String designation;
        private String reportingManagerId;
        private String secondaryManagerId;
        private Set<Role> roles;
        private String employmentType;
        private String status;
        private double annualCtc;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class EmployeeResponse {
        private String id;
        private String employeeId;
        private String firstName;
        private String lastName;
        private String fullName;
        private String email;
        private String phone;
        private LocalDate dateOfBirth;
        private LocalDate dateOfJoining;
        private String gender;
        private String department;
        private String designation;
        private String reportingManagerId;
        private String secondaryManagerId;
        private Set<Role> roles;
        private String employmentType;
        private String status;
        private double annualCtc;
        private Instant createdAt;
        private Instant updatedAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OrgNodeResponse {
        private String employeeId;
        private String fullName;
        private String designation;
        private String department;
        private String email;
        private List<OrgNodeResponse> directReports;
    }
}

