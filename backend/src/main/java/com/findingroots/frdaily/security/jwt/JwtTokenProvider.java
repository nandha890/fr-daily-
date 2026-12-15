package com.findingroots.frdaily.security.jwt;

import com.findingroots.frdaily.security.domain.Role;
import com.findingroots.frdaily.security.domain.RolePermissionMapping;
import com.findingroots.frdaily.security.domain.UserPrincipal;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Component
public class JwtTokenProvider {

    @Value("${app.jwt.secret}")
    private String jwtSecret;

    @Value("${app.jwt.access-expiration-ms:900000}")
    private long accessExpirationMs;

    @Value("${app.jwt.refresh-expiration-ms:604800000}")
    private long refreshExpirationMs;

    private SecretKey key;

    @PostConstruct
    public void init() {
        this.key = Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
    }

    public String generateAccessToken(UserPrincipal principal) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + accessExpirationMs);

        List<String> roleNames = principal.getRoles().stream()
                .map(Role::name)
                .collect(Collectors.toList());

        List<String> permissions = principal.getRoles().stream()
                .flatMap(role -> RolePermissionMapping.getPermissions(role).stream())
                .map(Enum::name)
                .distinct()
                .collect(Collectors.toList());

        return Jwts.builder()
                .subject(principal.getId())
                .claim("email", principal.getEmail())
                .claim("phone", principal.getPhone())
                .claim("fullName", principal.getFullName())
                .claim("tenantId", principal.getTenantId())
                .claim("employeeId", principal.getEmployeeId())
                .claim("roles", roleNames)
                .claim("permissions", permissions)
                .claim("tokenType", "ACCESS")
                .issuedAt(now)
                .expiration(expiryDate)
                .signWith(key)
                .compact();
    }

    public String generateRefreshToken(UserPrincipal principal) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + refreshExpirationMs);

        return Jwts.builder()
                .subject(principal.getId())
                .claim("tenantId", principal.getTenantId())
                .claim("tokenType", "REFRESH")
                .issuedAt(now)
                .expiration(expiryDate)
                .signWith(key)
                .compact();
    }

    public Claims getClaimsFromToken(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public boolean validateToken(String authToken) {
        try {
            Jwts.parser().verifyWith(key).build().parseSignedClaims(authToken);
            return true;
        } catch (JwtException | IllegalArgumentException ex) {
            log.error("Invalid JWT token: {}", ex.getMessage());
            return false;
        }
    }

    public UserPrincipal extractUserPrincipal(String token) {
        Claims claims = getClaimsFromToken(token);
        String id = claims.getSubject();
        String email = claims.get("email", String.class);
        String phone = claims.get("phone", String.class);
        String fullName = claims.get("fullName", String.class);
        String tenantId = claims.get("tenantId", String.class);
        String employeeId = claims.get("employeeId", String.class);

        @SuppressWarnings("unchecked")
        List<String> roleStrings = claims.get("roles", List.class);
        Set<Role> roles = (roleStrings != null) ? roleStrings.stream()
                .map(Role::fromString)
                .collect(Collectors.toSet()) : Set.of();

        return UserPrincipal.builder()
                .id(id)
                .email(email)
                .phone(phone)
                .fullName(fullName)
                .tenantId(tenantId)
                .employeeId(employeeId)
                .roles(roles)
                .enabled(true)
                .build();
    }
}

