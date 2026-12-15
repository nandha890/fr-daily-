package com.findingroots.frdaily.platform.domain;

import com.findingroots.frdaily.subscription.domain.ModuleType;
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

@Document(collection = "client_organizations")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ClientOrganization {

    @Id
    private String id;

    private String name;

    @Indexed(unique = true)
    private String slug; // e.g. "acme"

    @Indexed(unique = true)
    private String contactEmail;

    private String contactPhone;

    private String industry;

    private int employeeCount;

    private String planCode; // FR_DAILY_ESSENTIAL, FR_DAILY_CORE, FR_DAILY_PREMIUM

    @Builder.Default
    private Set<ModuleType> enabledModules = new HashSet<>();

    @Builder.Default
    private String status = "ACTIVE"; // ACTIVE, SUSPENDED

    @Builder.Default
    private boolean geofenceEnabled = true;

    @Builder.Default
    private String officeLocationName = "Main Logistics HQ (Hyderabad)";

    @Builder.Default
    private double officeLatitude = 17.3850;

    @Builder.Default
    private double officeLongitude = 78.4867;

    @Builder.Default
    private double geofenceRadiusMeters = 500.0;

    @Builder.Default
    private String dateFormat = "IN"; // IN (DD/MM/YYYY) or US (MM/DD/YYYY)

    @Builder.Default
    private Instant createdAt = Instant.now();

    @Builder.Default
    private Instant updatedAt = Instant.now();
}

