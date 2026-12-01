import React, { useState } from 'react';
import {
  GraduationCap,
  User,
  Building,
  Shield,
  Bell,
  Sparkles,
  ChevronDown,
  LogOut,
  Menu,
  X,
  CreditCard,
  CheckCircle2,
  KeyRound,
  UserCheck,
} from 'lucide-react';
import { Role, Grade, SubjectId } from '../../types/waza';
import { UserAccount } from '../../services/authService';
import { ProfileSettingsModal } from './ProfileSettingsModal';

interface HeaderProps {
  currentRole: Role;
  onRoleChange: (newRole: Role) => void;
  currentGrade: Grade;
  onGradeChange: (newGrade: Grade) => void;
  currentSubject: SubjectId;
  onSubjectChange: (sub: SubjectId) => void;
  activeSchoolName: string;
  onOpenAskAi: () => void;
  onLogout: () => void;
  onNavigateHome?: () => void;
  onToggleSidebar?: () => void;
  isMobileNavOpen?: boolean;
  points: number;
  assignedSubjects?: SubjectId[];
  currentUser?: UserAccount;
  onUserAccountUpdated?: (updated: UserAccount) => Promise<boolean | void> | boolean | void;
  onPasswordChange?: (newPassword: string) => Promise<{ success: boolean; error?: string }>;
}

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  onRoleChange,
  currentGrade,
  onGradeChange,
  currentSubject,
  onSubjectChange,
  activeSchoolName,
  onOpenAskAi,
  onLogout,
  onToggleSidebar,
  isMobileNavOpen = false,
  points,
  assignedSubjects = ['mathematics'],
  currentUser,
  onUserAccountUpdated,
  onPasswordChange,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  React.useEffect(() => {
    const openProfile = () => setShowProfileModal(true);
    window.addEventListener('waza:open-profile', openProfile);
    return () => window.removeEventListener('waza:open-profile', openProfile);
  }, []);

  const roleLabels: Record<Role, { title: string; badge: string; icon: any }> = {
    learner: {
      title: currentUser?.role === 'learner' ? currentUser.name : 'Peter Njiiri',
      badge: 'Learner · Grade 7 Alpha',
      icon: GraduationCap,
    },
    teacher: {
      title: currentUser?.role === 'teacher' ? currentUser.name : (currentUser?.name || 'Faculty Educator'),
      badge: 'Teacher · CBC Faculty',
      icon: User,
    },
    admin: {
      title: currentUser?.role === 'admin' ? currentUser.name : (currentUser?.name || 'Administrator'),
      badge: 'Admin · Institution Lead',
      icon: Building,
    },
    super_admin: {
      title: currentUser?.role === 'super_admin' ? currentUser.name : 'System Governor',
      badge: 'Super Admin',
      icon: Shield,
    },
  };

  const currentInfo = roleLabels[currentRole];

  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-50 flex h-[68px] items-center justify-between px-2.5 sm:h-[88px] sm:px-6 lg:px-7 ${currentRole === 'super_admin' ? 'border-b border-[#dce7f5] bg-white text-[#102a56] shadow-[0_4px_18px_rgba(16,42,86,0.07)]' : 'border-b border-[#d9b76b]/40 bg-[#071321] text-white shadow-lg'}`} style={currentRole === 'super_admin' ? { backgroundColor: '#ffffff', backgroundImage: 'none', color: '#102a56', borderBottomColor: '#dce7f5' } : { backgroundColor: '#071321', backgroundImage: 'none', color: '#ffffff', borderBottomColor: 'rgba(217,183,107,0.4)' }}>
        {/* Zone 1: Brand & Context */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={isMobileNavOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
            className={`flex h-9 w-9 items-center justify-center rounded-xl cursor-pointer transition-colors ${currentRole === 'super_admin' ? 'text-[#175CD3] hover:bg-[#EBF4FE]' : 'text-white hover:bg-white/10'}`}
          >
            {isMobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>


          <div className="flex min-w-0 items-center gap-1.5 sm:gap-4">
            <div aria-label="WazaSchool logo" className="relative flex h-9 w-9 shrink-0 items-center justify-center sm:h-[68px] sm:w-[68px]">
              <svg viewBox="0 0 72 72" role="img" aria-hidden="true" className="absolute inset-0 h-full w-full drop-shadow-md">
                <path d="M36 3 65 13 61 48 36 68 11 48 7 13Z" fill={currentRole === 'super_admin' ? '#0F3577' : '#102746'} stroke={currentRole === 'super_admin' ? '#175CD3' : '#d9b76b'} strokeWidth="2.2"/>
                <path d="M19 22 29 49 36 35 43 49 53 22" fill="none" stroke={currentRole === 'super_admin' ? '#FFFFFF' : '#f2d28a'} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M19 13 36 5 53 13 36 21Z" fill="#FFFFFF" stroke={currentRole === 'super_admin' ? '#175CD3' : '#d9b76b'} strokeWidth="1.4"/>
                <path d="M36 21v5" stroke={currentRole === 'super_admin' ? '#FFFFFF' : '#f2d28a'} strokeWidth="2"/>
              </svg>
            </div>
            <div className="min-w-0">
              <div className={`truncate font-serif text-[13px] font-bold tracking-[0.04em] sm:text-3xl sm:tracking-[0.08em] ${currentRole === 'super_admin' ? 'text-[#0B192C]' : 'text-white'}`}>WAZA SCHOOL</div>
              <div className={`hidden text-xs tracking-wide sm:block sm:text-sm ${currentRole === 'super_admin' ? 'text-[#102A56]' : 'text-[#f2d28a]'}`}>Think. Understand. Excel.</div>
            </div>
          </div>
        </div>

        {/* Zone 2: Mobile & Desktop Quick Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Learner Points Pill */}
          {currentRole === 'learner' && (
            <div className="flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-[10px] sm:text-xs font-bold tabular-nums shadow-2xs">
              <span className="text-amber-500 text-xs">★</span>
              <span>{points}</span>
              <span className="hidden sm:inline">pts</span>
            </div>
          )}


          {/* Notifications Icon with dropdown (Desktop & Tablet) */}
          <div className="relative block">
            <button
              type="button"
              onClick={() => setShowNotifications(!showNotifications)}
              className={`relative flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer ${currentRole === 'super_admin' ? 'text-[#175CD3] hover:bg-[#EBF4FE]' : 'text-white hover:bg-white/10'}`}
              title="Notifications"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-blue-100 p-3 z-50 text-xs animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="font-bold text-slate-800 pb-2 border-b border-slate-100">Notifications</div>
                <div className="py-6 text-center">
                  <Bell className="mx-auto mb-2 h-6 w-6 text-slate-300" aria-hidden="true" />
                  <p className="font-semibold text-slate-700">You’re all caught up</p>
                  <p className="mt-1 text-[11px] text-slate-500">New updates will appear here when they are available.</p>
                </div>
              </div>
            )}
          </div>

          {/* User Profile Badge */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className={`flex items-center gap-1.5 rounded-xl p-1 transition-colors cursor-pointer ${currentRole === 'super_admin' ? 'text-[#102A56] hover:bg-[#EBF4FE]' : 'text-white hover:bg-white/10'}`}
              title="Profile menu"
            >
              <div className={`flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border-2 text-sm font-bold shadow-sm sm:h-10 sm:w-10 ${currentRole === 'super_admin' ? 'border-[#BFD4F4] bg-[#EBF4FE] text-[#102A56]' : 'border-[#f2d28a] bg-slate-200 text-[#102746]'}`}>
                {currentUser?.profileImageUrl ? <img src={currentUser.profileImageUrl} alt="Profile" className="h-full w-full object-cover" /> : (currentUser?.name || currentInfo.title).charAt(0)}
              </div>
              <div className="hidden sm:flex flex-col text-left">
                <span className={`text-xs font-bold leading-tight ${currentRole === 'super_admin' ? 'text-[#0B192C]' : 'text-white'}`}>
                  {currentUser?.name || currentInfo.title}
                </span>
                <span className={`text-[10px] font-medium leading-tight ${currentRole === 'super_admin' ? 'text-[#526B8B]' : 'text-slate-300'}`}>
                  {currentInfo.badge}
                </span>
              </div>
              <ChevronDown className={`w-3.5 h-3.5 ${currentRole === 'super_admin' ? 'text-[#175CD3]' : 'text-slate-300'}`} />
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-3 w-64 max-w-[calc(100vw-32px)] space-y-1 rounded-2xl border border-slate-200 bg-white p-2 text-xs text-slate-800 shadow-2xl z-[70] dark:border-white/10 dark:bg-[#102039] dark:text-slate-100 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-100">
                  <div className="font-bold text-slate-900">{currentUser?.name || currentInfo.title}</div>
                  <div className="text-[11px] text-blue-700 font-semibold">{currentInfo.badge}</div>
                  <div className="text-[10px] text-slate-500 mt-1">
                    {currentUser?.schoolName || activeSchoolName || 'WazaSchool CBE'}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false);
                    setShowProfileModal(true);
                  }}
                  className="w-full text-left px-3 py-2 text-slate-700 hover:bg-blue-50 font-bold rounded-xl flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                    <span>Profile &amp; Password</span>
                  </div>
                  {currentUser?.mustChangePassword && (
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 rounded-xl font-bold cursor-pointer transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log out session</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Profile Settings Modal (Editable Details & Password Updates) */}
      {showProfileModal && (
        <ProfileSettingsModal
          isOpen={showProfileModal}
          onClose={() => setShowProfileModal(false)}
          currentUser={
            currentUser || {
              id: 'current-user-fallback',
              role: currentRole,
              name: currentInfo.title,
              firstName: currentInfo.title.split(' ')[0],
              email: `${currentRole}@wazaschool.ac.ke`,
              guardianPhone: '+254712345678',
              password: '1234',
              mustChangePassword: false,
              schoolName: activeSchoolName,
              grade: currentGrade,
              admissionNo: 'WZA-2026-REG',
              createdAt: '2026-01-01',
            }
          }
          onPasswordChange={onPasswordChange}
          onUserAccountUpdated={async (updated) => {
            if (!onUserAccountUpdated) return false;
            return await onUserAccountUpdated(updated);
          }}
        />
      )}
    </>
  );
};
