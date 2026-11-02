package com.findingroots.frdaily.document.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

@Slf4j
@Service
public class LocalStorageService implements StorageService {

    @Value("${app.storage.local-path:./uploads}")
    private String localBasePath;

    @Override
    public String storeFile(String tenantId, String filename, String contentType, InputStream data, long size) {
        try {
            String safeTenant = (tenantId != null && !tenantId.isBlank()) ? tenantId : "common";
            Path tenantDir = Paths.get(localBasePath, safeTenant);
            Files.createDirectories(tenantDir);

            String ext = filename.contains(".") ? filename.substring(filename.lastIndexOf(".")) : "";
            String uniqueName = UUID.randomUUID() + ext;
            Path filePath = tenantDir.resolve(uniqueName);

            try (FileOutputStream fos = new FileOutputStream(filePath.toFile())) {
                data.transferTo(fos);
            }

            String storageKey = safeTenant + "/" + uniqueName;
            log.info("Stored file in storage key: [{}] (size: {} bytes)", storageKey, size);
            return storageKey;
        } catch (Exception ex) {
            log.error("Failed to store file locally", ex);
            throw new RuntimeException("Storage failure: " + ex.getMessage(), ex);
        }
    }

    @Override
    public String getFileUrl(String storageKey) {
        return "/api/v1/tenant/documents/download/" + storageKey;
    }

    @Override
    public byte[] retrieveFile(String storageKey) {
        try {
            Path filePath = Paths.get(localBasePath, storageKey);
            if (!Files.exists(filePath)) {
                return new byte[0];
            }
            return Files.readAllBytes(filePath);
        } catch (Exception ex) {
            log.error("Failed to retrieve file from storage: " + storageKey, ex);
            return new byte[0];
        }
    }
}

