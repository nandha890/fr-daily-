package com.findingroots.frdaily.onboarding.repository;

import com.findingroots.frdaily.onboarding.domain.OnboardingChecklist;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface OnboardingChecklistRepository extends MongoRepository<OnboardingChecklist, String> {
    Optional<OnboardingChecklist> findByEmployeeId(String employeeId);
}

