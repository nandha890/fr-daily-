# FR DAILY — Multi-Tenant HR & Workforce Management SaaS

Built by **Finding Roots**, **FR DAILY** is a cloud-native, multi-tenant workforce management platform designed for MSMEs, startups, GCCs, and growing enterprises.

---

## Key Highlights

- **Database-Per-Tenant Isolation:** Complete data segregation via dynamic MongoDB database routing (`fr_platform` vs `fr_tenant_{slug}`). Zero cross-tenant data leakage.
- **6 Architectural Layers:** Client Entry Layer, Identity & Access Layer, Core Application Modules, User Roles & Permission Matrix, Subscription Layer, Platform Services.
- **9 End-to-End Workflow Stages:** Welcome, Hire, Onboard, Performance & Appraisal, People Management, Attendance & Leave, Train & Accelerate, Progress, Exit & Alumni.
- **3 Role-Tailored Portals:**
  1. **Finding Roots Portal:** Platform owner console for client onboarding, subscription management, cross-client reporting, and system health.
  2. **Client Portal:** Tenant-isolated console for HR leaders, admins, and reporting managers.
  3. **Employee Portal:** Distraction-free self-service hub with daily attendance, energy meter widget, priorities, calendar, documents, and performance reviews.
- **11-Permission RBAC Matrix:** Strict method-level access control enforced with `@PreAuthorize`.
- **Subscription Gating:** Essential, Core, and Premium plans with dynamic module toggles.

---

## Tech Stack

- **Backend:** Java 17/21, Spring Boot 3.3+, Spring Security (JWT + RBAC), Spring Data MongoDB, REST APIs, Maven, Lombok, MapStruct, springdoc-openapi (Swagger UI).
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, TanStack Query, React Hook Form, Zod, Lucide Icons.
- **Database:** MongoDB 7.0 (Platform database + Isolated tenant databases).
- **External Integrations:** Extensible interfaces for SMS OTP, SMTP Email, MinIO/S3 Object Storage, and Razorpay Mock Checkout.
- **DevOps:** Multi-stage Dockerfiles, Docker Compose, GitHub Actions CI.

---

## Quick Start with Docker Compose

```bash
# 1. Clone the repository
git clone <repo-url>
cd fr-daily-

# 2. Copy the environment variables
cp .env.example .env

# 3. Start all services
docker-compose up --build
```

- **Frontend App:** http://localhost:3000
- **Backend API & Swagger UI:** http://localhost:8080/swagger-ui.html
- **MailHog Web UI:** http://localhost:8025
- **MinIO Console:** http://localhost:9001 (User: `minioadmin` / Pass: `minioadmin`)

---

## Seed Accounts for Demo & Verification

| Portal | Role | Username / Phone | Password | Organization / Tenant |
| :--- | :--- | :--- | :--- | :--- |
| **Finding Roots Portal** | Super Admin | `fr.superadmin@findingroots.com` | `Admin@12345` | Platform |
| **Finding Roots Portal** | Tech Login | `fr.tech@findingroots.com` | `Tech@12345` | Platform |
| **Finding Roots Portal** | Admin | `fr.admin@findingroots.com` | `Admin@12345` | Platform |
| **Finding Roots Portal** | HR | `fr.hr@findingroots.com` | `Hr@12345` | Platform |
| **Client Portal** | Super Admin | `admin@acmecorp.com` | `Client@12345` | Acme Corp (`acme`) |
| **Client Portal** | HR | `hr@acmecorp.com` | `Client@12345` | Acme Corp (`acme`) |
| **Client Portal** | Reporting Manager 1 | `manager1@acmecorp.com` | `Client@12345` | Acme Corp (`acme`) |
| **Employee Portal** | Employee | `employee@acmecorp.com` | `Employee@12345` | Acme Corp (`acme`) |
| **Client Entry (OTP)** | Client First-Time | `+919876543210` | OTP: `123456` | Any (Auto-onboard) |

