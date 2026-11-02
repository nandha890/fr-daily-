package com.findingroots.frdaily.employee.domain;

import com.findingroots.frdaily.security.domain.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

@Document(collection = "employees")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Employee {

    @Id
    private String id;

    @Indexed(unique = true)
    private String employeeId; // e.g. "EMP-001"

    private String firstName;

    private String lastName;

    @Indexed(unique = true)
    private String email;

    private String phone;

    private LocalDate dateOfBirth;

    private LocalDate dateOfJoining;

    private String gender; // MALE, FEMALE, OTHER

    @Indexed
    private String department; // Engineering, HR, Product, Finance, Operations, Sales

    private String designation; // Senior Engineer, VP, Lead, Analyst, Manager

    @Indexed
    private String reportingManagerId; // employeeId of RM1

    private String secondaryManagerId; // employeeId of RM2

    @Builder.Default
    private Set<Role> roles = new HashSet<>(Set.of(Role.CLIENT_EMPLOYEE));

    @Builder.Default
    private String employmentType = "FULL_TIME"; // FULL_TIME, PART_TIME, CONTRACT, INTERN

    @Builder.Default
    private String status = "ACTIVE"; // ACTIVE, ONBOARDING, NOTICE_PERIOD, EXITED

    private double annualCtc;

    private String bankAccountNumber;

    private String emergencyContactName;

    private String emergencyContactPhone;

    @Builder.Default
    private Instant createdAt = Instant.now();

    @Builder.Default
    private Instant updatedAt = Instant.now();

    public String getFullName() {
        return (firstName + " " + (lastName != null ? lastName : "")).trim();
    }
}

