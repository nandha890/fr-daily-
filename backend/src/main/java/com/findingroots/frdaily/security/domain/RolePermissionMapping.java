package com.findingroots.frdaily.security.domain;

import java.util.*;

/**
 * Authoritative mapping of Roles to permitted actions defined by the system architecture.
 */
public final class RolePermissionMapping {

    private static final Map<Role, Set<Permission>> MAPPINGS = new EnumMap<>(Role.class);

    static {
        // --- Finding Roots Internal Roles ---
        MAPPINGS.put(Role.FR_SUPER_ADMIN, EnumSet.of(
                Permission.USE, Permission.VIEW, Permission.EDIT, Permission.CONTROL,
                Permission.CHANGE, Permission.DELETE, Permission.DELEGATE,
                Permission.MAINTAIN, Permission.STORE, Permission.BACKUP, Permission.ASSIGN
        ));

        MAPPINGS.put(Role.FR_MANAGER, EnumSet.of(
                Permission.USE, Permission.VIEW, Permission.EDIT, Permission.CONTROL,
                Permission.ASSIGN, Permission.DELEGATE, Permission.CHANGE
        ));

        MAPPINGS.put(Role.FR_REPORTING_MANAGER, EnumSet.of(
                Permission.USE, Permission.VIEW, Permission.EDIT,
                Permission.ASSIGN, Permission.DELEGATE, Permission.CHANGE
        ));

        MAPPINGS.put(Role.FR_HR, EnumSet.of(
                Permission.USE, Permission.VIEW, Permission.ASSIGN, Permission.DELEGATE,
                Permission.EDIT, Permission.CHANGE, Permission.STORE
        ));

        MAPPINGS.put(Role.FR_EMPLOYEE, EnumSet.of(
                Permission.USE, Permission.VIEW
        ));

        MAPPINGS.put(Role.FR_TECH_LOGIN, EnumSet.of(
                Permission.USE, Permission.VIEW, Permission.EDIT, Permission.CHANGE,
                Permission.MAINTAIN, Permission.STORE, Permission.BACKUP
        ));

        MAPPINGS.put(Role.FR_ADMIN, EnumSet.of(
                Permission.USE, Permission.VIEW, Permission.EDIT, Permission.CONTROL,
                Permission.CHANGE, Permission.DELETE, Permission.DELEGATE,
                Permission.MAINTAIN, Permission.STORE, Permission.BACKUP, Permission.ASSIGN
        ));

        // --- Client Organization Roles (Tenant-Scoped) ---
        MAPPINGS.put(Role.CLIENT_SUPER_ADMIN, EnumSet.of(
                Permission.USE, Permission.VIEW, Permission.EDIT, Permission.DELETE,
                Permission.DELEGATE, Permission.MAINTAIN, Permission.STORE,
                Permission.BACKUP, Permission.ASSIGN
        ));

        MAPPINGS.put(Role.CLIENT_TECH_LOGIN, EnumSet.of(
                Permission.USE, Permission.VIEW, Permission.EDIT, Permission.CHANGE,
                Permission.MAINTAIN, Permission.STORE, Permission.BACKUP
        ));

        MAPPINGS.put(Role.CLIENT_ADMIN, EnumSet.of(
                Permission.USE, Permission.VIEW, Permission.EDIT, Permission.MAINTAIN
        ));

        MAPPINGS.put(Role.CLIENT_HR, EnumSet.of(
                Permission.USE, Permission.VIEW, Permission.ASSIGN, Permission.DELEGATE,
                Permission.EDIT, Permission.CHANGE, Permission.STORE
        ));

        MAPPINGS.put(Role.CLIENT_RM1, EnumSet.of(
                Permission.USE, Permission.VIEW, Permission.EDIT, Permission.ASSIGN, Permission.DELEGATE, Permission.CHANGE
        ));

        MAPPINGS.put(Role.CLIENT_RM2, EnumSet.of(
                Permission.USE, Permission.VIEW, Permission.EDIT, Permission.CONTROL, Permission.ASSIGN, Permission.DELEGATE, Permission.CHANGE
        ));

        MAPPINGS.put(Role.CLIENT_EMPLOYEE, EnumSet.of(
                Permission.USE, Permission.VIEW
        ));
    }

    private RolePermissionMapping() {
    }

    public static Set<Permission> getPermissions(Role role) {
        return MAPPINGS.getOrDefault(role, Collections.emptySet());
    }

    public static boolean hasPermission(Role role, Permission permission) {
        Set<Permission> perms = MAPPINGS.get(role);
        return perms != null && perms.contains(permission);
    }
}

