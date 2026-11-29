import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Mail, Phone, User, X, LoaderCircle } from 'lucide-react';
import { registerTeacherAccount } from '../../services/supabaseService';

interface TeacherSelfRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const LEARNING_AREAS = [
  { id: 'mathematics', label: 'Mathematics' },
  { id: 'integrated_science', label: 'Integrated Science' },
  { id: 'pre_technical', label: 'Pre-Technical Studies' },
] as const;

export const TeacherSelfRegisterModal: React.FC<TeacherSelfRegisterModalProps> = ({ isOpen, onClose }) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subjects, setSubjects] = useState<string[]>(['mathematics']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleSubject = (subject: string) => {
    setSubjects((current) => current.includes(subject)
      ? current.filter((item) => item !== subject)
      : [...current, subject]);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (fullName.trim().length < 2) {
      setErrorMessage('Enter your full name.');
      return;
    }
    if (!email.trim()) {
      setErrorMessage('Enter the email address you can access.');
      return;
    }
    if (subjects.length === 0) {
      setErrorMessage('Choose at least one learning area.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await registerTeacherAccount({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        subjects,
      });
      if (!result.success) {
        setErrorMessage(result.error || 'Registration failed. No teacher account was confirmed.');
        return;
      }
      setSentTo(result.email || email.trim());
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/65 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="teacher-register-title">
      <div className="my-auto w-full max-w-lg overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-blue-900 via-indigo-900 to-[#0F3577] p-5 text-white">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-200">WazaSchool educator access</div>
            <h2 id="teacher-register-title" className="mt-1 text-lg font-extrabold">{sentTo ? 'Check your email' : 'Teacher self-registration'}</h2>
            <p className="mt-1 text-xs text-blue-100">Register first, verify your email, then create your password.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close teacher registration" className="rounded-xl p-2 text-white/80 hover:bg-white/10 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {sentTo ? (
          <div className="space-y-5 p-6">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div className="space-y-2 text-center">
              <h3 className="text-base font-extrabold text-slate-900">Verification email sent</h3>
              <p className="text-sm leading-relaxed text-slate-600">We sent a secure verification link to <strong className="break-all text-slate-900">{sentTo}</strong>.</p>
              <p className="text-xs leading-relaxed text-slate-500">Open the email and follow the link. WazaSchool will ask you to create and confirm your password. After saving it, return to the Teacher portal and sign in with this email and password.</p>
            </div>
            <button type="button" onClick={onClose} className="w-full rounded-xl bg-[#175CD3] px-4 py-3 text-sm font-bold text-white hover:bg-blue-700">Return to sign in</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
            <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-3 text-xs leading-relaxed text-blue-950">
              You do not need an Admin to invite you. Submit your own details here. Your account stays inactive until you verify your email and set a password.
            </div>

            {errorMessage && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div>
              <label htmlFor="teacher-full-name" className="mb-1 block text-xs font-bold text-slate-700">Full name *</label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input id="teacher-full-name" type="text" required minLength={2} maxLength={100} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Enter your full name" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
              </div>
            </div>

            <div>
              <label htmlFor="teacher-register-email" className="mb-1 block text-xs font-bold text-slate-700">Email address *</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input id="teacher-register-email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
              </div>
            </div>

            <div>
              <label htmlFor="teacher-register-phone" className="mb-1 block text-xs font-bold text-slate-700">Phone number (optional)</label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input id="teacher-register-phone" type="tel" maxLength={30} autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+254 7XX XXX XXX" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
              </div>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-xs font-bold text-slate-700">Learning areas you teach *</legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {LEARNING_AREAS.map((area) => (
                  <label key={area.id} className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-xs font-semibold transition-colors ${subjects.includes(area.id) ? 'border-blue-300 bg-blue-50 text-blue-900' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
                    <input type="checkbox" checked={subjects.includes(area.id)} onChange={() => toggleSubject(area.id)} className="mt-0.5 accent-blue-600" />
                    <span>{area.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              Admins and Super Admins can see verified teacher accounts and assign learners when needed.
            </div>

            <button type="submit" disabled={isSubmitting} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#175CD3] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
              {isSubmitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
              {isSubmitting ? 'Sending verification email…' : 'Register and send verification email'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
