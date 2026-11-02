package com.findingroots.frdaily.auth.service;

import com.findingroots.frdaily.auth.domain.User;
import com.findingroots.frdaily.auth.dto.AuthDtos.*;
import com.findingroots.frdaily.auth.repository.UserRepository;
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
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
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
        // Search by email or phone
        Optional<User> userOpt = userRepository.findByEmail(identifier);
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByPhone(identifier);
        }

        if (userOpt.isEmpty()) {
            throw new BadCredentialsException("Invalid username or password");
        }

        User user = userOpt.get();
        if (!user.isEnabled()) {
            throw new BadCredentialsException("Account has been disabled");
        }

        if (user.getPasswordHash() == null || !passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid username or password");
        }

        UserPrincipal principal = toPrincipal(user);
        return buildAuthResponse(principal);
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
        String accessToken = tokenProvider.generateAccessToken(principal);
        String refreshToken = tokenProvider.generateRefreshToken(principal);

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .expiresInMs(accessExpirationMs)
                .user(toProfileResponse(principal))
                .build();
    }

    private UserProfileResponse toProfileResponse(UserPrincipal principal) {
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
                .roles(principal.getRoles())
                .permissions(permissions)
                .build();
    }
}

