package com.findingroots.frdaily.platform.repository;

import com.findingroots.frdaily.platform.domain.ClientOrganization;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ClientOrganizationRepository extends MongoRepository<ClientOrganization, String> {
    Optional<ClientOrganization> findBySlug(String slug);
    Optional<ClientOrganization> findByContactEmail(String email);
    boolean existsBySlug(String slug);
    boolean existsByContactEmail(String email);
}

