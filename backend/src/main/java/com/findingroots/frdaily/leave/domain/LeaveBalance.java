package com.findingroots.frdaily.leave.domain;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "leave_balances")
@CompoundIndex(name = "emp_year_idx", def = "{'employeeId': 1, 'year': 1}", unique = true)
public class LeaveBalance {

    @Id
    private String id;

    private String tenantId;

    private String employeeId;

    private int year;

    @Builder.Default
    private Double casualLeave = 12.0;

    @Builder.Default
    private Double sickLeave = 10.0;

    @Builder.Default
    private Double earnedLeave = 15.0;

    @Builder.Default
    private Double casualUsed = 0.0;

    @Builder.Default
    private Double sickUsed = 0.0;

    @Builder.Default
    private Double earnedUsed = 0.0;
}

