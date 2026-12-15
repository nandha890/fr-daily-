import { TrainingAttachment, trainingApi } from '../services/api';

export const COURSES_STORAGE_KEY = 'frdaily_client_courses';

const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx'];

/**
 * Validates and normalizes an external training URL for safe display and opening.
 */
export function normalizeTrainingUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return null;
  }
  if (!lower.startsWith('http://') && !lower.startsWith('https://')) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

/**
 * Checks whether a selected file is an accepted Word (.doc, .docx) or PDF (.pdf) document.
 */
export function isAllowedTrainingDocument(file: File): boolean {
  const lower = file.name.toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/**
 * Formats byte sizes into readable KB/MB labels for course attachment pills.
 */
export function formatAttachmentSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Document';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Returns visual badge styling based on PDF vs Word file extension.
 */
export function getAttachmentBadge(fileName: string): { label: string; badgeClass: string } {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf')) {
    return { label: 'PDF', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' };
  }
  if (lower.endsWith('.docx')) {
    return { label: 'DOCX', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' };
  }
  return { label: 'DOC', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' };
}

/**
 * Opens PDF attachments inline or downloads Word/document files using authenticated API requests.
 */
export async function openOrDownloadTrainingAttachment(attachment: TrainingAttachment): Promise<void> {
  if (attachment.downloadUrl.startsWith('data:')) {
    const link = document.createElement('a');
    link.href = attachment.downloadUrl;
    link.download = attachment.fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return;
  }

  const res = await trainingApi.downloadAttachmentBlob(attachment.downloadUrl, attachment.fileName);
  const mime =
    attachment.contentType ||
    (attachment.fileName.toLowerCase().endsWith('.pdf')
      ? 'application/pdf'
      : 'application/octet-stream');
  const blob = new Blob([res.data], { type: mime });
  const objectUrl = URL.createObjectURL(blob);

  if (attachment.fileName.toLowerCase().endsWith('.pdf')) {
    window.open(objectUrl, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    return;
  }

  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = attachment.fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
}

/**
 * Converts a small document to a base64 data URL when server upload is unavailable offline.
 */
export function fileToFallbackDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

