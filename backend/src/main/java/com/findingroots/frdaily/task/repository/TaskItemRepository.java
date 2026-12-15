package com.findingroots.frdaily.task.repository;

import com.findingroots.frdaily.task.domain.TaskItem;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TaskItemRepository extends MongoRepository<TaskItem, String> {

    List<TaskItem> findByAssignedToOrderByDueDateAsc(String employeeId);

    List<TaskItem> findByAssignedByOrderByCreatedAtDesc(String employeeId);

    List<TaskItem> findByStatusOrderByDueDateAsc(String status);

    List<TaskItem> findAllByOrderByCreatedAtDesc();
}

