package com.findingroots.frdaily.platform.controller;

import com.findingroots.frdaily.audit.domain.AuditLog;
import com.findingroots.frdaily.audit.service.AuditService;
import com.findingroots.frdaily.auth.domain.User;
import com.findingroots.frdaily.auth.dto.AuthDtos.UserProfileResponse;
import com.findingroots.frdaily.auth.repository.UserRepository;
import com.findingroots.frdaily.common.ApiResponse;
import com.findingroots.frdaily.config.MultiTenantMongoDatabaseFactory;
import com.findingroots.frdaily.platform.domain.ClientOrganization;
import com.findingroots.frdaily.platform.dto.PlatformDtos.PlatformMonitoringStats;
import com.findingroots.frdaily.platform.repository.ClientOrganizationRepository;
import com.findingroots.frdaily.subscription.domain.SubscriptionPlan;
import com.findingroots.frdaily.subscription.repository.SubscriptionPlanRepository;
import com.findingroots.frdaily.tenant.TenantContext;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoDatabase;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.bson.Document;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.lang.management.ManagementFactory;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/platform/monitoring")
@RequiredArgsConstructor
@PreAuthorize("@perm.isPlatformAccess(authentication)")
@Tag(name = "Platform Telemetry & Monitoring", description = "Endpoints for platform metrics, client telemetry, and audit trail viewing")
public class PlatformMonitoringController {

    private final ClientOrganizationRepository clientOrganizationRepository;
    private final SubscriptionPlanRepository subscriptionPlanRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final MongoClient mongoClient;
    private final MultiTenantMongoDatabaseFactory databaseFactory;

    @GetMapping("/stats")
    @Operation(summary = "Get Platform Metrics", description = "Calculates real-time cross-client statistics, JVM telemetry, and MongoDB health")
    public ResponseEntity<ApiResponse<PlatformMonitoringStats>> getMonitoringStats() {
        String current = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            List<ClientOrganization> clients = clientOrganizationRepository.findAll();
            long totalClients = clients.size();
            long activeClients = clients.stream().filter(c -> "ACTIVE".equalsIgnoreCase(c.getStatus())).count();
            long suspendedClients = totalClients - activeClients;

            Map<String, Double> planPrices = subscriptionPlanRepository.findAll().stream()
                    .collect(Collectors.toMap(SubscriptionPlan::getPlanCode, SubscriptionPlan::getPriceMonthly, (a, b) -> a));

            double mrr = clients.stream()
                    .filter(c -> "ACTIVE".equalsIgnoreCase(c.getStatus()))
                    .mapToDouble(c -> planPrices.getOrDefault(c.getPlanCode(), 0.0))
                    .sum();

            // Measure live MongoDB ping latency
            long pingStart = System.nanoTime();
            boolean mongoConnected = false;
            try {
                mongoClient.getDatabase(databaseFactory.getPlatformDatabaseName())
                        .runCommand(new Document("ping", 1));
                mongoConnected = true;
            } catch (Exception ignored) {
                mongoConnected = false;
            }
            long dbLatencyMs = Math.max(1L, Math.round((System.nanoTime() - pingStart) / 1_000_000.0));

            // Count exact users across Platform DB and all Tenant DBs (deduplicated by email)
            Set<String> platformEmails = new HashSet<>();
            Set<String> clientEmails = new HashSet<>();

            for (User u : userRepository.findAll()) {
                if (u.getEmail() != null && !u.getEmail().isBlank()) {
                    boolean isFrStaff = u.getRoles() != null
                            && u.getRoles().stream().anyMatch(r -> r.isPlatformRole());
                    if (isFrStaff || TenantContext.PLATFORM_TENANT.equals(u.getTenantId())) {
                        platformEmails.add(u.getEmail().toLowerCase());
                    } else {
                        clientEmails.add(u.getEmail().toLowerCase());
                    }
                }
            }

            long totalDocs = countDbDocuments(mongoClient.getDatabase(databaseFactory.getPlatformDatabaseName()));
            long activeTenantDbCount = 1; // platform DB

            for (ClientOrganization client : clients) {
                if (client.getSlug() != null && !client.getSlug().isBlank()) {
                    try {
                        TenantContext.setTenantId(client.getSlug());
                        for (User u : userRepository.findAll()) {
                            if (u.getEmail() != null && !u.getEmail().isBlank()) {
                                clientEmails.add(u.getEmail().toLowerCase());
                            }
                        }
                        String tenantDbName = databaseFactory.resolveDatabaseName(client.getSlug());
                        totalDocs += countDbDocuments(mongoClient.getDatabase(tenantDbName));
                        activeTenantDbCount++;
                    } catch (Exception ignored) {
                        // Ignore uninitialized tenant DB errors
                    }
                }
            }
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);

            Runtime rt = Runtime.getRuntime();
            long heapUsedMb = (rt.totalMemory() - rt.freeMemory()) / (1024 * 1024);
            long heapMaxMb = Math.max(1L, rt.maxMemory() / (1024 * 1024));
            long uptimeSeconds = ManagementFactory.getRuntimeMXBean().getUptime() / 1000L;
            int processors = rt.availableProcessors();
            String javaVer = System.getProperty("java.version", "21");

            List<AuditLog> recentAudits = auditService.getRecentLogs();
            long recentFailedAudits = recentAudits.stream()
                    .filter(a -> a.getStatus() != null && !"SUCCESS".equalsIgnoreCase(a.getStatus()))
                    .count();

            double memPct = (double) heapUsedMb / heapMaxMb;
            String healthStatus;
            if (!mongoConnected) {
                healthStatus = "CRITICAL (Database Unreachable)";
            } else if (memPct >= 0.90) {
                healthStatus = "WARNING (High Memory Usage)";
            } else {
                healthStatus = "HEALTHY (Live Checks Passed)";
            }

            long platformStaffCount = platformEmails.size();
            long clientUsersCount = clientEmails.size();
            Set<String> allUniqueEmails = new HashSet<>(platformEmails);
            allUniqueEmails.addAll(clientEmails);

            PlatformMonitoringStats stats = PlatformMonitoringStats.builder()
                    .totalClients(totalClients)
                    .activeClients(activeClients)
                    .suspendedClients(suspendedClients)
                    .totalUsersAcrossPlatform(allUniqueEmails.size())
                    .platformStaffCount(platformStaffCount)
                    .clientUsersCount(clientUsersCount)
                    .estimatedMrr(mrr)
                    .systemHealthStatus(healthStatus)
                    .mongoConnected(mongoConnected)
                    .databaseLatencyMs(dbLatencyMs)
                    .activeTenantDatabases(activeTenantDbCount)
                    .totalMongoDocuments(totalDocs)
                    .uptimeSeconds(uptimeSeconds)
                    .heapUsedMb(heapUsedMb)
                    .heapMaxMb(heapMaxMb)
                    .availableProcessors(processors)
                    .javaVersion(javaVer)
                    .recentAuditCount(recentAudits.size())
                    .recentFailedAuditCount(recentFailedAudits)
                    .timestamp(Instant.now())
                    .build();

            return ResponseEntity.ok(ApiResponse.ok(stats));
        } finally {
            TenantContext.setTenantId(current);
        }
    }

    private long countDbDocuments(MongoDatabase db) {
        long count = 0;
        for (String colName : db.listCollectionNames()) {
            try {
                count += db.getCollection(colName).estimatedDocumentCount();
            } catch (Exception ignored) {
                // ignore collection read issue
            }
        }
        return count;
    }

    @GetMapping("/users")
    @Operation(summary = "Get Platform and Client Users", description = "Retrieves all users across platform and client databases for RBAC monitoring")
    public ResponseEntity<ApiResponse<List<UserProfileResponse>>> getAllUsers() {
        String current = TenantContext.getTenantId();
        Map<String, UserProfileResponse> userMap = new java.util.LinkedHashMap<>();
        try {
            // 1. Platform users
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            userRepository.findAll().forEach(u -> {
                if (u.getEmail() != null) {
                    userMap.put(u.getEmail().toLowerCase(), mapToProfile(u));
                }
            });

            // 2. Client users
            List<ClientOrganization> clients = clientOrganizationRepository.findAll();
            for (ClientOrganization client : clients) {
                if (client.getSlug() != null) {
                    try {
                        TenantContext.setTenantId(client.getSlug());
                        userRepository.findAll().forEach(u -> {
                            if (u.getEmail() != null) {
                                userMap.putIfAbsent(u.getEmail().toLowerCase(), mapToProfile(u));
                            }
                        });
                    } catch (Exception ex) {
                        // ignore tenant read error if database uninitialized
                    }
                }
            }
            return ResponseEntity.ok(ApiResponse.ok(new ArrayList<>(userMap.values())));
        } finally {
            TenantContext.setTenantId(current);
        }
    }

    private UserProfileResponse mapToProfile(User u) {
        return UserProfileResponse.builder()
                .id(u.getId())
                .email(u.getEmail())
                .phone(u.getPhone())
                .fullName(u.getFullName())
                .tenantId(u.getTenantId())
                .employeeId(u.getEmployeeId())
                .roles(u.getRoles() != null ? u.getRoles() : Set.of())
                .build();
    }

    @GetMapping("/audit-logs")
    @Operation(summary = "Get Platform Audit Logs", description = "Retrieves recent security and administrative actions across the platform")
    public ResponseEntity<ApiResponse<List<AuditLog>>> getAuditLogs() {
        List<AuditLog> logs = auditService.getRecentLogs();
        return ResponseEntity.ok(ApiResponse.ok(logs));
    }
}

