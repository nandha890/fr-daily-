package com.findingroots.frdaily.platform.dto;

import com.findingroots.frdaily.subscription.domain.ModuleType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Set;

public final class PlatformDtos {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateClientRequest {
        @NotBlank(message = "Client name is required")
        private String name;

        @NotBlank(message = "Client slug is required")
        @Pattern(regexp = "^[a-z0-9_-]{2,30}$", message = "Slug must be lowercase alphanumeric with hyphens/underscores (2-30 chars)")
        private String slug;

        @NotBlank(message = "Contact email is required")
        @Email(message = "Invalid contact email")
        private String contactEmail;

        @NotBlank(message = "Contact phone is required")
        private String contactPhone;

        private String industry;

        private int employeeCount;

        @NotBlank(message = "Initial plan code is required (e.g. FR_DAILY_CORE)")
        private String planCode;

        private String initialAdminPassword;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UpdateClientStatusRequest {
        @NotBlank(message = "Status must be ACTIVE or SUSPENDED")
        private String status;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AssignPlanRequest {
        @NotBlank(message = "Plan code is required")
        private String planCode;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ToggleModuleRequest {
        private ModuleType moduleType;
        private boolean enabled;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ClientOrganizationResponse {
        private String id;
        private String name;
        private String slug;
        private String contactEmail;
        private String contactPhone;
        private String industry;
        private int employeeCount;
        private String planCode;
        private Set<ModuleType> enabledModules;
        private String status;
        private Instant createdAt;
        private Instant updatedAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PlatformMonitoringStats {
        private long totalClients;
        private long activeClients;
        private long suspendedClients;
        private long totalUsersAcrossPlatform;
        private long platformStaffCount;
        private long clientUsersCount;
        private double estimatedMrr;
        private String systemHealthStatus;
        private boolean mongoConnected;
        private long databaseLatencyMs;
        private long activeTenantDatabases;
        private long totalMongoDocuments;
        private long uptimeSeconds;
        private long heapUsedMb;
        private long heapMaxMb;
        private int availableProcessors;
        private String javaVersion;
        private long recentAuditCount;
        private long recentFailedAuditCount;
        private Instant timestamp;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DatabaseStorageStats {
        private String databaseName;
        private String tenantSlug;
        private long collectionCount;
        private long totalDocuments;
        private double dataSizeKb;
        private String status;
    }
}

