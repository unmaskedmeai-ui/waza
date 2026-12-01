import React, { useEffect, useState } from 'react';
import {
  GraduationCap,
  User,
  Building,
  Shield,
  Lock,
  Mail,
  ArrowRight,
  Sparkles,
  ChevronLeft,
  Eye,
  EyeOff,
  Phone,
  AlertCircle,
  UserPlus,
  BookOpen,
} from 'lucide-react';
import { Role } from '../../types/waza';
import { UserAccount } from '../../services/authService';
import { useAuth } from '../../hooks/useAuth';
import { LearnerSelfRegisterModal } from '../home/LearnerSelfRegisterModal';
import { TeacherSelfRegisterModal } from './TeacherSelfRegisterModal';
import { getSupabase } from '../../services/supabaseService';

interface LoginPageProps {
  onLoginSuccess: (role: Role, account: UserAccount) => void;
  onBackToHome: () => void;
  portal?: 'client' | 'administration';
}

type TeacherPasswordSetupProps = {
  session: ReturnType<typeof useAuth>['session'];
  user: ReturnType<typeof useAuth>['user'];
  isLoading: boolean;
  currentUserRole?: Role;
  updatePassword: (newPassword: string) => Promise<{ success: boolean; error?: string }>;
  isPasswordRecovery?: boolean;
  onReturn: () => Promise<void>;
};

const TeacherPasswordSetup: React.FC<TeacherPasswordSetupProps> = ({
  session,
  user,
  isLoading,
  currentUserRole,
  updatePassword,
  isPasswordRecovery = false,
  onReturn,
}) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [profileState, setProfileState] = useState<'checking' | 'ready' | 'invalid'>('checking');

  useEffect(() => {
    let cancelled = false;
    const verifyTeacherProfile = async () => {
      if (isLoading) return;
      if (!session?.user?.id || !user?.id) {
        if (!cancelled) setProfileState('invalid');
        return;
      }
      const supabase = getSupabase();
      if (!supabase) {
        if (!cancelled) setProfileState('invalid');
        return;
      }
      const { data, error } = await supabase
        .from('profiles')
        .select('role,is_active,invitation_status')
        .eq('id', user.id)
        .maybeSingle();
      if (cancelled) return;
      const staffRole = data?.role === 'teacher' || data?.role === 'admin' || data?.role === 'super_admin';
      const allowedRole = staffRole || (isPasswordRecovery && data?.role === 'learner');
      const validInvitation = isPasswordRecovery
        ? data?.role === 'learner' || data?.invitation_status === 'active'
        : data?.invitation_status === 'invited' || data?.invitation_status === 'active';
      setProfileState(!error && allowedRole && data.is_active === true && validInvitation ? 'ready' : 'invalid');
    };
    void verifyTeacherProfile();
    return () => { cancelled = true; };
  }, [session?.user?.id, user?.id, isLoading]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    if (password.length < 4) {
      setErrorMessage('Choose a password with at least 4 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('The two passwords do not match.');
      return;
    }
    setSaving(true);
    const result = await updatePassword(password);
    setSaving(false);
    if (!result.success) {
      setErrorMessage(result.error || 'Password setup failed. No success was recorded.');
      return;
    }
    await onReturn();
  };

  return (
    <main className="waza-auth-page min-h-screen min-h-[100dvh] w-full overflow-y-auto overscroll-y-contain waza-hero-grid flex flex-col items-center justify-start sm:justify-center p-4 py-8 font-sans antialiased text-[#0B192C]">
      <div className="waza-card w-full max-w-md space-y-5 rounded-3xl border border-blue-100 bg-white p-6 shadow-2xl sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F3577] text-xl font-black text-white">W</div>
          <h1 className="mt-4 text-xl font-extrabold">{isPasswordRecovery ? 'Reset your password' : `Create your ${currentUserRole === 'super_admin' ? 'Super Admin' : currentUserRole === 'admin' ? 'Admin' : 'Teacher'} password`}</h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">{isPasswordRecovery ? 'Choose a new password and confirm it below.' : 'Email verification is complete. Set a password to finish account setup, then return to sign in.'}</p>
        </div>

        {profileState === 'checking' ? (
          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-center text-sm text-blue-900">
            Checking your verified staff account…
          </div>
        ) : profileState === 'invalid' || !session ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
              This verification session is missing, expired, or not linked to an eligible staff account. Open the latest WazaSchool email on this device, or return to sign in.
            </div>
            <button type="button" onClick={() => void onReturn()} className="w-full rounded-xl bg-[#175CD3] px-4 py-3 text-sm font-bold text-white hover:bg-blue-700">Return to sign in</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMessage && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800" role="alert">{errorMessage}</div>}
            {user?.email && <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">Verified email: <strong className="break-all text-slate-900">{user.email}</strong></div>}
            <div>
              <label htmlFor="teacher-new-password" className="mb-1 block text-xs font-bold text-slate-700">Create password *</label>
              <input id="teacher-new-password" type="password" required minLength={4} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" placeholder="At least 4 characters" />
            </div>
            <div>
              <label htmlFor="teacher-confirm-password" className="mb-1 block text-xs font-bold text-slate-700">Confirm password *</label>
              <input id="teacher-confirm-password" type="password" required minLength={4} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" placeholder="Re-enter the password" />
            </div>
            <button type="submit" disabled={saving || profileState !== 'ready'} className="w-full rounded-xl bg-[#175CD3] px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
              {saving ? 'Saving password…' : isPasswordRecovery ? 'Reset password and continue to sign in' : 'Save password and continue to sign in'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
};

export const LoginPage: React.FC<LoginPageProps> = ({
  onLoginSuccess,
  onBackToHome,
  portal = 'client',
}) => {
  const {
    signInWithEmail,
    sendPasswordRecovery,
    signInWithLearnerCredentials,
    signInWithTeacherCredentials,
    signOut,
    session,
    user,
    currentUserAccount,
    isLoading,
    updatePassword,
  } = useAuth();

  // 3 Primary Login Roles: learner, teacher, and Admin
  const [selectedRole, setSelectedRole] = useState<'learner' | 'teacher' | 'admin'>(portal === 'administration' ? 'admin' : 'learner');

  // Learner Form Fields (Blank by default - no auto-fill)
  const [guardianPhone, setGuardianPhone] = useState('');
  const [firstName, setFirstName] = useState('');

  // Teacher Form Fields (Blank by default)
  const [teacherPhone, setTeacherPhone] = useState('');

  // Admin Form Fields (Blank by default)
  const [email, setEmail] = useState('');

  // Password Field (Blank by default)
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Status & Modal
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showTeacherRegisterModal, setShowTeacherRegisterModal] = useState(false);
  const [showPasswordRecovery, setShowPasswordRecovery] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryGuardianPhone, setRecoveryGuardianPhone] = useState('');
  const [recoveryFirstName, setRecoveryFirstName] = useState('');
  const [recoveryGrade, setRecoveryGrade] = useState('');
  const [recoveryNewPassword, setRecoveryNewPassword] = useState('');
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] = useState('');
  const [recoveryMessage, setRecoveryMessage] = useState<string | null>(null);
  const [isRecoverySubmitting, setIsRecoverySubmitting] = useState(false);
  const [isPasswordRecoveryMode, setIsPasswordRecoveryMode] = useState(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('teacherReset') === '1');
  const [teacherSetupMode, setTeacherSetupMode] = useState(() => typeof window !== 'undefined' && (new URLSearchParams(window.location.search).get('teacherSetup') === '1' || new URLSearchParams(window.location.search).get('teacherReset') === '1'));

  useEffect(() => {
    setSelectedRole(portal === 'administration' ? 'admin' : 'learner');
  }, [portal]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('teacherSetup') === '1' || params.get('teacherReset') === '1') {
      setTeacherSetupMode(true);
      setIsPasswordRecoveryMode(params.get('teacherReset') === '1');
      setSelectedRole('teacher');
    } else if (params.get('registerTeacher') === '1') {
      setShowTeacherRegisterModal(true);
      params.delete('registerTeacher');
      const query = params.toString();
      window.history.replaceState({}, document.title, `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
    }
  }, []);

  const handleFinishTeacherSetup = async () => {
    const returnRole = currentUserAccount?.role === 'admin' || currentUserAccount?.role === 'super_admin' ? 'admin' : currentUserAccount?.role === 'learner' ? 'learner' : 'teacher';
    await signOut();
    if (typeof window !== 'undefined') window.history.replaceState({}, document.title, window.location.pathname);
    setTeacherSetupMode(false);
    setSelectedRole(returnRole);
    setTeacherPhone('');
    setEmail('');
    setPassword('');
    setErrorMsg(null);
  };

  const handleRoleSelect = (r: 'learner' | 'teacher' | 'admin') => {
    if (portal === 'client' && r === 'admin') return;
    if (portal === 'administration' && r !== 'admin') return;
    setSelectedRole(r);
    setShowPasswordRecovery(false);
    setRecoveryMessage(null);
    setErrorMsg(null);
    setGuardianPhone('');
    setFirstName('');
    setTeacherPhone('');
    setEmail('');
    setPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const enteredIdentifier =
        selectedRole === 'admin'
          ? email
          : selectedRole === 'teacher'
          ? teacherPhone
          : guardianPhone;

      if (selectedRole === 'learner') {
        const res = await signInWithLearnerCredentials(guardianPhone, firstName, password);
        setIsSubmitting(false);
        if (res.success && res.account) {
          onLoginSuccess('learner', res.account);
        } else {
          setErrorMsg(res.error || 'Authentication failed for Learner. Check your phone number, student name, and password.');
        }
      } else if (selectedRole === 'teacher') {
        const res = await signInWithTeacherCredentials(teacherPhone, password);
        setIsSubmitting(false);
        if (res.success && res.account) {
          onLoginSuccess('teacher', res.account);
        } else {
          setErrorMsg(res.error || 'Authentication failed for Teacher. Check your phone number/email and password.');
        }
      } else {
        const res = await signInWithEmail(email, password);
        setIsSubmitting(false);
        if (!res.success || !res.account) {
          setErrorMsg(res.error || 'Invalid administrator email or password.');
          return;
        }
        if (res.account.role !== 'admin' && res.account.role !== 'super_admin') {
          await signOut();
          setErrorMsg('This account is not authorized for the administrator workspace.');
          return;
        }
        onLoginSuccess(res.account.role, res.account);
      }
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMsg(err?.message || 'Authentication error occurred.');
    }
  };

  const handleLearnerPasswordRecovery = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRecoveryMessage(null);
    if (!recoveryGuardianPhone.trim() || !recoveryFirstName.trim() || !recoveryGrade) {
      setRecoveryMessage('Enter the parent or guardian phone, learner first name, and grade.');
      return;
    }
    if (recoveryNewPassword.length < 4) {
      setRecoveryMessage('Your new password must contain at least 4 characters.');
      return;
    }
    if (recoveryNewPassword !== recoveryConfirmPassword) {
      setRecoveryMessage('The new password and confirmation do not match.');
      return;
    }
    setIsRecoverySubmitting(true);
    try {
      const response = await fetch('/api/learner-reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        cache: 'no-store',
        body: JSON.stringify({
          guardianPhone: recoveryGuardianPhone.trim(),
          firstName: recoveryFirstName.trim(),
          grade: Number(recoveryGrade),
          newPassword: recoveryNewPassword,
          confirmPassword: recoveryConfirmPassword,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        setRecoveryMessage(result?.error || 'Password recovery failed. Check your details and try again.');
      } else {
        setRecoveryMessage('Your password has been changed. Return to learner sign in and use your new password.');
        setGuardianPhone(recoveryGuardianPhone.trim());
        setFirstName(recoveryFirstName.trim());
        setPassword('');
        setRecoveryNewPassword('');
        setRecoveryConfirmPassword('');
      }
    } catch {
      setRecoveryMessage('The password recovery service is unavailable. Please try again later.');
    } finally {
      setIsRecoverySubmitting(false);
    }
  };

  const handleSendPasswordRecovery = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRecoveryMessage(null);
    const targetEmail = recoveryEmail.trim().toLowerCase();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setRecoveryMessage('Enter the email address used for your WazaSchool staff account.');
      return;
    }
    setIsRecoverySubmitting(true);
    const result = await sendPasswordRecovery(targetEmail);
    setIsRecoverySubmitting(false);
    setRecoveryMessage(result.success
      ? 'If a WazaSchool account exists for that email, a secure password-reset link has been sent. Check your inbox and spam folder.'
      : (result.error || 'Could not send a password-reset email. Please try again later.'));
  };

  const roleConfigs = {
    learner: {
      label: 'Learner',
      icon: GraduationCap,
      desc: 'Enter Parent/Guardian Phone Number or Email, Student Name, and Password.',
    },
    teacher: {
      label: 'Teacher',
      icon: User,
      desc: 'Enter your registered teacher email address and password.',
    },
    admin: {
      label: 'Admin',
      icon: Building,
      desc: 'Admin and Super Admin login with email and password.',
    },
  };

  if (teacherSetupMode) {
    return (
      <TeacherPasswordSetup
        session={session}
        user={user}
        isLoading={isLoading}
        currentUserRole={currentUserAccount?.role}
        updatePassword={updatePassword}
        isPasswordRecovery={isPasswordRecoveryMode}
        onReturn={handleFinishTeacherSetup}
      />
    );
  }

  return (
    <div className="waza-auth-page min-h-screen min-h-[100dvh] w-full waza-hero-grid flex flex-col justify-start sm:justify-between p-4 sm:p-8 font-sans antialiased text-[#0B192C] overflow-y-auto overscroll-y-contain">
      {/* Top Header Bar */}
      <div className="waza-auth-header relative z-40 max-w-7xl mx-auto w-full flex items-center justify-between pb-2">
        <button
          type="button"
          onClick={onBackToHome}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-[#175CD3] transition-colors cursor-pointer bg-white/90 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-slate-200/90 shadow-xs"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <div className="flex items-center gap-2">
          {portal === 'client' && <button
            type="button"
            onClick={() => setShowRegisterModal(true)}
            className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-bold shadow-xs hover:from-blue-700 hover:to-indigo-700 flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Create Account / 1-Day Free Trial</span>
          </button>}

          <div className="flex items-center gap-2.5 bg-white/90 backdrop-blur-md px-4 py-2 rounded-2xl border border-slate-200/90 shadow-xs">
            <div className="w-8 h-8 rounded-xl bg-[#0F3577] text-white flex items-center justify-center font-bold text-base shadow-sm">
              W
            </div>
            <div>
              <div className="text-xs font-bold text-[#0B192C] tracking-tight leading-tight">
                WazaSchool
              </div>
              <div className="text-[9px] text-slate-400 font-medium">
                Learn. Master. Progress.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Balanced sign-in layout with role-aware guidance and the existing secure form. */}
      <div className="waza-auth-layout relative z-30 max-w-7xl w-full mx-auto my-4 sm:my-auto">
        <aside className="waza-auth-aside" aria-label="WazaSchool learning platform">
          <div className="waza-auth-aside-top"><span className="waza-auth-kicker">WazaSchool learning platform</span><span className="waza-auth-seal"><Shield /></span></div>
          <h2>{portal === 'administration' ? 'A secure space for school leadership.' : selectedRole === 'teacher' ? 'Support every learner with clearer insight.' : 'Build confidence, one concept at a time.'}</h2>
          <p>{portal === 'administration' ? 'Access the authorised administration workspace for platform and school operations.' : selectedRole === 'teacher' ? 'Sign in to your teacher workspace to guide learning, review progress and support your classes.' : 'Continue your learning journey with curriculum-aligned lessons, guided practice and progress tracking.'}</p>
          <div className="waza-auth-benefits">
            <div><span><BookOpen /></span><div><strong>Curriculum-led learning</strong><small>Junior Secondary, Grades 7–9</small></div></div>
            <div><span><Sparkles /></span><div><strong>Guided explanations</strong><small>Work through ideas with clarity</small></div></div>
            <div><span><Shield /></span><div><strong>Protected account access</strong><small>Role-based WazaSchool workspaces</small></div></div>
          </div>
          <div className="waza-auth-aside-foot"><span className="waza-auth-orbit" /><span>Learn with purpose. Progress with confidence.</span></div>
        </aside>
        <div className="waza-auth-form-wrap relative z-30 max-w-md w-full mx-auto py-4 shrink-0">
        <div className="waza-auth-card waza-card p-6 sm:p-8 bg-white/96 backdrop-blur-2xl shadow-2xl shadow-blue-950/20 border border-white/95 rounded-3xl space-y-5">
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EBF4FE] text-[#0066CC] font-bold text-xs tracking-wider border border-[#D5E8FD]">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
              <span>KENYA · CBE EDUCATION PORTAL</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#0B192C]">
              {portal === 'administration' ? 'Administration Portal' : 'Sign in to WazaSchool'}
            </h1>
            <p className="text-xs text-slate-500 leading-relaxed">
              {portal === 'administration' ? 'Authorized administrators only. Sign in with your administrator email and password.' : 'Sign in as a learner or teacher to access your learning workspace.'}
            </p>
          </div>

          {/* Client portal exposes only Learner and Teacher. Administration is isolated on /staff/login. */}
          {portal === 'client' && <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100/90 rounded-2xl">
            {(['learner', 'teacher'] as const).map((r) => {
              const cfg = roleConfigs[r];
              const Icon = cfg.icon;
              const isSelected = selectedRole === r;

              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleRoleSelect(r)}
                  className={`py-2 px-1 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white text-[#175CD3] shadow-xs font-bold'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-[#175CD3]' : 'text-slate-400'}`} />
                  <span className="truncate max-w-full text-xs">{cfg.label}</span>
                </button>
              );
            })}
          </div>}

          {portal === 'administration' && <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs font-semibold text-amber-900">Restricted administration sign-in</div>}

          {/* Role Description Header */}
          <div className="p-3 bg-blue-50/70 rounded-2xl border border-blue-100 text-xs text-slate-600 space-y-0.5">
            <div className="font-bold text-[#0B192C]">Portal: {roleConfigs[selectedRole].label}</div>
            <p className="text-[11px] text-slate-500">{roleConfigs[selectedRole].desc}</p>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex items-start gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
          {errorMsg && selectedRole === 'learner' && (
            <div className=" -mt-2 rounded-2xl border border-blue-200 bg-blue-50 p-3 text-xs leading-relaxed text-blue-950" role="note">
              <p className="font-bold">Need help resetting your password?</p>
              <p className="mt-1">If your password is incorrect or you cannot sign in, please contact WazaSchool using the details below for password-reset assistance.</p>
              <div className="mt-2 space-y-1">
                <p>Email: <a className="font-semibold underline" href="mailto:support@wazaschool.app">support@wazaschool.app</a></p>
                <p>WhatsApp or call: <a className="font-semibold underline" href="https://wa.me/254717072846">0717072846</a> / <a className="font-semibold underline" href="tel:0180229134">0180 229134</a></p>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs" autoComplete="off">
            {/* 1. LEARNER FORM FIELDS */}
            {selectedRole === 'learner' && (
              <>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Parent/Guardian Phone Number or Email *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      autoComplete="off"
                      value={guardianPhone}
                      onChange={(e) => setGuardianPhone(e.target.value)}
                      placeholder="e.g. 0712345678 or parent@gmail.com"
                      className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#175CD3] bg-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Student First Name or Full Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      autoComplete="off"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="e.g. Amani or Amani Mwangi"
                      className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#175CD3] bg-white"
                    />
                  </div>
                </div>
              </>
            )}

            {/* 2. TEACHER FORM FIELDS */}
            {selectedRole === 'teacher' && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Teacher Email Address *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    value={teacherPhone}
                    onChange={(e) => setTeacherPhone(e.target.value)}
                    placeholder="e.g. 0722111222 or teacher@school.ac.ke"
                    className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#175CD3] bg-white font-mono"
                  />
                </div>
              </div>
            )}

            {/* 3. ADMIN FORM FIELDS (Both Admin and Super Admin log in here) */}
            {selectedRole === 'admin' && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Admin or Super Admin Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. wazaschool.cbe@gmail.com"
                    className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#175CD3] bg-white font-mono"
                  />
                </div>
              </div>
            )}

            {/* SHARED PASSWORD FIELD */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">Password *</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter Password"
                  className="w-full text-xs pl-9 pr-10 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#175CD3] bg-white font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-[#175CD3] hover:bg-[#1553C0] text-white text-xs sm:text-sm font-semibold rounded-2xl shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-2 active:scale-98 disabled:opacity-50 cursor-pointer"
            >
              <span>{isSubmitting ? 'Authenticating...' : `Log in to ${roleConfigs[selectedRole].label} Portal`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="space-y-3">
            <div className="text-center text-xs">
              <button
                type="button"
                onClick={() => {
                  setShowPasswordRecovery((value) => !value);
                  setRecoveryMessage(null);
                  const suggestedEmail = selectedRole === 'admin'
                    ? email.trim()
                    : selectedRole === 'teacher'
                      ? (teacherPhone.includes('@') ? teacherPhone.trim() : '')
                      : '';
                  setRecoveryEmail(suggestedEmail);
                }}
                className="font-semibold text-[#175CD3] hover:underline"
              >
                {showPasswordRecovery ? 'Back to sign in' : 'Forgot password?'}
              </button>
            </div>
            {showPasswordRecovery && selectedRole === 'learner' && (
              <form onSubmit={handleLearnerPasswordRecovery} className="space-y-3 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Reset learner password</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">Confirm the learner account using the registered parent or guardian phone number, learner first name, and grade. Then choose a new password.</p>
                </div>
                <div>
                  <label htmlFor="learner-recovery-phone" className="mb-1 block text-xs font-bold text-slate-700">Parent or guardian phone number *</label>
                  <input id="learner-recovery-phone" type="tel" required autoComplete="tel" value={recoveryGuardianPhone} onChange={(event) => setRecoveryGuardianPhone(event.target.value)} placeholder="e.g. 0712345678" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                </div>
                <div>
                  <label htmlFor="learner-recovery-first-name" className="mb-1 block text-xs font-bold text-slate-700">Learner first name *</label>
                  <input id="learner-recovery-first-name" type="text" required autoComplete="given-name" value={recoveryFirstName} onChange={(event) => setRecoveryFirstName(event.target.value)} placeholder="Enter learner first name" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                </div>
                <div>
                  <label htmlFor="learner-recovery-grade" className="mb-1 block text-xs font-bold text-slate-700">Grade *</label>
                  <select id="learner-recovery-grade" required value={recoveryGrade} onChange={(event) => setRecoveryGrade(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                    <option value="">Select grade</option>
                    <option value="7">Grade 7</option>
                    <option value="8">Grade 8</option>
                    <option value="9">Grade 9</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="learner-recovery-new-password" className="mb-1 block text-xs font-bold text-slate-700">New password *</label>
                  <input id="learner-recovery-new-password" type="password" required minLength={4} autoComplete="new-password" value={recoveryNewPassword} onChange={(event) => setRecoveryNewPassword(event.target.value)} placeholder="At least 4 characters" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                </div>
                <div>
                  <label htmlFor="learner-recovery-confirm-password" className="mb-1 block text-xs font-bold text-slate-700">Confirm new password *</label>
                  <input id="learner-recovery-confirm-password" type="password" required minLength={4} autoComplete="new-password" value={recoveryConfirmPassword} onChange={(event) => setRecoveryConfirmPassword(event.target.value)} placeholder="Enter the same password again" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                </div>
                {recoveryMessage && <p role="status" className="rounded-xl border border-blue-100 bg-white p-3 text-xs leading-relaxed text-slate-700">{recoveryMessage}</p>}
                <button type="submit" disabled={isRecoverySubmitting} className="w-full rounded-xl bg-[#175CD3] px-4 py-3 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60">{isRecoverySubmitting ? 'Verifying and saving…' : 'Verify details and reset password'}</button>
              </form>
            )}
            {showPasswordRecovery && selectedRole !== 'learner' && (
              <form onSubmit={handleSendPasswordRecovery} className="space-y-3 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Recover your staff account</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">Enter the email registered to your staff account. We will send a secure link to set and confirm a new password.</p>
                </div>
                <div>
                  <label htmlFor="account-recovery-email" className="mb-1 block text-xs font-bold text-slate-700">Registered email *</label>
                  <input id="account-recovery-email" type="email" required autoComplete="email" value={recoveryEmail} onChange={(event) => setRecoveryEmail(event.target.value)} placeholder="you@example.com" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                </div>
                {recoveryMessage && <p role="status" className="rounded-xl border border-blue-100 bg-white p-3 text-xs leading-relaxed text-slate-700">{recoveryMessage}</p>}
                <button type="submit" disabled={isRecoverySubmitting} className="w-full rounded-xl bg-[#175CD3] px-4 py-3 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60">{isRecoverySubmitting ? 'Sending secure link…' : 'Email password reset link'}</button>
              </form>
            )}
          </div>

          {/* Self-registration links */}
          <div className="pt-3 border-t border-slate-100 text-center space-y-2">
            {portal === 'client' && selectedRole === 'learner' ? (
              <div className="text-xs text-slate-600">
                New student?{' '}
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(true)}
                  className="font-bold text-[#175CD3] hover:underline cursor-pointer"
                >
                  Create Account / Start 1-Day Free Trial
                </button>
              </div>
            ) : portal === 'client' && selectedRole === 'teacher' ? (
              <div className="text-xs text-slate-600">
                New teacher?{' '}
                <button
                  type="button"
                  onClick={() => setShowTeacherRegisterModal(true)}
                  className="font-bold text-[#175CD3] hover:underline cursor-pointer"
                >
                  Register with your email
                </button>
              </div>
            ) : null}
            {portal === 'client' && selectedRole !== 'teacher' && (
              <div className="text-xs text-slate-500">
                Are you a teacher?{' '}
                <button type="button" onClick={() => setShowTeacherRegisterModal(true)} className="font-semibold text-[#175CD3] hover:underline cursor-pointer">
                  Register as a teacher
                </button>
              </div>
            )}
          </div>
        </div>
        </div>
      </div>

      {/* Self-Registration Modal */}
      {portal === 'client' && showRegisterModal && (
        <LearnerSelfRegisterModal
          isOpen={showRegisterModal}
          onClose={() => setShowRegisterModal(false)}
          onRegisteredSuccess={(acc) => {
            setShowRegisterModal(false);
            onLoginSuccess('learner', acc);
          }}
        />
      )}

      {portal === 'client' && <TeacherSelfRegisterModal isOpen={showTeacherRegisterModal} onClose={() => setShowTeacherRegisterModal(false)} />}

      {/* Footer Notice */}
      <div className="waza-auth-footer relative z-40 max-w-7xl mx-auto text-center text-xs text-slate-400 pt-2">
        WazaSchool CBE Online School · Secure Tenant Isolation
      </div>
    </div>
  );
};
