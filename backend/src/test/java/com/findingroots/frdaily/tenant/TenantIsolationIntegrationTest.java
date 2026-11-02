package com.findingroots.frdaily.tenant;

import com.findingroots.frdaily.config.MultiTenantMongoDatabaseFactory;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
public class TenantIsolationIntegrationTest {

    @Autowired
    private MongoTemplate mongoTemplate;

    @Autowired
    private MultiTenantMongoDatabaseFactory databaseFactory;

    @Document(collection = "test_records")
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TestRecord {
        @Id
        private String id;
        private String name;
        private String tenantOwner;
    }

    @AfterEach
    void tearDown() {
        // Clean up databases used in test
        try {
            TenantContext.setTenantId("acme");
            mongoTemplate.dropCollection(TestRecord.class);
            TenantContext.setTenantId("globex");
            mongoTemplate.dropCollection(TestRecord.class);
            TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
            mongoTemplate.dropCollection(TestRecord.class);
        } finally {
            TenantContext.clear();
        }
    }

    @Test
    @DisplayName("Verify Database-Per-Tenant Name Resolution")
    void testDatabaseNameResolution() {
        assertEquals("fr_platform_test", databaseFactory.resolveDatabaseName("PLATFORM"));
        assertEquals("fr_platform_test", databaseFactory.resolveDatabaseName(null));
        assertEquals("fr_tenant_acme", databaseFactory.resolveDatabaseName("acme"));
        assertEquals("fr_tenant_globex_corp", databaseFactory.resolveDatabaseName("globex-corp"));
    }

    @Test
    @DisplayName("Verify Strict Tenant Data Isolation: Data in Tenant A is absent in Tenant B and Platform")
    void testStrictTenantIsolation() {
        // 1. Insert record into Tenant ACME
        TenantContext.setTenantId("acme");
        TestRecord acmeRecord = TestRecord.builder()
                .name("Acme Confidential Strategy")
                .tenantOwner("acme")
                .build();
        TestRecord savedAcme = mongoTemplate.save(acmeRecord);
        assertNotNull(savedAcme.getId());

        // Verify it exists in ACME
        TestRecord foundInAcme = mongoTemplate.findById(savedAcme.getId(), TestRecord.class);
        assertNotNull(foundInAcme);
        assertEquals("Acme Confidential Strategy", foundInAcme.getName());

        // 2. Switch to Tenant GLOBEX
        TenantContext.setTenantId("globex");
        TestRecord foundInGlobex = mongoTemplate.findById(savedAcme.getId(), TestRecord.class);
        assertNull(foundInGlobex, "Acme record must NOT exist in Globex database!");
        assertEquals(0, mongoTemplate.findAll(TestRecord.class).size());

        // 3. Switch to PLATFORM
        TenantContext.setTenantId(TenantContext.PLATFORM_TENANT);
        TestRecord foundInPlatform = mongoTemplate.findById(savedAcme.getId(), TestRecord.class);
        assertNull(foundInPlatform, "Acme record must NOT exist in Platform database!");
        assertEquals(0, mongoTemplate.findAll(TestRecord.class).size());

        // 4. Insert Globex record
        TenantContext.setTenantId("globex");
        TestRecord globexRecord = TestRecord.builder()
                .name("Globex Trade Secrets")
                .tenantOwner("globex")
                .build();
        mongoTemplate.save(globexRecord);
        assertEquals(1, mongoTemplate.findAll(TestRecord.class).size());

        // 5. Verify Acme still only has 1 record
        TenantContext.setTenantId("acme");
        assertEquals(1, mongoTemplate.findAll(TestRecord.class).size());
        assertEquals("Acme Confidential Strategy", mongoTemplate.findAll(TestRecord.class).get(0).getName());
    }
}

