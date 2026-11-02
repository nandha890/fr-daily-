package com.findingroots.frdaily.employee.controller;

import com.findingroots.frdaily.common.ApiResponse;
import com.findingroots.frdaily.employee.dto.EmployeeDtos.*;
import com.findingroots.frdaily.employee.service.EmployeeService;
import com.findingroots.frdaily.subscription.annotation.RequiresModule;
import com.findingroots.frdaily.subscription.domain.ModuleType;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/tenant/employees")
@RequiredArgsConstructor
@RequiresModule(ModuleType.PEOPLE)
@Tag(name = "Employee & People Management", description = "Endpoints for employee directory, staff profiles, and organizational hierarchy trees")
public class EmployeeController {

    private final EmployeeService employeeService;

    @GetMapping
    @PreAuthorize("@perm.can(authentication, 'PEOPLE', 'VIEW')")
    @Operation(summary = "List Employees", description = "Retrieves employee directory for the current tenant with optional department and status filters")
    public ResponseEntity<ApiResponse<List<EmployeeResponse>>> listEmployees(
            @RequestParam(required = false) String department,
            @RequestParam(required = false) String status) {
        List<EmployeeResponse> employees = employeeService.listEmployees(department, status);
        return ResponseEntity.ok(ApiResponse.ok(employees));
    }

    @GetMapping("/{id}")
    @PreAuthorize("@perm.isSelfOrCan(authentication, #id, 'PEOPLE', 'VIEW')")
    @Operation(summary = "Get Employee Profile", description = "Retrieves detailed profile for an employee")
    public ResponseEntity<ApiResponse<EmployeeResponse>> getEmployeeById(@PathVariable String id) {
        EmployeeResponse employee = employeeService.getEmployeeById(id);
        return ResponseEntity.ok(ApiResponse.ok(employee));
    }

    @PostMapping
    @PreAuthorize("@perm.can(authentication, 'PEOPLE', 'EDIT')")
    @Operation(summary = "Create Employee", description = "Adds a new employee to the organization, assigns employeeId, and creates user credentials")
    public ResponseEntity<ApiResponse<EmployeeResponse>> createEmployee(@Valid @RequestBody CreateEmployeeRequest request) {
        EmployeeResponse employee = employeeService.createEmployee(request);
        return ResponseEntity.ok(ApiResponse.ok("Employee created successfully", employee));
    }

    @PutMapping("/{id}")
    @PreAuthorize("@perm.can(authentication, 'PEOPLE', 'EDIT')")
    @Operation(summary = "Update Employee", description = "Updates details, department, roles, or reporting manager for an employee")
    public ResponseEntity<ApiResponse<EmployeeResponse>> updateEmployee(
            @PathVariable String id,
            @Valid @RequestBody UpdateEmployeeRequest request) {
        EmployeeResponse employee = employeeService.updateEmployee(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Employee updated successfully", employee));
    }

    @GetMapping("/org-tree")
    @PreAuthorize("@perm.can(authentication, 'PEOPLE', 'VIEW')")
    @Operation(summary = "Get Org Tree Hierarchy", description = "Generates a tree representation of reporting managers and team structures")
    public ResponseEntity<ApiResponse<List<OrgNodeResponse>>> getOrgTree() {
        List<OrgNodeResponse> tree = employeeService.getOrgTree();
        return ResponseEntity.ok(ApiResponse.ok(tree));
    }
}

