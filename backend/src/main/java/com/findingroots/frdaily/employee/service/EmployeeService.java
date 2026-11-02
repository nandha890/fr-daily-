package com.findingroots.frdaily.employee.service;

import com.findingroots.frdaily.audit.service.AuditService;
import com.findingroots.frdaily.auth.domain.User;
import com.findingroots.frdaily.auth.repository.UserRepository;
import com.findingroots.frdaily.employee.domain.Department;
import com.findingroots.frdaily.employee.domain.Employee;
import com.findingroots.frdaily.employee.dto.EmployeeDtos.*;
import com.findingroots.frdaily.employee.repository.DepartmentRepository;
import com.findingroots.frdaily.employee.repository.EmployeeRepository;
import com.findingroots.frdaily.security.domain.Role;
import com.findingroots.frdaily.security.domain.UserPrincipal;
import com.findingroots.frdaily.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    public List<EmployeeResponse> listEmployees(String department, String status) {
        List<Employee> list = employeeRepository.findAll();
        return list.stream()
                .filter(e -> department == null || department.isBlank() || e.getDepartment().equalsIgnoreCase(department.trim()))
                .filter(e -> status == null || status.isBlank() || e.getStatus().equalsIgnoreCase(status.trim()))
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public EmployeeResponse getEmployeeById(String id) {
        Employee employee = employeeRepository.findById(id)
                .or(() -> employeeRepository.findByEmployeeId(id))
                .orElseThrow(() -> new IllegalArgumentException("Employee not found: " + id));
        return toResponse(employee);
    }

    public EmployeeResponse createEmployee(CreateEmployeeRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (employeeRepository.existsByEmail(email)) {
            throw new IllegalStateException("An employee with work email '" + email + "' already exists in this organization.");
        }

        // Generate next Employee ID
        long count = employeeRepository.count();
        String generatedEmpId = String.format("EMP-%03d", count + 1);

        // Ensure department exists
        if (request.getDepartment() != null && !request.getDepartment().isBlank()) {
            ensureDepartment(request.getDepartment().trim());
        }

        Set<Role> roles = (request.getRoles() != null && !request.getRoles().isEmpty())
                ? request.getRoles()
                : new HashSet<>(Set.of(Role.CLIENT_EMPLOYEE));

        Employee employee = Employee.builder()
                .employeeId(generatedEmpId)
                .firstName(request.getFirstName().trim())
                .lastName(request.getLastName() != null ? request.getLastName().trim() : "")
                .email(email)
                .phone(request.getPhone())
                .dateOfBirth(request.getDateOfBirth())
                .dateOfJoining(request.getDateOfJoining())
                .gender(request.getGender())
                .department(request.getDepartment().trim())
                .designation(request.getDesignation().trim())
                .reportingManagerId(request.getReportingManagerId())
                .secondaryManagerId(request.getSecondaryManagerId())
                .roles(roles)
                .employmentType(request.getEmploymentType() != null ? request.getEmploymentType() : "FULL_TIME")
                .status("ACTIVE")
                .annualCtc(request.getAnnualCtc())
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        Employee saved = employeeRepository.save(employee);
        log.info("Created Employee [{}] ({}) in tenant: {}", saved.getFullName(), saved.getEmployeeId(), TenantContext.getTenantId());

        // Provision User login credentials in the tenant database
        if (userRepository.findByEmail(email).isEmpty()) {
            String initialPass = (request.getInitialPassword() != null && !request.getInitialPassword().isBlank())
                    ? request.getInitialPassword()
                    : "Employee@12345";

            User user = User.builder()
                    .email(email)
                    .phone(request.getPhone())
                    .passwordHash(passwordEncoder.encode(initialPass))
                    .fullName(saved.getFullName())
                    .tenantId(TenantContext.getTenantId())
                    .employeeId(saved.getEmployeeId())
                    .roles(roles)
                    .enabled(true)
                    .createdAt(Instant.now())
                    .updatedAt(Instant.now())
                    .build();

            userRepository.save(user);
        }

        recordAudit("CREATE_EMPLOYEE", "EMPLOYEE", saved.getId(), "SUCCESS",
                "Created employee: " + saved.getFullName() + " (" + saved.getEmployeeId() + ")");

        return toResponse(saved);
    }

    public EmployeeResponse updateEmployee(String id, UpdateEmployeeRequest request) {
        Employee employee = employeeRepository.findById(id)
                .or(() -> employeeRepository.findByEmployeeId(id))
                .orElseThrow(() -> new IllegalArgumentException("Employee not found: " + id));

        if (request.getFirstName() != null) employee.setFirstName(request.getFirstName().trim());
        if (request.getLastName() != null) employee.setLastName(request.getLastName().trim());
        if (request.getPhone() != null) employee.setPhone(request.getPhone());
        if (request.getDepartment() != null) employee.setDepartment(request.getDepartment().trim());
        if (request.getDesignation() != null) employee.setDesignation(request.getDesignation().trim());
        if (request.getReportingManagerId() != null) employee.setReportingManagerId(request.getReportingManagerId());
        if (request.getSecondaryManagerId() != null) employee.setSecondaryManagerId(request.getSecondaryManagerId());
        if (request.getRoles() != null) employee.setRoles(request.getRoles());
        if (request.getEmploymentType() != null) employee.setEmploymentType(request.getEmploymentType());
        if (request.getStatus() != null) employee.setStatus(request.getStatus());
        if (request.getAnnualCtc() > 0) employee.setAnnualCtc(request.getAnnualCtc());

        employee.setUpdatedAt(Instant.now());
        Employee saved = employeeRepository.save(employee);

        // Also update corresponding user roles if roles changed
        userRepository.findByEmail(employee.getEmail()).ifPresent(user -> {
            user.setRoles(saved.getRoles());
            user.setFullName(saved.getFullName());
            user.setUpdatedAt(Instant.now());
            userRepository.save(user);
        });

        recordAudit("UPDATE_EMPLOYEE", "EMPLOYEE", saved.getId(), "SUCCESS",
                "Updated details for: " + saved.getFullName());

        return toResponse(saved);
    }

    public List<OrgNodeResponse> getOrgTree() {
        List<Employee> allEmployees = employeeRepository.findAll();
        Map<String, List<Employee>> reportsMap = new HashMap<>();

        // Group by reportingManagerId (avoiding self-reporting loops)
        for (Employee e : allEmployees) {
            String managerId = e.getReportingManagerId();
            if (managerId != null && !managerId.equalsIgnoreCase(e.getEmployeeId())) {
                reportsMap.computeIfAbsent(managerId, k -> new ArrayList<>()).add(e);
            }
        }

        // Roots are employees whose reportingManagerId is null, self-referenced, or not in allEmployees
        Set<String> allEmpIds = allEmployees.stream().map(Employee::getEmployeeId).collect(Collectors.toSet());
        List<Employee> rootEmployees = allEmployees.stream()
                .filter(e -> e.getReportingManagerId() == null
                        || e.getReportingManagerId().isBlank()
                        || e.getReportingManagerId().equalsIgnoreCase(e.getEmployeeId())
                        || !allEmpIds.contains(e.getReportingManagerId()))
                .collect(Collectors.toList());

        return rootEmployees.stream()
                .map(root -> buildOrgNode(root, reportsMap))
                .collect(Collectors.toList());
    }

    private OrgNodeResponse buildOrgNode(Employee employee, Map<String, List<Employee>> reportsMap) {
        List<Employee> directReports = reportsMap.getOrDefault(employee.getEmployeeId(), Collections.emptyList());
        List<OrgNodeResponse> children = directReports.stream()
                .map(report -> buildOrgNode(report, reportsMap))
                .collect(Collectors.toList());

        return OrgNodeResponse.builder()
                .employeeId(employee.getEmployeeId())
                .fullName(employee.getFullName())
                .designation(employee.getDesignation())
                .department(employee.getDepartment())
                .email(employee.getEmail())
                .directReports(children)
                .build();
    }

    private void ensureDepartment(String deptName) {
        if (!departmentRepository.existsByName(deptName)) {
            departmentRepository.save(Department.builder()
                    .name(deptName)
                    .code(deptName.toUpperCase().replace(" ", "_"))
                    .build());
        }
    }

    private void recordAudit(String action, String resourceType, String resourceId, String status, String details) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String userId = "system";
        String userEmail = "system@client.com";
        String userRole = "CLIENT";

        if (auth != null && auth.getPrincipal() instanceof UserPrincipal up) {
            userId = up.getId();
            userEmail = up.getEmail();
            userRole = up.getRoles().toString();
        }

        auditService.recordAudit(TenantContext.getTenantId(), userId, userEmail, userRole,
                action, resourceType, resourceId, "127.0.0.1", status, details);
    }

    private EmployeeResponse toResponse(Employee e) {
        return EmployeeResponse.builder()
                .id(e.getId())
                .employeeId(e.getEmployeeId())
                .firstName(e.getFirstName())
                .lastName(e.getLastName())
                .fullName(e.getFullName())
                .email(e.getEmail())
                .phone(e.getPhone())
                .dateOfBirth(e.getDateOfBirth())
                .dateOfJoining(e.getDateOfJoining())
                .gender(e.getGender())
                .department(e.getDepartment())
                .designation(e.getDesignation())
                .reportingManagerId(e.getReportingManagerId())
                .secondaryManagerId(e.getSecondaryManagerId())
                .roles(e.getRoles())
                .employmentType(e.getEmploymentType())
                .status(e.getStatus())
                .annualCtc(e.getAnnualCtc())
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }
}
