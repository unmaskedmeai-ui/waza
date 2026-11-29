import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, Bell, X, Award, UserPlus, BookOpen } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'warning' | 'assessment' | 'enrollment' | 'review';

export interface ToastMessage {
  id: string;
  title: string;
  message?: string;
  type: ToastType;
  duration?: number;
}

interface ToastContextType {
  toasts: ToastMessage[];
  showToast: (title: string, message?: string, type?: ToastType, duration?: number) => void;
  removeToast: (id: string) => void;
  notifyAssessmentPublished: (title: string) => void;
  notifySubmissionReviewed: (learnerName: string) => void;
  notifyNewLearnerEnrolled: (learnerName: string, grade: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, message?: string, type: ToastType = 'success', duration = 4500) => {
      const id = Math.random().toString(36).substring(2, 9);
      const newToast: ToastMessage = { id, title, message, type, duration };

      setToasts((prev) => [...prev, newToast]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const notifyAssessmentPublished = useCallback(
    (title: string) => {
      showToast('Assessment Published', `"${title}" is now live for learners.`, 'assessment', 5000);
    },
    [showToast]
  );

  const notifySubmissionReviewed = useCallback(
    (learnerName: string) => {
      showToast('Submission Reviewed', `Graded assessment for ${learnerName} saved & synced.`, 'review', 5000);
    },
    [showToast]
  );

  const notifyNewLearnerEnrolled = useCallback(
    (learnerName: string, grade: string) => {
      showToast('New Learner Enrolled', `${learnerName} successfully joined ${grade}.`, 'enrollment', 5000);
    },
    [showToast]
  );

  return (
    <ToastContext.Provider
      value={{
        toasts,
        showToast,
        removeToast,
        notifyAssessmentPublished,
        notifySubmissionReviewed,
        notifyNewLearnerEnrolled,
      }}
    >
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

interface ToastContainerProps {
  toasts: ToastMessage[];
  onRemove: (id: string) => void;
}

const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onRemove }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        let bgStyle = 'bg-white text-slate-900 border-slate-200 shadow-xl';
        let icon = <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />;

        switch (toast.type) {
          case 'success':
            bgStyle = 'bg-slate-900 text-white border-emerald-500/30 shadow-2xl';
            icon = <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />;
            break;
          case 'error':
            bgStyle = 'bg-slate-900 text-white border-rose-500/30 shadow-2xl';
            icon = <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />;
            break;
          case 'warning':
            bgStyle = 'bg-slate-900 text-white border-amber-500/30 shadow-2xl';
            icon = <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />;
            break;
          case 'assessment':
            bgStyle = 'bg-gradient-to-r from-indigo-900 to-violet-900 text-white border-indigo-400/40 shadow-2xl';
            icon = <BookOpen className="w-5 h-5 text-indigo-300 shrink-0" />;
            break;
          case 'enrollment':
            bgStyle = 'bg-gradient-to-r from-emerald-900 to-teal-900 text-white border-emerald-400/40 shadow-2xl';
            icon = <UserPlus className="w-5 h-5 text-emerald-300 shrink-0" />;
            break;
          case 'review':
            bgStyle = 'bg-gradient-to-r from-blue-900 to-indigo-900 text-white border-blue-400/40 shadow-2xl';
            icon = <Award className="w-5 h-5 text-blue-300 shrink-0" />;
            break;
          default:
            bgStyle = 'bg-slate-900 text-white border-slate-700 shadow-2xl';
            icon = <Info className="w-5 h-5 text-sky-400 shrink-0" />;
        }

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl border backdrop-blur-md transition-all duration-300 transform translate-y-0 opacity-100 ${bgStyle}`}
          >
            <div className="mt-0.5">{icon}</div>
            <div className="flex-1 min-w-0">
              <h4 className="font-bold text-sm tracking-tight">{toast.title}</h4>
              {toast.message && <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{toast.message}</p>}
            </div>
            <button
              onClick={() => onRemove(toast.id)}
              className="opacity-70 hover:opacity-100 transition-opacity p-1 -mr-1 -mt-1 rounded-lg hover:bg-white/10"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
