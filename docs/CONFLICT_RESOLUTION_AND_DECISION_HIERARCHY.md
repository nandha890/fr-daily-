# FR DAILY — Conflict Resolution & Decision-Making Hierarchy Document (Draft for Review)

**Document Status:** Draft for Stakeholder Review  
**Applies To:** Client Organization Portal (`fr_tenant_{slug}`) & Finding Roots Platform Governance (`fr_platform`)  
**Enforcement Basis:** Live application logic implemented in `RoleHierarchyHelper.java`, `LeaveService.java`, `TaskService.java`, `AttendanceService.java`, `TenantRbacController.java`, `PermissionService.java`, and React portal guards.

---

## 1. Decision-Making Structure Overview

FR DAILY operates on a **strict single-tier chain of command** inside each client tenant so there is no ambiguity about who approves requests, who assigns work, and who audits downstream decisions.

```
[ Level 1 ] CLIENT SUPER ADMIN (EMP-ADM-01)
               │  • Assigns tasks to ALL levels
               │  • Approves / Rejects leaves ONLY for Manager
               │  • Closely monitors ALL Manager work & entire organization performance
               ▼
[ Level 2 ] MANAGER (CLIENT_RM2 / EMP-MGR-01)
               │  • Assigns tasks ONLY to Reporting Manager & Employees
               │  • Approves / Rejects leaves ONLY for Reporting Manager
               │  • Audits Reporting Manager approvals of Employee leaves (Acknowledge / Flag)
               ▼
[ Level 3 ] REPORTING MANAGER (CLIENT_RM1 / EMP-RM-01)
               │  • Assigns tasks ONLY to Employees
               │  • Approves / Rejects leaves ONLY for Employees (immediately APPROVED)
               │  • Mandatory Accountability: Must answer to Manager on every Employee leave approved
               ▼
[ Level 4 ] EMPLOYEE (CLIENT_EMPLOYEE / EMP-001+)
                  • Applies for own leave (routed to Reporting Manager)
                  • Self-assigns personal tasks & executes tasks assigned to self
                  • Views ONLY self attendance, leaves, and tasks
```

---

## 2. Decision-Making Authority Matrix

| Operational Decision | Initiator | Authorized Approver / Decider | Blocked From Deciding (System Returns `HTTP 403`) | Accountability / Escalation Path |
| :--- | :--- | :--- | :--- | :--- |
| **Employee Leave Approval** | Employee (`CLIENT_EMPLOYEE`) | **Reporting Manager (`CLIENT_RM1`)** only | Client Super Admin, Manager (`CLIENT_RM2`), Employees, Self | Reporting Manager provides mandatory justification (`rmAccountabilityNote`) &rarr; flagged as `PENDING_MANAGER_REVIEW` for **Manager** |
| **Reporting Manager Leave Approval** | Reporting Manager (`CLIENT_RM1`) | **Manager (`CLIENT_RM2`)** only | Client Super Admin, Reporting Manager (self), Employees | Manager decision (`REVIEWED_BY_RM2`) logged; visible to Client Super Admin |
| **Manager Leave Approval** | Manager (`CLIENT_RM2`) | **Client Super Admin (`CLIENT_SUPER_ADMIN`)** only | Manager (self), Reporting Manager, Employees | Final decision recorded by Client Super Admin |
| **Task Assignment** | Any authorized tier | • **Super Admin** &rarr; All<br>• **Manager** &rarr; RM & Employees<br>• **Reporting Manager** &rarr; Employees only<br>• **Employee** &rarr; Self only | • Manager assigning to Super Admin/Manager<br>• RM assigning to Manager/Super Admin<br>• Employee assigning to peers/managers | Upward supervision: Super Admin monitors Manager tasks; Manager monitors RM/Employee tasks |
| **Attendance Punch (Clock-In / Out)** | All authenticated staff | System enforces **1 Clock-In + 1 Clock-Out/day** (`Asia/Kolkata`) | Duplicate same-day Clock-In or Clock-Out (`HTTP 409 Conflict`) | Work-from-anywhere enabled; live GPS & coordinates permanently stored in attendance logs |
| **Tenant RBAC / Manager Access** | Authorized RBAC Admin | **Client Super Admin** / **`FR_SUPER_ADMIN`** (`hasTopAuthority`) | Managers disabling/modifying another Manager or Super Admin; Anyone disabling primary Super Admin | Protected in `TenantRbacController` & synced atomically across Tenant + Platform DBs |

---

## 3. Conflict Resolution Workflows

### 3.1 Leave Approval Conflicts & Reporting Manager Accountability ("Answer to Manager")
**Scenario:** A Reporting Manager approves an Employee's leave during an operational crunch, or a higher authority attempts to bypass the immediate supervisor.

1. **Bypass Prevention Conflict:**
   - If a **Client Super Admin** attempts to approve or reject an Employee or Reporting Manager leave, the system blocks the action (`HTTP 403`: *"Client Super Admin can only approve or reject leaves for Managers."*).
   - If a **Manager** attempts to directly approve an Employee leave, the system blocks the action (`HTTP 403`: *"Managers can only approve or reject leaves for Reporting Managers."*).
   - **Self-Approval Conflict:** Every role is blocked (`RoleHierarchyHelper.canApproveLeave`: `callerEmpId == applicantEmpId -> false`) from approving their own leave.

2. **Reporting Manager Decision Accountability Conflict (Option 1 — Approved Immediately with Audit):**
   - When `CLIENT_RM1` clicks **Approve** on an Employee's leave (`PENDING_RM1`), the frontend opens the **Approve Employee Leave & Answer to Manager** modal requiring a written reason.
   - If notes are blank, the backend rejects the approval (`HTTP 400`).
   - Upon valid submission:
     - Leave status transitions immediately to **`APPROVED`** and leave balance (`LeaveBalance`) is deducted.
     - `rmAccountabilityNote` stores the RM's explanation and `rmAccountabilityStatus` is set to **`PENDING_MANAGER_REVIEW`**.
   - **Manager Audit & Escalation:**
     - The Manager reviews the RM's explanation on the **Reporting Manager Leave Accountability Monitor** (Dashboard) or **Attendance & Leave Management** table (`PATCH /api/v1/tenant/leaves/{id}/audit`).
     - **Path A — Resolved (`ACKNOWLEDGE`):** Manager accepts the explanation (`rmAccountabilityStatus = ACKNOWLEDGED_BY_MANAGER`).
     - **Path B — Disputed (`FLAG` / Question RM):** Manager enters a formal query (`managerAuditNote`) and flags the decision (`rmAccountabilityStatus = FLAGGED_BY_MANAGER`), escalating visibility to **Client Super Admin** for close oversight.

3. **Leave Rejection Resolution:**
   - Any authorized reviewer rejecting a leave sets `status = REJECTED` with `rejectionReason` recorded; no leave balance is deducted.

---

### 3.2 Task Assignment & Completion Conflicts
**Scenario:** Cross-tier task redirection, unauthorized task assignment, or unauthorized task status tampering.

1. **Out-of-Scope Assignment Rejection:**
   - Enforced identically in UI dropdowns (`TaskManagementPage.tsx`) and API (`TaskService.createTask`):
     - Manager assigning to Super Admin/Manager &rarr; `HTTP 403`
     - Reporting Manager assigning to Manager/Super Admin &rarr; `HTTP 403`
     - Employee assigning to another person &rarr; `HTTP 403`
2. **Task Execution & Status Disputes:**
   - In `TaskService.updateTaskStatus`, an Employee can **only** update tasks assigned to their own `employeeId`. Supervisors (`Reporting Manager`, `Manager`, `Client Super Admin`) can monitor and update status for roles within their downward supervision scope (`RoleHierarchyHelper.canMonitorTarget`).
   - Client Super Admin resolves delivery disputes via the **Monitor Manager Work** filter (`TaskManagementPage`) and **Live Performance & Work Scorecard** (`PerformancePage`).

---

### 3.3 Attendance & Remote Work Location Conflicts
**Scenario:** Duplicate punch attempts, remote work vs. office location disputes, or clock-out overwriting login location.

1. **Duplicate Punch Conflict (`HTTP 409 Conflict`):**
   - Enforced at both database level (`@CompoundIndex(name = "emp_date_idx", unique = true)` on `(employeeId, date)` in `AttendanceRecord`) and service level (`AttendanceService.clockIn` / `clockOut`):
     - Second Clock-In same day &rarr; rejected (`HTTP 409`: *"You have already clocked in today. Only 1 clock-in is allowed per day."*)
     - Clock-Out before Clock-In &rarr; rejected (`HTTP 400`)
     - Second Clock-Out same day &rarr; rejected (`HTTP 409`: *"You have already clocked out today. Only 1 clock-out is allowed per day."*)
2. **Work-From-Anywhere vs. Location Verification Conflict:**
   - Employees and Managers are **never blocked** by distance from Office HQ (`validateGeofence` never throws).
   - Instead, the live location captured during login/clock-in (`location`, `clockInLatitude`, `clockInLongitude`) is permanently preserved and **never overwritten** at clock-out; clock-out saves separate fields (`clockOutLocation`, `clockOutLatitude`, `clockOutLongitude`), along with computed `distanceFromOfficeMeters` and `geofenceStatus` (`INSIDE_OFFICE`, `REMOTE_LOCATION`, or `LOCATION_NOT_SHARED`).
   - Any attendance log discrepancy can be verified objectively via clickable Google Maps coordinates in `AttendancePage.tsx` and `EmployeeAttendancePage.tsx`.

---

### 3.4 RBAC Privilege Escalation & Access Lockout Conflicts
**Scenario:** A subordinate admin/manager attempts to revoke Super Admin access, disable a peer Manager, or promote themselves to Super Admin.

Enforced directly inside `TenantRbacController.java`:
1. **Primary Super Admin Lockout Protection:** Calling `PUT /api/v1/tenant/rbac/access` with `enabled=false` on a `CLIENT_SUPER_ADMIN` returns `HTTP 400` (*"Cannot disable login access for primary Client Super Admin"*).
2. **Manager Access Protection:** Only `CLIENT_SUPER_ADMIN` or `FR_SUPER_ADMIN` (`hasTopAuthority`) may toggle login access for a `CLIENT_RM2` Manager (`HTTP 403` otherwise).
3. **Privilege Elevation Guard:** Only `hasTopAuthority` may assign `Role.CLIENT_SUPER_ADMIN` or modify permissions of an existing `CLIENT_SUPER_ADMIN`.
4. **Dual-Database Consistency Resolution:** Every granted user, role change, permission update, password reset, and access toggle writes to both `fr_tenant_{slug}` and `fr_platform` (`syncUserToPlatform`) so login authentication and portal permissions never diverge.

---

### 3.5 Multi-Tenant & Platform Escalation Resolution
**Scenario:** Data visibility dispute across client organizations or system-level technical incident.

1. **Tenant Isolation Conflict:** Strictly isolated MongoDB databases (`fr_tenant_{slug}`) prevent any client user from querying another tenant's data. All `/api/v1/platform/**` endpoints reject tenant roles via `@perm.isPlatformAccess(authentication)`.
2. **Technical & Audit Escalation:**
   - Technical issues within a tenant escalate from **Client Super Admin** / **`CLIENT_TECH_LOGIN`** to **Finding Roots Support (`FR_TECH_LOGIN` / `FR_SUPER_ADMIN`)**.
   - High-impact platform actions (organization status changes, DB backups, module toggles) record immutable entries in `AuditService` (`PlatformMaintenanceController`, `PlatformMonitoringController`) for dispute resolution.

---

## 4. Review Checklist for Stakeholders

- [ ] Confirm `CLIENT_ADMIN` / `CLIENT_HR` / `CLIENT_TECH_LOGIN` operational boundaries vs. the 4 primary hierarchy tiers (`CLIENT_SUPER_ADMIN`, `CLIENT_RM2`, `CLIENT_RM1`, `CLIENT_EMPLOYEE`).
- [ ] Confirm whether **Client Super Admin** should also be able to click **Flag / Acknowledge** directly in the UI on RM leave approvals (currently backend `auditRmLeaveDecision` permits both `CLIENT_RM2` and `CLIENT_SUPER_ADMIN`, while UI audit buttons render for `isManager`).
- [ ] Confirm whether `LeaveService` deletion (`handleDeleteLeave` in UI) should be restricted to `CLIENT_SUPER_ADMIN` only or backed by a `DELETE /api/v1/tenant/leaves/{id}` audit endpoint.

