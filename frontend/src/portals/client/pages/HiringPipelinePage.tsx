import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  Users,
  Plus,
  Phone,
  Mail
} from 'lucide-react';
import { clientApi } from '../../../services/api';
import { FindingRootsLogo } from '../../../components/common/FindingRootsLogo';
import { Modal } from '../../../components/common/Modal';

interface JobRequisition {
  id: string;
  title: string;
  department: string;
  openings: number;
  status: 'OPEN' | 'FILLED' | 'CANCELLED';
  experienceLevel: string;
  location: string;
  salaryRange: string;
  candidateCount: number;
}

interface CandidateItem {
  id: string;
  requisitionId: string;
  jobTitle: string;
  fullName: string;
  email: string;
  phone: string;
  currentStage: 'APPLIED' | 'SCREENING' | 'INTERVIEW' | 'OFFER' | 'HIRED' | 'REJECTED';
  experienceYears: number;
  rating: number;
  notes: string;
}

export default function HiringPipelinePage() {
  const [activeTab, setActiveTab] = useState<'pipeline' | 'jobs'>('pipeline');
  const [isNewJobModalOpen, setIsNewJobModalOpen] = useState(false);
  const [isAddCandidateModalOpen, setIsAddCandidateModalOpen] = useState(false);

  // Job positions
  const [jobs, setJobs] = useState<JobRequisition[]>([
    {
      id: 'JOB-501',
      title: 'Senior Full-Stack Engineer',
      department: 'Engineering',
      openings: 2,
      status: 'OPEN',
      experienceLevel: '4-6 Years',
      location: 'Bangalore / Hybrid',
      salaryRange: '₹22L - ₹30L',
      candidateCount: 4
    },
    {
      id: 'JOB-502',
      title: 'HR Operations Associate',
      department: 'People & Culture',
      openings: 1,
      status: 'OPEN',
      experienceLevel: '2-4 Years',
      location: 'Hyderabad HQ',
      salaryRange: '₹8L - ₹12L',
      candidateCount: 2
    },
    {
      id: 'JOB-503',
      title: 'Lead Product Designer (UI/UX)',
      department: 'Design',
      openings: 1,
      status: 'OPEN',
      experienceLevel: '5+ Years',
      location: 'Remote',
      salaryRange: '₹20L - ₹26L',
      candidateCount: 3
    }
  ]);

  // Candidates in pipeline
  const [candidates, setCandidates] = useState<CandidateItem[]>([
    {
      id: 'CAN-101',
      requisitionId: 'JOB-501',
      jobTitle: 'Senior Full-Stack Engineer',
      fullName: 'Priya Sharma',
      email: 'priya.sharma@example.com',
      phone: '+919876541010',
      currentStage: 'INTERVIEW',
      experienceYears: 5.5,
      rating: 4.8,
      notes: 'Cleared initial technical round. Next meeting with VP Eng.'
    },
    {
      id: 'CAN-102',
      requisitionId: 'JOB-501',
      jobTitle: 'Senior Full-Stack Engineer',
      fullName: 'Rahul Verma',
      email: 'rahul.verma@example.com',
      phone: '+919876541020',
      currentStage: 'SCREENING',
      experienceYears: 4.0,
      rating: 4.0,
      notes: 'Resume verified. Portfolio shows clean React projects.'
    },
    {
      id: 'CAN-103',
      requisitionId: 'JOB-502',
      jobTitle: 'HR Operations Associate',
      fullName: 'Ananya Roy',
      email: 'ananya.roy@example.com',
      phone: '+919876541030',
      currentStage: 'OFFER',
      experienceYears: 3.0,
      rating: 4.9,
      notes: 'Offer letter dispatched. Waiting for signature.'
    },
    {
      id: 'CAN-104',
      requisitionId: 'JOB-503',
      jobTitle: 'Lead Product Designer',
      fullName: 'Vikram Joshi',
      email: 'vikram.j@example.com',
      phone: '+919876541040',
      currentStage: 'APPLIED',
      experienceYears: 6.0,
      rating: 0.0,
      notes: 'Applied via job board today.'
    },
    {
      id: 'CAN-105',
      requisitionId: 'JOB-501',
      jobTitle: 'Senior Full-Stack Engineer',
      fullName: 'Karthik Raja',
      email: 'karthik.raja@example.com',
      phone: '+919876541050',
      currentStage: 'HIRED',
      experienceYears: 5.0,
      rating: 5.0,
      notes: 'Offer accepted! Onboarding kit and welcome pack dispatched.'
    }
  ]);

  // Forms state
  const [jobTitle, setJobTitle] = useState('');
  const [jobDept, setJobDept] = useState('Engineering');
  const [jobOpenings, setJobOpenings] = useState(1);
  const [jobLoc, setJobLoc] = useState('Bangalore / Hybrid');
  const [jobSalary, setJobSalary] = useState('');

  const [candName, setCandName] = useState('');
  const [candEmail, setCandEmail] = useState('');
  const [candPhone, setCandPhone] = useState('');
  const [candJobId, setCandJobId] = useState('JOB-501');
  const [candExp, setCandExp] = useState(3.0);

  useEffect(() => {
    clientApi.getJobRequisitions()
      .then((res) => {
        if (res.data.data && res.data.data.length > 0) {
          setJobs(res.data.data);
        }
      })
      .catch(() => {});
  }, []);

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle) return;

    try {
      await clientApi.createJobRequisition({
        title: jobTitle,
        department: jobDept,
        openings: jobOpenings,
        location: jobLoc,
        salaryRange: jobSalary
      });
    } catch {
      // Demo fallback
    }

    const created: JobRequisition = {
      id: `JOB-0${jobs.length + 504}`,
      title: jobTitle,
      department: jobDept,
      openings: jobOpenings,
      status: 'OPEN',
      experienceLevel: '3-5 Years',
      location: jobLoc,
      salaryRange: jobSalary || 'Best in Industry',
      candidateCount: 0
    };

    setJobs([created, ...jobs]);
    setIsNewJobModalOpen(false);
    setJobTitle('');
    setJobSalary('');
    alert('New job opening created successfully!');
  };

  const handleAddCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candName || !candEmail) return;

    const matchingJob = jobs.find(j => j.id === candJobId);

    try {
      await clientApi.addCandidate({
        requisitionId: candJobId,
        jobTitle: matchingJob?.title || 'Open Position',
        fullName: candName,
        email: candEmail,
        phone: candPhone,
        experienceYears: candExp
      });
    } catch {
      // Demo fallback
    }

    const created: CandidateItem = {
      id: `CAN-0${candidates.length + 106}`,
      requisitionId: candJobId,
      jobTitle: matchingJob?.title || 'Open Position',
      fullName: candName,
      email: candEmail,
      phone: candPhone,
      currentStage: 'APPLIED',
      experienceYears: candExp,
      rating: 0.0,
      notes: 'New applicant submitted via portal.'
    };

    setCandidates([created, ...candidates]);
    setIsAddCandidateModalOpen(false);
    setCandName('');
    setCandEmail('');
    setCandPhone('');
    alert('Candidate added to the hiring pipeline!');
  };

  const handleAdvanceStage = async (
    candidateId: string,
    nextStage: 'APPLIED' | 'SCREENING' | 'INTERVIEW' | 'OFFER' | 'HIRED'
  ) => {
    try {
      await clientApi.updateCandidateStage(candidateId, nextStage, 4.5, 'Advanced stage in portal');
    } catch {
      // Demo fallback
    }

    setCandidates(candidates.map(c => {
      if (c.id === candidateId) {
        return { ...c, currentStage: nextStage };
      }
      return c;
    }));
  };

  const stages: Array<{ key: CandidateItem['currentStage']; label: string; color: string }> = [
    { key: 'APPLIED', label: '1. Applied', color: 'border-slate-300' },
    { key: 'SCREENING', label: '2. Screening', color: 'border-blue-400' },
    { key: 'INTERVIEW', label: '3. Interview', color: 'border-indigo-500' },
    { key: 'OFFER', label: '4. Offer', color: 'border-amber-400' },
    { key: 'HIRED', label: '5. Hired', color: 'border-emerald-500' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2">
            <FindingRootsLogo size="sm" />
            <span className="text-slate-300">|</span>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Talent Acquisition</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Hiring &amp; Job Requisitions</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage company job openings, track applicants, and move candidates through the hiring pipeline.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setIsNewJobModalOpen(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 transition-colors"
          >
            <Briefcase className="w-3.5 h-3.5 text-blue-600" />
            <span>Open Job Opening</span>
          </button>
          <button
            onClick={() => setIsAddCandidateModalOpen(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Candidate</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('pipeline')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'pipeline'
              ? 'bg-blue-50 text-blue-700 border border-blue-200'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Users className="w-3.5 h-3.5 inline mr-1" />
          Candidate Pipeline ({candidates.length})
        </button>
        <button
          onClick={() => setActiveTab('jobs')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'jobs'
              ? 'bg-blue-50 text-blue-700 border border-blue-200'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5 inline mr-1" />
          Job Positions ({jobs.length})
        </button>
      </div>

      {/* VIEW 1: 5-STAGE CANDIDATE RECRUITMENT PIPELINE */}
      {activeTab === 'pipeline' && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {stages.map((stage) => {
            const stageCandidates = candidates.filter(c => c.currentStage === stage.key);
            return (
              <div key={stage.key} className="bg-slate-50/70 rounded-xl border border-slate-200/90 p-3 space-y-3">
                <div className={`flex items-center justify-between pb-2 border-b-2 ${stage.color}`}>
                  <h3 className="font-bold text-slate-800 text-xs">{stage.label}</h3>
                  <span className="w-5 h-5 rounded-full bg-white border border-slate-200 text-slate-600 text-[11px] font-bold flex items-center justify-center font-mono">
                    {stageCandidates.length}
                  </span>
                </div>

                <div className="space-y-3 min-h-[300px]">
                  {stageCandidates.length === 0 ? (
                    <div className="p-3 text-center border-2 border-dashed border-slate-200 rounded-lg text-slate-400 text-xs">
                      No candidates
                    </div>
                  ) : (
                    stageCandidates.map((cand) => (
                      <div
                        key={cand.id}
                        className="bg-white rounded-xl border border-slate-200 shadow-xs p-3 space-y-2 hover:shadow-sm transition-shadow"
                      >
                        <div>
                          <h4 className="font-bold text-slate-900 text-xs">{cand.fullName}</h4>
                          <p className="text-[10px] text-blue-600 font-medium truncate">{cand.jobTitle}</p>
                        </div>

                        <div className="space-y-1 text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                          <div className="flex items-center space-x-1">
                            <Mail className="w-3 h-3 text-slate-400" />
                            <span className="truncate">{cand.email}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{cand.phone}</span>
                          </div>
                        </div>

                        <p className="text-[10px] text-slate-600 bg-slate-50 p-1.5 rounded border border-slate-100">
                          {cand.notes}
                        </p>

                        {/* Stage Progression Buttons */}
                        <div className="pt-2 flex items-center justify-end space-x-1">
                          {cand.currentStage === 'APPLIED' && (
                            <button
                              onClick={() => handleAdvanceStage(cand.id, 'SCREENING')}
                              className="text-[10px] font-bold text-blue-600 hover:text-blue-800 bg-blue-50 px-2 py-0.5 rounded"
                            >
                              Screen &gt;
                            </button>
                          )}
                          {cand.currentStage === 'SCREENING' && (
                            <button
                              onClick={() => handleAdvanceStage(cand.id, 'INTERVIEW')}
                              className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded"
                            >
                              Interview &gt;
                            </button>
                          )}
                          {cand.currentStage === 'INTERVIEW' && (
                            <button
                              onClick={() => handleAdvanceStage(cand.id, 'OFFER')}
                              className="text-[10px] font-bold text-amber-600 hover:text-amber-800 bg-amber-50 px-2 py-0.5 rounded"
                            >
                              Offer &gt;
                            </button>
                          )}
                          {cand.currentStage === 'OFFER' && (
                            <button
                              onClick={() => handleAdvanceStage(cand.id, 'HIRED')}
                              className="text-[10px] font-bold text-emerald-600 hover:text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded"
                            >
                              Mark Hired ✓
                            </button>
                          )}
                          {cand.currentStage === 'HIRED' && (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              Hired 🎉
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 2: JOB OPENINGS TABLE */}
      {activeTab === 'jobs' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-4 py-3">Job Title &amp; ID</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Openings</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Salary Range</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Applicants</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobs.map((j) => (
                <tr key={j.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{j.title}</p>
                    <span className="text-[10px] text-slate-400 font-mono">{j.id}</span>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-700">
                    {j.department}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-slate-800">
                    {j.openings}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {j.location}
                  </td>
                  <td className="px-4 py-3 text-slate-600 font-mono">
                    {j.salaryRange}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {j.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-blue-600 font-mono">
                    {j.candidateCount} candidates
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CREATE JOB OPENING MODAL */}
      <Modal
        isOpen={isNewJobModalOpen}
        onClose={() => setIsNewJobModalOpen(false)}
        title="Open New Job Position"
      >
        <form onSubmit={handleCreateJob} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Job Title</label>
            <input
              type="text"
              required
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g., Senior Full-Stack Engineer"
              className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Department</label>
              <select
                value={jobDept}
                onChange={(e) => setJobDept(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg p-2.5 bg-white text-slate-800"
              >
                <option value="Engineering">Engineering</option>
                <option value="People & Culture">People &amp; Culture</option>
                <option value="Product">Product</option>
                <option value="Sales & Growth">Sales &amp; Growth</option>
                <option value="Finance">Finance</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Number of Openings</label>
              <input
                type="number"
                min="1"
                required
                value={jobOpenings}
                onChange={(e) => setJobOpenings(parseInt(e.target.value) || 1)}
                className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Work Location</label>
              <input
                type="text"
                value={jobLoc}
                onChange={(e) => setJobLoc(e.target.value)}
                placeholder="e.g., Bangalore / Remote"
                className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Salary Range</label>
              <input
                type="text"
                value={jobSalary}
                onChange={(e) => setJobSalary(e.target.value)}
                placeholder="e.g., ₹20L - ₹30L"
                className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
              />
            </div>
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsNewJobModalOpen(false)}
              className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold rounded-lg text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs shadow-xs"
            >
              Publish Job Opening
            </button>
          </div>
        </form>
      </Modal>

      {/* ADD CANDIDATE MODAL */}
      <Modal
        isOpen={isAddCandidateModalOpen}
        onClose={() => setIsAddCandidateModalOpen(false)}
        title="Add New Applicant"
      >
        <form onSubmit={handleAddCandidate} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Applying For Job</label>
            <select
              value={candJobId}
              onChange={(e) => setCandJobId(e.target.value)}
              className="w-full text-xs border border-slate-200 rounded-lg p-2.5 bg-white text-slate-800"
            >
              {jobs.map(j => (
                <option key={j.id} value={j.id}>{j.title} ({j.department})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={candName}
              onChange={(e) => setCandName(e.target.value)}
              placeholder="e.g., Priya Sharma"
              className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={candEmail}
                onChange={(e) => setCandEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
              <input
                type="tel"
                value={candPhone}
                onChange={(e) => setCandPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Years of Experience</label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={candExp}
              onChange={(e) => setCandExp(parseFloat(e.target.value) || 0)}
              className="w-full text-xs border border-slate-200 rounded-lg p-2 text-slate-800"
            />
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddCandidateModalOpen(false)}
              className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold rounded-lg text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs shadow-xs"
            >
              Add to Pipeline
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
