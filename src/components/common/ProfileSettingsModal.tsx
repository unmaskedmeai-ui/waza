import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Lock,
  Mail,
  Phone,
  Building,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Save,
  Sun,
  Moon,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { Role } from '../../types/waza';
import { UserAccount } from '../../services/authService';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount;
  onUserAccountUpdated?: (updated: UserAccount) => Promise<boolean | void> | boolean | void;
  onPasswordChange?: (newPassword: string) => Promise<{ success: boolean; error?: string }>;
}

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUserAccountUpdated,
  onPasswordChange,
}) => {
  const [activeTab, setActiveTab] = useState<'details' | 'password' | 'appearance'>('details');
  const { theme, setTheme } = useTheme();

  // Editable Profile Form State
  const [name, setName] = useState(currentUser.name || '');
  const [firstName, setFirstName] = useState(currentUser.firstName || '');
  const [email, setEmail] = useState(currentUser.email || '');
  const [guardianPhone, setGuardianPhone] = useState(currentUser.guardianPhone || '');
  const [guardianName, setGuardianName] = useState(currentUser.guardianName || '');
  const [schoolName, setSchoolName] = useState(currentUser.schoolName || '');
  const [admissionNo, setAdmissionNo] = useState(currentUser.admissionNo || '');
  const [profileImageUrl, setProfileImageUrl] = useState(currentUser.profileImageUrl || '');

  // Password Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);

  // Status Alerts
  const [detailsSuccess, setDetailsSuccess] = useState<string | null>(null);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [passSuccess, setPassSuccess] = useState<string | null>(null);
  const [passError, setPassError] = useState<string | null>(null);
  const [isSavingDetails, setIsSavingDetails] = useState(false);
  const [isUpdatingPass, setIsUpdatingPass] = useState(false);

  // Sync internal form state if currentUser changes
  useEffect(() => {
    setName(currentUser.name || '');
    setFirstName(currentUser.firstName || '');
    setEmail(currentUser.email || '');
    setGuardianPhone(currentUser.guardianPhone || '');
    setGuardianName(currentUser.guardianName || '');
    setSchoolName(currentUser.schoolName || '');
    setAdmissionNo(currentUser.admissionNo || '');
    setProfileImageUrl(currentUser.profileImageUrl || '');
  }, [currentUser]);

  if (!isOpen) return null;

  // Handle Profile Details Save
  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setDetailsError(null);
    setDetailsSuccess(null);
    if (!name.trim()) {
      setDetailsError('Full name cannot be empty.');
      return;
    }
    if (email.trim().toLowerCase() !== String(currentUser.email || '').trim().toLowerCase()) {
      setDetailsError('Email changes require account verification and cannot be completed from this profile form. Your email was not changed.');
      return;
    }
    if (!onUserAccountUpdated) {
      setDetailsError('Profile saving is not configured. No changes were saved.');
      return;
    }
    setIsSavingDetails(true);
    try {
      const updatedUser: UserAccount = {
        ...currentUser,
        name: name.trim(),
        firstName: firstName.trim() || name.trim().split(' ')[0],
        email: currentUser.email,
        guardianPhone: guardianPhone.trim(),
        guardianName: guardianName.trim(),
        schoolName: schoolName.trim(),
        admissionNo: admissionNo.trim(),
        profileImageUrl,
      };
      const result = await onUserAccountUpdated(updatedUser);
      if (result === false) throw new Error('The database did not confirm the profile update.');
      setDetailsSuccess('Profile details saved successfully.');
      setTimeout(() => setDetailsSuccess(null), 2500);
    } catch (error) {
      setDetailsError(error instanceof Error ? error.message : 'Profile update failed. Please retry.');
    } finally {
      setIsSavingDetails(false);
    }
  };

  // Password changes must go through Supabase Auth, not local browser storage.
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setPassSuccess(null);
    if (newPassword.length < 4) {
      setPassError('New password must be at least 4 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassError('New password and confirmation do not match.');
      return;
    }
    if (!onPasswordChange) {
      setPassError('Password updates are not configured. No password was changed.');
      return;
    }
    setIsUpdatingPass(true);
    try {
      const result = await onPasswordChange(newPassword);
      if (!result.success) throw new Error(result.error || 'Supabase did not confirm the password update.');
      setPassSuccess('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      if (onUserAccountUpdated) {
        const confirmed = await onUserAccountUpdated({ ...currentUser, password: '', mustChangePassword: false });
        if (confirmed === false) throw new Error('Password changed, but the profile refresh failed. Please reload your profile.');
      }
      setTimeout(() => setPassSuccess(null), 2500);
    } catch (error) {
      setPassError(error instanceof Error ? error.message : 'Password update failed. Please retry.');
    } finally {
      setIsUpdatingPass(false);
    }
  };

  const roleLabels: Record<Role, string> = {
    learner: 'Learner Account',
    teacher: 'Educator Account',
    admin: 'Admin Account',
    super_admin: 'Super Admin Account',
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150 font-sans">
      {/* Centered, Compact Container with 1px Light-Gray Border & Subtle Shadow */}
      <div className="max-w-md w-full bg-white rounded-xl border border-slate-200 shadow-lg text-slate-800 overflow-hidden my-auto">
        {/* Minimal Professional Header */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-900 tracking-tight">Profile Settings</h3>
            <p className="text-[11px] text-slate-500 font-normal">
              {currentUser.name} · <span className="font-medium text-slate-700">{roleLabels[currentUser.role]}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg hover:bg-slate-200/60 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Minimal Segmented Tab Control */}
        <div className="flex border-b border-slate-200 bg-slate-100/50 p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setActiveTab('details');
              setDetailsError(null);
              setDetailsSuccess(null);
            }}
            className={`flex-1 py-1.5 text-center rounded-lg transition-all cursor-pointer ${
              activeTab === 'details'
                ? 'bg-white text-slate-900 font-bold border border-slate-200/80 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Edit Profile
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('password');
              setPassError(null);
              setPassSuccess(null);
            }}
            className={`flex-1 py-1.5 text-center rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'password'
                ? 'bg-white text-slate-900 font-bold border border-slate-200/80 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 text-slate-600" />
            <span>Password Security</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('appearance')}
            className={`flex-1 py-1.5 text-center rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'appearance'
                ? 'bg-white text-slate-900 font-bold border border-slate-200/80 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {theme === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            <span>Appearance</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-5 text-xs">
          {/* TAB 1: EDITABLE DETAILS */}
          {activeTab === 'details' && (
            <form onSubmit={handleSaveDetails} className="space-y-3.5">
              <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-[#fdf8ed] p-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-amber-400 bg-[#0b192c] text-xl font-extrabold text-[#f2d28a]">
                  {profileImageUrl ? <img src={profileImageUrl} alt="Profile" className="h-full w-full object-cover" /> : (name.trim().charAt(0).toUpperCase() || 'L')}
                </div>
                <div className="min-w-0 flex-1">
                  <label className="block text-xs font-bold text-slate-900">Profile picture</label>
                  <p className="mt-0.5 text-[10px] text-slate-600">Upload a square image (up to 2 MB).</p>
                  <input aria-label="Upload profile picture" type="file" accept="image/*" className="mt-1 block w-full text-[10px] text-slate-700 file:mr-2 file:rounded-lg file:border-0 file:bg-[#0b192c] file:px-2 file:py-1 file:font-semibold file:text-white" onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    if (!file.type.startsWith('image/')) { setDetailsError('Choose an image file.'); return; }
                    if (file.size > 2 * 1024 * 1024) { setDetailsError('Choose an image smaller than 2 MB.'); return; }
                    const reader = new FileReader();
                    reader.onload = () => { if (typeof reader.result === 'string') setProfileImageUrl(reader.result); };
                    reader.readAsDataURL(file);
                  }} />
                </div>
              </div>

              {detailsError && (
                <div className="p-2.5 bg-slate-100 border border-slate-300 text-slate-800 rounded-lg text-xs flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                  <span>{detailsError}</span>
                </div>
              )}

              {detailsSuccess && (
                <div className="p-2.5 bg-slate-100 border border-slate-300 text-slate-900 rounded-lg text-xs flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                  <span>{detailsSuccess}</span>
                </div>
              )}

              {currentUser.role === 'learner' && <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-2 text-[11px]"><div><span className="block text-slate-500">Grade</span><strong className="text-slate-900">Grade {currentUser.grade || '—'}</strong></div><div><span className="block text-slate-500">Mastery level</span><strong className="text-slate-900">View in Progress</strong></div><div className="col-span-2"><span className="block text-slate-500">School</span><strong className="text-slate-900">{schoolName || currentUser.schoolName || 'Not provided'}</strong></div></div>}

              <div>
                <label className="block font-medium text-slate-700 mb-1 text-[11px]">Full Name *</label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter full name"
                    className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-slate-400 bg-white"
                  />
                </div>
              </div>

              {currentUser.role === 'learner' ? (
                <>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1 text-[11px]">Guardian Phone Number</label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="tel"
                        value={guardianPhone}
                        onChange={(e) => setGuardianPhone(e.target.value)}
                        placeholder="e.g. 0712345678"
                        className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-slate-400 font-mono bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-medium text-slate-700 mb-1 text-[11px]">Guardian Name</label>
                    <input
                      type="text"
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      placeholder="e.g. Grace Mwangi"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-slate-400 bg-white"
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label className="block font-medium text-slate-700 mb-1 text-[11px]">Email Address</label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. admin@wazaschool.ac.ke"
                      className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-slate-400 font-mono bg-white"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1 text-[11px]">School / Institution</label>
                  <div className="relative">
                    <Building className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      placeholder="School name"
                      className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-slate-400 bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1 text-[11px]">Admission / Staff No</label>
                  <input
                    type="text"
                    value={admissionNo}
                    onChange={(e) => setAdmissionNo(e.target.value)}
                    placeholder="ID or Reg No"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-slate-400 font-mono bg-white"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSavingDetails}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-medium rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingDetails ? 'Saving...' : 'Save Profile Changes'}</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'appearance' && (
            <div className="space-y-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Appearance</h4>
                <p className="mt-1 text-[11px] text-slate-500">Choose the theme used across your WazaSchool workspace.</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setTheme('light')} aria-pressed={theme === 'light'} className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-bold transition-colors ${theme === 'light' ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
                  <Sun className="h-4 w-4" /> Light theme {theme === 'light' && <CheckCircle2 className="h-3.5 w-3.5" />}
                </button>
                <button type="button" onClick={() => setTheme('dark')} aria-pressed={theme === 'dark'} className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-bold transition-colors ${theme === 'dark' ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
                  <Moon className="h-4 w-4" /> Dark theme {theme === 'dark' && <CheckCircle2 className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: PASSWORD SECURITY */}
          {activeTab === 'password' && (
            <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
              {passError && (
                <div className="p-2.5 bg-slate-100 border border-slate-300 text-slate-800 rounded-lg text-xs flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                  <span>{passError}</span>
                </div>
              )}

              {passSuccess && (
                <div className="p-2.5 bg-slate-100 border border-slate-300 text-slate-900 rounded-lg text-xs flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                  <span>{passSuccess}</span>
                </div>
              )}

              <div>
                <label className="block font-medium text-slate-700 mb-1 text-[11px]">Current Password *</label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type={showCurrentPass ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full pl-8 pr-9 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-slate-400 font-mono bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showCurrentPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1 text-[11px]">New Password *</label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password (min 4 chars)"
                    className="w-full pl-8 pr-9 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-slate-400 font-mono bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showNewPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1 text-[11px]">Confirm New Password *</label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-slate-400 font-mono bg-white"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isUpdatingPass || !currentPassword || !newPassword || !confirmPassword}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-medium rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{isUpdatingPass ? 'Updating...' : 'Update Password'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
