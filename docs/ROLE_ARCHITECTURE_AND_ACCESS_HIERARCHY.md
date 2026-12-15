# FR DAILY — Role Architecture & Access Hierarchy Document

**System:** FR DAILY (Multi-Tenant HR & Workforce Management SaaS by Finding Roots)  
**Scope:** Platform-Level (`fr_platform`) and Client Tenant-Level (`fr_tenant_{slug}`) Roles, Permissions, Modules, and Oversight Structure  
**Source of Truth:** Derived directly from the live backend RBAC (`Role.java`, `Permission.java`, `RolePermissionMapping.java`, `PermissionService.java`, `RoleHierarchyHelper.java`, `TenantRbacController.java`) and frontend portal implementations.

---

## 1. Architectural Foundations

FR DAILY separates identity, authorization, and data across **three enforcement layers**:

1. **Tenant Isolation Boundary (`MultiTenantMongoDatabaseFactory` & `TenantContext`)**
   - **Platform Database (`fr_platform`)**: Stores Finding Roots internal staff, client organization registrations, subscription plans, and platform telemetry.
   - **Client Tenant Databases (`fr_tenant_{slug}`, e.g., `fr_tenant_nandha_org`)**: Dedicated isolated MongoDB database per client company storing employees, attendance, leaves, tasks, hiring, onboarding, and tenant RBAC records.
   - Cross-boundary protection: `PermissionService.isPlatformAccess()` explicitly blocks all client tenant roles (including `CLIENT_SUPER_ADMIN`) from accessing `/api/v1/platform/**` endpoints.

2. **Subscription Plan Module Gating (`ModuleType` + `@RequiresModule`)**
   - `WELCOME` (Welcome & Announcements)
   - `HIRING` (Hire / Talent Acquisition)
   - `ONBOARDING` (Onboarding & Verification)
   - `PERFORMANCE` (Performance Management & OKRs)
   - `PEOPLE` (People Management & Org Structure)
   - `ATTENDANCE_LEAVE` (Attendance & Leave Management)
   - `TRAIN_ACCELERATE` (Train & Accelerate / Skills)
   - `PROGRESS` (Career Milestones & Progress)
   - `EXIT_ALUMNI` (Exit Management & Alumni)
   - `TASK_MANAGEMENT` (Task Management & Collaboration)
   - `PAYROLL` (Payroll Management)

3. **Two-Layer RBAC & Hierarchy Enforcement**
   - **Coarse-Grained Atomic Permission Matrix (`Permission.java` + `RolePermissionMapping.java`)**: 11 operations (`USE`, `VIEW`, `EDIT`, `CONTROL`, `CHANGE`, `DELETE`, `DELEGATE`, `MAINTAIN`, `STORE`, `BACKUP`, `ASSIGN`).
   - **Fine-Grained Operational Hierarchy (`RoleHierarchyHelper.java`)**: Enforces the strict 4-tier client command chain (`CLIENT_SUPER_ADMIN` &rarr; `CLIENT_RM2` [Manager] &rarr; `CLIENT_RM1` [Reporting Manager] &rarr; `CLIENT_EMPLOYEE`) for leave approvals, task assignment, attendance monitoring, and RM accountability audits.
   - **User-Level Module Permissions (`TenantRbacController.java`)**: Pre-authorizes login access (`enabled`, `rbacPreAuthorized`) and assigns per-user frontend workspace modules (`ATTENDANCE`, `LEAVES`, `TASKS`, `ONBOARDING`, `TRAINING`, `PROFILE`, `PEOPLE_MANAGEMENT`, `RBAC_MANAGEMENT`, `ALL_ADMIN_MODULES`).

---

## 2. Atomic Permission Definitions (`Permission.java`)

| Permission | Operational Definition in Codebase |
| :--- | :--- |
| **`USE`** | Access / navigate modules, punch clock-in/out, apply own leave, update assigned/self task status |
| **`VIEW`** | Read module records, metrics, histories, and directory data |
| **`EDIT`** | Create or update domain records (employees, tasks, hiring requisitions, documents, leave reviews) |
| **`CONTROL`** | Modify administrative configurations and module policies |
| **`CHANGE`** | Alter operational workflow states (e.g., document verification approval, leave/task state transitions) |
| **`DELETE`** | Delete task items or client organization records |
| **`DELEGATE`** | Delegate approval authority or work responsibilities |
| **`MAINTAIN`** | Execute system health diagnostics, storage stats, and database maintenance |
| **`STORE`** | Configure file storage and retention policies |
| **`BACKUP`** | Trigger database snapshots and export tenant backups |
| **`ASSIGN`** | Assign tasks, goals, candidates, or reviewers to team members |

---

## 3. Comprehensive Role Responsibility & Access Matrix

### 3A. Finding Roots Internal Platform Roles (`isPlatformRole() == true`)

| Role Enum | Display Role | Seeded / Example Account | Atomic Permissions (`RolePermissionMapping`) | Scope & Responsibilities | Decision-Making Powers & Access Boundaries |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`FR_SUPER_ADMIN`** | Finding Roots Platform Super Administrator | `nandha.naiduuu@gmail.com` | **All 11:** `USE`, `VIEW`, `EDIT`, `CONTROL`, `CHANGE`, `DELETE`, `DELEGATE`, `MAINTAIN`, `STORE`, `BACKUP`, `ASSIGN` | Full ownership of the Finding Roots SaaS platform, client onboarding, subscription plans, and system telemetry | • Creates, suspends, activates, or deletes Client Organizations (`ClientOrganizationController`)<br>• Assigns/changes client subscription plans and toggles `ModuleType` flags<br>• Accesses `/api/v1/platform/monitoring/**` & `/maintenance/**`<br>• Treated as top authority (`ROLE_SUPER_ADMIN`) in `RoleHierarchyHelper` if operating in a tenant |
| **`FR_TECH_LOGIN`** | Finding Roots Technical Support Engineer | Platform Tech Support | **7:** `USE`, `VIEW`, `EDIT`, `CHANGE`, `MAINTAIN`, `STORE`, `BACKUP` | Platform diagnostics, database health monitoring, storage inspection, and backups | • Accesses `/api/v1/platform/maintenance/**` (`@perm.isTechLogin`) and `/platform/monitoring/**`<br>• Triggers tenant DB snapshots (`POST /backup/{tenantSlug}`) and checks collection stats<br>• **Cannot** delete organizations or hold `CONTROL` / `ASSIGN` powers |
| **`FR_ADMIN`** | Finding Roots Operations Administrator | Platform Ops Admin | **4:** `USE`, `VIEW`, `EDIT`, `MAINTAIN` | Day-to-day platform operations and tenant onboarding administration | • Accesses `/api/v1/platform/clients/**` and `/monitoring/**`<br>• **Cannot** execute `DELETE`, `BACKUP`, `CONTROL`, or `ASSIGN` |
| **`FR_HR`** | Finding Roots Internal HR Manager | Platform HR | **4:** `USE`, `VIEW`, `ASSIGN`, `DELEGATE` | Internal Finding Roots HR operations and candidate/reviewer assignment | • Accesses platform monitoring/clients with `VIEW`, `ASSIGN`, `DELEGATE`<br>• **Cannot** edit system configs (`CONTROL`) or delete/backup data |

---

### 3B. Client Organization Roles (`isClientRole() == true`, Tenant Isolated)

| Role Enum | UI Label / Tier | Seeded Account (`nandha-org`) | Atomic Permissions (`RolePermissionMapping`) | Responsibilities | Decision-Making Powers | Access & Visibility Boundaries |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`CLIENT_SUPER_ADMIN`** | **Client Super Admin** (Tier 1 — Top Tenant Authority) | `nandha.mancha@gmail.com` (`EMP-ADM-01`) | **9:** `USE`, `VIEW`, `EDIT`, `DELETE`, `DELEGATE`, `MAINTAIN`, `STORE`, `BACKUP`, `ASSIGN` | Complete governance of the client organization; monitors **Manager** closely; oversees entire workforce performance, tasks, attendance, hiring, onboarding, exit, and RBAC | • Assigns tasks to **all staff** (Manager, Reporting Manager, Employees, self)<br>• Approves/rejects leaves **only for Manager (`CLIENT_RM2`)**<br>• Audits/views all RM & Manager leave decisions<br>• Configures HQ office GPS location/geofence<br>• Solely authorized (with `FR_SUPER_ADMIN`) to enable/disable Manager (`CLIENT_RM2`) login or assign `CLIENT_SUPER_ADMIN` role (`TenantRbacController.hasTopAuthority`) | • Views **all** company tasks, attendance logs (with saved live GPS), leaves, and performance scorecards across Manager, Reporting Manager & Employees<br>• Dedicated **Manager Close-Monitoring & Oversight** dashboard widget<br>• **Blocked** from `/api/v1/platform/**` platform endpoints and from directly approving Reporting Manager or Employee leaves (`HTTP 403`) |
| **`CLIENT_ADMIN`** | Client Organization Administrator | Tenant Admin | **4:** `USE`, `VIEW`, `EDIT`, `MAINTAIN` | Tenant administration, employee directory updates, and RBAC/auth user management | • Normalized to `ROLE_SUPER_ADMIN` inside `RoleHierarchyHelper`<br>• Authorized on `/tenant/rbac/**`, `/auth/**` maintenance, and `/attendance/geofence` `PUT` | • Full tenant module viewing/editing within `EDIT` and `MAINTAIN`<br>• **Blocked** from `DELETE` and `BACKUP`, and cannot disable/modify `CLIENT_SUPER_ADMIN` or `CLIENT_RM2` access (`hasTopAuthority` check) |
| **`CLIENT_HR`** | Client Human Resources Manager | Tenant HR | **5:** `USE`, `VIEW`, `ASSIGN`, `DELEGATE`, `EDIT` | Talent acquisition, employee onboarding directory, KYC & RBAC onboarding support | • Can view/edit People directory (`EmployeeController`) and RBAC user provisioning/permissions (`/tenant/rbac/users`, `/grant`, `/permissions`) | • Normalized to `ROLE_EMPLOYEE` in `RoleHierarchyHelper` unless elevated<br>• **Blocked** from `/tenant/rbac/access` toggle, password reset, `DELETE`, `CONTROL`, and `CLIENT_RM2`/`CLIENT_SUPER_ADMIN` leave approvals |
| **`CLIENT_TECH_LOGIN`** | Client Technical Support / IT Admin | Tenant IT Admin | **7:** `USE`, `VIEW`, `EDIT`, `CHANGE`, `MAINTAIN`, `STORE`, `BACKUP` | Organization IT onboarding support, diagnostics, RBAC password resets, and tenant backups | • Passes `@perm.isTechLogin` for maintenance endpoints<br>• Authorized for `/tenant/rbac/**` technical user setup and password resets | • **Cannot** modify/disable `CLIENT_SUPER_ADMIN` or `CLIENT_RM2` without `hasTopAuthority`<br>• Strictly isolated to its own tenant DB |
| **`CLIENT_RM2`** | **Manager** (Tier 2 — Reports to Super Admin) | `manager@nandhalogistics.com` (`EMP-MGR-01`) | **7:** `USE`, `VIEW`, `EDIT`, `CONTROL`, `ASSIGN`, `DELEGATE`, `CHANGE` | Supervises Reporting Managers & Employees; audits Reporting Manager leave approvals; manages HQ GPS settings; submits own self-leave to Super Admin | • Assigns tasks **only to Reporting Manager & Employees**<br>• Approves/rejects leaves **only for Reporting Manager (`CLIENT_RM1`)**<br>• Audits Employee leaves accepted by Reporting Manager (`ACKNOWLEDGE` or `FLAG` / Question RM)<br>• Updates HQ GPS settings (`PUT /attendance/geofence`) & manages subordinate RBAC | • Monitors Attendance logs, Leaves, Tasks & Performance of **Reporting Manager + Employees + self**<br>• Applies for **Self Leave** (routed to `CLIENT_SUPER_ADMIN`)<br>• **Blocked** from assigning tasks to Super Admin/Managers (`HTTP 403`), directly approving Employee leaves (`HTTP 403`), disabling another Manager (`hasTopAuthority`), and UI `Users & Roles` RBAC tampering? *(Note: API permits `/rbac`, UI sidebar hides Admin-only modules by role)* |
| **`CLIENT_RM1`** | **Reporting Manager** (Tier 3 — Reports to Manager) | `reporting.manager@nandhalogistics.com` (`EMP-RM-01`) | **6:** `USE`, `VIEW`, `EDIT`, `ASSIGN`, `DELEGATE`, `CHANGE` | Front-line team supervisor; assigns daily tasks to Employees; approves/rejects Employee leaves with mandatory accountability answer to Manager; submits self-leave to Manager | • Assigns tasks **only to Employees (`CLIENT_EMPLOYEE`)**<br>• Approves/rejects leaves **only for Employees** (approval is immediate and **requires non-blank answer for Manager**)<br>• Applies for **Self Leave** (routed to `CLIENT_RM2`) | • Monitors Attendance logs, Leaves, Tasks & Performance of **Employees + self**<br>• Sidebar hides `Hire`, `Exit & Alumni`, `Users & Roles`, and `+ Apply Employee Leave` button<br>• **Blocked** from viewing/monitoring Manager or Super Admin logs, assigning tasks to Managers (`HTTP 403`), approving RM/Manager leaves (`HTTP 403`), or auditing RM decisions |
| **`CLIENT_EMPLOYEE`** | **Employee** (Tier 4 — Reports to Reporting Manager) | `mancha.nandha@gmail.com` (`EMP-001`) | **2:** `USE`, `VIEW` | Executes assigned/self-assigned work, logs daily attendance (1 clock-in & 1 clock-out/day with live GPS), manages own onboarding/KYC & leave applications | • **Only self-assigns tasks** to himself (`POST /tenant/tasks` with `assignedTo == self`) and updates status of his own tasks<br>• Applies for **own leaves** (`PENDING_RM1`)<br>• **Zero approval authority** over any staff member | • Redirected exclusively to `/portal/employee/**`<br>• Sees **strictly his own** attendance logs, leave logs, tasks, and onboarding checklist (`@perm.isSelfOrCan` & `RoleHierarchyHelper`)<br>• **Blocked** from viewing peers/managers (`HTTP 403`), approving leaves (`HTTP 403`), or assigning tasks to anyone else (`HTTP 403`) |

---

## 4. Module Access & Endpoint Guard Summary

| Functional Module | Employee (`CLIENT_EMPLOYEE`) | Reporting Manager (`CLIENT_RM1`) | Manager (`CLIENT_RM2`) | Client Super Admin (`CLIENT_SUPER_ADMIN`) |
| :--- | :--- | :--- | :--- | :--- |
| **Tasks (`/api/v1/tenant/tasks`)** | View own + Self-assign + Update own status | View Employees + Self; Assign to Employees only | View RM + Employees + Self; Assign to RM & Employees only | View All (incl. Manager close monitoring); Assign to All |
| **Leaves (`/api/v1/tenant/leaves`)** | Apply own; View own history only | View Employees + Self; Approve/Reject Employees (requires answer to Manager); Apply Self Leave | View RM + Employees + Self; Approve/Reject RM only; Audit RM approvals; Apply Self Leave | View All; Approve/Reject **Manager only**; Full audit visibility |
| **Attendance (`/api/v1/tenant/attendance`)** | 1 Clock-In / 1 Clock-Out per day (work from anywhere, live GPS saved); View own logs only | 1 Clock-In / 1 Clock-Out per day; Monitor Employees + Self attendance logs | 1 Clock-In / 1 Clock-Out per day; Monitor RM + Employees + Self; Configure HQ GPS | 1 Clock-In / 1 Clock-Out per day; Monitor **All** attendance logs & Manager presence; Configure HQ GPS |
| **People & Org Tree (`/tenant/employees`)** | Own directory profile (`isSelfOrCan`) | Employees directory & reporting view | Full directory management (`EDIT`) | Full directory + org tree oversight |
| **RBAC & Access (`/tenant/rbac`)** | Read own permissions (`/me`) only | List tenant users (`VIEW` only) | Grant/update subordinates (cannot modify `CLIENT_RM2` or `CLIENT_SUPER_ADMIN`) | Full RBAC governance (`hasTopAuthority`), including Manager & Admin access |
| **Hire / Exit & Alumni** | No access (redirected to `/portal/employee`) | Hidden in Client sidebar (`allowReportingManager: false`) | Full module access (if subscribed) | Full module governance |

