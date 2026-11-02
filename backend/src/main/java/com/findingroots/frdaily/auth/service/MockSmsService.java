package com.findingroots.frdaily.auth.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
public class MockSmsService implements SmsService {

    private final Map<String, String> lastSentOtpMap = new ConcurrentHashMap<>();

    @Override
    public void sendOtp(String phoneNumber, String otp) {
        lastSentOtpMap.put(phoneNumber, otp);
        log.info("=================================================");
        log.info("[MOCK SMS GATEWAY] Sent OTP to {}: {}", phoneNumber, otp);
        log.info("=================================================");
    }

    @Override
    public String getLastSentOtp(String phoneNumber) {
        return lastSentOtpMap.get(phoneNumber);
    }
}

