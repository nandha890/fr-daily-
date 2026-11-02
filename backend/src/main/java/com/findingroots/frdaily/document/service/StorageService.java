package com.findingroots.frdaily.document.service;

import java.io.InputStream;

public interface StorageService {
    String storeFile(String tenantId, String filename, String contentType, InputStream data, long size);
    String getFileUrl(String storageKey);
    byte[] retrieveFile(String storageKey);
}

