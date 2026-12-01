import React, { useState } from 'react';
import {
  X,
  GraduationCap,
  Sparkles,
  Phone,
  User,
  School,
  Lock,
  ArrowRight,
  CheckCircle2,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { Grade } from '../../types/waza';
import { UserAccount } from '../../services/authService';
import { useAuth } from '../../hooks/useAuth';
import { registerLearnerWithPhone } from '../../services/supabaseService';

interface LearnerSelfRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRegisteredSuccess: (account: UserAccount) => void;
}

export const LearnerSelfRegisterModal: React.FC<LearnerSelfRegisterModalProps> = ({
  isOpen,
  onClose,
  onRegisteredSuccess,
}) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [grade, setGrade] = useState<Grade>(7);
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { signInWithLearnerCredentials } = useAuth();

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!firstName.trim() || !lastName.trim()) {
      setErrorMsg('Please enter student first and last name.');
      return;
    }

    const phoneDigits = guardianPhone.replace(/\D/g, '');
    if (phoneDigits.length < 9 || phoneDigits.length > 12) {
      setErrorMsg('Please enter a valid Parent/Guardian phone number.');
      return;
    }

    if (password.length < 4) {
      setErrorMsg('Choose a password with at least 4 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await registerLearnerWithPhone({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        grade,
        guardianName: guardianName.trim(),
        guardianPhone: guardianPhone.trim(),
        password,
      });

      if (!result.success) {
        setIsSubmitting(false);
        setErrorMsg(result.error || 'Account registration failed. Please try again.');
        return;
      }

      const loginResult = await signInWithLearnerCredentials(guardianPhone, firstName, password);
      setIsSubmitting(false);
      if (!loginResult.success || !loginResult.account) {
        setErrorMsg('Your learner account was created, but sign-in did not complete. Close this form and sign in using the parent phone, learner first name, and password you chose.');
        return;
      }
      onRegisteredSuccess(loginResult.account);
    } catch (err: unknown) {
      setIsSubmitting(false);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to register account. Please check your details.');
    }
  };
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white max-w-lg w-full rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-purple-950 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center font-bold text-white shadow-xs">
              <GraduationCap className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">Create Learner Account</h2>
              <p className="text-[11px] text-blue-200 font-medium">Start Learning Free · 1-Day Trial Pass</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 space-y-4">
          <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl text-xs flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong>1-Day Free Trial Pass Included!</strong> Registering now gives instant full access to lessons, adaptive practice, and Waza AI. Your account will be monitored by school administrators who can assign you directly to a teacher.
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            {/* Student Name */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Student First Name *</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="e.g. Amani"
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Student Last Name *</label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="e.g. Mwangi"
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 bg-white"
                />
              </div>
            </div>

            {/* Grade Selection */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">CBE Junior Secondary Grade *</label>
              <div className="grid grid-cols-3 gap-2">
                {([7, 8, 9] as Grade[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGrade(g)}
                    className={`py-2 px-3 rounded-xl border font-bold text-xs cursor-pointer transition-all ${
                      grade === g
                        ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    Grade {g}
                  </button>
                ))}
              </div>
            </div>

            {/* Parent/Guardian Details */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Parent/Guardian Name</label>
                <input
                  type="text"
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  placeholder="e.g. Grace Mwangi"
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Parent/Guardian Phone *</label>
                <input
                  type="tel"
                  required
                  value={guardianPhone}
                  onChange={(e) => setGuardianPhone(e.target.value)}
                  placeholder="e.g. 0712345678"
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 bg-white font-mono"
                />
              </div>
            </div>

            {/* School Name */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">School Name (Optional)</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="e.g. Nairobi Elite Junior Academy"
                className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 bg-white"
              />
            </div>

            {/* Initial Password */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">Create Password *</label>
              <input
                type="password"
                required
                minLength={4}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 4 characters"
                className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 bg-white font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-2xl shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
            >
              <span>{isSubmitting ? 'Creating Account...' : 'Start 1-Day Free Trial & Learn Now'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
