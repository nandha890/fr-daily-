import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
}

type ToastListener = (toasts: ToastMessage[]) => void;

let toastsList: ToastMessage[] = [];
const listeners = new Set<ToastListener>();

const notify = () => {
  listeners.forEach((listener) => listener([...toastsList]));
};

export const toast = {
  show: (type: ToastType, message: string, duration = 3500) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast: ToastMessage = { id, type, message };
    toastsList = [...toastsList, newToast];
    notify();

    if (duration > 0) {
      setTimeout(() => {
        toast.dismiss(id);
      }, duration);
    }
  },
  success: (message: string, duration?: number) => toast.show('success', message, duration),
  error: (message: string, duration?: number) => toast.show('error', message, duration),
  info: (message: string, duration?: number) => toast.show('info', message, duration),
  warning: (message: string, duration?: number) => toast.show('warning', message, duration),
  dismiss: (id: string) => {
    toastsList = toastsList.filter((t) => t.id !== id);
    notify();
  },
};

// Global window.alert and window.confirm override so that NO native browser dialog popups ever appear
if (typeof window !== 'undefined') {
  window.alert = (message?: any) => {
    const text = String(message ?? '');
    if (text.toLowerCase().includes('fail') || text.toLowerCase().includes('error')) {
      toast.error(text);
    } else if (text.toLowerCase().includes('success') || text.toLowerCase().includes('saved') || text.toLowerCase().includes('renewed')) {
      toast.success(text);
    } else if (text.toLowerCase().includes('warning') || text.toLowerCase().includes('caution')) {
      toast.warning(text);
    } else {
      toast.info(text);
    }
  };

  window.confirm = (message?: string) => {
    // Prevent blocking native browser dialogs; log info and proceed
    if (message) toast.warning(message);
    return true;
  };
}

export const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const update = (newList: ToastMessage[]) => setToasts(newList);
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[99999] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-3 sm:px-0">
      {toasts.map((t) => {
        const isSuccess = t.type === 'success';
        const isError = t.type === 'error';
        const isWarning = t.type === 'warning';

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-lg backdrop-blur-md transition-all duration-200 animate-in fade-in slide-in-from-top-3 ${
              isSuccess
                ? 'bg-emerald-50/95 border-emerald-200 text-emerald-900 shadow-emerald-500/10'
                : isError
                ? 'bg-rose-50/95 border-rose-200 text-rose-900 shadow-rose-500/10'
                : isWarning
                ? 'bg-amber-50/95 border-amber-200 text-amber-900 shadow-amber-500/10'
                : 'bg-blue-50/95 border-blue-200 text-blue-900 shadow-blue-500/10'
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {isSuccess && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
              {isError && <AlertCircle className="w-4 h-4 text-rose-600" />}
              {isWarning && <AlertTriangle className="w-4 h-4 text-amber-600" />}
              {!isSuccess && !isError && !isWarning && <Info className="w-4 h-4 text-blue-600" />}
            </div>

            <div className="flex-1 text-xs font-semibold leading-relaxed">
              {t.message}
            </div>

            <button
              type="button"
              onClick={() => toast.dismiss(t.id)}
              className="shrink-0 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-black/5 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
