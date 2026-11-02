# FR DAILY — Architectural & Engineering Assumptions

This document lists the baseline technical and architectural assumptions made during the design and implementation of FR DAILY.

### 1. Database-Per-Tenant Isolation
- **Assumption:** Each onboarded client organization is provisioned with a dedicated, physically separate MongoDB database (`fr_tenant_{tenantSlug}`).
- **Platform Database:** Platform-level data (client organization registry, subscription definitions, platform users, and global metrics) lives exclusively in `fr_platform`.
- **Tenant Context Resolution:** Incoming requests resolve tenant context dynamically via the `X-Tenant-ID` HTTP header, subdomain routing (`{slug}.frdaily.com`), or JWT claim (`tenantId`).
- **Safety:** Cross-tenant queries are prevented at the connection factory level (`MultiTenantMongoDatabaseFactory`).

### 2. Authentication & Identity Flow
- **Phone OTP:** First-time clients and quick sign-in use a 6-digit cryptographic OTP with BCrypt hashing, 5-minute TTL, max 3 attempts, and rate limiting (60s cooldown).
- **Dual-Token JWT:** Authenticated sessions issue a short-lived (15 min) JWT Access Token and a long-lived (7 days) Refresh Token.
- **Embedded Claims:** Access tokens carry `userId`, `tenantId`, `roles`, and pre-computed permission grants to enable stateless authorization evaluation.

### 3. RBAC Matrix & Method-Level Security
- **11 System Permissions:** `USE`, `VIEW`, `EDIT`, `CONTROL`, `CHANGE`, `DELETE`, `DELEGATE`, `MAINTAIN`, `STORE`, `BACKUP`, `ASSIGN`.
- **Strict Role Boundaries:**
  - `FR_*` internal roles have platform powers and cross-client management capability.
  - `CLIENT_*` roles have tenant powers only and are explicitly denied access to platform endpoints (`/api/v1/platform/**`).
  - `CLIENT_EMPLOYEE` is restricted to viewing/editing their own records via `@PreAuthorize("@perm.isSelfOrCan(...)")`.

### 4. Subscription Gating
- **Tier Structure:**
  - **FR DAILY Essential:** Employee Management, Attendance, Leave Management.
  - **FR DAILY Core:** Essential + Task Management, Performance Management, Payroll Basics, Hiring Basics.
  - **FR DAILY Premium:** Core + Skill Development, Alumni Tracking & Progress, Advanced Analytics & Reporting.
- **Enforcement:** Enforced at backend controllers via `@RequiresModule(ModuleType.<MODULE>)` and on frontend navigation by querying `/api/v1/tenant/subscription/active-modules`.

### 5. UI/UX & Brand System
- **Theme:** "FR HIRE"-inspired modern SaaS aesthetic: pure white cards (`bg-white rounded-xl shadow-sm border border-slate-100`), crisp typography (Inter/system-ui), Finding Roots emerald green (`#10B981`) and sapphire blue (`#2563EB`) accents.
- **Brand Consistency:** Finding Roots logo and tagline rendered consistently in topbars, navigation, and auth screens.
- **3 Portal Views:**
  1. Finding Roots Internal Portal (Platform owner)
  2. Client Organization Portal (HR, Admins, Managers)
  3. Employee Portal (Clean self-service view with daily dashboard, energy meter, and priorities)
- **3x3 Grid:** Interactive visualization of the 9 End-to-End Workflow stages with live status badges.

