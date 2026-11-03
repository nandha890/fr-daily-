package com.findingroots.frdaily.phase4;

import com.findingroots.frdaily.attendance.dto.AttendanceDtos.*;
import com.findingroots.frdaily.attendance.service.AttendanceService;
import com.findingroots.frdaily.hiring.dto.HiringDtos.*;
import com.findingroots.frdaily.hiring.service.HiringService;
import com.findingroots.frdaily.leave.dto.LeaveDtos.*;
import com.findingroots.frdaily.leave.service.LeaveService;
import com.findingroots.frdaily.task.dto.TaskDtos.*;
import com.findingroots.frdaily.task.service.TaskService;
import com.findingroots.frdaily.tenant.TenantContext;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
public class Phase4OperationsIntegrationTest {

    @Autowired
    private AttendanceService attendanceService;

    @Autowired
    private LeaveService leaveService;

    @Autowired
    private TaskService taskService;

    @Autowired
    private HiringService hiringService;

    @Test
    @DisplayName("Phase 4 Suite: Attendance, Multi-Tier Leaves, Task Kanban, and Hiring Pipeline")
    void testPhase4Operations() {
        try {
            TenantContext.setTenantId("acme");
            String testEmpId = "EMP-TEST-001";

            // 1. ATTENDANCE WORKFLOW
            ClockInRequest clockInReq = new ClockInRequest();
            clockInReq.setLocation("Bangalore HQ");
            clockInReq.setIpAddress("192.168.1.50");
            clockInReq.setNotes("Regular morning shift");

            AttendanceResponse clockInRes = attendanceService.clockIn(testEmpId, clockInReq);
            assertNotNull(clockInRes.getId());
            assertEquals(testEmpId, clockInRes.getEmployeeId());
            assertNotNull(clockInRes.getClockIn());
            assertEquals("PRESENT", clockInRes.getStatus());

            ClockOutRequest clockOutReq = new ClockOutRequest();
            clockOutReq.setNotes("Completed work for the day");
            AttendanceResponse clockOutRes = attendanceService.clockOut(testEmpId, clockOutReq);
            assertNotNull(clockOutRes.getClockOut());

            AttendanceResponse todayRecord = attendanceService.getTodayAttendance(testEmpId);
            assertNotNull(todayRecord);

            // 2. LEAVE WORKFLOW & APPROVALS
            LeaveBalanceResponse initBalance = leaveService.getLeaveBalance(testEmpId);
            assertNotNull(initBalance);
            assertEquals(12.0, initBalance.getCasualAvailable());

            ApplyLeaveRequest leaveReq = new ApplyLeaveRequest();
            leaveReq.setLeaveType("CASUAL");
            leaveReq.setStartDate(LocalDate.now().plusDays(2));
            leaveReq.setEndDate(LocalDate.now().plusDays(3));
            leaveReq.setDaysCount(2.0);
            leaveReq.setReason("Personal family function");

            LeaveResponse applied = leaveService.applyLeave(testEmpId, "Test Engineer", leaveReq);
            assertNotNull(applied.getId());
            assertEquals("PENDING_RM1", applied.getStatus());

            // RM1 Approves
            ReviewLeaveRequest reviewReq = new ReviewLeaveRequest();
            reviewReq.setAction("APPROVE");
            reviewReq.setNotes("Approved by RM1");
            LeaveResponse rm1Reviewed = leaveService.reviewLeave(applied.getId(), "CLIENT_RM1", "Alex RM1", reviewReq);
            assertEquals("PENDING_RM2", rm1Reviewed.getStatus());

            // RM2 / HR Final Approval
            LeaveResponse finalApproved = leaveService.reviewLeave(applied.getId(), "CLIENT_HR", "Sarah HR", reviewReq);
            assertEquals("APPROVED", finalApproved.getStatus());

            // Verify leave balance deducted
            LeaveBalanceResponse afterBalance = leaveService.getLeaveBalance(testEmpId);
            assertEquals(10.0, afterBalance.getCasualAvailable());
            assertEquals(2.0, afterBalance.getCasualUsed());

            // 3. TASK MANAGEMENT WORKFLOW
            CreateTaskRequest taskReq = new CreateTaskRequest();
            taskReq.setTitle("Deploy Microservice to Production");
            taskReq.setDescription("Verify health check endpoints and run smoke tests");
            taskReq.setAssignedTo(testEmpId);
            taskReq.setAssignedToName("Test Engineer");
            taskReq.setPriority("HIGH");
            taskReq.setDueDate(LocalDate.now().plusDays(5));

            TaskResponse createdTask = taskService.createTask("MGR-01", "Marcus Manager", taskReq);
            assertNotNull(createdTask.getId());
            assertEquals("TODO", createdTask.getStatus());
            assertEquals(0, createdTask.getProgressPercent());

            UpdateTaskStatusRequest updateReq = new UpdateTaskStatusRequest();
            updateReq.setStatus("DONE");
            TaskResponse doneTask = taskService.updateTaskStatus(createdTask.getId(), updateReq);
            assertEquals("DONE", doneTask.getStatus());
            assertEquals(100, doneTask.getProgressPercent());

            List<TaskResponse> myTasks = taskService.getMyTasks(testEmpId);
            assertFalse(myTasks.isEmpty());

            // 4. HIRING PIPELINE WORKFLOW
            CreateRequisitionRequest jobReq = new CreateRequisitionRequest();
            jobReq.setTitle("Senior Full-Stack Engineer");
            jobReq.setDepartment("Engineering");
            jobReq.setOpenings(2);
            jobReq.setExperienceLevel("5+ Years");
            jobReq.setLocation("Bangalore");
            jobReq.setSalaryRange("₹25L - ₹35L");
            jobReq.setJobDescription("Expertise in Java, Spring Boot, React, and MongoDB");

            RequisitionResponse createdJob = hiringService.createRequisition(jobReq);
            assertNotNull(createdJob.getId());
            assertEquals("OPEN", createdJob.getStatus());

            AddCandidateRequest candReq = new AddCandidateRequest();
            candReq.setRequisitionId(createdJob.getId());
            candReq.setJobTitle(createdJob.getTitle());
            candReq.setFullName("Priya Sharma");
            candReq.setEmail("priya.sharma@example.com");
            candReq.setPhone("+919876500000");
            candReq.setExperienceYears(6.0);
            candReq.setNotes("Strong experience in distributed systems and React");

            CandidateResponse candidate = hiringService.addCandidate(candReq);
            assertNotNull(candidate.getId());
            assertEquals("APPLIED", candidate.getCurrentStage());

            // Move candidate across stages
            UpdateStageRequest stageReq = new UpdateStageRequest();
            stageReq.setStage("INTERVIEW");
            stageReq.setRating(4.5);
            stageReq.setNotes("Passed technical screening with flying colors");
            CandidateResponse interviewed = hiringService.updateCandidateStage(candidate.getId(), stageReq);
            assertEquals("INTERVIEW", interviewed.getCurrentStage());
            assertEquals(4.5, interviewed.getRating());

            stageReq.setStage("HIRED");
            stageReq.setNotes("Offer accepted! Preparing onboarding kit");
            CandidateResponse hired = hiringService.updateCandidateStage(candidate.getId(), stageReq);
            assertEquals("HIRED", hired.getCurrentStage());

        } finally {
            TenantContext.clear();
        }
    }
}
