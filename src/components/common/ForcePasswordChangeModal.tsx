import React, { useState } from 'react';
import { ShieldAlert, Lock, Eye, EyeOff, CheckCircle2, AlertCircle, KeyRound } from 'lucide-react';
import { UserAccount } from '../../services/authService';
import { getSupabase } from '../../services/supabaseService';

interface ForcePasswordChangeModalProps {
  isOpen: boolean;
  currentUser: UserAccount;
  onPasswordChanged: (updated: UserAccount) => void;
}

export const ForcePasswordChangeModal: React.FC<ForcePasswordChangeModalProps> = ({
  isOpen,
  currentUser,
  onPasswordChanged,
}) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (newPassword.length < 4) {
      setErrorMsg('Choose a password with at least 4 characters.');
      return;
    }
    if (newPassword.trim() !== newPassword) {
      setErrorMsg('The password must not start or end with spaces.');
      return;
    }
    if (['1234', 'passwords', 'admin123', '123456'].includes(newPassword.toLowerCase())) {
      setErrorMsg('You cannot reuse a default or commonly used password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('The new password and confirmation do not match.');
      return;
    }

    const supabase = getSupabase();
    if (!supabase) {
      setErrorMsg('Secure authentication is unavailable. Please contact the platform administrator.');
      return;
    }

    setIsSubmitting(true);
    try {
      // Supabase Auth is the sole password authority. Never persist passwords in local storage.
      const { data: authData, error: authError } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (authError) throw new Error(authError.message);
      if (!authData.user || authData.user.id !== currentUser.id) {
        throw new Error('The signed-in account could not be verified. Please sign in again.');
      }

      // Do not dismiss the blocking modal unless Supabase confirms the flag was cleared.
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .update({ must_change_password: false, updated_at: new Date().toISOString() })
        .eq('id', authData.user.id)
        .select('id, must_change_password')
        .maybeSingle();

      if (profileError) throw new Error(profileError.message);
      if (!profile || profile.id !== authData.user.id || profile.must_change_password !== false) {
        throw new Error('Your password was updated, but the mandatory-change flag could not be cleared. This screen will remain until account security is confirmed. Please retry or contact support.');
      }

      setNewPassword('');
      setConfirmPassword('');
      onPasswordChanged({ ...currentUser, password: '', mustChangePassword: false });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Password change failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="force-password-title"
    >
      <div className="bg-white max-w-md w-full rounded-3xl shadow-2xl border border-amber-200/80 p-6 sm:p-7 space-y-5 my-auto">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-gradient-to-tr from-amber-500 to-orange-500 text-white rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-orange-500/20">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold uppercase tracking-wider">
            <KeyRound className="w-3.5 h-3.5" />
            <span>First-login security</span>
          </div>
          <h2 id="force-password-title" className="text-xl font-black text-slate-900">Set your personal password</h2>
          <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
            Jambo <strong>{currentUser.name}</strong>. Before you continue to WazaSchool, replace the temporary password with a strong, private password.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex items-start gap-2" role="alert">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span className="leading-snug">{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label htmlFor="new-super-admin-password" className="block font-bold text-slate-700 mb-1">
              New password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                id="new-super-admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                autoFocus
                minLength={4}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Use at least 4 characters"
                className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 text-xs text-slate-900 bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                title={showPassword ? 'Hide password' : 'Show password'}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="confirm-super-admin-password" className="block font-bold text-slate-700 mb-1">
              Confirm new password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                id="confirm-super-admin-password"
                type="password"
                required
                autoComplete="new-password"
                minLength={12}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Enter the same password again"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 text-xs text-slate-900 bg-white"
              />
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 space-y-1">
            <div className="font-semibold text-slate-700">Password requirements</div>
            <ul className="list-disc list-inside space-y-0.5 text-[10px]">
              <li>At least 12 characters</li>
              <li>Do not reuse the temporary password</li>
              <li>Your password is sent only to Supabase Auth and is never saved in browser storage</li>
            </ul>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !newPassword || !confirmPassword}
            className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-black rounded-2xl shadow-md shadow-amber-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isSubmitting ? 'Securing account…' : 'Change password and continue'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
