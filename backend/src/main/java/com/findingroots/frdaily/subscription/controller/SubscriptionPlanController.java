package com.findingroots.frdaily.subscription.controller;

import com.findingroots.frdaily.common.ApiResponse;
import com.findingroots.frdaily.subscription.domain.ModuleType;
import com.findingroots.frdaily.subscription.domain.SubscriptionPlan;
import com.findingroots.frdaily.subscription.repository.SubscriptionPlanRepository;
import com.findingroots.frdaily.subscription.service.SubscriptionService;
import com.findingroots.frdaily.tenant.TenantContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Set;

@RestController
@RequiredArgsConstructor
@Tag(name = "Subscription & Module Management", description = "Endpoints for managing subscription plans and querying active module permissions per tenant")
public class SubscriptionPlanController {

    private final SubscriptionPlanRepository subscriptionPlanRepository;
    private final SubscriptionService subscriptionService;

    @GetMapping("/api/v1/platform/subscriptions/plans")
    @PreAuthorize("@perm.isPlatformAccess(authentication)")
    @Operation(summary = "List Subscription Plans", description = "Retrieves all available subscription plan tiers and their bundled modules")
    public ResponseEntity<ApiResponse<List<SubscriptionPlan>>> listPlans() {
        String current = TenantContext.getTenantId();
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            return ResponseEntity.ok(ApiResponse.ok(subscriptionPlanRepository.findAll()));
        } finally {
            TenantContext.setTenantId(current);
        }
    }

    @GetMapping("/api/v1/tenant/subscription/active-modules")
    @Operation(summary = "Get Active Modules for Current Tenant", description = "Returns the set of active modules permitted for the calling client organization to dynamically render UI navigation")
    public ResponseEntity<ApiResponse<Set<ModuleType>>> getActiveModules() {
        String tenantId = TenantContext.getTenantId();
        Set<ModuleType> modules = subscriptionService.getActiveModulesForTenant(tenantId);
        return ResponseEntity.ok(ApiResponse.ok(modules));
    }
}

