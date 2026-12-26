import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  CreditCard,
  PhoneCall,
  Gift,
  Calendar,
  Award,
  FileText,
  Printer,
  Eye,
  ShieldCheck,
  Clock,
  Laptop,
  Key,
  Sparkles,
  Smartphone
} from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import { clientApi, OnboardingChecklist } from '../../../services/api';
import { formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';

export default function EmployeeOnboardPage() {
  const dateFmt = useDateFormat();
  const userJson = localStorage.getItem('frdaily_user');
  const user = userJson ? JSON.parse(userJson) : null;
  const employeeName = user?.fullName || 'Nandha';
  const employeeEmail = user?.email || 'mancha.nandha@gmail.com';
  const employeeId = user?.employeeId || 'EMP-001';

  const [dbChecklist, setDbChecklist] = useState<OnboardingChecklist | null>(null);

  useEffect(() => {
    clientApi
      .getOnboardingChecklist(employeeId)
      .then((res) => {
        if (res.data?.data) {
          setDbChecklist(res.data.data);
        }
      })
      .catch(() => {});
  }, [employeeId]);

  // Active Tab: 'OFFER_PACKAGE' | 'SUBMITTED_DOCS' | 'COMPANY_GIVEN' | 'TIMELINE'
  const [activeTab, setActiveTab] = useState<'OFFER_PACKAGE' | 'SUBMITTED_DOCS' | 'COMPANY_GIVEN' | 'TIMELINE'>('OFFER_PACKAGE');

  // Modals
  const [isOfferLetterOpen, setIsOfferLetterOpen] = useState(false);
  const [isUpdateBankOpen, setIsUpdateBankOpen] = useState(false);
  const [isUpdateEmergencyOpen, setIsUpdateEmergencyOpen] = useState(false);

  // Bank Form State
  const [bankName, setBankName] = useState('HDFC Bank');
  const [accountNumber, setAccountNumber] = useState('501004928172');
  const [ifsc, setIfsc] = useState('HDFC0001234');
  const [branch, setBranch] = useState('Hyderabad Banjara Hills Branch');
  const [panNumber, setPanNumber] = useState('ABCDE1234F');

  // Emergency Contact State
  const [emergencyName, setEmergencyName] = useState('Venkatesh Mancha');
  const [emergencyPhone, setEmergencyPhone] = useState('+91 98480 99999');
  const [relationship, setRelationship] = useState('Father / Family');
  const [homeAddress, setHomeAddress] = useState('Plot 42, Sri Nagar Colony, Hyderabad, Telangana - 500073');

  const handleSaveBank = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success('Your bank account details for salary deposit have been updated!');
    setIsUpdateBankOpen(false);
  };

  const handleSaveEmergency = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success('Your family emergency contact has been updated and registered with HR!');
    setIsUpdateEmergencyOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Welcome & Joining Banner */}
      <div className="bg-gradient-to-r from-[#003B73] via-[#0055A5] to-[#0077CC] text-white rounded-2xl p-6 sm:p-7 shadow-xs relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-semibold backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Nandha Logistics &bull; Official Onboarding Hub</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {employeeName}&apos;s Onboarding &amp; Employment Details
            </h1>
            <p className="text-blue-100 text-xs sm:text-sm max-w-xl leading-relaxed">
              Here is your complete joining history, full-time job offer, salary package, assets the company gave you, and personal documents you submitted.
            </p>
            <div className="text-xs text-blue-200 font-medium">
              Registered ID: <span className="font-mono font-bold text-white">{employeeId}</span> &bull; Email: <span className="text-white font-medium">{employeeEmail}</span>
            </div>
          </div>

          <div className="bg-white/10 p-4 rounded-xl border border-white/20 backdrop-blur-sm shrink-0 space-y-1 text-left sm:text-right">
            <div className="text-[10px] text-blue-200 uppercase font-bold tracking-wider">Employment Status</div>
            <div className="text-base font-black text-white flex items-center sm:justify-end space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Full-Time Confirmed</span>
            </div>
            <div className="text-xs text-blue-100">Joined: {formatDisplayDate('2026-01-10', dateFmt)} (Day 1)</div>
            <div className="text-[11px] text-blue-200">
              Checklist: {dbChecklist ? `${dbChecklist.progressPercent}% (${dbChecklist.overallStatus})` : 'Probation: 6 Months (Completed)'}
            </div>
          </div>
        </div>
      </div>

      {/* 4 Summary Metric Cards in Basic English */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Joining Date */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Date You Joined</div>
            <div className="text-base font-black text-slate-900 mt-0.5">{formatDisplayDate('2026-01-10', dateFmt)}</div>
            <div className="text-[11px] text-slate-500">Over 10 months with us</div>
          </div>
        </div>

        {/* Card 2: Probation Status */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Probation (6 Mo)</div>
            <div className="text-base font-black text-emerald-700 mt-0.5">Completed</div>
            <div className="text-[11px] text-emerald-600 font-semibold">Confirmed on {formatDisplayDate('2026-07-10', dateFmt)}</div>
          </div>
        </div>

        {/* Card 3: Annual Salary Package */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Your Yearly Package</div>
            <div className="text-base font-black text-slate-900 mt-0.5">₹6,50,000 / yr</div>
            <div className="text-[11px] text-slate-500">Gross: ₹54,166 / month</div>
          </div>
        </div>

        {/* Card 4: Monthly In-Hand */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Gift className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Take-Home in Bank</div>
            <div className="text-base font-black text-slate-900 mt-0.5">₹50,200 / mo</div>
            <div className="text-[11px] text-slate-500">Deposited on 1st of month</div>
          </div>
        </div>
      </div>

      {/* Tab Switcher (Clear and Easy to navigate for non-IT users) */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-200/70 rounded-xl">
        <button
          onClick={() => setActiveTab('OFFER_PACKAGE')}
          className={`px-4 py-2.5 rounded-lg text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${
            activeTab === 'OFFER_PACKAGE'
              ? 'bg-white text-blue-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>1. Job Offer &amp; Salary Package</span>
        </button>

        <button
          onClick={() => setActiveTab('SUBMITTED_DOCS')}
          className={`px-4 py-2.5 rounded-lg text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${
            activeTab === 'SUBMITTED_DOCS'
              ? 'bg-white text-blue-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>2. What You Submitted (Documents &amp; Bank)</span>
        </button>

        <button
          onClick={() => setActiveTab('COMPANY_GIVEN')}
          className={`px-4 py-2.5 rounded-lg text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${
            activeTab === 'COMPANY_GIVEN'
              ? 'bg-white text-blue-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Gift className="w-4 h-4" />
          <span>3. What Company Gave You (Tools &amp; Work Kit)</span>
        </button>

        <button
          onClick={() => setActiveTab('TIMELINE')}
          className={`px-4 py-2.5 rounded-lg text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${
            activeTab === 'TIMELINE'
              ? 'bg-white text-blue-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>4. Joining &amp; Probation Timeline</span>
        </button>
      </div>

      {/* ------------------------------------------------------------------------- */}
      {/* TAB 1: JOB OFFER & SALARY PACKAGE */}
      {/* ------------------------------------------------------------------------- */}
      {activeTab === 'OFFER_PACKAGE' && (
        <div className="space-y-6">
          {/* Confirmed Job Offer Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Official Appointment</span>
                <h2 className="text-lg font-black text-slate-900">Full-Time Confirmed Employment</h2>
                <p className="text-xs text-slate-500 mt-0.5">Offer Reference Number: NL/OFFER/2026/089</p>
              </div>

              <button
                onClick={() => setIsOfferLetterOpen(true)}
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-2 shadow-xs cursor-pointer self-start sm:self-auto"
              >
                <Eye className="w-4 h-4" />
                <span>View Official Offer Letter</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Your Job Designation</span>
                <p className="text-sm font-bold text-slate-900">Operations Specialist</p>
                <p className="text-[11px] text-slate-500">Employee Code: {employeeId}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Department</span>
                <p className="text-sm font-bold text-slate-900">Logistics &amp; Supply Chain</p>
                <p className="text-[11px] text-slate-500">Division: Outbound &amp; Warehouse</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Reporting Manager / Lead</span>
                <p className="text-sm font-bold text-blue-600">Nandha Mancha</p>
                <p className="text-[11px] text-slate-500">Managing Director &amp; Operations Lead</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Work Location</span>
                <p className="text-sm font-bold text-slate-900">Main Logistics HQ</p>
                <p className="text-[11px] text-slate-500">Hyderabad Central Facility</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Working Shift Hours</span>
                <p className="text-sm font-bold text-slate-900">09:00 AM - 06:00 PM</p>
                <p className="text-[11px] text-slate-500">Monday to Saturday (1 hr lunch)</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Probation &bull; Confirmation</span>
                <p className="text-sm font-bold text-emerald-700">Permanent Employee</p>
                <p className="text-[11px] text-emerald-600">Completed 6 mo on {formatDisplayDate('2026-07-10', dateFmt)}</p>
              </div>
            </div>
          </div>

          {/* Salary Breakdown Card in basic English */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="pb-3 border-b border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Simple Salary Calculation</span>
              <h2 className="text-base font-black text-slate-900">How Your ₹6,50,000 Yearly Salary is Calculated</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Here is the exact monthly calculation. Every month ₹50,200 is credited directly into your bank account.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Salary Component</th>
                    <th className="py-3 px-4">Every Month</th>
                    <th className="py-3 px-4">Every Year (Total)</th>
                    <th className="py-3 px-4">What This Means (Simple Words)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-slate-900">1. Basic Pay</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">₹27,083</td>
                    <td className="py-3 px-4 font-mono text-slate-600">₹3,25,000</td>
                    <td className="py-3 px-4 text-slate-500">Your core fixed salary guaranteed each month.</td>
                  </tr>
                  <tr className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-slate-900">2. House Rent Allowance (HRA)</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">₹13,541</td>
                    <td className="py-3 px-4 font-mono text-slate-600">₹1,62,500</td>
                    <td className="py-3 px-4 text-slate-500">Company money to support your house rent and living expenses.</td>
                  </tr>
                  <tr className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-slate-900">3. Logistics Operations Allowance</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">₹10,000</td>
                    <td className="py-3 px-4 font-mono text-slate-600">₹1,20,000</td>
                    <td className="py-3 px-4 text-slate-500">Daily route, shift allowance, and operational bonus.</td>
                  </tr>
                  <tr className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-slate-900">4. Special Medical Allowance</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">₹3,542</td>
                    <td className="py-3 px-4 font-mono text-slate-600">₹42,500</td>
                    <td className="py-3 px-4 text-slate-500">Monthly medical and health maintenance allowance.</td>
                  </tr>
                  <tr className="bg-blue-50/50 font-bold">
                    <td className="py-3 px-4 text-blue-900">Total Monthly Gross Salary</td>
                    <td className="py-3 px-4 font-mono text-blue-900">₹54,166</td>
                    <td className="py-3 px-4 font-mono text-blue-900">₹6,50,000</td>
                    <td className="py-3 px-4 text-blue-800 text-[11px]">Total earning before statutory PF savings.</td>
                  </tr>
                  <tr className="hover:bg-slate-50/70 text-slate-600">
                    <td className="py-3 px-4 font-semibold text-slate-700">Deduction: Employee Provident Fund (PF)</td>
                    <td className="py-3 px-4 font-mono font-bold text-rose-600">- ₹1,800</td>
                    <td className="py-3 px-4 font-mono text-rose-600">- ₹21,600</td>
                    <td className="py-3 px-4 text-slate-500">Your safe government savings with equal company contribution.</td>
                  </tr>
                  <tr className="hover:bg-slate-50/70 text-slate-600">
                    <td className="py-3 px-4 font-semibold text-slate-700">Deduction: Professional Tax (PT)</td>
                    <td className="py-3 px-4 font-mono font-bold text-rose-600">- ₹200</td>
                    <td className="py-3 px-4 font-mono text-rose-600">- ₹2,400</td>
                    <td className="py-3 px-4 text-slate-500">Telangana state professional tax.</td>
                  </tr>
                  <tr className="bg-emerald-50 text-emerald-900 font-black text-sm border-t-2 border-emerald-300">
                    <td className="py-3.5 px-4">YOUR TAKE-HOME (CREDITED TO BANK)</td>
                    <td className="py-3.5 px-4 font-mono text-emerald-800 text-base">₹50,200</td>
                    <td className="py-3.5 px-4 font-mono text-emerald-800">₹6,02,400</td>
                    <td className="py-3.5 px-4 text-emerald-700 text-xs font-semibold">Credited to your HDFC bank account on the 1st of every month!</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Health insurance note */}
            <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-xs flex items-center space-x-3">
              <ShieldCheck className="w-5 h-5 text-purple-600 shrink-0" />
              <div>
                <span className="font-bold">Company-Paid Health Insurance (Free for You): </span>
                <span>₹5,00,000 annual family health coverage for you and your dependents. 100% paid by Nandha Logistics.</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------------- */}
      {/* TAB 2: WHAT YOU SUBMITTED (DOCUMENTS & BANK DETAILS) */}
      {/* ------------------------------------------------------------------------- */}
      {activeTab === 'SUBMITTED_DOCS' && (
        <div className="space-y-6">
          {/* Identity & Verification Documents */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Employee Submissions</span>
                <h2 className="text-base font-black text-slate-900">Identity &amp; Educational Documents Submitted by You</h2>
                <p className="text-xs text-slate-500 mt-0.5">These are your official records verified by Nandha Logistics HR on joining.</p>
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                All 5 Documents Verified &bull; 100% Approved
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {/* Doc 1: Aadhaar */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Aadhaar National ID</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Verified
                  </span>
                </div>
                <div className="font-mono text-slate-700 font-bold">XXXX-XXXX-9821</div>
                <p className="text-[11px] text-slate-500">Verified for Indian identity &amp; address proof on {formatDisplayDate('2026-01-10', dateFmt)}.</p>
              </div>

              {/* Doc 2: PAN Card */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Income Tax PAN Card</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Verified
                  </span>
                </div>
                <div className="font-mono text-slate-700 font-bold">{panNumber}</div>
                <p className="text-[11px] text-slate-500">Registered with income tax and monthly PF deduction.</p>
              </div>

              {/* Doc 3: Education */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Degree &amp; Diploma Certificate</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Verified
                  </span>
                </div>
                <div className="font-semibold text-slate-700">Diploma in Logistics &amp; Transport</div>
                <p className="text-[11px] text-slate-500">Graduation and marks sheet verified by HR on joining.</p>
              </div>

              {/* Doc 4: Experience */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Prior Experience Certificate</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Verified
                  </span>
                </div>
                <div className="font-semibold text-slate-700">2 Years Warehouse Dispatch Lead</div>
                <p className="text-[11px] text-slate-500">Relieving letter and service certificate approved.</p>
              </div>

              {/* Doc 5: Photo & Biometric */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Passport Photo &amp; Signature</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Submitted
                  </span>
                </div>
                <div className="font-semibold text-slate-700">Registered on ID Badge</div>
                <p className="text-[11px] text-slate-500">High-resolution photo printed on RFID badge EMP-001.</p>
              </div>

              {/* Doc 6: Medical Fitness */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Medical Fitness Certificate</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Passed
                  </span>
                </div>
                <div className="font-semibold text-slate-700">Certified Fit for Active Duty</div>
                <p className="text-[11px] text-slate-500">Vision, lifting fitness, and general health certified.</p>
              </div>
            </div>
          </div>

          {/* Salary Bank Details & Family Emergency Contacts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Bank Card */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center space-x-2">
                  <CreditCard className="w-5 h-5 text-blue-600" />
                  <h3 className="font-bold text-slate-900 text-sm">Your Salary Bank Account</h3>
                </div>
                <button
                  onClick={() => setIsUpdateBankOpen(true)}
                  className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  Edit Bank Details
                </button>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-slate-500 font-medium">Bank Name:</span>
                  <span className="font-bold text-slate-900">{bankName}</span>
                </div>
                <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-slate-500 font-medium">Account Number:</span>
                  <span className="font-mono font-bold text-slate-900">{accountNumber}</span>
                </div>
                <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-slate-500 font-medium">IFSC Code:</span>
                  <span className="font-mono font-bold text-slate-900">{ifsc}</span>
                </div>
                <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-slate-500 font-medium">Branch Location:</span>
                  <span className="font-semibold text-slate-800">{branch}</span>
                </div>
                <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-slate-500 font-medium">Account Type:</span>
                  <span className="font-bold text-emerald-700">Zero-Balance Corporate Salary Account</span>
                </div>
              </div>
            </div>

            {/* Emergency Contact Card */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center space-x-2">
                  <PhoneCall className="w-5 h-5 text-emerald-600" />
                  <h3 className="font-bold text-slate-900 text-sm">Family Emergency Contact</h3>
                </div>
                <button
                  onClick={() => setIsUpdateEmergencyOpen(true)}
                  className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  Edit Contact
                </button>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-slate-500 font-medium">Contact Person:</span>
                  <span className="font-bold text-slate-900">{emergencyName}</span>
                </div>
                <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-slate-500 font-medium">Relationship:</span>
                  <span className="font-bold text-slate-900">{relationship}</span>
                </div>
                <div className="flex justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-slate-500 font-medium">Phone Number:</span>
                  <span className="font-mono font-bold text-emerald-700">{emergencyPhone}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-slate-500 font-medium block">Permanent Home Address:</span>
                  <span className="font-semibold text-slate-800 leading-snug block">{homeAddress}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------------- */}
      {/* TAB 3: WHAT COMPANY GAVE YOU (WORK KIT, TOOLS & ASSETS) */}
      {/* ------------------------------------------------------------------------- */}
      {activeTab === 'COMPANY_GIVEN' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Company Inventory Issued to You</span>
                <h2 className="text-base font-black text-slate-900">Work Tools, Electronics &amp; Uniforms in Your Custody</h2>
                <p className="text-xs text-slate-500 mt-0.5">These items were provided by Nandha Logistics on your Day 1 to help you do your job safely and easily.</p>
              </div>
              <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                6 Items Assigned to You
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Asset 1: Rugged Tablet */}
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Laptop className="w-4 h-4 text-blue-600" />
                    <span className="font-bold text-slate-900">Samsung Galaxy Rugged Tablet</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Active &bull; In Custody
                  </span>
                </div>
                <div className="text-slate-700 font-mono text-[11px]">
                  Model: Tab Active 4 Pro &bull; Serial: NL-TAB-9021
                </div>
                <p className="text-slate-500 leading-relaxed">
                  Heavy-duty water &amp; shockproof tablet for real-time dispatch manifests and fleet route tracking.
                </p>
              </div>

              {/* Asset 2: Zebra Scanner */}
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Smartphone className="w-4 h-4 text-indigo-600" />
                    <span className="font-bold text-slate-900">Zebra Barcode &amp; QR Handheld Scanner</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Active &bull; In Custody
                  </span>
                </div>
                <div className="text-slate-700 font-mono text-[11px]">
                  Model: Zebra TC26 Touch &bull; Serial: ZBR-8820-IN
                </div>
                <p className="text-slate-500 leading-relaxed">
                  High-speed warehouse laser scanner used for instant parcel check-in and delivery manifest verification.
                </p>
              </div>

              {/* Asset 3: Official Uniform */}
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Gift className="w-4 h-4 text-amber-600" />
                    <span className="font-bold text-slate-900">Nandha Logistics Uniform &amp; Safety Vest</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                    Yours to Keep
                  </span>
                </div>
                <div className="text-slate-700 font-semibold text-[11px]">
                  2 Operations Shirts &bull; 1 High-Vis Safety Vest &bull; Steel-Toe Boots (Size 9)
                </div>
                <p className="text-slate-500 leading-relaxed">
                  Reflective night-duty safety vest and official uniform worn during depot operations.
                </p>
              </div>

              {/* Asset 4: Company SIM */}
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <PhoneCall className="w-4 h-4 text-emerald-600" />
                    <span className="font-bold text-slate-900">Company SIM &amp; 5G Unlimited Plan</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Active Plan
                  </span>
                </div>
                <div className="text-slate-700 font-mono text-[11px]">
                  Number: +91 98480 12345 &bull; Airtel Corporate CUG
                </div>
                <p className="text-slate-500 leading-relaxed">
                  Unlimited free calling to all company employees, warehouse staff, and drivers, plus 100GB monthly high-speed data.
                </p>
              </div>

              {/* Asset 5: Biometric ID Card */}
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Award className="w-4 h-4 text-purple-600" />
                    <span className="font-bold text-slate-900">RFID Biometric ID Badge &amp; Lanyard</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Badge: EMP-001
                  </span>
                </div>
                <div className="text-slate-700 font-semibold text-[11px]">
                  Access Level: All Depot Gates, Loading Bay, &amp; Operations Wing
                </div>
                <p className="text-slate-500 leading-relaxed">
                  Used for biometric daily clock-in/out and cafeteria access at Hyderabad headquarters.
                </p>
              </div>

              {/* Asset 6: Personal Locker */}
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Key className="w-4 h-4 text-slate-600" />
                    <span className="font-bold text-slate-900">Personal Locker &amp; Parking Tag</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                    Locker #14
                  </span>
                </div>
                <div className="text-slate-700 font-semibold text-[11px]">
                  Location: Operations Wing Locker Room &bull; Key #14 Assigned
                </div>
                <p className="text-slate-500 leading-relaxed">
                  Safe personal storage locker with brass key for keeping personal belongings during your daily shift.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------------- */}
      {/* TAB 4: JOINING & PROBATION TIMELINE */}
      {/* ------------------------------------------------------------------------- */}
      {activeTab === 'TIMELINE' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div className="pb-3 border-b border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Your Journey at Nandha Logistics</span>
              <h2 className="text-base font-black text-slate-900">Step-by-Step Joining &amp; Probation Roadmap</h2>
              <p className="text-xs text-slate-500 mt-0.5">From receiving your job offer to being officially confirmed as a permanent employee.</p>
            </div>

            <div className="relative pl-6 space-y-8 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-blue-200">
              {/* Step 1 */}
              <div className="relative space-y-1">
                <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                  ✓
                </div>
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-slate-900 text-xs">Job Offer Accepted</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">{formatDisplayDate('2026-01-02', dateFmt)}</span>
                </div>
                <p className="text-xs text-slate-500">
                  You reviewed and signed your official appointment offer for ₹6,50,000 yearly package.
                </p>
              </div>

              {/* Step 2 */}
              <div className="relative space-y-1">
                <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                  ✓
                </div>
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-slate-900 text-xs">Official Day 1 - Joined Company</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">{formatDisplayDate('2026-01-10', dateFmt)}</span>
                </div>
                <p className="text-xs text-slate-500">
                  Reported at Main Logistics HQ in Hyderabad. Completed welcome orientation with Operations Lead Nandha Mancha.
                </p>
              </div>

              {/* Step 3 */}
              <div className="relative space-y-1">
                <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                  ✓
                </div>
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-slate-900 text-xs">Work Kit, Tablet &amp; Uniform Handed Over</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">{formatDisplayDate('2026-01-10', dateFmt)}</span>
                </div>
                <p className="text-xs text-slate-500">
                  Received Samsung rugged tablet, Zebra scanner, company Airtel SIM, and safety uniform.
                </p>
              </div>

              {/* Step 4 */}
              <div className="relative space-y-1">
                <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                  ✓
                </div>
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-slate-900 text-xs">Documents &amp; Bank Account Verified</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">{formatDisplayDate('2026-01-12', dateFmt)}</span>
                </div>
                <p className="text-xs text-slate-500">
                  Aadhaar, PAN, and HDFC bank account verified by HR. Configured for zero-hassle monthly salary deposit.
                </p>
              </div>

              {/* Step 5 */}
              <div className="relative space-y-1">
                <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                  ✓
                </div>
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-slate-900 text-xs">Mid-Probation Review (Month 3)</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">{formatDisplayDate('2026-04-10', dateFmt)}</span>
                </div>
                <p className="text-xs text-slate-500">
                  Scored 4.7 out of 5.0 in operational performance. Commended for zero dispatch errors in warehouse inventory.
                </p>
              </div>

              {/* Step 6 */}
              <div className="relative space-y-1">
                <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                  ★
                </div>
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-slate-900 text-xs">Probation Completed &bull; Officially Confirmed Permanent</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                    {formatDisplayDate('2026-07-10', dateFmt)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 font-medium">
                  Completed 6-month probation with top rating! Full-time employment confirmed with complete company health benefits.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: OFFICIAL OFFER LETTER PREVIEW */}
      <Modal isOpen={isOfferLetterOpen} onClose={() => setIsOfferLetterOpen(false)} title="Official Appointment Letter">
        <div className="space-y-4 text-xs">
          {/* Company Letterhead */}
          <div className="p-5 rounded-xl border border-slate-200 bg-white space-y-4 font-serif">
            <div className="flex items-center justify-between pb-3 border-b-2 border-slate-900">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-blue-900 text-white font-sans font-black flex items-center justify-center text-sm">
                  NL
                </div>
                <div>
                  <h3 className="font-sans font-bold text-slate-900 text-sm tracking-tight">NANDHA LOGISTICS PRIVATE LIMITED</h3>
                  <p className="font-sans text-[10px] text-slate-500">CIN: U63090TG2024PTC189021 &bull; Hyderabad, India</p>
                </div>
              </div>
              <div className="text-right font-sans">
                <span className="text-[10px] font-mono text-slate-400 block">Ref: NL/OFFER/2026/089</span>
                <span className="text-[10px] text-slate-600 font-bold">Date: {formatDisplayDate('2026-01-02', dateFmt)}</span>
              </div>
            </div>

            <div className="space-y-1 font-sans">
              <p className="font-bold text-slate-900">To:</p>
              <p className="font-bold text-slate-800">{employeeName}</p>
              <p className="text-slate-500">Employee Code: {employeeId}</p>
              <p className="text-slate-500">Hyderabad, Telangana</p>
            </div>

            <div className="space-y-2 font-sans text-xs text-slate-700 leading-relaxed">
              <p className="font-bold text-slate-900">Subject: Confirmation of Full-Time Appointment as Operations Specialist</p>
              <p>
                Dear {employeeName},
              </p>
              <p>
                We are pleased to formally confirm your appointment with <strong>Nandha Logistics Private Limited</strong> as <strong>Operations Specialist</strong> in the Logistics &amp; Supply Chain division, commencing from <strong>{formatDisplayDate('2026-01-10', dateFmt)}</strong>.
              </p>
              <p>
                Your annual Cost to Company (CTC) is agreed at <strong>₹6,50,000 (Rupees Six Lakhs Fifty Thousand Only)</strong> per annum, payable in monthly gross installments of ₹54,166, with an estimated net take-home salary of ₹50,200 deposited on the 1st of every calendar month.
              </p>
              <p>
                You have successfully completed your six-month probationary evaluation with exemplary merit (Score: 4.8 / 5.0) and are hereby confirmed as a permanent, full-time employee with all accompanying healthcare and leave privileges.
              </p>
            </div>

            {/* Signature Block */}
            <div className="pt-4 border-t border-slate-200 flex items-center justify-between font-sans">
              <div>
                <p className="font-bold text-slate-900">Nandha Mancha</p>
                <p className="text-[10px] text-slate-500">Managing Director &amp; Operations Lead</p>
                <p className="text-[10px] text-blue-700 font-semibold">Nandha Logistics Private Limited</p>
              </div>

              <div className="text-right">
                <div className="inline-block px-3 py-1 rounded bg-emerald-50 border border-emerald-300 text-emerald-800 text-[10px] font-bold">
                  DIGITALLY VERIFIED &bull; OFFICIAL
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={() => {
                window.print();
              }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold flex items-center space-x-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Letter</span>
            </button>
            <button
              type="button"
              onClick={() => setIsOfferLetterOpen(false)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>

      {/* MODAL 2: UPDATE BANK ACCOUNT */}
      <Modal isOpen={isUpdateBankOpen} onClose={() => setIsUpdateBankOpen(false)} title="Update Salary Bank Account">
        <form onSubmit={handleSaveBank} className="space-y-4 text-xs">
          <p className="text-slate-500">
            Enter your correct bank account. Your monthly salary of ₹50,200 will be deposited here.
          </p>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Bank Name *</label>
            <input
              type="text"
              required
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Account Number *</label>
              <input
                type="text"
                required
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">IFSC Code *</label>
              <input
                type="text"
                required
                value={ifsc}
                onChange={(e) => setIfsc(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono font-bold uppercase"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Branch Name</label>
            <input
              type="text"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Permanent Account Number (PAN) *</label>
            <input
              type="text"
              required
              value={panNumber}
              onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono font-bold uppercase"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsUpdateBankOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm"
            >
              Save Bank Account
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: UPDATE EMERGENCY CONTACT */}
      <Modal isOpen={isUpdateEmergencyOpen} onClose={() => setIsUpdateEmergencyOpen(false)} title="Update Emergency Family Contact">
        <form onSubmit={handleSaveEmergency} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Family Member / Contact Name *</label>
            <input
              type="text"
              required
              value={emergencyName}
              onChange={(e) => setEmergencyName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Emergency Phone Number *</label>
              <input
                type="text"
                required
                value={emergencyPhone}
                onChange={(e) => setEmergencyPhone(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Relationship</label>
              <input
                type="text"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Home Address</label>
            <textarea
              rows={2}
              value={homeAddress}
              onChange={(e) => setHomeAddress(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsUpdateEmergencyOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-sm"
            >
              Save Emergency Contact
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
