package com.findingroots.frdaily.training.repository;

import com.findingroots.frdaily.training.domain.TrainingCourse;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TrainingCourseRepository extends MongoRepository<TrainingCourse, String> {
    List<TrainingCourse> findAllByOrderByCreatedAtDesc();
}

