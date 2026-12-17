package com.findingroots.frdaily.hr.service;

import com.findingroots.frdaily.employee.domain.Employee;
import com.findingroots.frdaily.employee.repository.EmployeeRepository;
import com.findingroots.frdaily.hr.domain.EmployeeRelationCase;
import com.findingroots.frdaily.hr.domain.HrPolicyDocument;
import com.findingroots.frdaily.hr.domain.PayrollRecord;
import com.findingroots.frdaily.hr.repository.EmployeeRelationCaseRepository;
import com.findingroots.frdaily.hr.repository.HrPolicyDocumentRepository;
import com.findingroots.frdaily.hr.repository.PayrollRecordRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class HrOperationsService {

    private final PayrollRecordRepository payrollRepository;
    private final EmployeeRelationCaseRepository relationCaseRepository;
    private final HrPolicyDocumentRepository policyRepository;
    private final EmployeeRepository employeeRepository;

    // -------------------------------------------------------------------------
    // 1. PAYROLL MANAGEMENT
    // -------------------------------------------------------------------------

    public List<PayrollRecord> listPayrollRecords() {
        List<PayrollRecord> records = payrollRepository.findAllByOrderByCreatedAtDesc();
        if (records.isEmpty()) {
            String defaultPeriod = currentPayPeriodLabel();
            generateMonthlyPayroll(defaultPeriod, "System Auto-Sync");
            records = payrollRepository.findAllByOrderByCreatedAtDesc();
        }
        return records;
    }

    public List<PayrollRecord> listEmployeePayroll(String employeeId) {
        return payrollRepository.findByEmployeeIdOrderByCreatedAtDesc(employeeId);
    }

    public List<PayrollRecord> generateMonthlyPayroll(String payPeriod, String processedBy) {
        String period = (payPeriod != null && !payPeriod.isBlank()) ? payPeriod.trim() : currentPayPeriodLabel();
        List<Employee> employees = employeeRepository.findAll();
        Instant now = Instant.now();
        int seq = (int) payrollRepository.count() + 1;

        for (Employee emp : employees) {
            if ("EXITED".equalsIgnoreCase(emp.getStatus()) || "TERMINATED".equalsIgnoreCase(emp.getStatus())) {
                continue;
            }
            String empId = emp.getEmployeeId();
            if (empId == null || empId.isBlank()) {
                continue;
            }
            if (payrollRepository.findByEmployeeIdAndPayPeriod(empId, period).isPresent()) {
                continue;
            }

            double annualCtc = emp.getAnnualCtc() > 0 ? emp.getAnnualCtc() : 600000.0;
            double monthlyGross = Math.round((annualCtc / 12.0) * 100.0) / 100.0;
            double basicSalary = Math.round((monthlyGross * 0.60) * 100.0) / 100.0;
            double allowances = Math.round((monthlyGross * 0.40) * 100.0) / 100.0;
            double deductions = Math.round((monthlyGross * 0.12) * 100.0) / 100.0; // PF + Professional & Income Tax
            double netSalary = Math.round((basicSalary + allowances - deductions) * 100.0) / 100.0;

            PayrollRecord rec = PayrollRecord.builder()
                    .employeeId(empId)
                    .employeeName(emp.getFullName())
                    .department(emp.getDepartment() != null ? emp.getDepartment() : "Operations")
                    .designation(emp.getDesignation() != null ? emp.getDesignation() : "Staff")
                    .payPeriod(period)
                    .payslipNumber(String.format("PAY-%d-%03d", LocalDate.now().getYear(), seq++))
                    .basicSalary(basicSalary)
                    .allowances(allowances)
                    .deductions(deductions)
                    .netSalary(netSalary)
                    .paymentStatus("PROCESSED")
                    .processedBy(processedBy)
                    .notes("Monthly salary calculated with PF and tax deductions.")
                    .createdAt(now)
                    .updatedAt(now)
                    .build();
            payrollRepository.save(rec);
        }

        return payrollRepository.findAllByOrderByCreatedAtDesc();
    }

    public PayrollRecord createPayrollRecord(Map<String, Object> body, String processedBy) {
        String empId = strVal(body.get("employeeId"), "EMP-001");
        Employee emp = employeeRepository.findByEmployeeId(empId).orElse(null);

        String employeeName = strVal(body.get("employeeName"), emp != null ? emp.getFullName() : empId);
        String department = strVal(body.get("department"), emp != null && emp.getDepartment() != null ? emp.getDepartment() : "Operations");
        String designation = strVal(body.get("designation"), emp != null && emp.getDesignation() != null ? emp.getDesignation() : "Employee");
        String payPeriod = strVal(body.get("payPeriod"), currentPayPeriodLabel());

        double basicSalary = numVal(body.get("basicSalary"), 30000);
        double allowances = numVal(body.get("allowances"), 15000);
        double deductions = numVal(body.get("deductions"), 4500);
        double netSalary = Math.max(0, Math.round((basicSalary + allowances - deductions) * 100.0) / 100.0);
        String status = strVal(body.get("paymentStatus"), "PROCESSED").toUpperCase(Locale.ROOT);
        String notes = strVal(body.get("notes"), "Salary record added by HR.");

        Instant now = Instant.now();
        PayrollRecord record = PayrollRecord.builder()
                .employeeId(empId)
                .employeeName(employeeName)
                .department(department)
                .designation(designation)
                .payPeriod(payPeriod)
                .payslipNumber("PAY-" + LocalDate.now().getYear() + "-" + String.format("%03d", payrollRepository.count() + 1))
                .basicSalary(basicSalary)
                .allowances(allowances)
                .deductions(deductions)
                .netSalary(netSalary)
                .paymentStatus(status)
                .paidAt("PAID".equals(status) ? now : null)
                .processedBy(processedBy)
                .notes(notes)
                .createdAt(now)
                .updatedAt(now)
                .build();

        return payrollRepository.save(record);
    }

    public PayrollRecord updatePayrollStatus(String id, String paymentStatus, String notes, String processedBy) {
        PayrollRecord record = payrollRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Payroll record not found: " + id));
        String cleanStatus = (paymentStatus != null && !paymentStatus.isBlank())
                ? paymentStatus.trim().toUpperCase(Locale.ROOT)
                : "PAID";
        record.setPaymentStatus(cleanStatus);
        if ("PAID".equals(cleanStatus)) {
            record.setPaidAt(Instant.now());
        }
        if (notes != null && !notes.isBlank()) {
            record.setNotes(notes.trim());
        }
        record.setProcessedBy(processedBy);
        record.setUpdatedAt(Instant.now());
        return payrollRepository.save(record);
    }

    // -------------------------------------------------------------------------
    // 2. EMPLOYEE RELATIONS (Issues, Complaints & Conflicts)
    // -------------------------------------------------------------------------

    public List<EmployeeRelationCase> listRelationCases() {
        List<EmployeeRelationCase> cases = relationCaseRepository.findAllByOrderByCreatedAtDesc();
        if (cases.isEmpty()) {
            seedStarterRelations();
            cases = relationCaseRepository.findAllByOrderByCreatedAtDesc();
        }
        return cases;
    }

    public EmployeeRelationCase createRelationCase(Map<String, Object> body, String assignedHrName) {
        String empId = strVal(body.get("employeeId"), "EMP-001");
        Employee emp = employeeRepository.findByEmployeeId(empId).orElse(null);

        String employeeName = strVal(body.get("employeeName"), emp != null ? emp.getFullName() : empId);
        String department = strVal(body.get("department"), emp != null && emp.getDepartment() != null ? emp.getDepartment() : "Operations");
        String category = strVal(body.get("category"), "WORKPLACE_ISSUE").toUpperCase(Locale.ROOT);
        String title = strVal(body.get("title"), "Employee Support Case");
        String description = strVal(body.get("description"), "Issue logged for HR review.");
        String priority = strVal(body.get("priority"), "MEDIUM").toUpperCase(Locale.ROOT);

        Instant now = Instant.now();
        EmployeeRelationCase relationCase = EmployeeRelationCase.builder()
                .caseCode("REL-" + (100 + relationCaseRepository.count() + 1))
                .employeeId(empId)
                .employeeName(employeeName)
                .department(department)
                .category(category)
                .title(title)
                .description(description)
                .priority(priority)
                .status("OPEN")
                .assignedHrName(assignedHrName)
                .resolutionNotes("")
                .createdAt(now)
                .updatedAt(now)
                .build();

        return relationCaseRepository.save(relationCase);
    }

    public EmployeeRelationCase updateRelationCase(String id, Map<String, Object> body, String hrName) {
        EmployeeRelationCase existing = relationCaseRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Employee relation case not found: " + id));
        if (body.get("status") != null) {
            existing.setStatus(body.get("status").toString().trim().toUpperCase(Locale.ROOT));
        }
        if (body.get("priority") != null) {
            existing.setPriority(body.get("priority").toString().trim().toUpperCase(Locale.ROOT));
        }
        if (body.get("resolutionNotes") != null) {
            existing.setResolutionNotes(body.get("resolutionNotes").toString().trim());
        }
        existing.setAssignedHrName(hrName);
        existing.setUpdatedAt(Instant.now());
        return relationCaseRepository.save(existing);
    }

    // -------------------------------------------------------------------------
    // 3. HR POLICIES & LABOUR LAW COMPLIANCE
    // -------------------------------------------------------------------------

    public List<HrPolicyDocument> listPolicies() {
        List<HrPolicyDocument> list = policyRepository.findAllByOrderByCreatedAtDesc();
        if (list.isEmpty()) {
            seedStarterPolicies();
            list = policyRepository.findAllByOrderByCreatedAtDesc();
        }
        return list;
    }

    public HrPolicyDocument createPolicy(Map<String, Object> body, String updatedBy) {
        int staffCount = (int) Math.max(1, employeeRepository.count());
        Instant now = Instant.now();
        HrPolicyDocument policy = HrPolicyDocument.builder()
                .policyCode("POL-" + String.format("%03d", policyRepository.count() + 1))
                .title(strVal(body.get("title"), "Company HR Policy"))
                .category(strVal(body.get("category"), "LABOUR_LAW").toUpperCase(Locale.ROOT))
                .summary(strVal(body.get("summary"), "Company workplace rules and employee guidelines."))
                .details(strVal(body.get("details"), ""))
                .effectiveDate(strVal(body.get("effectiveDate"), LocalDate.now().toString()))
                .acknowledgedCount((int) numVal(body.get("acknowledgedCount"), staffCount))
                .totalEmployees(staffCount)
                .complianceStatus(strVal(body.get("complianceStatus"), "COMPLIANT").toUpperCase(Locale.ROOT))
                .updatedBy(updatedBy)
                .createdAt(now)
                .updatedAt(now)
                .build();
        return policyRepository.save(policy);
    }

    public HrPolicyDocument updatePolicy(String id, Map<String, Object> body, String updatedBy) {
        HrPolicyDocument existing = policyRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Policy not found: " + id));
        if (body.get("title") != null) existing.setTitle(body.get("title").toString().trim());
        if (body.get("category") != null) existing.setCategory(body.get("category").toString().trim().toUpperCase(Locale.ROOT));
        if (body.get("summary") != null) existing.setSummary(body.get("summary").toString().trim());
        if (body.get("details") != null) existing.setDetails(body.get("details").toString().trim());
        if (body.get("complianceStatus") != null) existing.setComplianceStatus(body.get("complianceStatus").toString().trim().toUpperCase(Locale.ROOT));
        if (body.get("effectiveDate") != null) existing.setEffectiveDate(body.get("effectiveDate").toString().trim());
        existing.setUpdatedBy(updatedBy);
        existing.setUpdatedAt(Instant.now());
        return policyRepository.save(existing);
    }

    private void seedStarterRelations() {
        Instant now = Instant.now();
        relationCaseRepository.save(EmployeeRelationCase.builder()
                .caseCode("REL-101")
                .employeeId("EMP-001")
                .employeeName("Nandha")
                .department("Logistics & Supply Chain")
                .category("WORKPLACE_ISSUE")
                .title("Shift Handover Timing Clarification")
                .description("Employee requested clearer overlap timing between morning and afternoon warehouse shifts.")
                .priority("LOW")
                .status("RESOLVED")
                .assignedHrName("Priya Nair (HR Manager)")
                .resolutionNotes("Updated shift handover window to 15 minutes with Reporting Manager approval.")
                .createdAt(now)
                .updatedAt(now)
                .build());
    }

    private void seedStarterPolicies() {
        int staffCount = (int) Math.max(1, employeeRepository.count());
        Instant now = Instant.now();
        policyRepository.saveAll(List.of(
                HrPolicyDocument.builder()
                        .policyCode("POL-001")
                        .title("Working Hours, Overtime & Weekly Rest Compliance")
                        .category("LABOUR_LAW")
                        .summary("Defines standard 8-9 hour daily shift rules, weekly off days, and overtime calculation per Indian Labour Code.")
                        .details("All employees must clock in and clock out once daily with live GPS saved. Shifts under 4 hours count as half day; over 9 hours qualify for overtime review.")
                        .effectiveDate("2026-01-01")
                        .acknowledgedCount(staffCount)
                        .totalEmployees(staffCount)
                        .complianceStatus("COMPLIANT")
                        .updatedBy("Priya Nair (HR Manager)")
                        .createdAt(now)
                        .updatedAt(now)
                        .build(),
                HrPolicyDocument.builder()
                        .policyCode("POL-002")
                        .title("Leave, Public Holiday & Emergency Absence Policy")
                        .category("LEAVE_ATTENDANCE")
                        .summary("Simple rules for Casual (12 days), Sick (10 days), and Earned (15 days) annual leave balances and approvals.")
                        .details("Employees submit leave requests to their Reporting Manager. Managers review Reporting Manager requests, and HR coordinates company holiday calendars.")
                        .effectiveDate("2026-01-01")
                        .acknowledgedCount(staffCount)
                        .totalEmployees(staffCount)
                        .complianceStatus("COMPLIANT")
                        .updatedBy("Priya Nair (HR Manager)")
                        .createdAt(now)
                        .updatedAt(now)
                        .build(),
                HrPolicyDocument.builder()
                        .policyCode("POL-003")
                        .title("Workplace Conduct, Grievance & Anti-Harassment (POSH)")
                        .category("CODE_OF_CONDUCT")
                        .summary("Zero-tolerance workplace safety, fair complaint handling, and confidential conflict resolution process.")
                        .details("Any staff member can raise a workplace concern with HR. HR reviews every issue within 48 hours and documents fair conflict resolution.")
                        .effectiveDate("2026-01-01")
                        .acknowledgedCount(staffCount)
                        .totalEmployees(staffCount)
                        .complianceStatus("COMPLIANT")
                        .updatedBy("Priya Nair (HR Manager)")
                        .createdAt(now)
                        .updatedAt(now)
                        .build(),
                HrPolicyDocument.builder()
                        .policyCode("POL-004")
                        .title("Statutory Payroll, PF & Minimum Wages Compliance")
                        .category("PAYROLL_BENEFITS")
                        .summary("Ensures on-time monthly salary payout, Provident Fund (PF), TDS deductions, and full & final exit settlements.")
                        .details("Salaries are processed by the last working day of each month with itemized digital payslips and statutory deductions.")
                        .effectiveDate("2026-01-01")
                        .acknowledgedCount(staffCount)
                        .totalEmployees(staffCount)
                        .complianceStatus("COMPLIANT")
                        .updatedBy("Priya Nair (HR Manager)")
                        .createdAt(now)
                        .updatedAt(now)
                        .build()
        ));
        log.info("Seeded starter HR Policies & Labour Law Compliance records.");
    }

    private String currentPayPeriodLabel() {
        LocalDate now = LocalDate.now();
        return now.getMonth().getDisplayName(TextStyle.FULL, Locale.ENGLISH) + " " + now.getYear();
    }

    private static String strVal(Object val, String fallback) {
        if (val == null) return fallback;
        String s = val.toString().trim();
        return s.isEmpty() ? fallback : s;
    }

    private static double numVal(Object val, double fallback) {
        if (val == null) return fallback;
        try {
            return Double.parseDouble(val.toString().trim());
        } catch (NumberFormatException ex) {
            return fallback;
        }
    }
}

