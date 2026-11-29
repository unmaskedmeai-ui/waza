import React, { useState } from 'react';
import { X, AlertTriangle, Send, Check } from 'lucide-react';

interface ReportContentModalProps {
  isOpen: boolean;
  contentId: string;
  contentTitle: string;
  contentType: 'question' | 'lesson' | 'unit';
  onClose: () => void;
  onSubmit: (feedback: { type: 'confusing' | 'wrong_answer' | 'missing_content'; comment: string }) => void;
}

export const ReportContentModal: React.FC<ReportContentModalProps> = ({
  isOpen,
  contentId,
  contentTitle,
  contentType,
  onClose,
  onSubmit,
}) => {
  const [reportType, setReportType] = useState<'confusing' | 'wrong_answer' | 'missing_content'>('confusing');
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ type: reportType, comment });
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setComment('');
      onClose();
    }, 1400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-blue-100 overflow-hidden">
        <div className="bg-amber-500/10 border-b border-amber-200/50 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            Report Content Issue
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
              <Check className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">Feedback Submitted</h4>
            <p className="text-xs text-slate-500">
              Thank you! Your note has been queued for teacher & content review.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div className="text-xs text-slate-600">
              Reporting for <span className="font-semibold text-slate-800">{contentType}</span>:{' '}
              <span className="italic font-medium">"{contentTitle}"</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">What is the issue?</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'confusing', label: 'Confusing' },
                  { id: 'wrong_answer', label: 'Wrong Answer' },
                  { id: 'missing_content', label: 'Missing Info' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setReportType(opt.id as any)}
                    className={`py-2 px-2 text-xs font-medium rounded-lg border transition-all ${
                      reportType === opt.id
                        ? 'border-blue-600 bg-blue-50 text-blue-800 font-semibold shadow-xs'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Details (Optional)</label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Explain what was unclear or which step has an issue..."
                rows={3}
                className="w-full text-xs p-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" /> Submit Report
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
