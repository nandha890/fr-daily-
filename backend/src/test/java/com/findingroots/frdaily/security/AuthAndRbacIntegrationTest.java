package com.findingroots.frdaily.security;

import com.findingroots.frdaily.auth.dto.AuthDtos.*;
import com.findingroots.frdaily.auth.service.AuthService;
import com.findingroots.frdaily.auth.service.SmsService;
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
            // 1. Platform Super Admin & Internal Finding Roots Hierarchy
            AuthResponse platformAdmin = authService.loginWithPassword("nandha.naiduuu@gmail.com", "nandha@890");
            assertNotNull(platformAdmin.getAccessToken());
            assertTrue(platformAdmin.getUser().getRoles().contains(Role.FR_SUPER_ADMIN));

            AuthResponse frManager = authService.loginWithPassword("fr.manager@findingroots.com", "nandha@890");
            assertTrue(frManager.getUser().getRoles().contains(Role.FR_MANAGER));

            AuthResponse frHr = authService.loginWithPassword("fr.hr@findingroots.com", "nandha@890");
            assertTrue(frHr.getUser().getRoles().contains(Role.FR_HR));

            AuthResponse frRm = authService.loginWithPassword("fr.rm@findingroots.com", "nandha@890");
            assertTrue(frRm.getUser().getRoles().contains(Role.FR_REPORTING_MANAGER));

            AuthResponse frEmp = authService.loginWithPassword("ram@gmail.com", "nandha@890");
            assertTrue(frEmp.getUser().getRoles().contains(Role.FR_EMPLOYEE));

            AuthResponse frOpsAdmin = authService.loginWithPassword("fr.admin@findingroots.com", "nandha@890");
            assertTrue(frOpsAdmin.getUser().getRoles().contains(Role.FR_ADMIN));

            AuthResponse frTech = authService.loginWithPassword("fr.tech@findingroots.com", "nandha@890");
            assertTrue(frTech.getUser().getRoles().contains(Role.FR_TECH_LOGIN));

            // 2. Client Super Admin, Manager, Reporting Manager & Employee
            TenantContext.setTenantId("nandha-org");
            AuthResponse clientAdmin = authService.loginWithPassword("nandha.mancha@gmail.com", "nandha@890");
            assertNotNull(clientAdmin.getAccessToken());
            assertTrue(clientAdmin.getUser().getRoles().contains(Role.CLIENT_SUPER_ADMIN));

            AuthResponse manager = authService.loginWithPassword("manager@nandhalogistics.com", "nandha@890");
            assertTrue(manager.getUser().getRoles().contains(Role.CLIENT_RM2));

            AuthResponse rm1 = authService.loginWithPassword("reporting.manager@nandhalogistics.com", "nandha@890");
            assertTrue(rm1.getUser().getRoles().contains(Role.CLIENT_RM1));

            AuthResponse employee = authService.loginWithPassword("mancha.nandha@gmail.com", "nandha@890");
            assertTrue(employee.getUser().getRoles().contains(Role.CLIENT_EMPLOYEE));

            // 3. Invalid password fails
            assertThrows(BadCredentialsException.class, () ->
                    authService.loginWithPassword("nandha.mancha@gmail.com", "WrongPassword"));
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

        // 1. Check Platform Governance Access & FR Internal Isolation
        UserPrincipal frEmpPrincipal = UserPrincipal.builder()
                .id("u4")
                .email("ram@gmail.com")
                .tenantId(TenantContext.PLATFORM_TENANT)
                .employeeId("FR-002")
                .roles(Set.of(Role.FR_EMPLOYEE))
                .build();
        Authentication frEmpAuth = new UsernamePasswordAuthenticationToken(frEmpPrincipal, null, frEmpPrincipal.getAuthorities());

        assertTrue(permissionService.isPlatformAccess(frAdminAuth), "FR Super Admin must have platform access");
        assertFalse(permissionService.isPlatformAccess(frEmpAuth), "FR Employee must NOT access platform governance APIs");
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
        // nandha-org is on FR_DAILY_PREMIUM -> All core & premium modules enabled
        assertTrue(subscriptionService.isModuleEnabledForTenant("nandha-org", ModuleType.ATTENDANCE_LEAVE));
        assertTrue(subscriptionService.isModuleEnabledForTenant("nandha-org", ModuleType.TASK_MANAGEMENT));
        assertTrue(subscriptionService.isModuleEnabledForTenant("nandha-org", ModuleType.PERFORMANCE));
        assertTrue(subscriptionService.isModuleEnabledForTenant("nandha-org", ModuleType.TRAIN_ACCELERATE));
        assertTrue(subscriptionService.isModuleEnabledForTenant("nandha-org", ModuleType.PROGRESS));
        assertTrue(subscriptionService.isModuleEnabledForTenant("nandha-org", ModuleType.EXIT_ALUMNI));
    }
}

