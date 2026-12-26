package com.findingroots.frdaily.auth.controller;

import com.findingroots.frdaily.auth.dto.AuthDtos.*;
import com.findingroots.frdaily.auth.service.AuthService;
import com.findingroots.frdaily.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication & Identity", description = "Endpoints for Phone OTP authentication, password login, token refresh, and user profile")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/otp/send")
    @Operation(summary = "Send Phone OTP", description = "Generates and sends a 6-digit OTP to the client's phone number")
    public ResponseEntity<ApiResponse<String>> sendOtp(@Valid @RequestBody SendOtpRequest request) {
        authService.sendOtp(request.getPhone());
        return ResponseEntity.ok(ApiResponse.ok("OTP has been sent successfully to your phone", request.getPhone()));
    }

    @PostMapping("/otp/verify")
    @Operation(summary = "Verify Phone OTP & Login", description = "Verifies 6-digit OTP, authenticates returning clients, or auto-registers first-time clients")
    public ResponseEntity<ApiResponse<AuthResponse>> verifyOtp(@Valid @RequestBody VerifyOtpRequest request) {
        AuthResponse response = authService.verifyOtpAndLogin(request.getPhone(), request.getOtp());
        return ResponseEntity.ok(ApiResponse.ok("Authentication successful", response));
    }

    @PostMapping("/login")
    @Operation(summary = "Password Login", description = "Authenticates Finding Roots internal staff or tenant users via email/phone and password")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.loginWithPassword(request.getIdentifier(), request.getPassword());
        return ResponseEntity.ok(ApiResponse.ok("Login successful", response));
    }

    @PostMapping("/register")
    @Operation(summary = "Employee Registration", description = "Allows an employee to sign up after RBAC authorization by their client administrator")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.registerEmployee(request);
        return ResponseEntity.ok(ApiResponse.ok("Registration successful. Account mapped to company.", response));
    }

    @PutMapping("/login-access")
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_TECH_LOGIN', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Toggle Login Access", description = "Allows client administrator to grant or revoke login access for an employee")
    public ResponseEntity<ApiResponse<Boolean>> toggleLoginAccess(@RequestParam String email, @RequestParam boolean enabled) {
        boolean result = authService.updateLoginAccess(email, enabled);
        return ResponseEntity.ok(ApiResponse.ok("Login access updated", result));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Refresh Access Token", description = "Exchanges a valid refresh token for a newly issued access token")
    public ResponseEntity<ApiResponse<AuthResponse>> refresh(@Valid @RequestBody RefreshTokenRequest request) {
        AuthResponse response = authService.refreshAccessToken(request.getRefreshToken());
        return ResponseEntity.ok(ApiResponse.ok("Token refreshed successfully", response));
    }

    @GetMapping("/me")
    @Operation(summary = "Get Current User Profile", description = "Retrieves profile and permissions of the currently authenticated principal")
    public ResponseEntity<ApiResponse<UserProfileResponse>> getCurrentUser() {
        UserProfileResponse response = authService.getCurrentUserProfile();
        return ResponseEntity.ok(ApiResponse.ok(response));
    }
}

