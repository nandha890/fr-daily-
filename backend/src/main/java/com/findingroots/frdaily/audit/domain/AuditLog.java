package com.findingroots.frdaily.audit.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "audit_logs")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuditLog {

    @Id
    private String id;

    @Indexed
    @Builder.Default
    private Instant timestamp = Instant.now();

    @Indexed
    private String tenantId;

    private String userId;

    private String userEmail;

    private String userRole;

    @Indexed
    private String action; // e.g. LOGIN_SUCCESS, CREATE_EMPLOYEE, MODULE_TOGGLE, BACKUP_TRIGGER

    private String resourceType;

    private String resourceId;

    private String ipAddress;

    private String status; // SUCCESS, FAILED

    private String details;
}

