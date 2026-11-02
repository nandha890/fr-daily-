package com.findingroots.frdaily.auth.service;

public interface SmsService {
    void sendOtp(String phoneNumber, String otp);
    String getLastSentOtp(String phoneNumber);
}

