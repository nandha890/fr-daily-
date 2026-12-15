package com.findingroots.frdaily.platform.service;

import com.findingroots.frdaily.audit.service.AuditService;
import com.findingroots.frdaily.auth.domain.User;
import com.findingroots.frdaily.auth.repository.UserRepository;
import com.findingroots.frdaily.platform.domain.ClientOrganization;
import com.findingroots.frdaily.platform.dto.PlatformDtos.*;
import com.findingroots.frdaily.platform.repository.ClientOrganizationRepository;
import com.findingroots.frdaily.security.domain.Role;
import com.findingroots.frdaily.security.domain.UserPrincipal;
import com.findingroots.frdaily.subscription.domain.ModuleType;
import com.findingroots.frdaily.subscription.domain.SubscriptionPlan;
import com.findingroots.frdaily.subscription.repository.SubscriptionPlanRepository;
import com.findingroots.frdaily.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class ClientOrganizationService {

    private final ClientOrganizationRepository clientOrganizationRepository;
    private final SubscriptionPlanRepository subscriptionPlanRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    public Page<ClientOrganizationResponse> listClients(Pageable pageable) {
        String current = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            return clientOrganizationRepository.findAll(pageable).map(this::toResponse);
        } finally {
            TenantContext.setTenantId(current);
        }
    }

    public List<ClientOrganizationResponse> listAllClients() {
        String current = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            return clientOrganizationRepository.findAll().stream().map(this::toResponse).toList();
        } finally {
            TenantContext.setTenantId(current);
        }
    }

    public ClientOrganizationResponse getClientById(String id) {
        String current = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            ClientOrganization client = clientOrganizationRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Client organization not found: " + id));
            return toResponse(client);
        } finally {
            TenantContext.setTenantId(current);
        }
    }

    public ClientOrganizationResponse createClient(CreateClientRequest request) {
        String current = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            String slug = TenantContext.sanitizeTenantSlug(request.getSlug());

            if (clientOrganizationRepository.existsBySlug(slug)) {
                throw new IllegalStateException("Organization slug '" + slug + "' is already in use.");
            }
            if (clientOrganizationRepository.existsByContactEmail(request.getContactEmail())) {
                throw new IllegalStateException("Contact email '" + request.getContactEmail() + "' is already registered.");
            }

            // Inherit modules from plan
            SubscriptionPlan plan = subscriptionPlanRepository.findByPlanCode(request.getPlanCode())
                    .orElseThrow(() -> new IllegalArgumentException("Unknown subscription plan code: " + request.getPlanCode()));

            Set<ModuleType> enabledModules = new HashSet<>(plan.getIncludedModules());

            ClientOrganization client = ClientOrganization.builder()
                    .name(request.getName().trim())
                    .slug(slug)
                    .contactEmail(request.getContactEmail().trim().toLowerCase())
                    .contactPhone(request.getContactPhone().trim())
                    .industry(request.getIndustry())
                    .employeeCount(request.getEmployeeCount())
                    .planCode(plan.getPlanCode())
                    .enabledModules(enabledModules)
                    .status("ACTIVE")
                    .createdAt(Instant.now())
                    .updatedAt(Instant.now())
                    .build();

            ClientOrganization saved = clientOrganizationRepository.save(client);
            log.info("Client organization registered in platform: [{}] (slug: {})", saved.getName(), saved.getSlug());

            // Provision tenant database and create default Client Super Admin user
            provisionTenantDatabase(saved, request.getInitialAdminPassword());

            recordAudit("CLIENT_ONBOARD", "CLIENT_ORGANIZATION", saved.getId(), "SUCCESS",
                    "Onboarded client: " + saved.getName() + " with plan: " + saved.getPlanCode());

            return toResponse(saved);
        } finally {
            TenantContext.setTenantId(current);
        }
    }

    public void deleteClient(String id) {
        String current = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            clientOrganizationRepository.deleteById(id);
            recordAudit("CLIENT_DELETE", "CLIENT_ORGANIZATION", id, "SUCCESS", "Deleted client organization: " + id);
        } finally {
            TenantContext.setTenantId(current);
        }
    }

    public ClientOrganizationResponse updateClientStatus(String id, String newStatus) {
        String current = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            ClientOrganization client = clientOrganizationRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Client organization not found: " + id));

            String status = newStatus.trim().toUpperCase();
            if (!status.equals("ACTIVE") && !status.equals("SUSPENDED")) {
                throw new IllegalArgumentException("Invalid status: " + newStatus);
            }

            client.setStatus(status);
            client.setUpdatedAt(Instant.now());
            ClientOrganization saved = clientOrganizationRepository.save(client);

            recordAudit("CLIENT_STATUS_CHANGE", "CLIENT_ORGANIZATION", saved.getId(), "SUCCESS",
                    "Status updated to: " + status);

            return toResponse(saved);
        } finally {
            TenantContext.setTenantId(current);
        }
    }

    public ClientOrganizationResponse assignPlan(String clientId, String planCode) {
        String current = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            ClientOrganization client = clientOrganizationRepository.findById(clientId)
                    .orElseThrow(() -> new IllegalArgumentException("Client organization not found: " + clientId));

            SubscriptionPlan plan = subscriptionPlanRepository.findByPlanCode(planCode)
                    .orElseThrow(() -> new IllegalArgumentException("Unknown subscription plan code: " + planCode));

            client.setPlanCode(plan.getPlanCode());
            client.setEnabledModules(new HashSet<>(plan.getIncludedModules()));
            client.setUpdatedAt(Instant.now());
            ClientOrganization saved = clientOrganizationRepository.save(client);

            recordAudit("ASSIGN_PLAN", "CLIENT_ORGANIZATION", saved.getId(), "SUCCESS",
                    "Assigned plan: " + planCode);

            return toResponse(saved);
        } finally {
            TenantContext.setTenantId(current);
        }
    }

    public ClientOrganizationResponse toggleModule(String clientId, ModuleType moduleType, boolean enabled) {
        String current = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            ClientOrganization client = clientOrganizationRepository.findById(clientId)
                    .orElseThrow(() -> new IllegalArgumentException("Client organization not found: " + clientId));

            Set<ModuleType> modules = client.getEnabledModules();
            if (modules == null) {
                modules = new HashSet<>();
            }

            if (enabled) {
                modules.add(moduleType);
            } else {
                modules.remove(moduleType);
            }

            client.setEnabledModules(modules);
            client.setUpdatedAt(Instant.now());
            ClientOrganization saved = clientOrganizationRepository.save(client);

            recordAudit("MODULE_TOGGLE", "CLIENT_ORGANIZATION", saved.getId(), "SUCCESS",
                    "Toggled module: " + moduleType + " to " + enabled);

            return toResponse(saved);
        } finally {
            TenantContext.setTenantId(current);
        }
    }

    private void provisionTenantDatabase(ClientOrganization client, String rawPassword) {
        try {
            TenantContext.setTenantId(client.getSlug());
            String initialPassword = (rawPassword != null && !rawPassword.isBlank()) ? rawPassword : "Client@12345";

            // Create initial Client Super Admin in the tenant database
            if (userRepository.findByEmail(client.getContactEmail()).isEmpty()) {
                User adminUser = User.builder()
                        .email(client.getContactEmail())
                        .phone(client.getContactPhone())
                        .fullName(client.getName() + " Super Admin")
                        .passwordHash(passwordEncoder.encode(initialPassword))
                        .tenantId(client.getSlug())
                        .employeeId("EMP-001")
                        .roles(new HashSet<>(Set.of(Role.CLIENT_SUPER_ADMIN)))
                        .enabled(true)
                        .createdAt(Instant.now())
                        .updatedAt(Instant.now())
                        .build();

                userRepository.save(adminUser);
                log.info("Provisioned initial Client Super Admin [{}] in isolated tenant DB: fr_tenant_{}",
                        adminUser.getEmail(), client.getSlug());
            }
        } finally {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
        }
    }

    private void recordAudit(String action, String resourceType, String resourceId, String status, String details) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String userId = "system";
        String userEmail = "system@findingroots.com";
        String userRole = "PLATFORM";

        if (auth != null && auth.getPrincipal() instanceof UserPrincipal up) {
            userId = up.getId();
            userEmail = up.getEmail();
            userRole = up.getRoles().toString();
        }

        auditService.recordAudit(TenantContext.PLATFORM_TENANT, userId, userEmail, userRole,
                action, resourceType, resourceId, "127.0.0.1", status, details);
    }

    private ClientOrganizationResponse toResponse(ClientOrganization client) {
        return ClientOrganizationResponse.builder()
                .id(client.getId())
                .name(client.getName())
                .slug(client.getSlug())
                .contactEmail(client.getContactEmail())
                .contactPhone(client.getContactPhone())
                .industry(client.getIndustry())
                .employeeCount(client.getEmployeeCount())
                .planCode(client.getPlanCode())
                .enabledModules(client.getEnabledModules())
                .status(client.getStatus())
                .createdAt(client.getCreatedAt())
                .updatedAt(client.getUpdatedAt())
                .build();
    }
}

