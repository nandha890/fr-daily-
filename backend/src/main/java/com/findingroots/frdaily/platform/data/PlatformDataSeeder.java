package com.findingroots.frdaily.platform.data;

import com.findingroots.frdaily.auth.domain.User;
import com.findingroots.frdaily.auth.repository.UserRepository;
import com.findingroots.frdaily.employee.domain.Employee;
import com.findingroots.frdaily.employee.repository.EmployeeRepository;
import com.findingroots.frdaily.onboarding.domain.OnboardingChecklist;
import com.findingroots.frdaily.onboarding.repository.OnboardingChecklistRepository;
import com.findingroots.frdaily.platform.domain.ClientOrganization;
import com.findingroots.frdaily.platform.repository.ClientOrganizationRepository;
import com.findingroots.frdaily.security.domain.Role;
import com.findingroots.frdaily.subscription.domain.ModuleType;
import com.findingroots.frdaily.subscription.domain.SubscriptionPlan;
import com.findingroots.frdaily.subscription.repository.SubscriptionPlanRepository;
import com.findingroots.frdaily.tenant.TenantContext;
import com.mongodb.client.MongoClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

@Slf4j
@Component
@RequiredArgsConstructor
public class PlatformDataSeeder implements CommandLineRunner {

    private final MongoClient mongoClient;
    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final OnboardingChecklistRepository onboardingChecklistRepository;
    private final SubscriptionPlanRepository subscriptionPlanRepository;
    private final ClientOrganizationRepository clientOrganizationRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        log.info("Starting real-time database initialization & mock data purge...");
        try {
            // 1. Drop any legacy mock tenant databases (fr_tenant_acme, fr_tenant_globex, etc.)
            for (String dbName : mongoClient.listDatabaseNames()) {
                if (dbName.startsWith("fr_tenant_") && !dbName.equals("fr_tenant_nandha_org")) {
                    log.info("Dropping legacy mock tenant database: {}", dbName);
                    try {
                        mongoClient.getDatabase(dbName).drop();
                    } catch (Exception e) {
                        log.warn("Could not drop database {}: {}", dbName, e.getMessage());
                    }
                }
            }

            // 2. Ensure core platform & tenant records exist without wiping persisted real users or operational records
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);

            // 3. Ensure canonical subscription plans exist
            seedSubscriptionPlans();

            // 4. Seed official Finding Roots Super Admin
            seedFindingRootsSuperAdmin();

            // 5. Seed official Client Organization and Client Admin
            seedClientOrganizationAndAdmin();

        } catch (Exception ex) {
            log.error("Error during real-time database initialization: {}", ex.getMessage(), ex);
        } finally {
            TenantContext.clear();
        }
        log.info("Real-time database initialization complete. Only authorized users and real client org exist.");
    }

    private void seedSubscriptionPlans() {
        if (subscriptionPlanRepository.count() == 0) {
            log.info("Seeding canonical subscription plans");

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
            log.info("Seeded 3 Canonical Subscription Plans successfully.");
        }
    }

    private void seedFindingRootsSuperAdmin() {
        TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);

        Set<String> superAdminPerms = Set.of(
                "ALL_PLATFORM_MODULES", "CLIENT_MANAGEMENT", "SUBSCRIPTIONS", "MONITORING",
                "RBAC_MANAGEMENT", "PEOPLE_MANAGEMENT", "ATTENDANCE", "LEAVES", "TASKS"
        );
        Set<String> managerPerms = Set.of(
                "HIRING", "ONBOARDING", "PEOPLE_MANAGEMENT", "EMPLOYEE_MANAGEMENT",
                "ATTENDANCE", "LEAVES", "PAYROLL", "RELATIONS", "PERFORMANCE",
                "TRAINING", "POLICIES", "TASKS", "EXIT_ALUMNI", "TEAM_ROLES"
        );
        Set<String> hrPerms = Set.of(
                "HIRING", "ONBOARDING", "PEOPLE_MANAGEMENT", "EMPLOYEE_MANAGEMENT",
                "ATTENDANCE", "LEAVES", "PAYROLL", "RELATIONS", "PERFORMANCE",
                "TRAINING", "POLICIES", "EXIT_ALUMNI", "TEAM_ROLES"
        );
        Set<String> rmPerms = Set.of(
                "HIRING", "ONBOARDING", "PEOPLE_MANAGEMENT", "ATTENDANCE", "LEAVES",
                "PERFORMANCE", "TRAINING", "POLICIES", "TASKS", "EXIT_ALUMNI"
        );
        Set<String> employeePerms = Set.of(
                "PEOPLE_MANAGEMENT", "ATTENDANCE", "LEAVES", "TASKS",
                "ONBOARDING", "PAYROLL", "PERFORMANCE", "TRAINING", "POLICIES", "RELATIONS"
        );
        Set<String> adminPerms = new HashSet<>(superAdminPerms);
        Set<String> techPerms = Set.of(
                "MONITORING", "MAINTENANCE", "PEOPLE_MANAGEMENT", "ATTENDANCE", "LEAVES", "TASKS"
        );

        // 1. Finding Roots Super Admin (Top Level)
        upsertUser(TenantContext.PLATFORM_TENANT, "nandha.naiduuu@gmail.com", "+919876543210",
                "Nandha Super Admin", TenantContext.PLATFORM_TENANT, "FR-ADM-01",
                "Platform Operations & Executive", "Platform Super Administrator",
                null, null, Role.FR_SUPER_ADMIN, superAdminPerms);

        // 2. Finding Roots Manager (Reports to FR Super Admin)
        upsertUser(TenantContext.PLATFORM_TENANT, "fr.manager@findingroots.com", "+919848041111",
                "Aarav Sharma", TenantContext.PLATFORM_TENANT, "FR-MGR-01",
                "Engineering & Operations", "Finding Roots Manager",
                "FR-ADM-01", "Nandha Super Admin", Role.FR_MANAGER, managerPerms);

        // 3. Finding Roots Internal HR Manager (Reports to FR Super Admin)
        upsertUser(TenantContext.PLATFORM_TENANT, "fr.hr@findingroots.com", "+919848043333",
                "Meera Reddy", TenantContext.PLATFORM_TENANT, "FR-HR-01",
                "People Operations & HR", "Finding Roots HR Manager",
                "FR-ADM-01", "Nandha Super Admin", Role.FR_HR, hrPerms);

        // 4. Finding Roots Reporting Manager (Reports to FR Manager)
        upsertUser(TenantContext.PLATFORM_TENANT, "fr.rm@findingroots.com", "+919848042222",
                "Kiran Patel", TenantContext.PLATFORM_TENANT, "FR-RM-01",
                "Engineering & Development", "Finding Roots Reporting Manager",
                "FR-MGR-01", "Aarav Sharma", Role.FR_REPORTING_MANAGER, rmPerms);

        // 5. Finding Roots Employee (Reports to FR Reporting Manager) - use unique phone to respect unique index on users.phone
        upsertUser(TenantContext.PLATFORM_TENANT, "ram@gmail.com", "+919848040002",
                "ram", TenantContext.PLATFORM_TENANT, "FR-002",
                "Engineering & Development", "Software Developer",
                "FR-RM-01", "Kiran Patel", Role.FR_EMPLOYEE, employeePerms);

        // 6. Finding Roots Operations Admin (Reports directly to FR Super Admin) & Tech Support Engineer (Reports to FR Manager)
        upsertUser(TenantContext.PLATFORM_TENANT, "fr.admin@findingroots.com", "+919848044444",
                "Divya Nair", TenantContext.PLATFORM_TENANT, "FR-ADM-02",
                "Platform Operations & Executive", "Operations Administrator",
                "FR-ADM-01", "Nandha Super Admin", Role.FR_ADMIN, adminPerms);

        upsertUser(TenantContext.PLATFORM_TENANT, "fr.tech@findingroots.com", "+919848045555",
                "Karthik Verma", TenantContext.PLATFORM_TENANT, "FR-TECH-01",
                "Technical Support & Infrastructure", "Technical Support Engineer",
                "FR-MGR-01", "Aarav Sharma", Role.FR_TECH_LOGIN, techPerms);

        log.info("Finding Roots internal team provisioned (Super Admin, Manager, HR, Reporting Manager, Employee, Admin, Tech - default pass: nandha@890)");
    }

    private void seedClientOrganizationAndAdmin() {
        TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);

        // Provision Client Organization: Nandha Logistics (slug: nandha-org)
        ClientOrganization org = clientOrganizationRepository.findBySlug("nandha-org")
                .orElse(ClientOrganization.builder().build());

        org.setName("Nandha Logistics");
        org.setSlug("nandha-org");
        org.setContactEmail("nandha.mancha@gmail.com");
        org.setContactPhone("+919876543211");
        org.setIndustry("Logistics & Supply Chain");
        org.setEmployeeCount(1);
        org.setPlanCode("FR_DAILY_PREMIUM");
        org.setEnabledModules(new HashSet<>(Set.of(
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
        )));
        org.setStatus("ACTIVE");
        if (org.getGeofenceRadiusMeters() <= 0) {
            org.setGeofenceEnabled(true);
            org.setOfficeLocationName("Main Logistics HQ (Hyderabad)");
            org.setOfficeLatitude(17.3850);
            org.setOfficeLongitude(78.4867);
            org.setGeofenceRadiusMeters(500.0);
        }
        if (org.getCreatedAt() == null) {
            org.setCreatedAt(Instant.now());
        }
        clientOrganizationRepository.save(org);
        log.info("Client Organization provisioned: Nandha Logistics (nandha-org)");

        Set<String> defaultEmpPerms = new HashSet<>(Set.of(
                "ATTENDANCE", "LEAVES", "TASKS", "ONBOARDING", "TRAINING", "PROFILE"
        ));
        Set<String> defaultRm1Perms = new HashSet<>(Set.of(
                "ATTENDANCE", "LEAVES", "TASKS", "ONBOARDING", "TRAINING", "PROFILE", "HIRING", "EXIT_ALUMNI"
        ));
        Set<String> defaultMgrPerms = new HashSet<>(Set.of(
                "ATTENDANCE", "LEAVES", "TASKS", "ONBOARDING", "TRAINING", "PROFILE", "PEOPLE_MANAGEMENT", "RBAC_MANAGEMENT"
        ));
        Set<String> defaultHrPerms = new HashSet<>(Set.of(
                "HIRING", "ONBOARDING", "ATTENDANCE", "LEAVES", "PAYROLL", "RELATIONS",
                "PERFORMANCE", "TRAINING", "POLICIES", "EXIT_ALUMNI", "PEOPLE_MANAGEMENT", "PROFILE"
        ));
        Set<String> defaultAdmPerms = new HashSet<>(Set.of(
                "ALL_ADMIN_MODULES", "RBAC_MANAGEMENT", "PEOPLE_MANAGEMENT", "ATTENDANCE", "LEAVES", "TASKS"
        ));

        // Upsert all tier hierarchy logins in PLATFORM db first
        upsertUser(TenantContext.PLATFORM_TENANT, "nandha.mancha@gmail.com", "+919876543211",
                "Nandha Mancha", "nandha-org", "EMP-ADM-01", "Executive Management", "Managing Director & Client Admin",
                null, null, Role.CLIENT_SUPER_ADMIN, defaultAdmPerms);

        upsertUser(TenantContext.PLATFORM_TENANT, "manager@nandhalogistics.com", "+919848011111",
                "Vikram Rao", "nandha-org", "EMP-MGR-01", "Operations Management", "Manager",
                "EMP-ADM-01", "Nandha Mancha", Role.CLIENT_RM2, defaultMgrPerms);

        upsertUser(TenantContext.PLATFORM_TENANT, "hr@nandhalogistics.com", "+919848033333",
                "Priya Nair", "nandha-org", "EMP-HR-01", "Human Resources", "HR Manager",
                "EMP-ADM-01", "Nandha Mancha", Role.CLIENT_HR, defaultHrPerms);

        upsertUser(TenantContext.PLATFORM_TENANT, "reporting.manager@nandhalogistics.com", "+919848022222",
                "Suresh Kumar", "nandha-org", "EMP-RM-01", "Logistics & Supply Chain", "Reporting Manager",
                "EMP-MGR-01", "Vikram Rao", Role.CLIENT_RM1, defaultRm1Perms);

        upsertUser(TenantContext.PLATFORM_TENANT, "mancha.nandha@gmail.com", "+919848012345",
                "Nandha", "nandha-org", "EMP-001", "Logistics & Supply Chain", "Operations Specialist",
                "EMP-RM-01", "Suresh Kumar", Role.CLIENT_EMPLOYEE, defaultEmpPerms);

        // Mirror all 4 tiers into isolated tenant database fr_tenant_nandha_org (users + employees)
        try {
            TenantContext.setTenantId("nandha-org");

            upsertUser("nandha-org", "nandha.mancha@gmail.com", "+919876543211",
                    "Nandha Mancha", "nandha-org", "EMP-ADM-01", "Executive Management", "Managing Director & Client Admin",
                    null, null, Role.CLIENT_SUPER_ADMIN, defaultAdmPerms);

            upsertUser("nandha-org", "manager@nandhalogistics.com", "+919848011111",
                    "Vikram Rao", "nandha-org", "EMP-MGR-01", "Operations Management", "Manager",
                    "EMP-ADM-01", "Nandha Mancha", Role.CLIENT_RM2, defaultMgrPerms);

            upsertUser("nandha-org", "hr@nandhalogistics.com", "+919848033333",
                    "Priya Nair", "nandha-org", "EMP-HR-01", "Human Resources", "HR Manager",
                    "EMP-ADM-01", "Nandha Mancha", Role.CLIENT_HR, defaultHrPerms);

            upsertUser("nandha-org", "reporting.manager@nandhalogistics.com", "+919848022222",
                    "Suresh Kumar", "nandha-org", "EMP-RM-01", "Logistics & Supply Chain", "Reporting Manager",
                    "EMP-MGR-01", "Vikram Rao", Role.CLIENT_RM1, defaultRm1Perms);

            upsertUser("nandha-org", "mancha.nandha@gmail.com", "+919848012345",
                    "Nandha", "nandha-org", "EMP-001", "Logistics & Supply Chain", "Operations Specialist",
                    "EMP-RM-01", "Suresh Kumar", Role.CLIENT_EMPLOYEE, defaultEmpPerms);

            upsertDirectoryEmployee("EMP-ADM-01", "Nandha", "Mancha", "nandha.mancha@gmail.com", "+919876543211",
                    "Executive Management", "Managing Director & Client Admin", null, null,
                    Role.CLIENT_SUPER_ADMIN, LocalDate.of(2025, 11, 1), 1800000);

            upsertDirectoryEmployee("EMP-MGR-01", "Vikram", "Rao", "manager@nandhalogistics.com", "+919848011111",
                    "Operations Management", "Manager", "EMP-ADM-01", null,
                    Role.CLIENT_RM2, LocalDate.of(2025, 12, 1), 1200000);

            upsertDirectoryEmployee("EMP-HR-01", "Priya", "Nair", "hr@nandhalogistics.com", "+919848033333",
                    "Human Resources", "HR Manager", "EMP-ADM-01", null,
                    Role.CLIENT_HR, LocalDate.of(2025, 12, 5), 950000);

            upsertDirectoryEmployee("EMP-RM-01", "Suresh", "Kumar", "reporting.manager@nandhalogistics.com", "+919848022222",
                    "Logistics & Supply Chain", "Reporting Manager", "EMP-MGR-01", "EMP-ADM-01",
                    Role.CLIENT_RM1, LocalDate.of(2025, 12, 15), 900000);

            upsertDirectoryEmployee("EMP-001", "Nandha", "", "mancha.nandha@gmail.com", "+919848012345",
                    "Logistics & Supply Chain", "Operations Specialist", "EMP-RM-01", "EMP-MGR-01",
                    Role.CLIENT_EMPLOYEE, LocalDate.of(2026, 1, 10), 650000);

            // Seed Onboarding Checklist for EMP-001 if missing
            if (onboardingChecklistRepository.findByEmployeeId("EMP-001").isEmpty()) {
                OnboardingChecklist checklist = OnboardingChecklist.builder()
                        .employeeId("EMP-001")
                        .employeeName("Nandha")
                        .welcomeKitIssued(true)
                        .systemAssetIssued(true)
                        .idCardIssued(true)
                        .mandatoryTrainingCompleted(true)
                        .bankDetailsSubmitted(true)
                        .emergencyContactSubmitted(true)
                        .createdAt(Instant.now())
                        .updatedAt(Instant.now())
                        .build();
                checklist.recalculate();
                onboardingChecklistRepository.save(checklist);
            }
        } finally {
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
        }
        log.info("Provisioned 4-tier hierarchy for nandha-org: Super Admin -> Manager (manager@nandhalogistics.com) -> Reporting Manager (reporting.manager@nandhalogistics.com) -> Employee (mancha.nandha@gmail.com), pass: nandha@890.");
    }

    private void upsertUser(String dbTenant, String email, String phone, String fullName,
                            String assignedTenantId, String employeeId, String department, String designation,
                            String reportingManagerId, String reportingManagerName, Role role, Set<String> modPerms) {
        TenantContext.setTenantId(dbTenant);
        User user = userRepository.findByEmail(email).orElse(User.builder().build());
        user.setEmail(email);
        user.setPhone(phone);
        if (user.getPasswordHash() == null) {
            user.setPasswordHash(passwordEncoder.encode("nandha@890"));
        }
        user.setFullName(fullName);
        user.setTenantId(assignedTenantId);
        user.setEmployeeId(employeeId);
        user.setDepartment(department);
        user.setDesignation(designation);
        user.setReportingManagerId(reportingManagerId);
        user.setReportingManagerName(reportingManagerName);
        user.setRoles(new HashSet<>(Set.of(role)));
        if (user.getModulePermissions() == null || user.getModulePermissions().isEmpty()) {
            user.setModulePermissions(new HashSet<>(modPerms));
        }
        user.setEnabled(true);
        user.setSignupCompleted(true);
        user.setRbacPreAuthorized(true);
        if (user.getCreatedAt() == null) {
            user.setCreatedAt(Instant.now());
        }
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
    }

    private void upsertDirectoryEmployee(String employeeId, String firstName, String lastName, String email, String phone,
                                         String department, String designation, String reportingManagerId, String secondaryManagerId,
                                         Role role, LocalDate joiningDate, double annualCtc) {
        Employee emp = employeeRepository.findByEmail(email)
                .or(() -> employeeRepository.findByEmployeeId(employeeId))
                .orElse(Employee.builder()
                        .employeeId(employeeId)
                        .email(email)
                        .createdAt(Instant.now())
                        .build());
        emp.setFirstName(firstName);
        emp.setLastName(lastName);
        emp.setPhone(phone);
        emp.setDepartment(department);
        emp.setDesignation(designation);
        emp.setReportingManagerId(reportingManagerId);
        emp.setSecondaryManagerId(secondaryManagerId);
        emp.setRoles(new HashSet<>(Set.of(role)));
        emp.setEmploymentType("FULL_TIME");
        emp.setStatus("ACTIVE");
        if (emp.getDateOfJoining() == null) {
            emp.setDateOfJoining(joiningDate);
        }
        if (emp.getAnnualCtc() <= 0) {
            emp.setAnnualCtc(annualCtc);
        }
        emp.setUpdatedAt(Instant.now());
        employeeRepository.save(emp);
    }
}
