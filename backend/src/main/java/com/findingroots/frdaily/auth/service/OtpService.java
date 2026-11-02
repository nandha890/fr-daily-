package com.findingroots.frdaily.auth.service;

import com.findingroots.frdaily.auth.domain.OtpToken;
import com.findingroots.frdaily.auth.repository.OtpTokenRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class OtpService {

    private final OtpTokenRepository otpTokenRepository;
    private final SmsService smsService;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${app.otp.expiry-seconds:300}")
    private long expirySeconds;

    @Value("${app.otp.max-attempts:3}")
    private int maxAttempts;

    @Value("${app.otp.cooldown-seconds:60}")
    private long cooldownSeconds;

    public void sendOtp(String rawPhone) {
        String phone = normalizePhone(rawPhone);
        Optional<OtpToken> existingOpt = otpTokenRepository.findByPhone(phone);

        if (existingOpt.isPresent()) {
            OtpToken existing = existingOpt.get();
            if (existing.isInCooldown()) {
                throw new IllegalStateException("OTP request cooldown in effect. Please wait before requesting another OTP.");
            }
        }

        // Generate 6 digit numeric code
        String otpCode = String.format("%06d", secureRandom.nextInt(1_000_000));
        String hashedOtp = passwordEncoder.encode(otpCode);

        Instant now = Instant.now();
        OtpToken otpToken = existingOpt.orElseGet(() -> OtpToken.builder().phone(phone).build());
        otpToken.setOtpHash(hashedOtp);
        otpToken.setExpiresAt(now.plusSeconds(expirySeconds));
        otpToken.setCooldownUntil(now.plusSeconds(cooldownSeconds));
        otpToken.setAttempts(0);
        otpToken.setVerified(false);

        otpTokenRepository.save(otpToken);
        smsService.sendOtp(phone, otpCode);
    }

    public boolean verifyOtp(String rawPhone, String rawOtp) {
        String phone = normalizePhone(rawPhone);
        OtpToken token = otpTokenRepository.findByPhone(phone)
                .orElseThrow(() -> new IllegalArgumentException("No active OTP request found for this phone number."));

        if (token.isExpired()) {
            throw new IllegalStateException("OTP has expired. Please request a new one.");
        }

        if (token.hasExceededMaxAttempts(maxAttempts)) {
            throw new IllegalStateException("Maximum OTP verification attempts exceeded. Please request a new one.");
        }

        token.setAttempts(token.getAttempts() + 1);

        if (!passwordEncoder.matches(rawOtp, token.getOtpHash())) {
            otpTokenRepository.save(token);
            throw new IllegalArgumentException("Invalid OTP entered. Remaining attempts: " + (maxAttempts - token.getAttempts()));
        }

        token.setVerified(true);
        otpTokenRepository.save(token);
        return true;
    }

    public static String normalizePhone(String raw) {
        if (raw == null) return "";
        return raw.replaceAll("[^0-9+]", "").trim();
    }
}

