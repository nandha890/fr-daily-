package com.findingroots.frdaily.config;

import com.findingroots.frdaily.tenant.TenantContext;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoDatabase;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.mongodb.core.SimpleMongoClientDatabaseFactory;

/**
 * Custom MongoDatabaseFactory that dynamically routes database queries to the client-isolated database
 * or platform database based on TenantContext.
 */
@Slf4j
public class MultiTenantMongoDatabaseFactory extends SimpleMongoClientDatabaseFactory {

    private final String platformDatabaseName;
    public static final String TENANT_DB_PREFIX = "fr_tenant_";

    public MultiTenantMongoDatabaseFactory(MongoClient mongoClient, String defaultDatabaseName) {
        super(mongoClient, defaultDatabaseName);
        this.platformDatabaseName = defaultDatabaseName;
    }

    @Override
    public MongoDatabase getMongoDatabase() {
        String tenantId = TenantContext.getTenantId();
        String targetDbName = resolveDatabaseName(tenantId);
        log.trace("Routing MongoDB operation to database: [{}] (tenant: [{}])", targetDbName, tenantId);
        return getMongoClient().getDatabase(targetDbName);
    }

    public String resolveDatabaseName(String tenantId) {
        if (tenantId == null || TenantContext.PLATFORM_TENANT.equalsIgnoreCase(tenantId)) {
            return platformDatabaseName;
        }
        return TENANT_DB_PREFIX + TenantContext.sanitizeTenantSlug(tenantId);
    }

    public String getPlatformDatabaseName() {
        return platformDatabaseName;
    }
}

