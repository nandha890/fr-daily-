package com.findingroots.frdaily.security.domain;

/**
 * All User Roles across Finding Roots Internal Staff and Client Organizations.
 */
public enum Role {
    // --- Finding Roots Internal Platform Roles ---
    FR_SUPER_ADMIN(true, "Finding Roots Platform Super Administrator"),
    FR_TECH_LOGIN(true, "Finding Roots Technical Support Engineer"),
    FR_ADMIN(true, "Finding Roots Operations Administrator"),
    FR_HR(true, "Finding Roots Internal HR Manager"),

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
}

