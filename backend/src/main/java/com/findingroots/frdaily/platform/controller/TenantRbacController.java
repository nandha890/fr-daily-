package com.findingroots.frdaily.platform.controller;

import com.findingroots.frdaily.auth.domain.User;
import com.findingroots.frdaily.auth.dto.AuthDtos.UserProfileResponse;
import com.findingroots.frdaily.auth.repository.UserRepository;
import com.findingroots.frdaily.common.ApiResponse;
import com.findingroots.frdaily.employee.domain.Employee;
import com.findingroots.frdaily.employee.repository.EmployeeRepository;
import com.findingroots.frdaily.onboarding.domain.OnboardingChecklist;
import com.findingroots.frdaily.onboarding.repository.OnboardingChecklistRepository;
import com.findingroots.frdaily.platform.domain.ClientOrganization;
import com.findingroots.frdaily.platform.repository.ClientOrganizationRepository;
import com.findingroots.frdaily.security.domain.Role;
import com.findingroots.frdaily.security.domain.RolePermissionMapping;
import com.findingroots.frdaily.security.domain.UserPrincipal;
import com.findingroots.frdaily.tenant.TenantContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@RestController
@RequestMapping("/api/v1/tenant/rbac")
@RequiredArgsConstructor
@Tag(name = "Tenant RBAC & Access Control", description = "Client Super Admin & Manager hierarchy access authorization synced across tenant and platform MongoDB collections")
public class TenantRbacController {

    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final OnboardingChecklistRepository onboardingChecklistRepository;
    private final ClientOrganizationRepository clientOrganizationRepository;
    private final PasswordEncoder passwordEncoder;

    private static final Set<String> DEFAULT_EMPLOYEE_MODULES = Set.of(
            "ATTENDANCE", "LEAVES", "TASKS", "ONBOARDING", "TRAINING", "PROFILE"
    );

    @Data
    public static class GrantAccessRequest {
        private String fullName;
        private String email;
        private String phone;
        private String department;
        private String designation;
        private String role;
        private String reportingManagerId;
        private List<String> permissions;
        private String initialPassword;
        private Boolean loginAccess;
    }

    @Data
    public static class ToggleAccessRequest {
        private String email;
        private boolean enabled;
    }

    @Data
    public static class UpdatePermissionsRequest {
        private String email;
        private String role;
        private String reportingManagerId;
        private List<String> permissions;
    }

    @Data
    public static class ResetPasswordRequest {
        private String email;
        private String newPassword;
    }

    @Data
    public static class RbacUserDto {
        private String id;
        private String employeeId;
        private String fullName;
        private String email;
        private String phone;
        private String department;
        private String designation;
        private String role;
        private Set<Role> roles;
        private String reportingManagerId;
        private String reportingManagerName;
        private List<String> permissions;
        private boolean loginAccess;
        private boolean signupCompleted;
        private boolean rbacPreAuthorized;
        private String joiningDate;
        private String registeredAt;
    }

    @GetMapping("/users")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_RM2', 'CLIENT_RM1', 'CLIENT_HR', 'CLIENT_TECH_LOGIN', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "List Tenant RBAC Users", description = "Lists all users and reporting hierarchy within the Client organization tenant")
    public ResponseEntity<ApiResponse<List<RbacUserDto>>> listRbacUsers() {
        String tenantId = resolveActiveTenant();
        TenantContext.setTenantId(tenantId);

        List<User> users = userRepository.findAll();
        Map<String, Employee> empByEmail = employeeRepository.findAll().stream()
                .filter(e -> e.getEmail() != null)
                .collect(Collectors.toMap(e -> e.getEmail().toLowerCase(), e -> e, (a, b) -> a));

        Map<String, String> nameByEmpId = new HashMap<>();
        for (User u : users) {
            if (u.getEmployeeId() != null && u.getFullName() != null) {
                nameByEmpId.put(u.getEmployeeId(), u.getFullName());
            }
        }
        empByEmail.values().forEach(e -> nameByEmpId.putIfAbsent(e.getEmployeeId(), e.getFullName()));

        List<RbacUserDto> result = users.stream().map(u -> {
            Employee emp = u.getEmail() != null ? empByEmail.get(u.getEmail().toLowerCase()) : null;
            String rmId = u.getReportingManagerId() != null ? u.getReportingManagerId() : (emp != null ? emp.getReportingManagerId() : null);
            String rmName = u.getReportingManagerName() != null ? u.getReportingManagerName() : (rmId != null ? nameByEmpId.get(rmId) : null);

            RbacUserDto dto = new RbacUserDto();
            dto.setId(u.getId());
            dto.setEmployeeId(u.getEmployeeId() != null ? u.getEmployeeId() : (emp != null ? emp.getEmployeeId() : "EMP-000"));
            dto.setFullName(u.getFullName() != null ? u.getFullName() : (emp != null ? emp.getFullName() : "Employee"));
            dto.setEmail(u.getEmail());
            dto.setPhone(u.getPhone() != null ? u.getPhone() : (emp != null ? emp.getPhone() : ""));
            dto.setDepartment(u.getDepartment() != null ? u.getDepartment() : (emp != null ? emp.getDepartment() : "Operations & Logistics"));
            dto.setDesignation(u.getDesignation() != null ? u.getDesignation() : (emp != null ? emp.getDesignation() : "Operations Specialist"));
            dto.setRoles(u.getRoles());
            dto.setRole(formatRoleLabel(u.getRoles()));
            dto.setReportingManagerId(rmId);
            dto.setReportingManagerName(rmName);
            Set<String> modPerms = (u.getModulePermissions() != null && !u.getModulePermissions().isEmpty())
                    ? u.getModulePermissions()
                    : DEFAULT_EMPLOYEE_MODULES;
            dto.setPermissions(new ArrayList<>(modPerms));
            dto.setLoginAccess(u.isEnabled());
            dto.setSignupCompleted(u.isSignupCompleted());
            dto.setRbacPreAuthorized(u.isRbacPreAuthorized());
            dto.setJoiningDate(emp != null && emp.getDateOfJoining() != null ? emp.getDateOfJoining().toString() : LocalDate.now().toString());
            dto.setRegisteredAt(u.getCreatedAt() != null ? u.getCreatedAt().toString() : Instant.now().toString());
            return dto;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @PostMapping("/grant")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_RM2', 'CLIENT_HR', 'CLIENT_TECH_LOGIN', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Grant Employee or Manager Login Access", description = "Pre-authorizes a Manager, Reporting Manager, or Employee in tenant and platform MongoDB collections")
    public ResponseEntity<ApiResponse<RbacUserDto>> grantAccess(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody GrantAccessRequest request) {
        if (request.getEmail() == null || request.getEmail().isBlank() || request.getFullName() == null || request.getFullName().isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Full name and work email are required"));
        }

        Role mappedRole = mapRole(request.getRole());
        // Enforce hierarchy: Managers (CLIENT_RM2) cannot grant CLIENT_SUPER_ADMIN
        if (mappedRole == Role.CLIENT_SUPER_ADMIN && !hasTopAuthority(principal)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(ApiResponse.error("Only Client Super Admin can grant Client Super Admin access."));
        }

        String tenantId = resolveActiveTenant();
        String email = request.getEmail().trim().toLowerCase();
        String fullName = request.getFullName().trim();
        boolean enabled = request.getLoginAccess() == null || request.getLoginAccess();
        Set<String> modPerms = (request.getPermissions() != null && !request.getPermissions().isEmpty())
                ? new HashSet<>(request.getPermissions())
                : defaultPermissionsForRole(mappedRole);
        String rawPass = (request.getInitialPassword() != null && !request.getInitialPassword().isBlank())
                ? request.getInitialPassword()
                : "Welcome@2026";
        String encodedPass = passwordEncoder.encode(rawPass);

        String originalTenant = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(tenantId);
            User tenantUser = userRepository.findByEmail(email).orElse(null);
            boolean isNew = tenantUser == null;

            String empCode;
            if (tenantUser != null && tenantUser.getEmployeeId() != null) {
                empCode = tenantUser.getEmployeeId();
            } else {
                long nextNum = Math.max(userRepository.count(), employeeRepository.count()) + 1;
                if (mappedRole == Role.CLIENT_RM2) {
                    empCode = String.format("EMP-MGR-%02d", nextNum);
                } else if (mappedRole == Role.CLIENT_HR) {
                    empCode = String.format("EMP-HR-%02d", nextNum);
                } else if (mappedRole == Role.CLIENT_RM1) {
                    empCode = String.format("EMP-RM-%02d", nextNum);
                } else {
                    empCode = String.format("EMP-%03d", nextNum);
                }
            }

            // Determine reporting manager based on hierarchy:
            // Manager (CLIENT_RM2) -> reports to Super Admin (EMP-ADM-01)
            // Reporting Manager (CLIENT_RM1) -> reports to Manager (EMP-MGR-01)
            // Employee (CLIENT_EMPLOYEE) -> reports to Reporting Manager (EMP-RM-01)
            String reportingManagerId = (request.getReportingManagerId() != null && !request.getReportingManagerId().isBlank())
                    ? request.getReportingManagerId().trim()
                    : defaultReportingManagerId(mappedRole);
            String reportingManagerName = resolveManagerName(reportingManagerId);
            String secondaryManagerId = (mappedRole == Role.CLIENT_EMPLOYEE) ? findDefaultManagerId(Role.CLIENT_RM2, "EMP-MGR-01")
                    : (mappedRole == Role.CLIENT_RM1) ? "EMP-ADM-01" : null;

            if (tenantUser == null) {
                tenantUser = User.builder()
                        .email(email)
                        .createdAt(Instant.now())
                        .signupCompleted(false)
                        .build();
            }

            tenantUser.setFullName(fullName);
            if (request.getPhone() != null && !request.getPhone().isBlank()) {
                tenantUser.setPhone(request.getPhone().trim());
            }
            tenantUser.setTenantId(tenantId);
            tenantUser.setEmployeeId(empCode);
            tenantUser.setDepartment(request.getDepartment() != null && !request.getDepartment().isBlank() ? request.getDepartment().trim() : "Logistics & Supply Chain");
            tenantUser.setDesignation(request.getDesignation() != null && !request.getDesignation().isBlank() ? request.getDesignation().trim() : formatRoleLabel(Set.of(mappedRole)));
            tenantUser.setReportingManagerId(reportingManagerId);
            tenantUser.setReportingManagerName(reportingManagerName);
            tenantUser.setRoles(new HashSet<>(Set.of(mappedRole)));
            tenantUser.setModulePermissions(modPerms);
            tenantUser.setEnabled(enabled);
            tenantUser.setRbacPreAuthorized(true);
            if (isNew || (request.getInitialPassword() != null && !request.getInitialPassword().isBlank())) {
                tenantUser.setPasswordHash(encodedPass);
            }
            tenantUser.setUpdatedAt(Instant.now());
            tenantUser = userRepository.save(tenantUser);

            // Sync Employee directory record & reporting hierarchy
            Employee emp = employeeRepository.findByEmail(email).orElse(null);
            String[] parts = fullName.split("\\s+", 2);
            if (emp == null) {
                emp = Employee.builder()
                        .employeeId(empCode)
                        .firstName(parts[0])
                        .lastName(parts.length > 1 ? parts[1] : "")
                        .email(email)
                        .phone(tenantUser.getPhone())
                        .department(tenantUser.getDepartment())
                        .designation(tenantUser.getDesignation())
                        .reportingManagerId(reportingManagerId)
                        .secondaryManagerId(secondaryManagerId)
                        .roles(new HashSet<>(Set.of(mappedRole)))
                        .employmentType("FULL_TIME")
                        .status("ACTIVE")
                        .dateOfJoining(LocalDate.now())
                        .createdAt(Instant.now())
                        .updatedAt(Instant.now())
                        .build();
            } else {
                emp.setFirstName(parts[0]);
                emp.setLastName(parts.length > 1 ? parts[1] : "");
                emp.setDepartment(tenantUser.getDepartment());
                emp.setDesignation(tenantUser.getDesignation());
                emp.setReportingManagerId(reportingManagerId);
                emp.setSecondaryManagerId(secondaryManagerId);
                emp.setRoles(new HashSet<>(Set.of(mappedRole)));
                emp.setUpdatedAt(Instant.now());
            }
            employeeRepository.save(emp);

            // Initialize onboarding checklist if missing
            if (onboardingChecklistRepository.findByEmployeeId(empCode).isEmpty()) {
                OnboardingChecklist checklist = OnboardingChecklist.builder()
                        .employeeId(empCode)
                        .employeeName(fullName)
                        .createdAt(Instant.now())
                        .updatedAt(Instant.now())
                        .build();
                checklist.recalculate();
                onboardingChecklistRepository.save(checklist);
            }

            syncUserToPlatform(tenantUser);

            RbacUserDto dto = new RbacUserDto();
            dto.setId(tenantUser.getId());
            dto.setEmployeeId(empCode);
            dto.setFullName(tenantUser.getFullName());
            dto.setEmail(tenantUser.getEmail());
            dto.setPhone(tenantUser.getPhone());
            dto.setDepartment(tenantUser.getDepartment());
            dto.setDesignation(tenantUser.getDesignation());
            dto.setRoles(tenantUser.getRoles());
            dto.setRole(request.getRole() != null ? request.getRole() : formatRoleLabel(tenantUser.getRoles()));
            dto.setReportingManagerId(reportingManagerId);
            dto.setReportingManagerName(reportingManagerName);
            dto.setPermissions(new ArrayList<>(modPerms));
            dto.setLoginAccess(tenantUser.isEnabled());
            dto.setSignupCompleted(tenantUser.isSignupCompleted());
            dto.setRbacPreAuthorized(tenantUser.isRbacPreAuthorized());
            dto.setJoiningDate(LocalDate.now().toString());
            dto.setRegisteredAt(tenantUser.getCreatedAt().toString());

            log.info("RBAC access granted for [{}] ({}, role={}, reportsTo={}) in tenant [{}]",
                    fullName, email, mappedRole, reportingManagerId, tenantId);
            return ResponseEntity.ok(ApiResponse.ok("RBAC login access granted", dto));
        } finally {
            TenantContext.setTenantId(originalTenant);
        }
    }

    @PutMapping("/access")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_RM2', 'CLIENT_TECH_LOGIN', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Toggle Login Access", description = "Enables or disables login access for a subordinate in tenant and platform DB")
    public ResponseEntity<ApiResponse<Boolean>> toggleAccess(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody ToggleAccessRequest request) {
        String tenantId = resolveActiveTenant();
        String email = request.getEmail().trim().toLowerCase();
        String originalTenant = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(tenantId);
            User u = userRepository.findByEmail(email)
                    .orElseThrow(() -> new IllegalArgumentException("User not found in tenant: " + email));

            if (u.getRoles() != null && u.getRoles().contains(Role.CLIENT_SUPER_ADMIN) && !request.isEnabled()) {
                return ResponseEntity.badRequest().body(ApiResponse.error("Cannot disable login access for primary Client Super Admin"));
            }
            if (u.getRoles() != null && u.getRoles().contains(Role.CLIENT_RM2) && !hasTopAuthority(principal)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(ApiResponse.error("Only Client Super Admin can enable or disable Manager login access."));
            }

            u.setEnabled(request.isEnabled());
            u.setUpdatedAt(Instant.now());
            userRepository.save(u);
            syncUserToPlatform(u);

            log.info("Login access for [{}] in tenant [{}] set to {}", email, tenantId, request.isEnabled());
            return ResponseEntity.ok(ApiResponse.ok("Login access updated", request.isEnabled()));
        } finally {
            TenantContext.setTenantId(originalTenant);
        }
    }

    @PutMapping("/permissions")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_RM2', 'CLIENT_HR', 'CLIENT_TECH_LOGIN', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Update Employee Permissions & Role", description = "Updates module permissions, role, and reporting manager in tenant and platform DB")
    public ResponseEntity<ApiResponse<Boolean>> updatePermissions(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody UpdatePermissionsRequest request) {
        String tenantId = resolveActiveTenant();
        String email = request.getEmail().trim().toLowerCase();
        String originalTenant = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(tenantId);
            User u = userRepository.findByEmail(email)
                    .orElseThrow(() -> new IllegalArgumentException("User not found in tenant: " + email));

            if (u.getRoles() != null && u.getRoles().contains(Role.CLIENT_SUPER_ADMIN) && !hasTopAuthority(principal)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(ApiResponse.error("Cannot modify Client Super Admin permissions."));
            }

            if (request.getPermissions() != null) {
                u.setModulePermissions(new HashSet<>(request.getPermissions()));
            }
            if (request.getRole() != null && !request.getRole().isBlank()) {
                Role mappedRole = mapRole(request.getRole());
                if (mappedRole == Role.CLIENT_SUPER_ADMIN && !hasTopAuthority(principal)) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN)
                            .body(ApiResponse.error("Only Client Super Admin can assign Client Super Admin role."));
                }
                u.setRoles(new HashSet<>(Set.of(mappedRole)));
                String rmId = (request.getReportingManagerId() != null && !request.getReportingManagerId().isBlank())
                        ? request.getReportingManagerId().trim()
                        : defaultReportingManagerId(mappedRole);
                u.setReportingManagerId(rmId);
                u.setReportingManagerName(resolveManagerName(rmId));

                employeeRepository.findByEmail(email).ifPresent(emp -> {
                    emp.setRoles(new HashSet<>(Set.of(mappedRole)));
                    emp.setReportingManagerId(rmId);
                    emp.setUpdatedAt(Instant.now());
                    employeeRepository.save(emp);
                });
            } else if (request.getReportingManagerId() != null && !request.getReportingManagerId().isBlank()) {
                String rmId = request.getReportingManagerId().trim();
                u.setReportingManagerId(rmId);
                u.setReportingManagerName(resolveManagerName(rmId));
                employeeRepository.findByEmail(email).ifPresent(emp -> {
                    emp.setReportingManagerId(rmId);
                    emp.setUpdatedAt(Instant.now());
                    employeeRepository.save(emp);
                });
            }

            u.setUpdatedAt(Instant.now());
            userRepository.save(u);
            syncUserToPlatform(u);

            return ResponseEntity.ok(ApiResponse.ok("Permissions updated", true));
        } finally {
            TenantContext.setTenantId(originalTenant);
        }
    }

    @PutMapping("/password")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_RM2', 'CLIENT_TECH_LOGIN', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Reset Password", description = "Resets BCrypt password in both tenant and platform DB")
    public ResponseEntity<ApiResponse<Boolean>> resetPassword(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody ResetPasswordRequest request) {
        if (request.getNewPassword() == null || request.getNewPassword().isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("New password is required"));
        }
        String tenantId = resolveActiveTenant();
        String email = request.getEmail().trim().toLowerCase();
        String encoded = passwordEncoder.encode(request.getNewPassword());
        String originalTenant = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(tenantId);
            User u = userRepository.findByEmail(email)
                    .orElseThrow(() -> new IllegalArgumentException("User not found in tenant: " + email));

            if (u.getRoles() != null && u.getRoles().contains(Role.CLIENT_SUPER_ADMIN) && !hasTopAuthority(principal)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(ApiResponse.error("Only Client Super Admin can reset Client Super Admin password."));
            }

            u.setPasswordHash(encoded);
            u.setUpdatedAt(Instant.now());
            userRepository.save(u);
            syncUserToPlatform(u);

            return ResponseEntity.ok(ApiResponse.ok("Password reset successfully", true));
        } finally {
            TenantContext.setTenantId(originalTenant);
        }
    }

    @GetMapping("/my-permissions")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Get Live RBAC & Reporting Line", description = "Returns live role, reporting manager, modulePermissions, and enabled status directly from MongoDB")
    public ResponseEntity<ApiResponse<UserProfileResponse>> getMyLivePermissions(
            @AuthenticationPrincipal UserPrincipal principal) {
        String tenantId = (principal.getTenantId() != null && !principal.getTenantId().isBlank())
                ? principal.getTenantId()
                : resolveActiveTenant();
        String originalTenant = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(tenantId);
            User dbUser = principal.getEmail() != null
                    ? userRepository.findByEmail(principal.getEmail().toLowerCase()).orElse(null)
                    : null;

            if (dbUser == null) {
                TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
                if (principal.getEmail() != null) {
                    dbUser = userRepository.findByEmail(principal.getEmail().toLowerCase()).orElse(null);
                }
            }

            Set<Role> activeRoles = (dbUser != null && dbUser.getRoles() != null) ? dbUser.getRoles() : principal.getRoles();
            Set<String> rolePerms = activeRoles.stream()
                    .flatMap(r -> RolePermissionMapping.getPermissions(r).stream())
                    .map(Enum::name)
                    .collect(Collectors.toSet());

            Set<String> modPerms = (dbUser != null && dbUser.getModulePermissions() != null && !dbUser.getModulePermissions().isEmpty())
                    ? dbUser.getModulePermissions()
                    : DEFAULT_EMPLOYEE_MODULES;

            UserProfileResponse profile = UserProfileResponse.builder()
                    .id(dbUser != null ? dbUser.getId() : principal.getId())
                    .email(principal.getEmail())
                    .phone(dbUser != null ? dbUser.getPhone() : principal.getPhone())
                    .fullName(dbUser != null ? dbUser.getFullName() : principal.getFullName())
                    .tenantId(tenantId)
                    .employeeId(dbUser != null ? dbUser.getEmployeeId() : principal.getEmployeeId())
                    .department(dbUser != null ? dbUser.getDepartment() : null)
                    .designation(dbUser != null ? dbUser.getDesignation() : null)
                    .reportingManagerId(dbUser != null ? dbUser.getReportingManagerId() : null)
                    .reportingManagerName(dbUser != null ? dbUser.getReportingManagerName() : null)
                    .roles(activeRoles)
                    .permissions(rolePerms)
                    .modulePermissions(modPerms)
                    .enabled(dbUser == null || dbUser.isEnabled())
                    .signupCompleted(dbUser != null && dbUser.isSignupCompleted())
                    .build();

            return ResponseEntity.ok(ApiResponse.ok(profile));
        } finally {
            TenantContext.setTenantId(originalTenant);
        }
    }

    @GetMapping("/preferences")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Get Organization Preferences", description = "Returns the organization's saved system date format (IN or US)")
    public ResponseEntity<ApiResponse<Map<String, String>>> getPreferences(
            @AuthenticationPrincipal UserPrincipal principal) {
        String tenantId = (principal != null && principal.getTenantId() != null && !principal.getTenantId().isBlank())
                ? principal.getTenantId()
                : resolveActiveTenant();
        String originalTenant = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            String fmt = clientOrganizationRepository.findBySlug(tenantId)
                    .or(() -> clientOrganizationRepository.findBySlug(tenantId.replace("_", "-")))
                    .map(ClientOrganization::getDateFormat)
                    .filter(f -> f != null && (f.equalsIgnoreCase("US") || f.equalsIgnoreCase("IN")))
                    .map(String::toUpperCase)
                    .orElse("IN");
            return ResponseEntity.ok(ApiResponse.ok(Map.of("dateFormat", fmt)));
        } finally {
            TenantContext.setTenantId(originalTenant);
        }
    }

    @PutMapping("/preferences")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_RM2', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Update Organization Preferences", description = "Updates system-wide date format (IN: DD/MM/YYYY or US: MM/DD/YYYY) for the organization")
    public ResponseEntity<ApiResponse<Map<String, String>>> updatePreferences(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, String> body) {
        String tenantId = (principal != null && principal.getTenantId() != null && !principal.getTenantId().isBlank())
                ? principal.getTenantId()
                : resolveActiveTenant();
        String requested = body != null ? body.getOrDefault("dateFormat", "IN") : "IN";
        String fmt = "US".equalsIgnoreCase(requested) ? "US" : "IN";
        String originalTenant = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            ClientOrganization org = clientOrganizationRepository.findBySlug(tenantId)
                    .or(() -> clientOrganizationRepository.findBySlug(tenantId.replace("_", "-")))
                    .orElse(null);
            if (org != null) {
                org.setDateFormat(fmt);
                org.setUpdatedAt(Instant.now());
                clientOrganizationRepository.save(org);
            }
            return ResponseEntity.ok(ApiResponse.ok("Date format configuration saved", Map.of("dateFormat", fmt)));
        } finally {
            TenantContext.setTenantId(originalTenant);
        }
    }

    private void syncUserToPlatform(User tenantUser) {
        String current = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            User platUser = userRepository.findByEmail(tenantUser.getEmail().toLowerCase())
                    .orElse(User.builder().email(tenantUser.getEmail().toLowerCase()).createdAt(Instant.now()).build());
            platUser.setFullName(tenantUser.getFullName());
            platUser.setPhone(tenantUser.getPhone());
            platUser.setPasswordHash(tenantUser.getPasswordHash());
            platUser.setTenantId(tenantUser.getTenantId());
            platUser.setEmployeeId(tenantUser.getEmployeeId());
            platUser.setDepartment(tenantUser.getDepartment());
            platUser.setDesignation(tenantUser.getDesignation());
            platUser.setReportingManagerId(tenantUser.getReportingManagerId());
            platUser.setReportingManagerName(tenantUser.getReportingManagerName());
            platUser.setRoles(tenantUser.getRoles() != null ? new HashSet<>(tenantUser.getRoles()) : new HashSet<>());
            platUser.setModulePermissions(tenantUser.getModulePermissions() != null ? new HashSet<>(tenantUser.getModulePermissions()) : new HashSet<>());
            platUser.setEnabled(tenantUser.isEnabled());
            platUser.setSignupCompleted(tenantUser.isSignupCompleted());
            platUser.setRbacPreAuthorized(tenantUser.isRbacPreAuthorized());
            platUser.setUpdatedAt(Instant.now());
            userRepository.save(platUser);
        } catch (Exception ex) {
            log.warn("Platform RBAC user sync warning: {}", ex.getMessage());
        } finally {
            TenantContext.setTenantId(current);
        }
    }

    private boolean hasTopAuthority(UserPrincipal principal) {
        return principal != null && (principal.hasRole(Role.CLIENT_SUPER_ADMIN)
                || principal.hasRole(Role.FR_SUPER_ADMIN)
                || principal.hasRole(Role.FR_ADMIN));
    }

    private String resolveActiveTenant() {
        String t = TenantContext.getTenantId();
        if (t == null || t.isBlank() || TenantContext.PLATFORM_TENANT.equals(t)) {
            return "nandha-org";
        }
        return t;
    }

    private String defaultReportingManagerId(Role role) {
        if (role == Role.CLIENT_SUPER_ADMIN) {
            return null;
        }
        if (role == Role.CLIENT_RM2 || role == Role.CLIENT_ADMIN || role == Role.CLIENT_HR) {
            return findDefaultManagerId(Role.CLIENT_SUPER_ADMIN, "EMP-ADM-01");
        }
        if (role == Role.CLIENT_RM1) {
            return findDefaultManagerId(Role.CLIENT_RM2, "EMP-MGR-01");
        }
        return findDefaultManagerId(Role.CLIENT_RM1, "EMP-RM-01");
    }

    private String findDefaultManagerId(Role targetRole, String fallbackEmpId) {
        return userRepository.findAll().stream()
                .filter(u -> u.getRoles() != null && u.getRoles().contains(targetRole))
                .map(User::getEmployeeId)
                .filter(Objects::nonNull)
                .findFirst()
                .orElse(fallbackEmpId);
    }

    private String resolveManagerName(String empId) {
        if (empId == null || empId.isBlank()) return null;
        return userRepository.findAll().stream()
                .filter(u -> empId.equalsIgnoreCase(u.getEmployeeId()))
                .map(User::getFullName)
                .findFirst()
                .or(() -> employeeRepository.findByEmployeeId(empId).map(Employee::getFullName))
                .orElse(null);
    }

    private Set<String> defaultPermissionsForRole(Role role) {
        if (role == Role.CLIENT_SUPER_ADMIN) {
            return Set.of("ALL_ADMIN_MODULES", "RBAC_MANAGEMENT", "PEOPLE_MANAGEMENT", "ATTENDANCE", "LEAVES", "TASKS");
        }
        if (role == Role.CLIENT_RM2 || role == Role.CLIENT_ADMIN) {
            return Set.of("ATTENDANCE", "LEAVES", "TASKS", "ONBOARDING", "TRAINING", "PROFILE", "PEOPLE_MANAGEMENT", "RBAC_MANAGEMENT");
        }
        if (role == Role.CLIENT_HR) {
            return Set.of("HIRING", "ONBOARDING", "ATTENDANCE", "LEAVES", "PAYROLL", "RELATIONS", "PERFORMANCE", "TRAINING", "POLICIES", "EXIT_ALUMNI", "PEOPLE_MANAGEMENT", "PROFILE");
        }
        if (role == Role.CLIENT_RM1) {
            return Set.of("ATTENDANCE", "LEAVES", "TASKS", "ONBOARDING", "TRAINING", "PROFILE", "HIRING", "EXIT_ALUMNI");
        }
        return new HashSet<>(DEFAULT_EMPLOYEE_MODULES);
    }

    private Role mapRole(String roleStr) {
        if (roleStr == null || roleStr.isBlank()) {
            return Role.CLIENT_EMPLOYEE;
        }
        String clean = roleStr.trim().toUpperCase();
        if (clean.contains("SUPER ADMIN") || clean.equals("CLIENT_SUPER_ADMIN")) return Role.CLIENT_SUPER_ADMIN;
        if (clean.contains("REPORTING MANAGER") || clean.contains("SUPERVISOR") || clean.contains("TEAM LEAD") || clean.equals("CLIENT_RM1")) return Role.CLIENT_RM1;
        if (clean.contains("MANAGER") || clean.equals("CLIENT_RM2")) return Role.CLIENT_RM2;
        if (clean.contains("TECH") || clean.equals("CLIENT_TECH_LOGIN")) return Role.CLIENT_TECH_LOGIN;
        if (clean.contains("HR") || clean.equals("CLIENT_HR")) return Role.CLIENT_HR;
        if (clean.contains("ADMIN") || clean.equals("CLIENT_ADMIN")) return Role.CLIENT_ADMIN;
        try {
            return Role.fromString(roleStr);
        } catch (Exception ignored) {
            return Role.CLIENT_EMPLOYEE;
        }
    }

    private String formatRoleLabel(Set<Role> roles) {
        if (roles == null || roles.isEmpty()) return "Client Employee";
        if (roles.contains(Role.CLIENT_SUPER_ADMIN)) return "Client Super Admin";
        if (roles.contains(Role.CLIENT_RM2)) return "Manager";
        if (roles.contains(Role.CLIENT_RM1)) return "Reporting Manager";
        if (roles.contains(Role.CLIENT_ADMIN)) return "Client Admin";
        if (roles.contains(Role.CLIENT_HR)) return "HR Manager";
        if (roles.contains(Role.CLIENT_TECH_LOGIN)) return "IT Admin";
        return "Client Employee";
    }
}
