package com.findingroots.frdaily.platform.data;

import com.findingroots.frdaily.auth.domain.User;
import com.findingroots.frdaily.auth.repository.UserRepository;
import com.findingroots.frdaily.platform.domain.ClientOrganization;
import com.findingroots.frdaily.platform.repository.ClientOrganizationRepository;
import com.findingroots.frdaily.security.domain.Role;
import com.findingroots.frdaily.subscription.domain.ModuleType;
import com.findingroots.frdaily.subscription.domain.SubscriptionPlan;
import com.findingroots.frdaily.subscription.repository.SubscriptionPlanRepository;
import com.findingroots.frdaily.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

@Slf4j
@Component
@RequiredArgsConstructor
public class PlatformDataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final SubscriptionPlanRepository subscriptionPlanRepository;
    private final ClientOrganizationRepository clientOrganizationRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        log.info("Checking FR DAILY platform seed data initialization...");
        try {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            seedSubscriptionPlans();
            seedFindingRootsPlatformUsers();
            seedClientOrganizations();
        } finally {
            TenantContext.clear();
        }
        log.info("FR DAILY platform seed data verified.");
    }

    private void seedSubscriptionPlans() {
        if (subscriptionPlanRepository.count() == 0) {
            log.info("Seeding default subscription plans: Essential, Core, Premium");

            SubscriptionPlan essential = SubscriptionPlan.builder()
                    .planCode("FR_DAILY_ESSENTIAL")
                    .name("FR DAILY Essential")
                    .description("Core workforce fundamentals: Employee Directory, Attendance, and Leave Management")
                    .priceMonthly(49.0)
                    .priceYearly(490.0)
                    .maxEmployees(50)
                    .includedModules(Set.of(
                            ModuleType.WELCOME,
                            ModuleType.PEOPLE,
                            ModuleType.ATTENDANCE_LEAVE
                    ))
                    .active(true)
                    .createdAt(Instant.now())
                    .build();

            SubscriptionPlan core = SubscriptionPlan.builder()
                    .planCode("FR_DAILY_CORE")
                    .name("FR DAILY Core")
                    .description("Full HR Operations: Essential + Tasks, Performance OKRs, Payroll Basics, and Hiring")
                    .priceMonthly(149.0)
                    .priceYearly(1490.0)
                    .maxEmployees(250)
                    .includedModules(Set.of(
                            ModuleType.WELCOME,
                            ModuleType.PEOPLE,
                            ModuleType.ATTENDANCE_LEAVE,
                            ModuleType.TASK_MANAGEMENT,
                            ModuleType.PERFORMANCE,
                            ModuleType.PAYROLL,
                            ModuleType.HIRING,
                            ModuleType.ONBOARDING
                    ))
                    .active(true)
                    .createdAt(Instant.now())
                    .build();

            SubscriptionPlan premium = SubscriptionPlan.builder()
                    .planCode("FR_DAILY_PREMIUM")
                    .name("FR DAILY Premium")
                    .description("Complete Enterprise Suite: Core + Train & Accelerate, Progress, and Exit & Alumni Network")
                    .priceMonthly(299.0)
                    .priceYearly(2990.0)
                    .maxEmployees(1000)
                    .includedModules(Set.of(
                            ModuleType.WELCOME,
                            ModuleType.PEOPLE,
                            ModuleType.ATTENDANCE_LEAVE,
                            ModuleType.TASK_MANAGEMENT,
                            ModuleType.PERFORMANCE,
                            ModuleType.PAYROLL,
                            ModuleType.HIRING,
                            ModuleType.ONBOARDING,
                            ModuleType.TRAIN_ACCELERATE,
                            ModuleType.PROGRESS,
                            ModuleType.EXIT_ALUMNI
                    ))
                    .active(true)
                    .createdAt(Instant.now())
                    .build();

            subscriptionPlanRepository.save(essential);
            subscriptionPlanRepository.save(core);
            subscriptionPlanRepository.save(premium);
            log.info("Seeded 3 Subscription Plans successfully.");
        }
    }

    private void seedFindingRootsPlatformUsers() {
        seedUserIfMissing("fr.superadmin@findingroots.com", "+919000000001", "Admin@12345",
                "Finding Roots Super Admin", TenantContext.PLATFORM_TENANT, null, Set.of(Role.FR_SUPER_ADMIN));

        seedUserIfMissing("fr.tech@findingroots.com", "+919000000002", "Tech@12345",
                "Finding Roots Tech Support", TenantContext.PLATFORM_TENANT, null, Set.of(Role.FR_TECH_LOGIN));

        seedUserIfMissing("fr.admin@findingroots.com", "+919000000003", "Admin@12345",
                "Finding Roots Operations Admin", TenantContext.PLATFORM_TENANT, null, Set.of(Role.FR_ADMIN));

        seedUserIfMissing("fr.hr@findingroots.com", "+919000000004", "Hr@12345",
                "Finding Roots Platform HR", TenantContext.PLATFORM_TENANT, null, Set.of(Role.FR_HR));
    }

    private void seedClientOrganizations() {
        // 1. Acme Corp (Core Plan)
        if (clientOrganizationRepository.findBySlug("acme").isEmpty()) {
            ClientOrganization acme = ClientOrganization.builder()
                    .name("Acme Corporation")
                    .slug("acme")
                    .contactEmail("admin@acmecorp.com")
                    .contactPhone("+919876543210")
                    .industry("Technology & SaaS")
                    .employeeCount(45)
                    .planCode("FR_DAILY_CORE")
                    .enabledModules(new HashSet<>(Set.of(
                            ModuleType.WELCOME,
                            ModuleType.PEOPLE,
                            ModuleType.ATTENDANCE_LEAVE,
                            ModuleType.TASK_MANAGEMENT,
                            ModuleType.PERFORMANCE,
                            ModuleType.PAYROLL,
                            ModuleType.HIRING,
                            ModuleType.ONBOARDING
                    )))
                    .status("ACTIVE")
                    .createdAt(Instant.now())
                    .build();
            clientOrganizationRepository.save(acme);
            log.info("Provisioned Acme Corporation (Tenant: acme, Plan: FR_DAILY_CORE)");

            // Seed users directly into fr_tenant_acme
            try {
                TenantContext.setTenantId("acme");
                seedUserIfMissing("admin@acmecorp.com", "+919876543210", "Client@12345",
                        "Acme Super Admin", "acme", "EMP-001", Set.of(Role.CLIENT_SUPER_ADMIN));
                seedUserIfMissing("tech@acmecorp.com", "+919876543212", "Client@12345",
                        "Acme IT Lead", "acme", "EMP-002", Set.of(Role.CLIENT_TECH_LOGIN));
                seedUserIfMissing("clientadmin@acmecorp.com", "+919876543217", "Client@12345",
                        "Acme Operations Admin", "acme", "EMP-007", Set.of(Role.CLIENT_ADMIN));
                seedUserIfMissing("hr@acmecorp.com", "+919876543213", "Client@12345",
                        "Acme HR Manager", "acme", "EMP-003", Set.of(Role.CLIENT_HR));
                seedUserIfMissing("manager1@acmecorp.com", "+919876543214", "Client@12345",
                        "Acme Tech Lead (RM1)", "acme", "EMP-004", Set.of(Role.CLIENT_RM1));
                seedUserIfMissing("manager2@acmecorp.com", "+919876543215", "Client@12345",
                        "Acme VP Eng (RM2)", "acme", "EMP-005", Set.of(Role.CLIENT_RM2));
                seedUserIfMissing("employee@acmecorp.com", "+919876543216", "Employee@12345",
                        "Alex Rivera", "acme", "EMP-006", Set.of(Role.CLIENT_EMPLOYEE));
            } finally {
                TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            }
        }

        // 2. Globex International (Premium Plan)
        if (clientOrganizationRepository.findBySlug("globex").isEmpty()) {
            ClientOrganization globex = ClientOrganization.builder()
                    .name("Globex International")
                    .slug("globex")
                    .contactEmail("admin@globex.com")
                    .contactPhone("+919876543220")
                    .industry("Financial Services")
                    .employeeCount(180)
                    .planCode("FR_DAILY_PREMIUM")
                    .enabledModules(new HashSet<>(Set.of(
                            ModuleType.WELCOME,
                            ModuleType.PEOPLE,
                            ModuleType.ATTENDANCE_LEAVE,
                            ModuleType.TASK_MANAGEMENT,
                            ModuleType.PERFORMANCE,
                            ModuleType.PAYROLL,
                            ModuleType.HIRING,
                            ModuleType.ONBOARDING,
                            ModuleType.TRAIN_ACCELERATE,
                            ModuleType.PROGRESS,
                            ModuleType.EXIT_ALUMNI
                    )))
                    .status("ACTIVE")
                    .createdAt(Instant.now())
                    .build();
            clientOrganizationRepository.save(globex);
            log.info("Provisioned Globex International (Tenant: globex, Plan: FR_DAILY_PREMIUM)");

            // Seed users directly into fr_tenant_globex
            try {
                TenantContext.setTenantId("globex");
                seedUserIfMissing("admin@globex.com", "+919876543220", "Client@12345",
                        "Globex Super Admin", "globex", "EMP-G01", Set.of(Role.CLIENT_SUPER_ADMIN));
                seedUserIfMissing("hr@globex.com", "+919876543221", "Client@12345",
                        "Globex HR Lead", "globex", "EMP-G02", Set.of(Role.CLIENT_HR));
                seedUserIfMissing("employee@globex.com", "+919876543222", "Employee@12345",
                        "Sarah Connor", "globex", "EMP-G03", Set.of(Role.CLIENT_EMPLOYEE));
            } finally {
                TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            }
        }
    }

    private void seedUserIfMissing(String email, String phone, String rawPassword,
                                   String fullName, String tenantId, String employeeId, Set<Role> roles) {
        if (userRepository.findByEmail(email).isEmpty()) {
            User user = User.builder()
                    .email(email)
                    .phone(phone)
                    .passwordHash(passwordEncoder.encode(rawPassword))
                    .fullName(fullName)
                    .tenantId(tenantId)
                    .employeeId(employeeId)
                    .roles(new HashSet<>(roles))
                    .enabled(true)
                    .createdAt(Instant.now())
                    .updatedAt(Instant.now())
                    .build();
            userRepository.save(user);
            log.debug("Seeded user: [{}] in tenant [{}] with roles: {}", email, tenantId, roles);
        }
    }
}

