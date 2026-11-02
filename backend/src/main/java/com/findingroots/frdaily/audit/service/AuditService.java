package com.findingroots.frdaily.audit.service;

import com.findingroots.frdaily.audit.domain.AuditLog;
import com.findingroots.frdaily.audit.repository.AuditLogRepository;
import com.findingroots.frdaily.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    @Async
    public void recordAudit(String tenantId, String userId, String userEmail, String userRole,
                            String action, String resourceType, String resourceId,
                            String ipAddress, String status, String details) {
        String originalTenant = TenantContext.getTenantId();
        try {
            // Audit logs are stored in the respective database (or platform for cross-tenant visibility)
            AuditLog logEntry = AuditLog.builder()
                    .timestamp(Instant.now())
                    .tenantId(tenantId)
                    .userId(userId)
                    .userEmail(userEmail)
                    .userRole(userRole)
                    .action(action)
                    .resourceType(resourceType)
                    .resourceId(resourceId)
                    .ipAddress(ipAddress)
                    .status(status)
                    .details(details)
                    .build();

            auditLogRepository.save(logEntry);
            log.debug("Audit recorded: [{}] by [{}] ({})", action, userEmail, status);
        } catch (Exception ex) {
            log.error("Failed to persist audit log", ex);
        } finally {
            TenantContext.setTenantId(originalTenant);
        }
    }

    public List<AuditLog> getRecentLogs() {
        return auditLogRepository.findTop50ByOrderByTimestampDesc();
    }
}

