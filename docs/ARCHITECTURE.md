# FR DAILY — Architecture Specification

## 1. Executive Summary
**FR DAILY** is an enterprise-grade, multi-tenant SaaS HR and Workforce Management platform engineered by **Finding Roots**. Designed specifically for MSMEs, startups, GCCs, and rapidly growing companies, FR DAILY bridges human capital workflows, daily operational productivity, and employee engagement inside one unified platform.

## 2. 6-Layer Architecture
```
+---------------------------------------------------------------------------------------+
| 1. CLIENT ENTRY LAYER                                                                 |
| Phone OTP Login | Why FR DAILY | Buy Now (Pricing & Checkout) | Contact Us | FR HIRE UI|
+---------------------------------------------------------------------------------------+
| 2. IDENTITY & ACCESS LAYER                                                            |
| Role-Based Access Control (RBAC) | JWT Authentication | Authorization | Phone OTP     |
+---------------------------------------------------------------------------------------+
| 3. APPLICATION LAYER (CORE MODULES)                                                   |
| Employee Mgmt | Performance Mgmt | Task Mgmt | Payroll Mgmt | Skill Dev | Attendance   |
| Leave Mgmt | Alumni Tracking & Progress | Welcome & Onboard | Hiring Pipeline        |
+---------------------------------------------------------------------------------------+
| 4. USER ROLES & PERMISSION LAYER                                                      |
| Finding Roots Platform Roles (4) vs. Client Tenant Roles (7)                          |
| 11 Atomic Permissions: USE, VIEW, EDIT, CONTROL, CHANGE, DELETE, DELEGATE, etc.       |
+---------------------------------------------------------------------------------------+
| 5. SUBSCRIPTION LAYER (FEATURE ACCESS BY PLAN)                                        |
| FR DAILY Essential | FR DAILY Core | FR DAILY Premium (Dynamic Module Gating)         |
+---------------------------------------------------------------------------------------+
| 6. PLATFORM SERVICES & DATA LAYER                                                     |
| Isolated Mongo Database Per Client | Platform DB | Audit Logs | Backups | Notifications|
+---------------------------------------------------------------------------------------+
```

## 3. Database-Per-Tenant Routing Engine
Unlike shared-collection multi-tenancy which risks catastrophic data leaks through accidental omission of `tenantId` in queries, **FR DAILY** implements a physical **Database-Per-Tenant** model:
- `fr_platform`: Dedicated platform database holding Finding Roots staff, client organization registrations, subscription catalog, and system telemetry.
- `fr_tenant_{slug}`: An isolated database automatically provisioned per onboarded client (e.g. `fr_tenant_acme`, `fr_tenant_globex`).
- **Dynamic Routing Factory:** `MultiTenantMongoDatabaseFactory` queries `TenantContext.getTenantId()`. If the thread context contains `PLATFORM` or is blank, requests resolve to `fr_platform`. Otherwise, requests resolve to `fr_tenant_{slug}`.
- **Tenant Context Resolution Pipeline:**
  1. `X-Tenant-ID` HTTP Header (used in REST API calls & testing).
  2. Subdomain mapping (e.g. `acme.frdaily.com` -> `acme`).
  3. JWT claims (`tenantId` field baked into authenticated access tokens).

## 4. End-to-End Workflow (9 Stages)
1. **Welcome:** Authentication, dynamic dashboards, company announcements, quick navigation shortcuts.
2. **Hire:** Job requisitions, applicant tracking system, interview schedules, formal offer letters.
3. **Onboard:** Welcome kit checklist, employee KYC document submission and verification workflow.
4. **Performance & Appraisal:** OKRs and SMART goals, 360 reviews (Self, Manager 1, Manager 2), 1-5 rating rubrics, appraisal incentives.
5. **People Management:** Searchable employee directory, organizational structure hierarchy, team allocations.
6. **Attendance & Leave:** Live clock-in/out with location/IP metadata, leave balance deductions, multi-step leave approvals (`PENDING_RM1` -> `PENDING_RM2` -> `APPROVED`).
7. **Train & Accelerate:** Training course catalog, employee enrollment, certification uploads, skill gap radar.
8. **Progress:** Career milestones, promotions, internal job postings, lateral career mobility.
9. **Exit & Alumni:** Resignation submission, notice period tracker, departmental clearance (IT, Admin, HR, Finance), alumni directory with rehire tags.

## 5. Security & RBAC Matrix
The platform implements an 11-operation permission matrix:
- `USE`: Navigate and interact with module.
- `VIEW`: Read module data.
- `EDIT`: Create, edit, update records.
- `CONTROL`: Modify administrative policies and configurations.
- `CHANGE`: Alter operational status (e.g., approve/reject).
- `DELETE`: Remove records.
- `DELEGATE`: Delegate approvals or task responsibilities.
- `MAINTAIN`: Execute diagnostics, data cleanup, or system health checks.
- `STORE`: Configure object storage / file retention.
- `BACKUP`: Trigger database snapshots and export archives.
- `ASSIGN`: Assign tasks, goals, candidates, or reviewers to individuals.

### Role Mapping
- **Finding Roots Internal Staff:**
  - `FR_SUPER_ADMIN`: All 10 platform powers (`USE, VIEW, EDIT, CONTROL, CHANGE, DELETE, DELEGATE, MAINTAIN, STORE, BACKUP`).
  - `FR_TECH_LOGIN`: `USE, VIEW, EDIT, CHANGE, MAINTAIN, STORE, BACKUP`.
  - `FR_ADMIN`: `USE, VIEW, EDIT, MAINTAIN`.
  - `FR_HR`: `USE, VIEW, ASSIGN, DELEGATE`.
- **Client Organization Staff:**
  - `CLIENT_SUPER_ADMIN`: Full tenant control (`USE, VIEW, EDIT, DELETE, DELEGATE, MAINTAIN, STORE, BACKUP`). Strictly forbidden from platform endpoints.
  - `CLIENT_TECH_LOGIN`: Tenant diagnostics and tenant backup (`USE, VIEW, EDIT, CHANGE, MAINTAIN, STORE, BACKUP`).
  - `CLIENT_ADMIN`: Tenant management (`USE, VIEW, EDIT, MAINTAIN`).
  - `CLIENT_HR`: Employee operations (`USE, VIEW, ASSIGN, DELEGATE`).
  - `CLIENT_REPORTING_MANAGER_1`: Team supervisor (`USE, VIEW, ASSIGN, DELEGATE`).
  - `CLIENT_REPORTING_MANAGER_2`: Department manager (`USE, VIEW, ASSIGN, DELEGATE`).
  - `CLIENT_EMPLOYEE`: Self-service only (`USE, VIEW`). Can only access records where `employeeId == principal.employeeId`.

