package com.findingroots.frdaily.task.service;

import com.findingroots.frdaily.task.domain.TaskItem;
import com.findingroots.frdaily.task.dto.TaskDtos.*;
import com.findingroots.frdaily.task.repository.TaskItemRepository;
import com.findingroots.frdaily.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class TaskService {

    private final TaskItemRepository taskItemRepository;

    public TaskResponse createTask(String assignedBy, String assignedByName, CreateTaskRequest request) {
        String tenantId = TenantContext.getTenantId();

        TaskItem task = TaskItem.builder()
                .tenantId(tenantId)
                .title(request.getTitle())
                .description(request.getDescription())
                .assignedTo(request.getAssignedTo())
                .assignedToName(request.getAssignedToName() != null ? request.getAssignedToName() : "Team Member")
                .assignedBy(assignedBy)
                .assignedByName(assignedByName)
                .priority(request.getPriority() != null ? request.getPriority().toUpperCase() : "MED")
                .status("TODO")
                .dueDate(request.getDueDate())
                .progressPercent(0)
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        task = taskItemRepository.save(task);
        log.info("Task created [{}] assigned to [{}] in tenant [{}]", task.getId(), task.getAssignedTo(), tenantId);
        return mapToResponse(task);
    }

    public TaskResponse updateTaskStatus(String taskId, UpdateTaskStatusRequest request) {
        TaskItem task = taskItemRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found with ID: " + taskId));

        task.setStatus(request.getStatus().toUpperCase());
        if (request.getProgressPercent() != null) {
            task.setProgressPercent(request.getProgressPercent());
        } else if ("DONE".equalsIgnoreCase(request.getStatus())) {
            task.setProgressPercent(100);
        }
        task.setUpdatedAt(Instant.now());

        task = taskItemRepository.save(task);
        log.info("Task [{}] updated to status [{}]", taskId, task.getStatus());
        return mapToResponse(task);
    }

    public List<TaskResponse> getMyTasks(String employeeId) {
        return taskItemRepository.findByAssignedToOrderByDueDateAsc(employeeId).stream()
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
