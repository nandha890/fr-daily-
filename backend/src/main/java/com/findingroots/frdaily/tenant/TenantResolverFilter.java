package com.findingroots.frdaily.tenant;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Filter that executes early in the filter chain to resolve tenant context from HTTP headers or subdomain.
 */
@Slf4j
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class TenantResolverFilter extends OncePerRequestFilter {

    public static final String TENANT_HEADER = "X-Tenant-ID";

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        try {
            String tenantId = resolveTenant(request);
            TenantContext.setTenantId(tenantId);
            log.trace("Resolved tenant context: {} for URI: {}", TenantContext.getTenantId(), request.getRequestURI());
            
            // Mirror tenant back in response header for client transparency
            response.setHeader("X-Resolved-Tenant", TenantContext.getTenantId());
            filterChain.doFilter(request, response);
        } finally {
            TenantContext.clear();
        }
    }

    private String resolveTenant(HttpServletRequest request) {
        // 1. Check explicitly provided X-Tenant-ID header
        String headerTenant = request.getHeader(TENANT_HEADER);
        if (headerTenant != null && !headerTenant.trim().isEmpty()) {
            return headerTenant.trim();
        }

        // 2. Check Host header for subdomain (e.g., acme.frdaily.com or acme.localhost)
        String host = request.getHeader("Host");
        if (host != null) {
            String cleanHost = host.split(":")[0];
            // If it's an IPv4 address (like 127.0.0.1) or localhost, it's not a tenant subdomain
            if (!cleanHost.matches("^\\d+\\.\\d+\\.\\d+\\.\\d+$") && !cleanHost.equalsIgnoreCase("localhost")) {
                String[] parts = cleanHost.split("\\.");
                if (parts.length >= 3 && !parts[0].equalsIgnoreCase("www") && !parts[0].equalsIgnoreCase("api")) {
                    return parts[0];
                } else if (parts.length == 2 && parts[1].equalsIgnoreCase("localhost")) {
                    return parts[0];
                }
            }
        }

        // 3. Fallback to default PLATFORM database
        return TenantContext.PLATFORM_TENANT;
    }
}

