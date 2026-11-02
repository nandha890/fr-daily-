package com.findingroots.frdaily.tenant;

import lombok.extern.slf4j.Slf4j;

/**
 * ThreadLocal-based context holding the current tenant identifier.
 * A null or "PLATFORM" value routes database operations to the shared platform database (fr_platform).
 * Any client slug (e.g. "acme") routes database operations to fr_tenant_{slug}.
 */
@Slf4j
public final class TenantContext {

    public static final String PLATFORM_TENANT = "PLATFORM";
    private static final ThreadLocal<String> CURRENT_TENANT = new ThreadLocal<>();

    private TenantContext() {
        // utility class
    }

    public static void setTenantId(String tenantId) {
        if (tenantId == null || tenantId.trim().isEmpty() || PLATFORM_TENANT.equalsIgnoreCase(tenantId)) {
            CURRENT_TENANT.set(PLATFORM_TENANT);
        } else {
            CURRENT_TENANT.set(sanitizeTenantSlug(tenantId));
        }
    }

    public static String getTenantId() {
        String tenant = CURRENT_TENANT.get();
        return (tenant != null) ? tenant : PLATFORM_TENANT;
    }

    public static boolean isPlatformTenant() {
        return PLATFORM_TENANT.equalsIgnoreCase(getTenantId());
    }

    public static void clear() {
        CURRENT_TENANT.remove();
    }

    public static String sanitizeTenantSlug(String rawSlug) {
        if (rawSlug == null) return PLATFORM_TENANT;
        // Clean to lowercase alphanumeric and underscore
        String sanitized = rawSlug.trim().toLowerCase().replaceAll("[^a-z0-9_]", "_");
        return sanitized.isEmpty() ? PLATFORM_TENANT : sanitized;
    }
}

