package com.findingroots.frdaily.employee;

import com.findingroots.frdaily.auth.domain.User;
import com.findingroots.frdaily.auth.repository.UserRepository;
import com.findingroots.frdaily.document.dto.DocumentDtos.*;
import com.findingroots.frdaily.document.service.DocumentService;
import com.findingroots.frdaily.employee.dto.EmployeeDtos.*;
import com.findingroots.frdaily.employee.service.EmployeeService;
import com.findingroots.frdaily.onboarding.domain.OnboardingChecklist;
import com.findingroots.frdaily.onboarding.repository.OnboardingChecklistRepository;
import com.findingroots.frdaily.security.domain.Role;
import com.findingroots.frdaily.tenant.TenantContext;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
public class ClientPortalCoreIntegrationTest {

    @Autowired
    private EmployeeService employeeService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DocumentService documentService;

    @Autowired
    private OnboardingChecklistRepository onboardingChecklistRepository;

    @Test
    @DisplayName("Verify Employee Management, Org Tree, Document Verification, and Onboarding Checklist")
    void testClientCoreWorkflow() {
        try {
            TenantContext.setTenantId("acme");

            // 1. Create Employee
            CreateEmployeeRequest empReq = new CreateEmployeeRequest(
                    "Bruce",
                    "Banner",
                    "bruce@acmecorp.com",
                    "+919876543111",
                    LocalDate.of(1985, 5, 20),
                    LocalDate.of(2023, 1, 15),
                    "MALE",
                    "Engineering",
                    "Staff Research Scientist",
                    null, // Root employee in tenant
                    null,
                    Set.of(Role.CLIENT_EMPLOYEE),
                    "FULL_TIME",
                    180000.0,
                    "Gamma@12345"
            );

            EmployeeResponse createdEmp = employeeService.createEmployee(empReq);
            assertNotNull(createdEmp.getId());
            assertNotNull(createdEmp.getEmployeeId());
            assertEquals("Bruce Banner", createdEmp.getFullName());

            // 2. Verify User Login Account was created in tenant database
            Optional<User> userOpt = userRepository.findByEmail("bruce@acmecorp.com");
            assertTrue(userOpt.isPresent(), "User account must be provisioned automatically for new employee");
            assertEquals("acme", userOpt.get().getTenantId());
            assertEquals(createdEmp.getEmployeeId(), userOpt.get().getEmployeeId());

            // 3. Verify Org Tree Hierarchy
            List<OrgNodeResponse> orgTree = employeeService.getOrgTree();
            assertFalse(orgTree.isEmpty());

            // 4. Upload KYC Document
            UploadDocumentRequest docReq = new UploadDocumentRequest(
                    createdEmp.getEmployeeId(),
                    "Government Passport",
                    "ID_PROOF",
                    "passport.pdf",
                    "application/pdf",
                    null
            );
            DocumentResponse docResponse = documentService.uploadDocument(docReq);
            assertNotNull(docResponse.getId());
            assertEquals("PENDING", docResponse.getVerificationStatus());

            // 5. Verify Document (Approval Action)
            VerifyDocumentRequest verifyReq = new VerifyDocumentRequest("VERIFIED", null);
            DocumentResponse verifiedDoc = documentService.verifyDocument(docResponse.getId(), verifyReq);
            assertEquals("VERIFIED", verifiedDoc.getVerificationStatus());
            assertNotNull(verifiedDoc.getVerifiedAt());

            // 6. Onboarding Checklist Progress
            OnboardingChecklist checklist = onboardingChecklistRepository.findByEmployeeId(createdEmp.getEmployeeId())
                    .orElseGet(() -> {
                        OnboardingChecklist cl = OnboardingChecklist.builder()
                                .employeeId(createdEmp.getEmployeeId())
                                .checklistItems(new java.util.HashMap<>(Map.of(
                                        "Laptop Delivered", true,
                                        "Email Setup", true,
                                        "ID Badge", false
                                )))
                                .build();
                        cl.recalculatePercentage();
                        return onboardingChecklistRepository.save(cl);
                    });

            checklist.getChecklistItems().put("Laptop Delivered", true);
            checklist.getChecklistItems().put("Email Setup", true);
            checklist.recalculatePercentage();
            assertTrue(checklist.getCompletionPercentage() > 0.0);
        } finally {
            TenantContext.clear();
        }
    }
}
