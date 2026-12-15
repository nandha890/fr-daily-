import React, { useState } from 'react';
import { ExternalLink, FileText, Link2, Download, Loader2 } from 'lucide-react';
import { TrainingAttachment } from '../../services/api';
import {
  formatAttachmentSize,
  getAttachmentBadge,
  normalizeTrainingUrl,
  openOrDownloadTrainingAttachment,
} from '../../utils/trainingMaterials';
import { toast } from './Toast';

interface TrainingMaterialsSectionProps {
  courseUrl?: string | null;
  attachments?: TrainingAttachment[];
}

export const TrainingMaterialsSection: React.FC<TrainingMaterialsSectionProps> = ({
  courseUrl,
  attachments = [],
}) => {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const safeUrl = normalizeTrainingUrl(courseUrl);

  if (!safeUrl && attachments.length === 0) {
    return null;
  }

  const handleOpenAttachment = async (att: TrainingAttachment) => {
    try {
      setDownloadingId(att.id);
      await openOrDownloadTrainingAttachment(att);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `Could not open "${att.fileName}"`);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-2 pt-2 border-t border-slate-100">
      {safeUrl && (
        <a
          href={safeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-blue-50/70 hover:bg-blue-50 border border-blue-200/80 text-xs text-blue-700 transition-colors group"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Link2 className="w-3.5 h-3.5 shrink-0 text-blue-600" />
            <span className="font-semibold truncate">{safeUrl}</span>
          </span>
          <span className="inline-flex items-center gap-1 shrink-0 font-bold text-[11px] text-blue-700 group-hover:underline">
            <span>Open URL</span>
            <ExternalLink className="w-3 h-3" />
          </span>
        </a>
      )}

      {attachments.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-slate-500">Attached Study Documents</p>
          <div className="space-y-1.5">
            {attachments.map((att) => {
              const badge = getAttachmentBadge(att.fileName);
              const isLoading = downloadingId === att.id;
              return (
                <button
                  key={att.id}
                  type="button"
                  onClick={() => handleOpenAttachment(att)}
                  disabled={isLoading}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left text-xs transition-colors cursor-pointer disabled:opacity-60"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <FileText className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                    <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold shrink-0 ${badge.badgeClass}`}>
                      {badge.label}
                    </span>
                    <span className="font-medium text-slate-800 truncate">{att.fileName}</span>
                    <span className="text-[10px] text-slate-400 shrink-0 font-mono">
                      ({formatAttachmentSize(att.fileSize)})
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 shrink-0">
                    {isLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        <span>{badge.label === 'PDF' ? 'View' : 'Download'}</span>
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

