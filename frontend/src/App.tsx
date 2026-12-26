import { Routes, Route, Link, Navigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { LoginPage } from './portals/auth/LoginPage';
import { LandingPage } from './portals/landing/LandingPage';
import { FindingRootsLayout } from './portals/finding-roots/FindingRootsLayout';
import { FindingRootsDashboardRouter } from './portals/finding-roots/pages/FrTeamDashboardPage';
import { ClientsPage } from './portals/finding-roots/pages/ClientsPage';
import { SubscriptionsPage } from './portals/finding-roots/pages/SubscriptionsPage';
import { MonitoringPage } from './portals/finding-roots/pages/MonitoringPage';
import { AuditLogsPage } from './portals/finding-roots/pages/AuditLogsPage';
import { TechLoginToolsPage } from './portals/finding-roots/pages/TechLoginToolsPage';
import { UsersRbacPage } from './portals/finding-roots/pages/UsersRbacPage';
import { WfmsModulesControlPage } from './portals/finding-roots/pages/WfmsModulesControlPage';
import { FrEmployeeDirectoryPage } from './portals/finding-roots/pages/FrEmployeeDirectoryPage';
import { FrEmployeeAttendancePage } from './portals/finding-roots/pages/FrEmployeeAttendancePage';
import { FrEmployeeManagementPage } from './portals/finding-roots/pages/FrEmployeeManagementPage';
import { FrEmployeeLeavePage } from './portals/finding-roots/pages/FrEmployeeLeavePage';
import { FrEmployeeTaskPage } from './portals/finding-roots/pages/FrEmployeeTaskPage';
import {
  FrHirePage,
  FrOnboardPage,
  FrPayrollPage,
  FrHrPoliciesPage
} from './portals/finding-roots/pages/FrTeamOperationsPages';
import {
  FrPerformancePage,
  FrTrainAcceleratePage,
  FrExitAlumniPage,
  FrTeamRolesPage
} from './portals/finding-roots/pages/FrTeamGrowthAccessPages';
import ClientLayout from './portals/client/ClientLayout';
import ClientDashboardPage from './portals/client/pages/ClientDashboardPage';
import ClientHirePage from './portals/client/pages/ClientHirePage';
import EmployeeDirectoryPage from './portals/client/pages/EmployeeDirectoryPage';
import OrgStructurePage from './portals/client/pages/OrgStructurePage';
import DocumentVerificationPage from './portals/client/pages/DocumentVerificationPage';
import OnboardingPage from './portals/client/pages/OnboardingPage';
import AttendancePage from './portals/client/pages/AttendancePage';
import TaskManagementPage from './portals/client/pages/TaskManagementPage';
import {
  PerformancePage,
  TrainAcceleratePage,
  ExitAlumniPage,
  UsersRolesPage,
  ClientSubscriptionPage,
  ReportsPage,
  ClientAuditLogPage,
  SettingsPage
} from './portals/client/pages/ClientModulePages';
import {
  PayrollPage,
  HrPoliciesPage
} from './portals/client/pages/ClientHrModulesPages';
import EmployeeLayout from './portals/employee/EmployeeLayout';
import EmployeeDashboardPage from './portals/employee/pages/EmployeeDashboardPage';
import EmployeeHirePage from './portals/employee/pages/EmployeeHirePage';
import EmployeeOnboardPage from './portals/employee/pages/EmployeeOnboardPage';
import EmployeePerformancePage from './portals/employee/pages/EmployeePerformancePage';
import EmployeePeoplePage from './portals/employee/pages/EmployeePeoplePage';
import EmployeeAttendancePage from './portals/employee/pages/EmployeeAttendancePage';
import EmployeeTasksPage from './portals/employee/pages/EmployeeTasksPage';
import EmployeeTrainPage from './portals/employee/pages/EmployeeTrainPage';
import EmployeeExitPage from './portals/employee/pages/EmployeeExitPage';
import EmployeeRolesPage from './portals/employee/pages/EmployeeRolesPage';
import EmployeeSettingsPage from './portals/employee/pages/EmployeeSettingsPage';
import { ToastContainer } from './components/common/Toast';

export default function App() {
  return (
    <>
      <ToastContainer />
      <Routes>
      {/* Auth Routes */}
      <Route path="/auth/login" element={<LoginPage />} />

      {/* Finding Roots Internal Platform Portal */}
      <Route path="/portal/finding-roots" element={<FindingRootsLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<FindingRootsDashboardRouter />} />
        <Route path="clients" element={<ClientsPage />} />
        <Route path="subscriptions" element={<SubscriptionsPage />} />
        <Route path="monitoring" element={<MonitoringPage />} />
        <Route path="audit-logs" element={<AuditLogsPage />} />
        <Route path="maintenance" element={<TechLoginToolsPage />} />
        <Route path="users-rbac" element={<UsersRbacPage />} />
        <Route path="modules-control" element={<WfmsModulesControlPage />} />
        <Route path="wfms-modules" element={<WfmsModulesControlPage />} />
        <Route path="hire" element={<FrHirePage />} />
        <Route path="onboard" element={<FrOnboardPage />} />
        <Route path="onboarding" element={<FrOnboardPage />} />
        <Route path="employees" element={<FrEmployeeDirectoryPage />} />
        <Route path="people" element={<FrEmployeeDirectoryPage />} />
        <Route path="attendance" element={<FrEmployeeAttendancePage />} />
        <Route path="employee-management" element={<FrEmployeeManagementPage />} />
        <Route path="leaves" element={<FrEmployeeLeavePage />} />
        <Route path="leave-management" element={<FrEmployeeLeavePage />} />
        <Route path="payroll" element={<FrPayrollPage />} />
        <Route path="policies" element={<FrHrPoliciesPage />} />
        <Route path="performance" element={<FrPerformancePage />} />
        <Route path="training" element={<FrTrainAcceleratePage />} />
        <Route path="train" element={<FrTrainAcceleratePage />} />
        <Route path="tasks" element={<FrEmployeeTaskPage />} />
        <Route path="task-management" element={<FrEmployeeTaskPage />} />
        <Route path="exit" element={<FrExitAlumniPage />} />
        <Route path="alumni" element={<FrExitAlumniPage />} />
        <Route path="team-roles" element={<FrTeamRolesPage />} />
        <Route path="roles" element={<FrTeamRolesPage />} />
        <Route path="config" element={<MonitoringPage />} />
        <Route path="reports" element={<MonitoringPage />} />
        <Route path="health" element={<TechLoginToolsPage />} />
        <Route path="support" element={<TechLoginToolsPage />} />
        <Route path="*" element={<Navigate to="/portal/finding-roots/dashboard" replace />} />
      </Route>

      {/* Client Organization Portal */}
      <Route path="/portal/client" element={<ClientLayout />}>
        <Route index element={<ClientDashboardPage />} />
        <Route path="overview" element={<ClientDashboardPage />} />
        <Route path="dashboard" element={<ClientDashboardPage />} />
        <Route path="hire" element={<ClientHirePage />} />
        <Route path="hiring" element={<ClientHirePage />} />
        <Route path="onboard" element={<OnboardingPage />} />
        <Route path="onboarding" element={<OnboardingPage />} />
        <Route path="performance" element={<PerformancePage />} />
        <Route path="people" element={<EmployeeDirectoryPage />} />
        <Route path="employees" element={<EmployeeDirectoryPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="leave" element={<Navigate to="/portal/client/attendance" replace />} />
        <Route path="leaves" element={<Navigate to="/portal/client/attendance" replace />} />
        <Route path="train" element={<TrainAcceleratePage />} />
        <Route path="training" element={<TrainAcceleratePage />} />
        <Route path="progress" element={<Navigate to="/portal/client/dashboard" replace />} />
        <Route path="exit" element={<ExitAlumniPage />} />
        <Route path="alumni" element={<ExitAlumniPage />} />
        <Route path="roles" element={<UsersRolesPage />} />
        <Route path="users" element={<UsersRolesPage />} />
        <Route path="organisation" element={<OrgStructurePage />} />
        <Route path="org-structure" element={<OrgStructurePage />} />
        <Route path="subscription" element={<ClientSubscriptionPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="audit-log" element={<ClientAuditLogPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="documents" element={<DocumentVerificationPage />} />
        <Route path="tasks" element={<TaskManagementPage />} />
        <Route path="payroll" element={<PayrollPage />} />
        <Route path="policies" element={<HrPoliciesPage />} />
        <Route path="hr-policies" element={<HrPoliciesPage />} />
        <Route
          path="*"
          element={
            <div className="bg-white p-8 rounded-xl border border-slate-200 text-center max-w-lg mx-auto my-12 shadow-sm">
              <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-800">Module Activated &amp; Healthy</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                This module is enabled in your Enterprise Plus plan. Settings and workflows are fully connected.
              </p>
              <Link
                to="/portal/client"
                className="inline-block mt-4 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-4 py-2 rounded-lg"
              >
                &larr; Back to Dashboard
              </Link>
            </div>
          }
        />
      </Route>

      {/* Client Employee Self-Service Portal (All Modules Aligned with Client Admin) */}
      <Route path="/portal/employee" element={<EmployeeLayout />}>
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<EmployeeDashboardPage />} />
        <Route path="dashboard" element={<EmployeeDashboardPage />} />
        <Route path="hire" element={<EmployeeHirePage />} />
        <Route path="hiring" element={<EmployeeHirePage />} />
        <Route path="onboard" element={<EmployeeOnboardPage />} />
        <Route path="onboarding" element={<EmployeeOnboardPage />} />
        <Route path="performance" element={<EmployeePerformancePage />} />
        <Route path="people" element={<EmployeePeoplePage />} />
        <Route path="employees" element={<EmployeePeoplePage />} />
        <Route path="team" element={<EmployeePeoplePage />} />
        <Route path="attendance" element={<EmployeeAttendancePage />} />
        <Route path="leave" element={<EmployeeAttendancePage />} />
        <Route path="leaves" element={<EmployeeAttendancePage />} />
        <Route path="tasks" element={<EmployeeTasksPage />} />
        <Route path="task-management" element={<EmployeeTasksPage />} />
        <Route path="train" element={<EmployeeTrainPage />} />
        <Route path="training" element={<EmployeeTrainPage />} />
        <Route path="exit" element={<EmployeeExitPage />} />
        <Route path="alumni" element={<EmployeeExitPage />} />
        <Route path="roles" element={<EmployeeRolesPage />} />
        <Route path="profile" element={<EmployeeRolesPage />} />
        <Route path="settings" element={<EmployeeSettingsPage />} />
        <Route path="*" element={<Navigate to="/portal/employee/overview" replace />} />
      </Route>

      {/* Redesigned FR Daily Public Landing Page */}
      <Route path="/portal" element={<LandingPage />} />
      <Route path="/" element={<LandingPage />} />
      <Route path="*" element={<LandingPage />} />
    </Routes>
    </>
  );
}
