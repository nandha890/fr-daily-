import React, { useState, useEffect } from 'react';
import {
  UserCog,
  Search,
  Plus,
  Building2,
  Trash2,
  Edit2
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import {
  frEmployeeService,
  FrEmployee
} from '../../../services/frEmployeeService';

const ROLES = [
  'Software Developer',
  'Tech Lead / DevOps',
  'QA / Test Engineer',
  'Platform Administrator',
  'HR Operations Specialist',
  'Technical Support Specialist',
  'Full Stack Engineer',
  'Finding Roots Super Admin',
];

const DEPARTMENTS = [
  'All Departments',
  'Platform Operations & Executive',
  'Engineering & Development',
  'Technical Support & Infrastructure',
  'People Operations & HR',
  'Sales & Client Success',
];

export const FrEmployeeManagementPage: React.FC = () => {
  const [employees, setEmployees] = useState<FrEmployee[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('All Departments');

  // Edit Staff Modal State
  const [editEmployee, setEditEmployee] = useState<FrEmployee | null>(null);
  const [editRole, setEditRole] = useState('Software Developer');
  const [editCustomRole, setEditCustomRole] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editStatus, setEditStatus] = useState<'ACTIVE' | 'ON_LEAVE' | 'INACTIVE'>('ACTIVE');

  // Add Staff Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newDept, setNewDept] = useState('Engineering & Development');
  const [newRole, setNewRole] = useState('Software Developer');

  useEffect(() => {
    loadEmployees();
  }, []);

  const loadEmployees = () => {
    const list = frEmployeeService.getEmployees();
    setEmployees(list);
  };

  const handleOpenEdit = (emp: FrEmployee) => {
    setEditEmployee(emp);
    const existingRole = emp.role || emp.designation || 'Software Developer';
    if (ROLES.includes(existingRole)) {
      setEditRole(existingRole);
      setEditCustomRole('');
    } else {
      setEditRole('Other');
      setEditCustomRole(existingRole);
    }
    setEditDept(emp.department);
    setEditStatus(emp.status);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editEmployee) return;

    const finalRole = editRole === 'Other' && editCustomRole.trim()
      ? editCustomRole.trim()
      : editRole;

    frEmployeeService.updateEmployee(editEmployee.id, {
      role: finalRole,
      designation: finalRole,
      department: editDept,
      status: editStatus,
    });

    toast.success(`Role updated for ${editEmployee.fullName}!`);
    loadEmployees();
    setEditEmployee(null);
  };

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFullName.trim() || !newEmail.trim()) {
      toast.error('Please enter full name and work email.');
      return;
    }

    const created = frEmployeeService.addEmployee({
      fullName: newFullName.trim(),
      email: newEmail.trim().toLowerCase(),
      phone: newPhone.trim() || '+91 98765 00000',
      department: newDept,
      designation: newRole,
      role: newRole,
      status: 'ACTIVE',
      joiningDate: new Date().toISOString().split('T')[0],
    });

    toast.success(`Staff member ${created.fullName} added successfully!`);
    loadEmployees();
    setAddModalOpen(false);

    // Reset Form
    setNewFullName('');
    setNewEmail('');
    setNewPhone('');
    setNewRole('Software Developer');
  };

  const handleDeleteStaff = (emp: FrEmployee) => {
    if (window.confirm(`Are you sure you want to remove ${emp.fullName}?`)) {
      frEmployeeService.deleteEmployee(emp.id);
      toast.success(`${emp.fullName} has been removed.`);
      loadEmployees();
    }
  };

  // Filtered List
  const filtered = employees.filter((emp) => {
    const matchesSearch =
      emp.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (emp.role && emp.role.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (emp.designation && emp.designation.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDept =
      selectedDept === 'All Departments' || emp.department === selectedDept;

    return matchesSearch && matchesDept;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Finding Roots Staff Management</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Finding Roots Employee Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage Finding Roots internal team members, roles, and departmental assignments.
          </p>
        </div>

        <button
          onClick={() => setAddModalOpen(true)}
          className="inline-flex items-center space-x-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer self-start sm:self-center"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Staff Member</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by staff name, employee ID, role, or department..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="w-full sm:w-auto max-w-full text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Staff Management Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between text-xs">
          <span className="font-bold text-slate-700">Internal Employee List</span>
          <span className="text-slate-500 font-mono text-[11px]">
            {filtered.length} Staff Member{filtered.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-5 py-3.5">Staff Member &amp; ID</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Work Email</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    <UserCog className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-600">No Finding Roots staff found</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Click "Add New Staff Member" to add internal team members.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((emp) => {
                  const initial = emp.fullName ? emp.fullName.charAt(0).toUpperCase() : 'E';
                  const displayRole = emp.role || emp.designation || 'Software Developer';

                  return (
                    <tr key={emp.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs shadow-xs shrink-0">
                            {initial}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block leading-tight">{emp.fullName}</span>
                            <span className="font-mono text-[10px] text-blue-600 font-bold bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 inline-block mt-0.5">
                              {emp.employeeId}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          {displayRole}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 font-medium text-slate-700">
                        {emp.department}
                      </td>

                      <td className="px-5 py-3.5 text-slate-600 font-mono">
                        {emp.email}
                      </td>

                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                            emp.status === 'ACTIVE'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {emp.status === 'ACTIVE' ? 'Active' : 'On Leave'}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button
                          onClick={() => handleOpenEdit(emp)}
                          className="inline-flex items-center space-x-1 px-2.5 py-1 text-xs font-bold text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit Role</span>
                        </button>
                        <button
                          onClick={() => handleDeleteStaff(emp)}
                          title="Remove staff member"
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer inline-flex items-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: EDIT ROLE */}
      <Modal
        isOpen={!!editEmployee}
        onClose={() => setEditEmployee(null)}
        title="Edit Employee Role"
      >
        {editEmployee && (
          <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="font-bold text-slate-900 block text-sm">{editEmployee.fullName}</span>
              <span className="text-slate-500 font-mono">{editEmployee.email} &bull; {editEmployee.employeeId}</span>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Employee Role *
              </label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-slate-800 bg-white font-medium"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
                <option value="Other">Other (Custom Role)</option>
              </select>
            </div>

            {editRole === 'Other' && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Custom Role Title *
                </label>
                <input
                  type="text"
                  required
                  value={editCustomRole}
                  onChange={(e) => setEditCustomRole(e.target.value)}
                  placeholder="e.g. Backend Lead Engineer"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-slate-800"
                />
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Department
              </label>
              <select
                value={editDept}
                onChange={(e) => setEditDept(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-slate-800 bg-white"
              >
                {DEPARTMENTS.filter((d) => d !== 'All Departments').map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Employment Status
              </label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as 'ACTIVE' | 'ON_LEAVE' | 'INACTIVE')}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-slate-800 bg-white"
              >
                <option value="ACTIVE">Active (On Duty)</option>
                <option value="ON_LEAVE">On Leave</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditEmployee(null)}
                className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg font-semibold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                Save Role
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* MODAL: ADD NEW STAFF MEMBER */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Finding Roots Staff Member"
      >
        <form onSubmit={handleCreateStaff} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={newFullName}
              onChange={(e) => setNewFullName(e.target.value)}
              placeholder="e.g. Ram Kumar"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-slate-800"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Work Email *
              </label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="ram@gmail.com"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-slate-800"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+91 98765 00000"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Department
              </label>
              <select
                value={newDept}
                onChange={(e) => setNewDept(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-slate-800 bg-white"
              >
                {DEPARTMENTS.filter((d) => d !== 'All Departments').map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Role *
              </label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-slate-800 bg-white"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg font-semibold text-xs transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs shadow-xs transition-colors cursor-pointer"
            >
              Add Staff Member
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
