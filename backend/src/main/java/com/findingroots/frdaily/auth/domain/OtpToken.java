package com.findingroots.frdaily.auth.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "otp_tokens")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OtpToken {

    @Id
    private String id;

    @Indexed(unique = true)
    private String phone;

    private String otpHash;

    private Instant expiresAt;

    private int attempts;

    private Instant cooldownUntil;

    private boolean verified;

    public boolean isExpired() {
        return expiresAt != null && Instant.now().isAfter(expiresAt);
    }

    public boolean isInCooldown() {
        return cooldownUntil != null && Instant.now().isBefore(cooldownUntil);
    }

    public boolean hasExceededMaxAttempts(int maxAttempts) {
        return attempts >= maxAttempts;
    }
}

