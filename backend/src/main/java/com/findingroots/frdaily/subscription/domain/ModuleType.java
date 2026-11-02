package com.findingroots.frdaily.subscription.domain;

/**
 * 9 Core Workflow Stages + Secondary Operational Modules in FR DAILY.
 */
public enum ModuleType {
    WELCOME("Welcome & Announcements"),
    HIRING("Hire / Talent Acquisition"),
    ONBOARDING("Onboarding & Verification"),
    PERFORMANCE("Performance Management & OKRs"),
    PEOPLE("People Management & Org Structure"),
    ATTENDANCE_LEAVE("Attendance & Leave Management"),
    TRAIN_ACCELERATE("Train & Accelerate / Skills"),
    PROGRESS("Career Milestones & Progress"),
    EXIT_ALUMNI("Exit Management & Alumni"),
    TASK_MANAGEMENT("Task Management & Collaboration"),
    PAYROLL("Payroll Management");

    private final String displayName;

    ModuleType(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}

