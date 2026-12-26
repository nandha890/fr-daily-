package com.findingroots.frdaily.security.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/**
 * All User Roles across Finding Roots Internal Staff and Client Organizations.
 */
public enum Role {
    // --- Finding Roots Internal Platform Roles ---
    FR_SUPER_ADMIN(true, "Finding Roots Platform Super Administrator"),
    FR_MANAGER(true, "Finding Roots Manager"),
    FR_HR(true, "Finding Roots Internal HR Manager"),
    FR_REPORTING_MANAGER(true, "Finding Roots Reporting Manager"),
    FR_EMPLOYEE(true, "Finding Roots Employee"),
    FR_TECH_LOGIN(true, "Finding Roots Technical Support Engineer"),
    FR_ADMIN(true, "Finding Roots Operations Administrator"),

    // --- Client Organization Roles (Tenant Isolated) ---
    CLIENT_SUPER_ADMIN(false, "Client Super Administrator"),
    CLIENT_TECH_LOGIN(false, "Client Technical Support / IT Admin"),
    CLIENT_ADMIN(false, "Client Organization Administrator"),
    CLIENT_HR(false, "Client Human Resources Manager"),
    CLIENT_RM1(false, "Client Primary Reporting Manager"),
    CLIENT_RM2(false, "Client Secondary Reporting Manager"),
    CLIENT_EMPLOYEE(false, "Client Employee");

    private final boolean platformRole;
    private final String description;

    Role(boolean platformRole, String description) {
        this.platformRole = platformRole;
        this.description = description;
    }

    public boolean isPlatformRole() {
        return platformRole;
    }

    public boolean isClientRole() {
        return !platformRole;
    }

    public String getDescription() {
        return description;
    }

    @JsonValue
    public String toValue() {
        return this.name();
    }

    @JsonCreator
    public static Role fromString(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        String clean = value.trim();
        if (clean.toUpperCase().startsWith("ROLE_")) {
            clean = clean.substring(5);
        }
        for (Role role : Role.values()) {
            if (role.name().equalsIgnoreCase(clean) || role.name().equalsIgnoreCase(value.trim())) {
                return role;
            }
        }
        throw new IllegalArgumentException("Unknown role: " + value);
    }
}

