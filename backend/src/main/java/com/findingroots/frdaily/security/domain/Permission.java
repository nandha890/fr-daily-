package com.findingroots.frdaily.security.domain;

/**
 * 11 Atomic Operations in the FR DAILY RBAC Permission Matrix.
 */
public enum Permission {
    USE,        // Access / navigate module
    VIEW,       // Read records / metrics
    EDIT,       // Create / update records
    CONTROL,    // Modify module administrative configurations / policies
    CHANGE,     // Alter operational status (approvals, state transitions)
    DELETE,     // Soft or hard delete records
    DELEGATE,   // Reassign or delegate approval authority
    MAINTAIN,   // Technical maintenance, indexing, diagnostics
    STORE,      // File storage / retention policy configuration
    BACKUP,     // Trigger / export database snapshots
    ASSIGN      // Assign tasks, goals, candidates, or reviews to team members
}

