package com.findingroots.frdaily.hr.controller;

import com.findingroots.frdaily.common.ApiResponse;
import com.findingroots.frdaily.hr.domain.EmployeeRelationCase;
import com.findingroots.frdaily.hr.domain.HrPolicyDocument;
import com.findingroots.frdaily.hr.domain.PayrollRecord;
import com.findingroots.frdaily.hr.service.HrOperationsService;
import com.findingroots.frdaily.security.domain.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/tenant/hr")
@RequiredArgsConstructor
@Tag(name = "HR Operations", description = "Payroll management, employee relations cases, and HR policies & labour compliance")
public class HrOperationsController {

    private final HrOperationsService hrOperationsService;

    // -------------------------------------------------------------------------
    // PAYROLL MANAGEMENT
    // -------------------------------------------------------------------------

    @GetMapping("/payroll")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_HR', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "List Company Payroll Records")
    public ResponseEntity<ApiResponse<List<PayrollRecord>>> listPayroll() {
        return ResponseEntity.ok(ApiResponse.ok(hrOperationsService.listPayrollRecords()));
    }

    @GetMapping("/payroll/my")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List My Payslips")
    public ResponseEntity<ApiResponse<List<PayrollRecord>>> listMyPayroll(
            @AuthenticationPrincipal UserPrincipal principal) {
        String empId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        return ResponseEntity.ok(ApiResponse.ok(hrOperationsService.listEmployeePayroll(empId)));
    }

    @PostMapping("/payroll/generate")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_HR', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Generate Monthly Payroll From Active Employees")
    public ResponseEntity<ApiResponse<List<PayrollRecord>>> generatePayroll(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody(required = false) Map<String, Object> body) {
        String period = body != null && body.get("payPeriod") != null ? body.get("payPeriod").toString() : null;
        String actor = principal.getFullName() != null ? principal.getFullName() : principal.getUsername();
        return ResponseEntity.ok(ApiResponse.ok("Monthly payroll generated", hrOperationsService.generateMonthlyPayroll(period, actor)));
    }

    @PostMapping("/payroll")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_HR', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Create Custom Payroll Entry")
    public ResponseEntity<ApiResponse<PayrollRecord>> createPayroll(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> body) {
        String actor = principal.getFullName() != null ? principal.getFullName() : principal.getUsername();
        return ResponseEntity.ok(ApiResponse.ok("Payroll record saved", hrOperationsService.createPayrollRecord(body, actor)));
    }

    @PatchMapping("/payroll/{id}/status")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_HR', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Update Payroll Payment Status")
    public ResponseEntity<ApiResponse<PayrollRecord>> updatePayrollStatus(
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> body) {
        String status = body.get("paymentStatus") != null ? body.get("paymentStatus").toString() : "PAID";
        String notes = body.get("notes") != null ? body.get("notes").toString() : null;
        String actor = principal.getFullName() != null ? principal.getFullName() : principal.getUsername();
        return ResponseEntity.ok(ApiResponse.ok("Payroll status updated", hrOperationsService.updatePayrollStatus(id, status, notes, actor)));
    }

    // -------------------------------------------------------------------------
    // EMPLOYEE RELATIONS (Issues, Complaints, Conflicts)
    // -------------------------------------------------------------------------

    @GetMapping("/relations")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_HR', 'CLIENT_RM2', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "List Employee Relations Cases")
    public ResponseEntity<ApiResponse<List<EmployeeRelationCase>>> listRelations() {
        return ResponseEntity.ok(ApiResponse.ok(hrOperationsService.listRelationCases()));
    }

    @PostMapping("/relations")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Create Employee Issue or Conflict Case")
    public ResponseEntity<ApiResponse<EmployeeRelationCase>> createRelation(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> body) {
        String actor = principal.getFullName() != null ? principal.getFullName() : principal.getUsername();
        return ResponseEntity.ok(ApiResponse.ok("Employee relation case logged", hrOperationsService.createRelationCase(body, actor)));
    }

    @PatchMapping("/relations/{id}")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_HR', 'CLIENT_RM2', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Update or Resolve Employee Relation Case")
    public ResponseEntity<ApiResponse<EmployeeRelationCase>> updateRelation(
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> body) {
        String actor = principal.getFullName() != null ? principal.getFullName() : principal.getUsername();
        return ResponseEntity.ok(ApiResponse.ok("Case updated", hrOperationsService.updateRelationCase(id, body, actor)));
    }

    // -------------------------------------------------------------------------
    // HR POLICIES & LABOUR LAW COMPLIANCE
    // -------------------------------------------------------------------------

    @GetMapping("/policies")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List Company HR Policies & Labour Compliance Rules")
    public ResponseEntity<ApiResponse<List<HrPolicyDocument>>> listPolicies() {
        return ResponseEntity.ok(ApiResponse.ok(hrOperationsService.listPolicies()));
    }

    @PostMapping("/policies")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_HR', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Publish New HR Policy")
    public ResponseEntity<ApiResponse<HrPolicyDocument>> createPolicy(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> body) {
        String actor = principal.getFullName() != null ? principal.getFullName() : principal.getUsername();
        return ResponseEntity.ok(ApiResponse.ok("HR policy published", hrOperationsService.createPolicy(body, actor)));
    }

    @PatchMapping("/policies/{id}")
    @PreAuthorize("hasAnyRole('CLIENT_SUPER_ADMIN', 'CLIENT_ADMIN', 'CLIENT_HR', 'FR_SUPER_ADMIN', 'FR_ADMIN')")
    @Operation(summary = "Update HR Policy or Compliance Status")
    public ResponseEntity<ApiResponse<HrPolicyDocument>> updatePolicy(
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> body) {
        String actor = principal.getFullName() != null ? principal.getFullName() : principal.getUsername();
        return ResponseEntity.ok(ApiResponse.ok("HR policy updated", hrOperationsService.updatePolicy(id, body, actor)));
    }
}

