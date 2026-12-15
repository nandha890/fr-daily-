package com.findingroots.frdaily.platform.controller;

import com.findingroots.frdaily.common.ApiResponse;
import com.findingroots.frdaily.platform.dto.PlatformDtos.*;
import com.findingroots.frdaily.platform.service.ClientOrganizationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/platform/clients")
@RequiredArgsConstructor
@PreAuthorize("@perm.isPlatformAccess(authentication)")
@Tag(name = "Platform Client Management", description = "Finding Roots Internal Portal endpoints for onboarding, managing, and provisioning client organizations")
public class ClientOrganizationController {

    private final ClientOrganizationService clientOrganizationService;

    @GetMapping
    @Operation(summary = "List Client Organizations", description = "Retrieves all client organizations across the platform with pagination")
    public ResponseEntity<ApiResponse<List<ClientOrganizationResponse>>> listClients() {
        List<ClientOrganizationResponse> clients = clientOrganizationService.listAllClients();
        return ResponseEntity.ok(ApiResponse.ok(clients));
    }

    @GetMapping("/page")
    @Operation(summary = "Page Client Organizations", description = "Retrieves paginated client organizations")
    public ResponseEntity<ApiResponse<Page<ClientOrganizationResponse>>> pageClients(Pageable pageable) {
        Page<ClientOrganizationResponse> page = clientOrganizationService.listClients(pageable);
        return ResponseEntity.ok(ApiResponse.ok(page));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get Client Organization Details", description = "Fetches a specific client organization by ID")
    public ResponseEntity<ApiResponse<ClientOrganizationResponse>> getClientById(@PathVariable String id) {
        ClientOrganizationResponse client = clientOrganizationService.getClientById(id);
        return ResponseEntity.ok(ApiResponse.ok(client));
    }

    @PostMapping
    @Operation(summary = "Onboard New Client Organization", description = "Registers a new client, automatically provisions their isolated tenant database, and seeds their initial Super Admin account")
    public ResponseEntity<ApiResponse<ClientOrganizationResponse>> createClient(@Valid @RequestBody CreateClientRequest request) {
        ClientOrganizationResponse created = clientOrganizationService.createClient(request);
        return ResponseEntity.ok(ApiResponse.ok("Client organization created and tenant database provisioned successfully", created));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update Client Status", description = "Activates or suspends a client organization")
    public ResponseEntity<ApiResponse<ClientOrganizationResponse>> updateStatus(@PathVariable String id,
                                                                                @Valid @RequestBody UpdateClientStatusRequest request) {
        ClientOrganizationResponse updated = clientOrganizationService.updateClientStatus(id, request.getStatus());
        return ResponseEntity.ok(ApiResponse.ok("Client status updated", updated));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete Client Organization", description = "Deletes a client organization")
    public ResponseEntity<ApiResponse<Void>> deleteClient(@PathVariable String id) {
        clientOrganizationService.deleteClient(id);
        return ResponseEntity.ok(ApiResponse.ok("Client organization deleted successfully", null));
    }

    @PostMapping("/{id}/subscription")
    @Operation(summary = "Assign Subscription Plan", description = "Assigns or changes the client's subscription plan tier")
    public ResponseEntity<ApiResponse<ClientOrganizationResponse>> assignPlan(@PathVariable String id,
                                                                              @Valid @RequestBody AssignPlanRequest request) {
        ClientOrganizationResponse updated = clientOrganizationService.assignPlan(id, request.getPlanCode());
        return ResponseEntity.ok(ApiResponse.ok("Subscription plan assigned", updated));
    }

    @PutMapping("/{id}/modules")
    @Operation(summary = "Toggle Module Access", description = "Customizes individual module activation for a client organization")
    public ResponseEntity<ApiResponse<ClientOrganizationResponse>> toggleModule(@PathVariable String id,
                                                                                @Valid @RequestBody ToggleModuleRequest request) {
        ClientOrganizationResponse updated = clientOrganizationService.toggleModule(id, request.getModuleType(), request.isEnabled());
        return ResponseEntity.ok(ApiResponse.ok("Module toggle updated", updated));
    }
}

