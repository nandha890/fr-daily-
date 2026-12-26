import React, { useState, useEffect } from 'react';
import { clientApi, DocumentRecord } from '../../../services/api';
import { Badge } from '../../../components/common/Badge';
import { Modal } from '../../../components/common/Modal';
import { toast } from '../../../components/common/Toast';
import {
  Upload,
  CheckCircle,
  FileText,
  Filter,
  Download,
  Clock,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { formatDisplayDate, useDateFormat } from '../../../utils/dateFormat';

export default function DocumentVerificationPage() {
  const dateFmt = useDateFormat();
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<DocumentRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Upload state
  const [uploadEmployeeId, setUploadEmployeeId] = useState('');
  const [uploadDocType, setUploadDocType] = useState('PASSPORT');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const res = await clientApi.getDocuments(undefined, statusFilter);
      if (res.data.data) {
        setDocuments(res.data.data);
      }
    } catch (err: any) {
      console.error('Failed to load documents:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [statusFilter]);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setError('Please select a file to upload.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      const formData = new FormData();
      formData.append('employeeId', uploadEmployeeId);
      formData.append('documentType', uploadDocType);
      formData.append('title', uploadTitle || uploadFile.name);
      formData.append('file', uploadFile);

      await clientApi.uploadDocument(formData);
      setIsUploadModalOpen(false);
      setUploadFile(null);
      setUploadTitle('');
      setUploadEmployeeId('');
      await fetchDocuments();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to upload document.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (docId: string) => {
    try {
      await clientApi.verifyDocument(docId, 'VERIFIED');
      await fetchDocuments();
      toast.success('Document verified successfully!');
    } catch (err: any) {
      toast.error('Verification failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoc) return;

    try {
      setSubmitting(true);
      await clientApi.verifyDocument(selectedDoc.id, 'REJECTED', rejectReason);
      setIsRejectModalOpen(false);
      setSelectedDoc(null);
      setRejectReason('');
      await fetchDocuments();
      toast.warning('Document marked as rejected.');
    } catch (err: any) {
      toast.error('Rejection failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const pendingCount = documents.filter((d) => d.status === 'PENDING').length;
  const verifiedCount = documents.filter((d) => d.status === 'VERIFIED').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Document Verification Center</h2>
          <p className="text-xs text-slate-500 mt-1">
            Review uploaded identification, credentials, background records and verify employee compliance.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => fetchDocuments()}
            className="p-2 text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Document</span>
          </button>
        </div>
      </div>

      {/* Summary Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Pending Verification</p>
            <p className="text-xl font-bold text-amber-600 mt-1">{pendingCount}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Verified & Approved</p>
            <p className="text-xl font-bold text-emerald-600 mt-1">{verifiedCount}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Total Records</p>
            <p className="text-xl font-bold text-slate-800 mt-1">{documents.length}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-slate-50 text-slate-600 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-700">Filter by Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-auto max-w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="">All Documents</option>
            <option value="PENDING">Pending Review</option>
            <option value="VERIFIED">Verified</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      {/* Documents List */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="px-5 py-3">Document Title & Type</th>
                <th className="px-5 py-3">Employee ID</th>
                <th className="px-5 py-3">File Info</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Uploaded Date</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-600" />
                    Loading documents queue...
                  </td>
                </tr>
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                    No documents found in this view.
                  </td>
                </tr>
              ) : (
                documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{doc.title}</p>
                          <p className="text-[11px] text-slate-500 uppercase font-mono">{doc.documentType}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-700 font-semibold">
                      {doc.employeeId}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-slate-800 font-medium truncate max-w-xs">{doc.originalFileName}</p>
                      <p className="text-[10px] text-slate-400">
                        {Math.round(doc.fileSizeBytes / 1024)} KB
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        variant={
                          doc.status === 'VERIFIED'
                            ? 'emerald'
                            : doc.status === 'PENDING'
                            ? 'amber'
                            : 'rose'
                        }
                      >
                        {doc.status}
                      </Badge>
                      {doc.rejectionReason && (
                        <p className="text-[10px] text-rose-600 mt-1 flex items-center">
                          <AlertCircle className="w-3 h-3 mr-1" />
                          {doc.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">
                      {formatDisplayDate(doc.uploadedAt, dateFmt)}
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      {doc.status === 'PENDING' && (
                        <>
                          <button
                            onClick={() => handleVerify(doc.id)}
                            className="px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold rounded text-[11px] border border-emerald-200 transition-colors"
                          >
                            Verify
                          </button>
                          <button
                            onClick={() => {
                              setSelectedDoc(doc);
                              setIsRejectModalOpen(true);
                            }}
                            className="px-2.5 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold rounded text-[11px] border border-rose-200 transition-colors"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const res = await clientApi.downloadDocumentBlob(doc.id);
                            const blob = new Blob([res.data], { type: doc.contentType || 'application/octet-stream' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = doc.originalFileName || `${doc.title || 'document'}.pdf`;
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                            setTimeout(() => URL.revokeObjectURL(url), 10000);
                          } catch (err: any) {
                            toast.error(err?.response?.data?.message || 'Failed to download document.');
                          }
                        }}
                        className="inline-flex items-center space-x-1 px-2.5 py-1 bg-slate-50 text-slate-700 hover:bg-slate-100 font-semibold rounded text-[11px] border border-slate-200 transition-colors cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>Download</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upload Document Modal */}
      <Modal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        title="Upload Verification Document"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          {error && (
            <div className="p-3 text-xs bg-rose-50 border border-rose-200 text-rose-700 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Employee ID *</label>
            <input
              type="text"
              required
              placeholder="e.g. EMP-001"
              value={uploadEmployeeId}
              onChange={(e) => setUploadEmployeeId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Document Category *</label>
            <select
              value={uploadDocType}
              onChange={(e) => setUploadDocType(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            >
              <option value="PASSPORT">Government Passport</option>
              <option value="NATIONAL_ID">National ID / Aadhaar</option>
              <option value="DEGREE_CERTIFICATE">Degree / Education Certificate</option>
              <option value="OFFER_LETTER">Signed Offer Letter</option>
              <option value="EXPERIENCE_LETTER">Relieving & Experience Certificate</option>
              <option value="BANK_PROOF">Bank Passbook / Cancelled Cheque</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Document Title</label>
            <input
              type="text"
              placeholder="e.g. Master's Degree Certificate"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select File *</label>
            <input
              type="file"
              required
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setUploadFile(e.target.files[0]);
                }
              }}
              className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsUploadModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm disabled:opacity-50"
            >
              {submitting ? 'Uploading...' : 'Upload Document'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reject Modal */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title="Reject Document"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <p className="text-xs text-slate-600">
            Please provide a specific reason for rejecting{' '}
            <strong className="text-slate-900">{selectedDoc?.title}</strong>. This feedback will be
            conveyed to the employee.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Rejection Reason *</label>
            <textarea
              required
              rows={3}
              placeholder="e.g. Blurred image, expired document, or missing official seal."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsRejectModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg shadow-sm disabled:opacity-50"
            >
              {submitting ? 'Rejecting...' : 'Confirm Rejection'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
