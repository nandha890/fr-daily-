package com.findingroots.frdaily.config;

import com.mongodb.ConnectionString;
import com.mongodb.MongoClientSettings;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.mongo.MongoClientSettingsBuilderCustomizer;
import org.springframework.boot.autoconfigure.mongo.MongoProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.convert.MappingMongoConverter;

@Configuration
public class MultiTenantMongoConfig {

    @Value("${spring.data.mongodb.database:fr_platform}")
    private String defaultDatabaseName;

    @Bean
    public MongoClient mongoClient(MongoProperties properties,
                                   ObjectProvider<MongoClientSettingsBuilderCustomizer> builderCustomizers,
                                   ObjectProvider<MongoClientSettings> settings) {
        MongoClientSettings clientSettings = settings.getIfAvailable();
        if (clientSettings != null) {
            return MongoClients.create(clientSettings);
        }

        MongoClientSettings.Builder builder = MongoClientSettings.builder();
        String uri = properties.determineUri();
        if (uri != null) {
            builder.applyConnectionString(new ConnectionString(uri));
        } else {
            String host = properties.getHost() != null ? properties.getHost() : "localhost";
            int port = properties.getPort() != null ? properties.getPort() : 27017;
            builder.applyConnectionString(new ConnectionString("mongodb://" + host + ":" + port));
        }

        builderCustomizers.orderedStream().forEach(customizer -> customizer.customize(builder));
        return MongoClients.create(builder.build());
    }

    @Bean
    @Primary
    public MultiTenantMongoDatabaseFactory mongoDatabaseFactory(MongoClient mongoClient) {
        return new MultiTenantMongoDatabaseFactory(mongoClient, defaultDatabaseName);
    }

    @Bean
    @Primary
    public MongoTemplate mongoTemplate(MultiTenantMongoDatabaseFactory mongoDatabaseFactory, MappingMongoConverter converter) {
        return new MongoTemplate(mongoDatabaseFactory, converter);
    }
}
