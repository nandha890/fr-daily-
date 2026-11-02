package com.findingroots.frdaily.security;

import com.findingroots.frdaily.auth.dto.AuthDtos.*;
import com.findingroots.frdaily.auth.service.AuthService;
import com.findingroots.frdaily.auth.service.SmsService;
import com.findingroots.frdaily.security.domain.Permission;
import com.findingroots.frdaily.security.domain.Role;
import com.findingroots.frdaily.security.domain.UserPrincipal;
import com.findingroots.frdaily.security.evaluator.PermissionService;
import com.findingroots.frdaily.subscription.domain.ModuleType;
import com.findingroots.frdaily.subscription.service.SubscriptionService;
import com.findingroots.frdaily.tenant.TenantContext;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.test.context.ActiveProfiles;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
public class AuthAndRbacIntegrationTest {

    @Autowired
    private AuthService authService;

    @Autowired
    private SmsService smsService;

    @Autowired
    private PermissionService permissionService;

    @Autowired
    private SubscriptionService subscriptionService;

    @Test
    @DisplayName("Verify Phone OTP Full Lifecycle: Send -> Receive -> Verify -> Login")
    void testPhoneOtpLifecycle() {
        String testPhone = "+919876500001";
        
        // 1. Send OTP
        authService.sendOtp(testPhone);
        String sentOtp = smsService.getLastSentOtp(testPhone);
        assertNotNull(sentOtp, "Mock SMS service should have captured the OTP");
        assertEquals(6, sentOtp.length(), "OTP should be 6 digits");

        // 2. Verify with wrong OTP -> should fail
        assertThrows(IllegalArgumentException.class, () -> 
            authService.verifyOtpAndLogin(testPhone, "000000"));

        // 3. Verify with correct OTP -> should succeed and issue tokens
        AuthResponse response = authService.verifyOtpAndLogin(testPhone, sentOtp);
        assertNotNull(response.getAccessToken());
        assertNotNull(response.getRefreshToken());
        assertEquals("Bearer", response.getTokenType());
        assertEquals(testPhone, response.getUser().getPhone());
    }

    @Test
    @DisplayName("Verify Password Login for Platform and Client Roles")
    void testPasswordLogin() {
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            // 1. Platform Super Admin
            AuthResponse platformAdmin = authService.loginWithPassword("fr.superadmin@findingroots.com", "Admin@12345");
            assertNotNull(platformAdmin.getAccessToken());
            assertTrue(platformAdmin.getUser().getRoles().contains(Role.FR_SUPER_ADMIN));

            // 2. Client Acme Super Admin
            TenantContext.setTenantId("acme");
            AuthResponse clientAdmin = authService.loginWithPassword("admin@acmecorp.com", "Client@12345");
            assertNotNull(clientAdmin.getAccessToken());
            assertTrue(clientAdmin.getUser().getRoles().contains(Role.CLIENT_SUPER_ADMIN));

            // 3. Invalid password fails
            assertThrows(BadCredentialsException.class, () ->
                    authService.loginWithPassword("admin@acmecorp.com", "WrongPassword"));
        } finally {
            TenantContext.clear();
        }
    }

    @Test
    @DisplayName("Verify RBAC Permission Matrix & Strict Platform/Client Separation")
    void testRbacPermissionEvaluator() {
        // Platform Super Admin
        UserPrincipal frSuperAdmin = UserPrincipal.builder()
                .id("u1")
                .email("fr.superadmin@findingroots.com")
                .tenantId(TenantContext.PLATFORM_TENANT)
                .roles(Set.of(Role.FR_SUPER_ADMIN))
                .build();
        Authentication frAdminAuth = new UsernamePasswordAuthenticationToken(frSuperAdmin, null, frSuperAdmin.getAuthorities());

        // Client Super Admin
        UserPrincipal clientSuperAdmin = UserPrincipal.builder()
                .id("u2")
                .email("admin@acmecorp.com")
                .tenantId("acme")
                .roles(Set.of(Role.CLIENT_SUPER_ADMIN))
                .build();
        Authentication clientAdminAuth = new UsernamePasswordAuthenticationToken(clientSuperAdmin, null, clientSuperAdmin.getAuthorities());

        // Client Employee
        UserPrincipal clientEmployee = UserPrincipal.builder()
                .id("u3")
                .email("employee@acmecorp.com")
                .tenantId("acme")
                .employeeId("EMP-006")
                .roles(Set.of(Role.CLIENT_EMPLOYEE))
                .build();
        Authentication employeeAuth = new UsernamePasswordAuthenticationToken(clientEmployee, null, clientEmployee.getAuthorities());

        // 1. Check Platform Access
        assertTrue(permissionService.isPlatformAccess(frAdminAuth), "FR Super Admin must have platform access");
        assertFalse(permissionService.isPlatformAccess(clientAdminAuth), "Client Super Admin must NOT have platform access");
        assertFalse(permissionService.isPlatformAccess(employeeAuth), "Employee must NOT have platform access");

        // 2. Check Permissions for Client Super Admin
        assertTrue(permissionService.can(clientAdminAuth, "EMPLOYEE_MANAGEMENT", "EDIT"));
        assertTrue(permissionService.can(clientAdminAuth, "EMPLOYEE_MANAGEMENT", "DELETE"));
        assertTrue(permissionService.can(clientAdminAuth, "EMPLOYEE_MANAGEMENT", "BACKUP"));

        // 3. Check Employee Restrictions (Own data only)
        // Accessing own record EMP-006 -> Allowed
        assertTrue(permissionService.isSelfOrCan(employeeAuth, "EMP-006", "EMPLOYEE_MANAGEMENT", "VIEW"));
        // Accessing someone else's record EMP-001 -> BLOCKED
        assertFalse(permissionService.isSelfOrCan(employeeAuth, "EMP-001", "EMPLOYEE_MANAGEMENT", "VIEW"));
    }

    @Test
    @DisplayName("Verify Subscription Module Gating across Plans")
    void testSubscriptionModuleGating() {
        // Acme is on FR_DAILY_CORE
        // Included: PEOPLE, ATTENDANCE_LEAVE, TASK_MANAGEMENT, PERFORMANCE, PAYROLL, HIRING
        assertTrue(subscriptionService.isModuleEnabledForTenant("acme", ModuleType.ATTENDANCE_LEAVE));
        assertTrue(subscriptionService.isModuleEnabledForTenant("acme", ModuleType.TASK_MANAGEMENT));
        assertTrue(subscriptionService.isModuleEnabledForTenant("acme", ModuleType.PERFORMANCE));
        
        // Not included in Core (Premium only):
        assertFalse(subscriptionService.isModuleEnabledForTenant("acme", ModuleType.TRAIN_ACCELERATE),
                "TRAIN_ACCELERATE should not be enabled for Core plan client");
        assertFalse(subscriptionService.isModuleEnabledForTenant("acme", ModuleType.EXIT_ALUMNI),
                "EXIT_ALUMNI should not be enabled for Core plan client");

        // Globex is on FR_DAILY_PREMIUM -> All modules enabled
        assertTrue(subscriptionService.isModuleEnabledForTenant("globex", ModuleType.TRAIN_ACCELERATE));
        assertTrue(subscriptionService.isModuleEnabledForTenant("globex", ModuleType.PROGRESS));
        assertTrue(subscriptionService.isModuleEnabledForTenant("globex", ModuleType.EXIT_ALUMNI));
    }
}

