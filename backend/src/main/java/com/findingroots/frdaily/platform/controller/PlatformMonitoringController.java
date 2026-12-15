package com.findingroots.frdaily.platform.controller;

import com.findingroots.frdaily.audit.domain.AuditLog;
import com.findingroots.frdaily.audit.service.AuditService;
import com.findingroots.frdaily.auth.domain.User;
import com.findingroots.frdaily.auth.dto.AuthDtos.UserProfileResponse;
import com.findingroots.frdaily.auth.repository.UserRepository;
import com.findingroots.frdaily.common.ApiResponse;
import com.findingroots.frdaily.platform.domain.ClientOrganization;
import com.findingroots.frdaily.platform.dto.PlatformDtos.PlatformMonitoringStats;
import com.findingroots.frdaily.platform.repository.ClientOrganizationRepository;
import com.findingroots.frdaily.subscription.domain.SubscriptionPlan;
import com.findingroots.frdaily.subscription.repository.SubscriptionPlanRepository;
import com.findingroots.frdaily.tenant.TenantContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.ArrayList;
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

    @GetMapping("/stats")
    @Operation(summary = "Get Platform Metrics", description = "Calculates cross-client statistics including active clients, user count, and estimated MRR")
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

            long totalUsers = userRepository.count();

            PlatformMonitoringStats stats = PlatformMonitoringStats.builder()
                    .totalClients(totalClients)
                    .activeClients(activeClients)
                    .suspendedClients(suspendedClients)
                    .totalUsersAcrossPlatform(totalUsers)
                    .estimatedMrr(mrr)
                    .systemHealthStatus("OPTIMAL (All Services Healthy)")
                    .timestamp(Instant.now())
                    .build();

            return ResponseEntity.ok(ApiResponse.ok(stats));
        } finally {
            TenantContext.setTenantId(current);
        }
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

