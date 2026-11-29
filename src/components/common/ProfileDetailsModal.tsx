import React, { useState } from 'react';
import {
  X,
  User,
  Shield,
  GraduationCap,
  Building,
  Lock,
  Mail,
  Phone,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  School as SchoolIcon,
} from 'lucide-react';
import { Role } from '../../types/waza';
import { UserAccount, updateUserPassword } from '../../services/authService';

interface ProfileDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount;
  onUserAccountUpdated?: (updated: UserAccount) => void;
}

export const ProfileDetailsModal: React.FC<ProfileDetailsModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUserAccountUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<'details' | 'password'>('details');

  // Password Change Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  if (!isOpen) return null;

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    // 1. Verify current password
    if (currentPassword !== currentUser.password) {
      setErrorMsg('Current password is incorrect.');
      return;
    }

    // 2. Validate new password length
    if (newPassword.length < 4) {
      setErrorMsg('New password must be at least 4 characters.');
      return;
    }

    // 3. Confirm password match
    if (newPassword !== confirmPassword) {
      setErrorMsg('New password and confirmation do not match.');
      return;
    }

    setIsUpdating(true);
    setTimeout(() => {
      const updated = updateUserPassword(currentUser.id, newPassword);
      setIsUpdating(false);
      if (updated) {
        setSuccessMsg('Password updated successfully.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        if (onUserAccountUpdated) {
          onUserAccountUpdated(updated);
        }
      } else {
        setErrorMsg('Failed to update password. Please try again.');
      }
    }, 350);
  };

  const roleLabels: Record<Role, string> = {
    learner: 'Learner',
    teacher: 'Educator',
    admin: 'Admin',
    super_admin: 'Super Admin',
  };

  return (
    <>
      {/* Subtle Backdrop Overlay */}
      <div
        className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Small, Professional Right-Aligned Window */}
      <div className="fixed top-18 right-3 sm:right-6 z-50 w-80 sm:w-92 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150 text-slate-800 font-sans">
        {/* Simple Header */}
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-900 tracking-tight">Account &amp; Password</h3>
            <p className="text-[11px] text-slate-500 font-medium">
              {currentUser.name} · <span className="font-semibold text-slate-700">{roleLabels[currentUser.role]}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg hover:bg-slate-200/70 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Minimal Tab Switcher */}
        <div className="flex border-b border-slate-150 bg-slate-100/60 p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setActiveTab('details');
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`flex-1 py-1.5 text-center rounded-lg transition-all cursor-pointer ${
              activeTab === 'details'
                ? 'bg-white text-slate-900 font-bold shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Profile Info
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('password');
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`flex-1 py-1.5 text-center rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'password'
                ? 'bg-white text-slate-900 font-bold shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 text-blue-600" />
            <span>Change Password</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 text-xs space-y-3">
          {activeTab === 'details' && (
            <div className="space-y-2.5">
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-150 space-y-0.5">
                <div className="text-[10px] font-semibold text-slate-400 uppercase">Full Name</div>
                <div className="font-bold text-slate-900">{currentUser.name}</div>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-150 space-y-0.5">
                <div className="text-[10px] font-semibold text-slate-400 uppercase">
                  {currentUser.role === 'learner' ? 'Guardian Phone' : 'Email Address'}
                </div>
                <div className="font-semibold text-slate-800 font-mono text-[11px] truncate">
                  {currentUser.role === 'learner'
                    ? currentUser.guardianPhone || 'Not provided'
                    : currentUser.email || 'user@wazaschool.ac.ke'}
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-150 space-y-0.5">
                <div className="text-[10px] font-semibold text-slate-400 uppercase">Institution / School</div>
                <div className="font-semibold text-slate-800 truncate">
                  {currentUser.schoolName || 'WazaSchool National Operations'}
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-150 space-y-0.5">
                <div className="text-[10px] font-semibold text-slate-400 uppercase">Role / Access Level</div>
                <div className="font-bold text-slate-900 uppercase tracking-wider">{currentUser.role.replace('_', ' ')}</div>
              </div>

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setActiveTab('password')}
                  className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                >
                  Change Password →
                </button>
              </div>
            </div>
          )}

          {activeTab === 'password' && (
            <form onSubmit={handlePasswordSubmit} className="space-y-3">
              {errorMsg && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">Current Password *</label>
                <div className="relative">
                  <input
                    type={showCurrentPass ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full px-3 py-2 pr-9 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 font-mono text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showCurrentPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">New Password *</label>
                <div className="relative">
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full px-3 py-2 pr-9 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 font-mono text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showNewPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">Confirm New Password *</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 font-mono text-xs bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={isUpdating || !currentPassword || !newPassword || !confirmPassword}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl transition-all shadow-xs cursor-pointer active:scale-98"
              >
                {isUpdating ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  );
};
