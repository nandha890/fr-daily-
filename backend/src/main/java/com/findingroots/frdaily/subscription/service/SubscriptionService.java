package com.findingroots.frdaily.subscription.service;

import com.findingroots.frdaily.platform.domain.ClientOrganization;
import com.findingroots.frdaily.platform.repository.ClientOrganizationRepository;
import com.findingroots.frdaily.subscription.domain.ModuleType;
import com.findingroots.frdaily.subscription.domain.SubscriptionPlan;
import com.findingroots.frdaily.subscription.repository.SubscriptionPlanRepository;
import com.findingroots.frdaily.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.Optional;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class SubscriptionService {

    private final ClientOrganizationRepository clientOrganizationRepository;
    private final SubscriptionPlanRepository subscriptionPlanRepository;

    public boolean isModuleEnabledForTenant(String tenantId, ModuleType moduleType) {
        if (tenantId == null || TenantContext.PLATFORM_TENANT.equalsIgnoreCase(tenantId)) {
            return true; // Platform users have access to all system modules
        }

        Set<ModuleType> activeModules = getActiveModulesForTenant(tenantId);
        return activeModules.contains(moduleType);
    }

    public Set<ModuleType> getActiveModulesForTenant(String tenantId) {
        String current = TenantContext.getTenantId();
        try {
            // Client organization catalog always lives in PLATFORM database
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            Optional<ClientOrganization> clientOpt = clientOrganizationRepository.findBySlug(tenantId);
            if (clientOpt.isEmpty() && tenantId != null && tenantId.contains("_")) {
                clientOpt = clientOrganizationRepository.findBySlug(tenantId.replace('_', '-'));
            }
            if (clientOpt.isEmpty() && tenantId != null && tenantId.contains("-")) {
                clientOpt = clientOrganizationRepository.findBySlug(tenantId.replace('-', '_'));
            }
            if (clientOpt.isEmpty()) {
                log.warn("No client organization found for slug [{}]. Denying module access.", tenantId);
                return Collections.emptySet();
            }

            ClientOrganization client = clientOpt.get();
            if (client.getEnabledModules() != null && !client.getEnabledModules().isEmpty()) {
                return client.getEnabledModules();
            }

            // Fallback to plan included modules
            if (client.getPlanCode() != null) {
                Optional<SubscriptionPlan> planOpt = subscriptionPlanRepository.findByPlanCode(client.getPlanCode());
                if (planOpt.isPresent()) {
                    return planOpt.get().getIncludedModules();
                }
            }

            return Collections.emptySet();
        } finally {
            TenantContext.setTenantId(current);
        }
    }
}

