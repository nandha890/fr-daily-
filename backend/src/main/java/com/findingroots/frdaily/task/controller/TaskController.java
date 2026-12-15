package com.findingroots.frdaily.task.controller;

import com.findingroots.frdaily.common.ApiResponse;
import com.findingroots.frdaily.security.domain.UserPrincipal;
import com.findingroots.frdaily.security.service.RoleHierarchyHelper;
import com.findingroots.frdaily.subscription.annotation.RequiresModule;
import com.findingroots.frdaily.subscription.domain.ModuleType;
import com.findingroots.frdaily.task.dto.TaskDtos.*;
import com.findingroots.frdaily.task.service.TaskService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/tenant/tasks")
@RequiredArgsConstructor
@RequiresModule(ModuleType.TASK_MANAGEMENT)
@Tag(name = "Task Management", description = "Endpoints for team priority tasks, Kanban workflows, and hierarchy assignment tracking")
public class TaskController {

    private final TaskService taskService;
    private final RoleHierarchyHelper roleHierarchyHelper;

    @PostMapping
    @PreAuthorize("@perm.can(authentication, 'TASK_MANAGEMENT', 'EDIT') or @perm.can(authentication, 'TASK_MANAGEMENT', 'USE')")
    @Operation(summary = "Create Task", description = "Creates a task strictly within role assignment authority (Employees can self-assign)")
    public ResponseEntity<ApiResponse<TaskResponse>> createTask(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateTaskRequest request) {
        String empId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        String callerRole = roleHierarchyHelper.resolvePrincipalRole(principal);
        String name = principal.getFullName() != null ? principal.getFullName() : principal.getUsername();
        TaskResponse response = taskService.createTask(empId, callerRole, name, request);
        return ResponseEntity.ok(ApiResponse.ok("Task created successfully", response));
    }

    @GetMapping("/my")
    @PreAuthorize("@perm.can(authentication, 'TASK_MANAGEMENT', 'VIEW')")
    @Operation(summary = "Get My Tasks", description = "Retrieves tasks assigned to the current employee")
    public ResponseEntity<ApiResponse<List<TaskResponse>>> getMyTasks(
            @AuthenticationPrincipal UserPrincipal principal) {
        String empId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        List<TaskResponse> tasks = taskService.getMyTasks(empId);
        return ResponseEntity.ok(ApiResponse.ok(tasks));
    }

    @GetMapping
    @PreAuthorize("@perm.can(authentication, 'TASK_MANAGEMENT', 'VIEW')")
    @Operation(summary = "List Organization Tasks", description = "Retrieves tasks visible to the authenticated role hierarchy")
    public ResponseEntity<ApiResponse<List<TaskResponse>>> getAllTasks(
            @AuthenticationPrincipal UserPrincipal principal) {
        String empId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        String callerRole = roleHierarchyHelper.resolvePrincipalRole(principal);
        List<TaskResponse> tasks = taskService.getVisibleTasks(empId, callerRole);
        return ResponseEntity.ok(ApiResponse.ok(tasks));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("@perm.can(authentication, 'TASK_MANAGEMENT', 'USE')")
    @Operation(summary = "Update Task Status", description = "Updates task status (TODO, IN_PROGRESS, REVIEW, DONE) and percentage")
    public ResponseEntity<ApiResponse<TaskResponse>> updateStatus(
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateTaskStatusRequest request) {
        String empId = principal.getEmployeeId() != null ? principal.getEmployeeId() : principal.getId();
        String callerRole = roleHierarchyHelper.resolvePrincipalRole(principal);
        TaskResponse response = taskService.updateTaskStatus(id, empId, callerRole, request);
        return ResponseEntity.ok(ApiResponse.ok("Task status updated", response));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("@perm.can(authentication, 'TASK_MANAGEMENT', 'DELETE')")
    @Operation(summary = "Delete Task", description = "Deletes a task from the organization board")
    public ResponseEntity<ApiResponse<Void>> deleteTask(@PathVariable String id) {
        taskService.deleteTask(id);
        return ResponseEntity.ok(ApiResponse.ok("Task deleted successfully", null));
    }
}

