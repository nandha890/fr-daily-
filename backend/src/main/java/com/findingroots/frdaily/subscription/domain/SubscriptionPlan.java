package com.findingroots.frdaily.subscription.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

@Document(collection = "subscription_plans")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SubscriptionPlan {

    @Id
    private String id;

    @Indexed(unique = true)
    private String planCode; // FR_DAILY_ESSENTIAL, FR_DAILY_CORE, FR_DAILY_PREMIUM

    private String name;

    private String description;

    private double priceMonthly;

    private double priceYearly;

    private int maxEmployees;

    @Builder.Default
    private Set<ModuleType> includedModules = new HashSet<>();

    @Builder.Default
    private boolean active = true;

    @Builder.Default
    private Instant createdAt = Instant.now();
}

