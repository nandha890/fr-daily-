package com.findingroots.frdaily.audit.repository;

import com.findingroots.frdaily.audit.domain.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AuditLogRepository extends MongoRepository<AuditLog, String> {
    Page<AuditLog> findByTenantIdOrderByTimestampDesc(String tenantId, Pageable pageable);
    List<AuditLog> findTop50ByOrderByTimestampDesc();
}

