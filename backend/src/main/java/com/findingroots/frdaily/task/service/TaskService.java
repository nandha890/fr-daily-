package com.findingroots.frdaily.task.service;

import com.findingroots.frdaily.security.service.RoleHierarchyHelper;
import com.findingroots.frdaily.task.domain.TaskItem;
import com.findingroots.frdaily.task.dto.TaskDtos.*;
import com.findingroots.frdaily.task.repository.TaskItemRepository;
import com.findingroots.frdaily.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class TaskService {

    private final TaskItemRepository taskItemRepository;
    private final RoleHierarchyHelper roleHierarchyHelper;

    public TaskResponse createTask(String assignedBy, String assignedByName, CreateTaskRequest request) {
        return createTask(assignedBy, RoleHierarchyHelper.ROLE_SUPER_ADMIN, assignedByName, request);
    }

    public TaskResponse createTask(String callerEmpId, String callerRole, String assignedByName, CreateTaskRequest request) {
        String tenantId = TenantContext.getTenantId();
        String normalizedCaller = roleHierarchyHelper.normalizeRoleName(callerRole);
        String targetEmpId = request.getAssignedTo();
        String targetRole = roleHierarchyHelper.resolveEmployeeRole(targetEmpId);

        if (!roleHierarchyHelper.canAssignTask(callerEmpId, normalizedCaller, targetEmpId, targetRole)) {
            String msg = switch (normalizedCaller) {
                case RoleHierarchyHelper.ROLE_MANAGER ->
                        "Managers can only assign tasks to Reporting Managers and Employees.";
                case RoleHierarchyHelper.ROLE_REPORTING_MANAGER ->
                        "Reporting Managers can only assign tasks to Employees.";
                case RoleHierarchyHelper.ROLE_EMPLOYEE ->
                        "Employees can only self-assign tasks to themselves.";
                default -> "You are not authorized to assign tasks to this member.";
            };
            throw new AccessDeniedException(msg);
        }

        TaskItem task = TaskItem.builder()
                .tenantId(tenantId)
                .title(request.getTitle())
                .description(request.getDescription())
                .assignedTo(targetEmpId)
                .assignedToName(request.getAssignedToName() != null ? request.getAssignedToName() : "Team Member")
                .assignedBy(callerEmpId)
                .assignedByName(assignedByName)
                .priority(request.getPriority() != null ? request.getPriority().toUpperCase() : "MED")
                .status("TODO")
                .dueDate(request.getDueDate())
                .progressPercent(0)
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        task = taskItemRepository.save(task);
        log.info("Task created [{}] by [{}] ({}) assigned to [{}] ({}) in tenant [{}]",
                task.getId(), callerEmpId, normalizedCaller, targetEmpId, targetRole, tenantId);
        return mapToResponse(task);
    }

    public TaskResponse updateTaskStatus(String taskId, UpdateTaskStatusRequest request) {
        return updateTaskStatus(taskId, null, RoleHierarchyHelper.ROLE_SUPER_ADMIN, request);
    }

    public TaskResponse updateTaskStatus(String taskId, String callerEmpId, String callerRole, UpdateTaskStatusRequest request) {
        TaskItem task = taskItemRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found with ID: " + taskId));

        String normalizedCaller = roleHierarchyHelper.normalizeRoleName(callerRole);
        String targetRole = roleHierarchyHelper.resolveEmployeeRole(task.getAssignedTo());
        if (!roleHierarchyHelper.canMonitorTarget(callerEmpId, normalizedCaller, task.getAssignedTo(), targetRole)) {
            throw new AccessDeniedException("You can only update your own tasks or tasks of team members you supervise.");
        }

        task.setStatus(request.getStatus().toUpperCase());
        if (request.getProgressPercent() != null) {
            task.setProgressPercent(request.getProgressPercent());
        } else if ("DONE".equalsIgnoreCase(request.getStatus())) {
            task.setProgressPercent(100);
        }
        task.setUpdatedAt(Instant.now());

        task = taskItemRepository.save(task);
        log.info("Task [{}] updated to status [{}] by [{}]", taskId, task.getStatus(), callerEmpId);
        return mapToResponse(task);
    }

    public List<TaskResponse> getMyTasks(String employeeId) {
        return taskItemRepository.findByAssignedToOrderByDueDateAsc(employeeId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<TaskResponse> getVisibleTasks(String callerEmpId, String callerRole) {
        String normalizedCaller = roleHierarchyHelper.normalizeRoleName(callerRole);
        return taskItemRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(t -> {
                    String targetRole = roleHierarchyHelper.resolveEmployeeRole(t.getAssignedTo());
                    return roleHierarchyHelper.canMonitorTarget(callerEmpId, normalizedCaller, t.getAssignedTo(), targetRole);
                })
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<TaskResponse> getAllTasks() {
        return taskItemRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public void deleteTask(String taskId) {
        taskItemRepository.deleteById(taskId);
        log.info("Task [{}] deleted", taskId);
    }

    private TaskResponse mapToResponse(TaskItem t) {
        return TaskResponse.builder()
                .id(t.getId())
                .title(t.getTitle())
                .description(t.getDescription())
                .assignedTo(t.getAssignedTo())
                .assignedToName(t.getAssignedToName())
                .assignedBy(t.getAssignedBy())
                .assignedByName(t.getAssignedByName())
                .priority(t.getPriority())
                .status(t.getStatus())
                .dueDate(t.getDueDate())
                .progressPercent(t.getProgressPercent())
                .createdAt(t.getCreatedAt())
                .updatedAt(t.getUpdatedAt())
                .build();
    }
}

