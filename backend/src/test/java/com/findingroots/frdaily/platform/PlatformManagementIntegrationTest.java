package com.findingroots.frdaily.platform;

import com.findingroots.frdaily.auth.domain.User;
import com.findingroots.frdaily.auth.repository.UserRepository;
import com.findingroots.frdaily.platform.dto.PlatformDtos.*;
import com.findingroots.frdaily.platform.service.ClientOrganizationService;
import com.findingroots.frdaily.security.domain.Role;
import com.findingroots.frdaily.subscription.domain.ModuleType;
import com.findingroots.frdaily.subscription.service.SubscriptionService;
import com.findingroots.frdaily.tenant.TenantContext;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
public class PlatformManagementIntegrationTest {

    @Autowired
    private ClientOrganizationService clientOrganizationService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SubscriptionService subscriptionService;

    @Test
    @DisplayName("Verify Client Onboarding, Dynamic Tenant DB Provisioning, and Module Gating")
    void testClientOnboardingAndTenantProvisioning() {
        CreateClientRequest request = new CreateClientRequest(
                "Stark Industries",
                "stark",
                "tony@stark.com",
                "+919876543999",
                "Aerospace & Defense",
                250,
                "FR_DAILY_CORE",
                "Jarvis@12345"
        );

        // 1. Onboard client
        ClientOrganizationResponse response = clientOrganizationService.createClient(request);
        assertNotNull(response.getId());
        assertEquals("stark", response.getSlug());
        assertEquals("ACTIVE", response.getStatus());

        // 2. Verify Client Super Admin was provisioned inside the tenant database
        try {
            TenantContext.setTenantId("stark");
            Optional<User> adminOpt = userRepository.findByEmail("tony@stark.com");
            assertTrue(adminOpt.isPresent(), "Client Super Admin must be created in fr_tenant_stark");
            User admin = adminOpt.get();
            assertEquals("stark", admin.getTenantId());
            assertTrue(admin.getRoles().contains(Role.CLIENT_SUPER_ADMIN));
        } finally {
            TenantContext.clear();
        }

        // 3. Verify Module inheritance from Core Plan
        assertTrue(subscriptionService.isModuleEnabledForTenant("stark", ModuleType.TASK_MANAGEMENT));
        assertFalse(subscriptionService.isModuleEnabledForTenant("stark", ModuleType.TRAIN_ACCELERATE));

        // 4. Toggle Module: Enable TRAIN_ACCELERATE for stark
        clientOrganizationService.toggleModule(response.getId(), ModuleType.TRAIN_ACCELERATE, true);
        assertTrue(subscriptionService.isModuleEnabledForTenant("stark", ModuleType.TRAIN_ACCELERATE),
                "Module toggle should enable TRAIN_ACCELERATE for stark");

        // 5. Suspend client
        ClientOrganizationResponse suspended = clientOrganizationService.updateClientStatus(response.getId(), "SUSPENDED");
        assertEquals("SUSPENDED", suspended.getStatus());
    }
}

