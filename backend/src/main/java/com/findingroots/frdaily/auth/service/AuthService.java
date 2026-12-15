package com.findingroots.frdaily.auth.service;

import com.findingroots.frdaily.auth.domain.User;
import com.findingroots.frdaily.auth.dto.AuthDtos.*;
import com.findingroots.frdaily.auth.repository.UserRepository;
import com.findingroots.frdaily.employee.domain.Employee;
import com.findingroots.frdaily.employee.repository.EmployeeRepository;
import com.findingroots.frdaily.security.domain.Role;
import com.findingroots.frdaily.security.domain.RolePermissionMapping;
import com.findingroots.frdaily.security.domain.UserPrincipal;
import com.findingroots.frdaily.security.jwt.JwtTokenProvider;
import com.findingroots.frdaily.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final OtpService otpService;
    private final JwtTokenProvider tokenProvider;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.jwt.access-expiration-ms:900000}")
    private long accessExpirationMs;

    public void sendOtp(String phone) {
        otpService.sendOtp(phone);
    }

    public AuthResponse verifyOtpAndLogin(String rawPhone, String otp) {
        String phone = OtpService.normalizePhone(rawPhone);
        boolean verified = otpService.verifyOtp(phone, otp);
        if (!verified) {
            throw new BadCredentialsException("OTP verification failed");
        }

        // Look for existing user by phone
        Optional<User> userOpt = userRepository.findByPhone(phone);
        User user;

        if (userOpt.isPresent()) {
            user = userOpt.get();
        } else {
            // First-time client registration via Phone OTP
            log.info("Registering first-time client via Phone OTP: {}", phone);
            user = User.builder()
                    .phone(phone)
                    .fullName("Client User (" + phone + ")")
                    .tenantId(TenantContext.getTenantId())
                    .roles(new HashSet<>(Set.of(Role.CLIENT_SUPER_ADMIN)))
                    .enabled(true)
                    .createdAt(Instant.now())
                    .updatedAt(Instant.now())
                    .build();
            user = userRepository.save(user);
        }

        UserPrincipal principal = toPrincipal(user);
        return buildAuthResponse(principal);
    }

    public AuthResponse loginWithPassword(String identifier, String rawPassword) {
        String cleanIdentifier = identifier != null ? identifier.trim() : "";
        String lowerIdentifier = cleanIdentifier.toLowerCase();

        // Search by email or phone in current tenant context
        Optional<User> userOpt = userRepository.findByEmail(cleanIdentifier);
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByEmail(lowerIdentifier);
        }
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByPhone(cleanIdentifier);
        }

        // Fallback: If not found in current tenant context, search PLATFORM database
        if (userOpt.isEmpty() && !TenantContext.PLATFORM_TENANT.equals(TenantContext.getTenantId())) {
            String originalTenant = TenantContext.getTenantId();
            try {
                TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
                userOpt = userRepository.findByEmail(cleanIdentifier);
                if (userOpt.isEmpty()) {
                    userOpt = userRepository.findByEmail(lowerIdentifier);
                }
                if (userOpt.isEmpty()) {
                    userOpt = userRepository.findByPhone(cleanIdentifier);
                }
            } finally {
                TenantContext.setTenantId(originalTenant);
            }
        }

        // Fallback: If not found in PLATFORM database, search nandha-org tenant
        if (userOpt.isEmpty() && TenantContext.PLATFORM_TENANT.equals(TenantContext.getTenantId())) {
            String originalTenant = TenantContext.getTenantId();
            try {
                TenantContext.setTenantId("nandha-org");
                userOpt = userRepository.findByEmail(cleanIdentifier);
                if (userOpt.isEmpty()) {
                    userOpt = userRepository.findByEmail(lowerIdentifier);
                }
                if (userOpt.isEmpty()) {
                    userOpt = userRepository.findByPhone(cleanIdentifier);
                }
            } finally {
                TenantContext.setTenantId(originalTenant);
            }
        }

        if (userOpt.isEmpty()) {
            throw new BadCredentialsException("Invalid username or password");
        }

        User user = userOpt.get();
        if (!user.isEnabled()) {
            throw new BadCredentialsException("Access Denied: Your login access has been disabled by your company administrator. Please contact your administrator.");
        }

        if (user.getPasswordHash() == null || !passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid username or password");
        }

        UserPrincipal principal = toPrincipal(user);
        return buildAuthResponse(principal, user);
    }

    public AuthResponse registerEmployee(RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        String originalTenant = TenantContext.getTenantId();
        try {
            // 1. Locate pre-authorized user in PLATFORM or specified/resolved tenant database
            User platOrTenantUser = null;
            String targetTenant = (request.getTenantId() != null && !request.getTenantId().isBlank())
                    ? request.getTenantId().trim()
                    : null;

            if (targetTenant != null) {
                TenantContext.setTenantId(targetTenant);
                platOrTenantUser = userRepository.findByEmail(email).orElse(null);
            }

            if (platOrTenantUser == null) {
                TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
                platOrTenantUser = userRepository.findByEmail(email).orElse(null);
            }

            if (platOrTenantUser == null) {
                String fallbackTenant = targetTenant != null ? targetTenant
                        : (!TenantContext.PLATFORM_TENANT.equals(originalTenant) ? originalTenant : "nandha-org");
                TenantContext.setTenantId(fallbackTenant);
                platOrTenantUser = userRepository.findByEmail(email).orElse(null);
            }

            // Strict RBAC pre-authorization check: employee must first be granted access by Client Admin
            if (platOrTenantUser == null || !platOrTenantUser.isRbacPreAuthorized()) {
                throw new BadCredentialsException(
                        "No company RBAC authorization found for \"" + email + "\". Your company administrator must first grant your login access in their RBAC module before you can sign up.");
            }

            if (!platOrTenantUser.isEnabled()) {
                throw new BadCredentialsException(
                        "Access Denied: Your company administrator has disabled login access for this account. Please contact your administrator.");
            }

            String resolvedTenant = platOrTenantUser.getTenantId() != null
                    && !TenantContext.PLATFORM_TENANT.equals(platOrTenantUser.getTenantId())
                    ? platOrTenantUser.getTenantId()
                    : "nandha-org";

            String encodedPassword = passwordEncoder.encode(request.getPassword());
            String cleanName = (request.getFullName() != null && !request.getFullName().isBlank())
                    ? request.getFullName().trim()
                    : platOrTenantUser.getFullName();

            // 2. Update user in the respective tenant DB
            TenantContext.setTenantId(resolvedTenant);
            User tenantUser = userRepository.findByEmail(email).orElse(null);
            if (tenantUser == null) {
                tenantUser = User.builder()
                        .email(email)
                        .phone(platOrTenantUser.getPhone())
                        .fullName(cleanName)
                        .tenantId(resolvedTenant)
                        .employeeId(platOrTenantUser.getEmployeeId())
                        .department(platOrTenantUser.getDepartment())
                        .designation(platOrTenantUser.getDesignation())
                        .roles(platOrTenantUser.getRoles() != null ? new HashSet<>(platOrTenantUser.getRoles()) : new HashSet<>(Set.of(Role.CLIENT_EMPLOYEE)))
                        .modulePermissions(platOrTenantUser.getModulePermissions() != null ? new HashSet<>(platOrTenantUser.getModulePermissions()) : new HashSet<>())
                        .enabled(true)
                        .rbacPreAuthorized(true)
                        .createdAt(Instant.now())
                        .build();
            }
            tenantUser.setPasswordHash(encodedPassword);
            tenantUser.setFullName(cleanName);
            if (request.getPhone() != null && !request.getPhone().isBlank()) {
                tenantUser.setPhone(request.getPhone().trim());
            }
            tenantUser.setSignupCompleted(true);
            tenantUser.setUpdatedAt(Instant.now());
            tenantUser = userRepository.save(tenantUser);

            // 3. Ensure Employee profile exists in the client's tenant Employee directory
            try {
                if (employeeRepository.findByEmail(email).isEmpty()) {
                    String[] parts = cleanName.split("\\s+", 2);
                    Employee emp = Employee.builder()
                            .employeeId(tenantUser.getEmployeeId() != null ? tenantUser.getEmployeeId() : String.format("EMP-%03d", employeeRepository.count() + 1))
                            .firstName(parts[0])
                            .lastName(parts.length > 1 ? parts[1] : "")
                            .email(email)
                            .phone(tenantUser.getPhone())
                            .department(tenantUser.getDepartment() != null ? tenantUser.getDepartment() : "Operations & Logistics")
                            .designation(tenantUser.getDesignation() != null ? tenantUser.getDesignation() : "Operations Specialist")
                            .reportingManagerId(tenantUser.getReportingManagerId() != null ? tenantUser.getReportingManagerId() : "EMP-RM-01")
                            .roles(tenantUser.getRoles())
                            .employmentType("FULL_TIME")
                            .status("ACTIVE")
                            .dateOfJoining(LocalDate.now())
                            .createdAt(Instant.now())
                            .updatedAt(Instant.now())
                            .build();
                    employeeRepository.save(emp);
                }
            } catch (Exception ex) {
                log.warn("Employee directory sync warning during signup: {}", ex.getMessage());
            }

            // 4. Mirror updated credentials & signupCompleted in PLATFORM database
            try {
                TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
                User platUser = userRepository.findByEmail(email).orElse(null);
                if (platUser != null) {
                    platUser.setPasswordHash(encodedPassword);
                    platUser.setFullName(cleanName);
                    if (request.getPhone() != null && !request.getPhone().isBlank()) {
                        platUser.setPhone(request.getPhone().trim());
                    }
                    platUser.setSignupCompleted(true);
                    platUser.setUpdatedAt(Instant.now());
                    userRepository.save(platUser);
                }
            } catch (Exception ex) {
                log.warn("Mirroring platform user failed: {}", ex.getMessage());
            }

            TenantContext.setTenantId(resolvedTenant);
            UserPrincipal principal = toPrincipal(tenantUser);
            return buildAuthResponse(principal, tenantUser);
        } finally {
            TenantContext.setTenantId(originalTenant);
        }
    }

    public boolean updateLoginAccess(String email, boolean enabled) {
        String originalTenant = TenantContext.getTenantId();
        String lowerEmail = email.trim().toLowerCase();
        try {
            String targetTenant = !TenantContext.PLATFORM_TENANT.equals(originalTenant) ? originalTenant : "nandha-org";

            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            Optional<User> platOpt = userRepository.findByEmail(lowerEmail);
            if (platOpt.isPresent()) {
                User pu = platOpt.get();
                if (pu.getTenantId() != null && !TenantContext.PLATFORM_TENANT.equals(pu.getTenantId())) {
                    targetTenant = pu.getTenantId();
                }
                pu.setEnabled(enabled);
                pu.setUpdatedAt(Instant.now());
                userRepository.save(pu);
            }

            TenantContext.setTenantId(targetTenant);
            Optional<User> userOpt = userRepository.findByEmail(lowerEmail);
            if (userOpt.isPresent()) {
                User u = userOpt.get();
                u.setEnabled(enabled);
                u.setUpdatedAt(Instant.now());
                userRepository.save(u);
            }

            return true;
        } finally {
            TenantContext.setTenantId(originalTenant);
        }
    }

    public AuthResponse refreshAccessToken(String refreshToken) {
        if (!tokenProvider.validateToken(refreshToken)) {
            throw new BadCredentialsException("Invalid or expired refresh token");
        }

        UserPrincipal principal = tokenProvider.extractUserPrincipal(refreshToken);
        String newAccessToken = tokenProvider.generateAccessToken(principal);

        return AuthResponse.builder()
                .accessToken(newAccessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .expiresInMs(accessExpirationMs)
                .user(toProfileResponse(principal))
                .build();
    }

    public UserProfileResponse getCurrentUserProfile() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
            throw new BadCredentialsException("Not authenticated");
        }
        return toProfileResponse(principal);
    }

    private UserPrincipal toPrincipal(User user) {
        return UserPrincipal.builder()
                .id(user.getId())
                .email(user.getEmail())
                .phone(user.getPhone())
                .fullName(user.getFullName())
                .password(user.getPasswordHash())
                .tenantId(user.getTenantId() != null ? user.getTenantId() : TenantContext.getTenantId())
                .employeeId(user.getEmployeeId())
                .roles(user.getRoles())
                .enabled(user.isEnabled())
                .build();
    }

    private AuthResponse buildAuthResponse(UserPrincipal principal) {
        return buildAuthResponse(principal, null);
    }

    private AuthResponse buildAuthResponse(UserPrincipal principal, User user) {
        String accessToken = tokenProvider.generateAccessToken(principal);
        String refreshToken = tokenProvider.generateRefreshToken(principal);

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .expiresInMs(accessExpirationMs)
                .user(toProfileResponse(principal, user))
                .build();
    }

    private UserProfileResponse toProfileResponse(UserPrincipal principal) {
        User dbUser = null;
        try {
            if (principal.getEmail() != null) {
                dbUser = userRepository.findByEmail(principal.getEmail().toLowerCase()).orElse(null);
            }
        } catch (Exception ignored) {}
        return toProfileResponse(principal, dbUser);
    }

    private UserProfileResponse toProfileResponse(UserPrincipal principal, User user) {
        Set<String> permissions = principal.getRoles().stream()
                .flatMap(role -> RolePermissionMapping.getPermissions(role).stream())
                .map(Enum::name)
                .collect(Collectors.toSet());

        return UserProfileResponse.builder()
                .id(principal.getId())
                .email(principal.getEmail())
                .phone(principal.getPhone())
                .fullName(principal.getFullName())
                .tenantId(principal.getTenantId())
                .employeeId(principal.getEmployeeId())
                .department(user != null ? user.getDepartment() : null)
                .designation(user != null ? user.getDesignation() : null)
                .reportingManagerId(user != null ? user.getReportingManagerId() : null)
                .reportingManagerName(user != null ? user.getReportingManagerName() : null)
                .roles(principal.getRoles())
                .permissions(permissions)
                .modulePermissions(user != null ? user.getModulePermissions() : Set.of())
                .enabled(user == null || user.isEnabled())
                .signupCompleted(user != null && user.isSignupCompleted())
                .build();
    }
}

