package com.findingroots.frdaily.security.evaluator;

import com.findingroots.frdaily.security.domain.Permission;
import com.findingroots.frdaily.security.domain.Role;
import com.findingroots.frdaily.security.domain.UserPrincipal;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.util.Objects;

/**
 * Service referenced as '@perm' in Spring Security SpEL expressions.
 * Provides fine-grained checks across the 11-permission RBAC matrix,
 * enforcing structural isolation between Platform users and Client users,
 * and ensuring Employee self-service restrictions.
 */
@Slf4j
@Service("perm")
public class PermissionService {

    /**
     * Check if the authenticated user has the specified permission for a module.
     */
    public boolean can(Authentication auth, String module, String permissionStr) {
        UserPrincipal principal = extractPrincipal(auth);
        if (principal == null) {
            log.warn("Access denied: unauthenticated principal for module: {}, perm: {}", module, permissionStr);
            return false;
        }

        Permission permission;
        try {
            permission = Permission.valueOf(permissionStr.toUpperCase());
        } catch (IllegalArgumentException e) {
            log.error("Invalid permission string: {}", permissionStr);
            return false;
        }

        // Check if user holds the permission
        boolean hasPerm = principal.hasPermission(permission);
        if (!hasPerm) {
            log.warn("Access denied for user [{}] on module [{}]: requires [{}]", principal.getUsername(), module, permission);
            return false;
        }

        return true;
    }

    /**
     * Checks if the authenticated user is accessing their own employee record OR has permission to access it.
     * Enforces the architectural rule: "Employee = own data only".
     */
    public boolean isSelfOrCan(Authentication auth, String targetEmployeeId, String module, String permissionStr) {
        UserPrincipal principal = extractPrincipal(auth);
        if (principal == null) return false;

        // If user is accessing their own employee record
        if (principal.getEmployeeId() != null && Objects.equals(principal.getEmployeeId(), targetEmployeeId)) {
            return true;
        }

        // If the user only has CLIENT_EMPLOYEE role and is attempting to access someone else's record, reject
        if (principal.isEmployeeOnly()) {
            log.warn("CLIENT_EMPLOYEE [{}] blocked from accessing non-owned employee record [{}]",
                    principal.getUsername(), targetEmployeeId);
            return false;
        }

        // Otherwise, verify their role permission
        return can(auth, module, permissionStr);
    }

    /**
     * Enforces that only Finding Roots platform governance roles (Super Admin, Admin, Tech Login)
     * can access platform-level client/subscription/monitoring endpoints.
     */
    public boolean isPlatformAccess(Authentication auth) {
        UserPrincipal principal = extractPrincipal(auth);
        if (principal == null) return false;

        if (!principal.isPlatformUser()) {
            log.warn("Platform access attempt rejected for tenant user [{}] with roles: {}",
                    principal.getUsername(), principal.getRoles());
            return false;
        }

        boolean hasGovernanceRole = principal.hasRole(Role.FR_SUPER_ADMIN)
                || principal.hasRole(Role.FR_ADMIN)
                || principal.hasRole(Role.FR_TECH_LOGIN);
        if (!hasGovernanceRole) {
            log.warn("Platform governance endpoint blocked for internal staff role [{}] with roles: {}",
                    principal.getUsername(), principal.getRoles());
            return false;
        }

        return true;
    }

    /**
     * Enforces Tech Login maintenance permissions (FR_TECH_LOGIN or FR_SUPER_ADMIN).
     */
    public boolean isTechLogin(Authentication auth) {
        UserPrincipal principal = extractPrincipal(auth);
        if (principal == null) return false;
        return principal.hasRole(Role.FR_SUPER_ADMIN) || principal.hasRole(Role.FR_ADMIN)
                || principal.hasRole(Role.FR_TECH_LOGIN)
                || principal.hasRole(Role.CLIENT_TECH_LOGIN);
    }

    private UserPrincipal extractPrincipal(Authentication auth) {
        if (auth == null || !auth.isAuthenticated()) return null;
        Object principal = auth.getPrincipal();
        if (principal instanceof UserPrincipal up) {
            return up;
        }
        return null;
    }
}

