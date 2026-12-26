package com.findingroots.frdaily.security.service;

import com.findingroots.frdaily.employee.domain.Employee;
import com.findingroots.frdaily.employee.repository.EmployeeRepository;
import com.findingroots.frdaily.security.domain.Role;
import com.findingroots.frdaily.security.domain.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.Set;

/**
 * Enforces the strict 4-tier client organization hierarchy:
 * CLIENT_SUPER_ADMIN -> CLIENT_RM2 (Manager) -> CLIENT_RM1 (Reporting Manager) -> CLIENT_EMPLOYEE.
 */
@Component
@RequiredArgsConstructor
public class RoleHierarchyHelper {

    public static final String ROLE_SUPER_ADMIN = "CLIENT_SUPER_ADMIN";
    public static final String ROLE_MANAGER = "CLIENT_RM2";
    public static final String ROLE_REPORTING_MANAGER = "CLIENT_RM1";
    public static final String ROLE_HR = "CLIENT_HR";
    public static final String ROLE_EMPLOYEE = "CLIENT_EMPLOYEE";

    private final EmployeeRepository employeeRepository;

    public String resolvePrincipalRole(UserPrincipal principal) {
        if (principal == null || principal.getRoles() == null) {
            return ROLE_EMPLOYEE;
        }
        return normalizePrimaryRole(principal.getRoles());
    }

    public String resolveEmployeeRole(String employeeId) {
        if (employeeId == null || employeeId.isBlank()) {
            return ROLE_EMPLOYEE;
        }
        return employeeRepository.findByEmployeeId(employeeId)
                .map(Employee::getRoles)
                .map(this::normalizePrimaryRole)
                .orElse(ROLE_EMPLOYEE);
    }

    public String normalizePrimaryRole(Collection<Role> roles) {
        if (roles == null || roles.isEmpty()) {
            return ROLE_EMPLOYEE;
        }
        if (roles.contains(Role.CLIENT_SUPER_ADMIN) || roles.contains(Role.CLIENT_ADMIN)
                || roles.contains(Role.FR_SUPER_ADMIN) || roles.contains(Role.FR_ADMIN)) {
            return ROLE_SUPER_ADMIN;
        }
        if (roles.contains(Role.CLIENT_RM2) || roles.contains(Role.FR_MANAGER)) {
            return ROLE_MANAGER;
        }
        if (roles.contains(Role.CLIENT_HR) || roles.contains(Role.FR_HR)) {
            return ROLE_HR;
        }
        if (roles.contains(Role.CLIENT_RM1) || roles.contains(Role.FR_REPORTING_MANAGER)) {
            return ROLE_REPORTING_MANAGER;
        }
        return ROLE_EMPLOYEE;
    }

    public String normalizeRoleName(String roleName) {
        if (roleName == null || roleName.isBlank()) {
            return ROLE_EMPLOYEE;
        }
        String r = roleName.trim().toUpperCase().replace("ROLE_", "");
        if (Set.of("CLIENT_SUPER_ADMIN", "CLIENT_ADMIN", "FR_SUPER_ADMIN", "FR_ADMIN").contains(r)) {
            return ROLE_SUPER_ADMIN;
        }
        if ("CLIENT_RM2".equals(r) || "FR_MANAGER".equals(r)) {
            return ROLE_MANAGER;
        }
        if ("CLIENT_HR".equals(r) || "FR_HR".equals(r)) {
            return ROLE_HR;
        }
        if ("CLIENT_RM1".equals(r) || "FR_REPORTING_MANAGER".equals(r)) {
            return ROLE_REPORTING_MANAGER;
        }
        return ROLE_EMPLOYEE;
    }

    public boolean canAssignTask(String callerEmpId, String callerRole, String targetEmpId, String targetRole) {
        String caller = normalizeRoleName(callerRole);
        String target = normalizeRoleName(targetRole);

        return switch (caller) {
            case ROLE_SUPER_ADMIN -> true;
            case ROLE_MANAGER -> ROLE_REPORTING_MANAGER.equals(target) || ROLE_EMPLOYEE.equals(target);
            case ROLE_REPORTING_MANAGER -> ROLE_EMPLOYEE.equals(target);
            case ROLE_EMPLOYEE -> callerEmpId != null && callerEmpId.equalsIgnoreCase(targetEmpId);
            default -> false;
        };
    }

    public boolean canApproveLeave(String callerEmpId, String callerRole, String applicantEmpId, String applicantRole) {
        if (callerEmpId != null && callerEmpId.equalsIgnoreCase(applicantEmpId)) {
            return false;
        }
        String caller = normalizeRoleName(callerRole);
        String applicant = normalizeRoleName(applicantRole);

        return switch (caller) {
            case ROLE_SUPER_ADMIN -> ROLE_MANAGER.equals(applicant) || ROLE_HR.equals(applicant);
            case ROLE_MANAGER -> ROLE_REPORTING_MANAGER.equals(applicant);
            case ROLE_REPORTING_MANAGER -> ROLE_EMPLOYEE.equals(applicant);
            default -> false;
        };
    }

    public boolean canMonitorTarget(String callerEmpId, String callerRole, String targetEmpId, String targetRole) {
        if (callerEmpId != null && callerEmpId.equalsIgnoreCase(targetEmpId)) {
            return true;
        }
        String caller = normalizeRoleName(callerRole);
        String target = normalizeRoleName(targetRole);

        return switch (caller) {
            case ROLE_SUPER_ADMIN, ROLE_HR -> true;
            case ROLE_MANAGER -> ROLE_REPORTING_MANAGER.equals(target) || ROLE_EMPLOYEE.equals(target);
            case ROLE_REPORTING_MANAGER -> ROLE_EMPLOYEE.equals(target);
            default -> false;
        };
    }
}

