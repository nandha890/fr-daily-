# FR DAILY — Multi-Tenant HR & Workforce Management SaaS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build "FR DAILY", a production-grade multi-tenant HR / Workforce Management SaaS platform by Finding Roots for MSMEs, startups, GCCs, and growing companies, featuring database-per-tenant isolation, phone OTP + JWT auth, rigorous 11-permission RBAC, 3-tier subscription gating, 9 end-to-end HR workflow modules, and three role-tailored portals (Finding Roots Owner, Client Organization, and Employee).

**Architecture:** Multi-tenant architecture using a platform database (`fr_platform`) and isolated client databases (`fr_tenant_<slug>`) dynamically routed via a custom MongoDB database factory driven by `TenantContext`. Layered Spring Boot 3 backend with custom security evaluators for role-based access control and method-level subscription module gating. Modern React + Vite + TypeScript frontend inspired by "FR HIRE" styling (crisp white cards, subtle borders, Finding Roots emerald green and sapphire blue accents, and brand presence on every screen).

**Tech Stack:** 
- **Backend:** Java 17/21, Spring Boot 3.3+, Spring Security (JWT + Custom RBAC), Spring Data MongoDB, REST APIs, Maven (with bundled wrapper), Lombok, MapStruct, springdoc-openapi (Swagger UI), JUnit 5, Mockito, Testcontainers / embedded MongoDB.
- **Database:** MongoDB 7.0+ (Dynamic routing: Platform DB + Tenant-isolated DB per client).
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, React Router v6, TanStack Query v5, React Hook Form, Zod, Lucide Icons.
- **External Integrations:** Extensible interfaces with mock and production implementations for Phone OTP (SMS), Email (SMTP / MailHog), Object Storage (Local / MinIO / S3), Payment Gateway (Razorpay mock checkout).
- **DevOps:** Multi-stage Dockerfiles, Docker Compose, `.env.example`, GitHub Actions CI workflow.

---

## Global Constraints & Core Rules
1. **Multi-Tenancy Isolation:** Client data must NEVER coexist in the same database. Cross-tenant queries are structurally impossible because database routing happens at the connection factory level via `TenantContext`. Platform DB `fr_platform` stores client metadata, subscriptions, and platform users; each client gets `fr_tenant_{tenantSlug}`.
2. **Access Hierarchy:** 
   - Internal Finding Roots staff have platform privileges across 4 roles (`FR_SUPER_ADMIN`, `FR_TECH_LOGIN`, `FR_ADMIN`, `FR_HR`).
   - Client Organization staff operate within their tenant boundary across 7 roles (`CLIENT_SUPER_ADMIN`, `CLIENT_TECH_LOGIN`, `CLIENT_ADMIN`, `CLIENT_HR`, `CLIENT_RM1`, `CLIENT_RM2`, `CLIENT_EMPLOYEE`).
   - `CLIENT_SUPER_ADMIN` has full client powers but ZERO platform access.
   - `CLIENT_EMPLOYEE` can strictly query and modify only their own records (enforced at both service and controller security levels).
3. **Permission Matrix (11 Operations):** `USE`, `VIEW`, `EDIT`, `CONTROL`, `CHANGE`, `DELETE`, `DELEGATE`, `MAINTAIN`, `STORE`, `BACKUP`, `ASSIGN`. Method-level checks use `@PreAuthorize("@perm.can(authentication, 'MODULE_NAME', 'PERMISSION')")`.
4. **Subscription Tier Gating:** 
   - `FR_DAILY_ESSENTIAL`: Employee Management, Attendance, Leave Management.
   - `FR_DAILY_CORE`: Essential + Task Management, Performance Management, Payroll Basics, Hiring Basics.
   - `FR_DAILY_PREMIUM`: Core + Skill Development, Alumni Tracking & Progress, Advanced Analytics & Reporting.
   - Enforced by `@RequiresModule(ModuleType.<MODULE>)` aspect/interceptor returning `403 MODULE_NOT_SUBSCRIBED`.
5. **Brand Identity:** White card design (`bg-white rounded-xl shadow-sm border border-slate-100`), vibrant emerald green (`#10B981`) and sapphire blue (`#2563EB`) accents, Finding Roots logo and tagline on every screen.
6. **Verification Discipline:** Verification gates after every phase before proceeding (clean build, passing tests, operational verification).

