package com.findingroots.frdaily.auth.repository;

import com.findingroots.frdaily.auth.domain.OtpToken;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface OtpTokenRepository extends MongoRepository<OtpToken, String> {
    Optional<OtpToken> findByPhone(String phone);
    void deleteByPhone(String phone);
}

