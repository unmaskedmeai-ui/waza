import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { getSupabase, getSupabaseConfig, invokeNextApi } from '../services/supabaseService';
import { Role } from '../types/waza';
import { UserAccount } from '../services/authService';

export interface AuthContextType {
  user: User | null;
  session: Session | null;
  currentUserAccount: UserAccount | null;
  role: Role;
  isAuthenticated: boolean;
  isLoading: boolean;
  isSupabaseConfigured: boolean;
  signInWithEmail: (email: string, pass: string) => Promise<{ success: boolean; account?: UserAccount; error?: string }>;
  signUpWithEmail: (
    email: string,
    pass: string,
    profileData: Partial<UserAccount>
  ) => Promise<{ success: boolean; account?: UserAccount; error?: string }>;
  signInWithLearnerCredentials: (
    guardianPhone: string,
    firstName: string,
    pass: string
  ) => Promise<{ success: boolean; account?: UserAccount; error?: string }>;
  signInWithTeacherCredentials: (
    phone: string,
    pass: string
  ) => Promise<{ success: boolean; account?: UserAccount; error?: string }>;
  signInWithDirectAccount: (role: Role, account?: UserAccount) => void;
  signOut: () => Promise<void>;
  updatePassword: (newPass: string) => Promise<{ success: boolean; error?: string }>;
  sendPasswordRecovery: (email: string) => Promise<{ success: boolean; error?: string }>; 
  updateProfile: (updates: Partial<UserAccount>) => Promise<{ success: boolean; error?: string }>;
  switchRole: (newRole: Role) => void;
  setCurrentUserAccount: (acc: UserAccount | null) => void;
}

const SupabaseAuthContext = createContext<AuthContextType | undefined>(undefined);

export const SupabaseAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [currentUserAccount, setCurrentUserAccountState] = useState<UserAccount | null>(null);
  const [role, setRole] = useState<Role>(() => {
    return currentUserAccount?.role || 'learner';
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSupabaseConfigured, setIsSupabaseConfigured] = useState<boolean>(false);

  const setCurrentUserAccount = useCallback((acc: UserAccount | null) => {
    setCurrentUserAccountState(acc);
    setRole(acc?.role || 'learner');
  }, []);

    // Map Supabase User + Profile row to UserAccount retrieving role strictly from the profiles table (bypassing JWT claims)
  const mapSupabaseProfileToAccount = (sbUser: User, profileData?: any): UserAccount => {
    let roleVal: Role = 'learner';
    // Prefer the database profile. If its read is temporarily unavailable, use only
    // Supabase-managed app_metadata as a trusted fallback, never user-editable metadata.
    const appMetadataRole = sbUser.app_metadata?.role;
    const isTrustedStaffRole = appMetadataRole === 'teacher' || appMetadataRole === 'admin' || appMetadataRole === 'super_admin';
    const trustedRole = isTrustedStaffRole ? appMetadataRole : (profileData?.role || appMetadataRole);
    if (trustedRole && ['learner', 'teacher', 'admin', 'super_admin'].includes(trustedRole)) {
      roleVal = trustedRole as Role;
    }

    return {
      id: sbUser.id,
      role: roleVal,
      name: profileData?.full_name || sbUser.email?.split('@')[0] || 'User',
      firstName: profileData?.first_name || (profileData?.full_name || 'User').split(' ')[0],
      email: sbUser.email || profileData?.email || '',
      phone: profileData?.phone || '',
      guardianPhone: profileData?.guardian_phone || '',
      guardianName: profileData?.guardian_name || '',
      password: '••••••••', // Never expose raw hash
      mustChangePassword: profileData?.must_change_password ?? false,
      schoolName: profileData?.school_name || 'Nairobi Elite Junior Academy',
      grade: profileData?.grade || 7,
      admissionNo: profileData?.admission_no || `WZA-${sbUser.id.slice(0, 6).toUpperCase()}`,
      daysRemaining: profileData?.subscription_expires_at
        ? Math.max(0, Math.ceil((Date.parse(profileData.subscription_expires_at) - Date.now()) / 86400000))
        : Math.max(0, Number(profileData?.days_remaining ?? 0)),
      subscriptionExpiresAt: typeof profileData?.subscription_expires_at === 'string' ? profileData.subscription_expires_at : undefined,
      paymentStatus: profileData?.payment_status === 'trial'
        && typeof profileData?.subscription_expires_at === 'string'
        && Date.parse(profileData.subscription_expires_at) > Date.now()
        && profileData?.is_active !== false
          ? 'paid'
          : (['paid', 'unpaid', 'pending', 'trial'].includes(profileData?.payment_status) ? profileData.payment_status : 'unpaid'),
      isActive: profileData?.is_active !== false,
      isTrialAccount: profileData?.payment_status === 'trial'
        && typeof profileData?.subscription_expires_at === 'string'
        && Date.parse(profileData.subscription_expires_at) > Date.now(),
      createdAt: sbUser.created_at || new Date().toISOString(),
    };
  };

  const fetchOrSyncProfile = async (sbUser: User): Promise<UserAccount | null> => {
    const supabase = getSupabase();
    if (!supabase) {
      setCurrentUserAccount(null);
      return null;
    }

    try {
      let { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', sbUser.id)
        .maybeSingle();

      if (error) {
        // Never upsert guessed defaults after a profile read error. Doing so risks
        // overwriting a privileged role with the learner default during sign-in.
        console.error('Could not read the authenticated profile:', error.message);
        const trustedRole = sbUser.app_metadata?.role;
        if (trustedRole && ['teacher', 'admin', 'super_admin'].includes(trustedRole)) {
          const fallback = mapSupabaseProfileToAccount(sbUser, {
            id: sbUser.id,
            role: trustedRole,
            full_name: sbUser.user_metadata?.full_name || sbUser.email?.split('@')[0] || 'User',
            email: sbUser.email || '',
            is_active: true,
          });
          setCurrentUserAccount(fallback);
          return fallback;
        }
        setCurrentUserAccount(null);
        return null;
      }

      if (!profile) {
        // RLS can hide a profile row from a newly authenticated account. A
        // Supabase-managed app_metadata staff role is trusted and must never be
        // replaced with the learner default during sign-in.
        const trustedAppRole = sbUser.app_metadata?.role;
        if (trustedAppRole === 'teacher' || trustedAppRole === 'admin' || trustedAppRole === 'super_admin') {
          const trustedAccount = mapSupabaseProfileToAccount(sbUser, {
            id: sbUser.id,
            role: trustedAppRole,
            full_name: sbUser.user_metadata?.full_name || sbUser.email?.split('@')[0] || 'User',
            email: sbUser.email || '',
            is_active: true,
          });
          setCurrentUserAccount(trustedAccount);
          return trustedAccount;
        }

        // A missing profile without a trusted staff role is provisioned as a learner.
        const defaultProfile = {
          id: sbUser.id,
          role: 'learner',
          full_name: sbUser.user_metadata?.full_name || sbUser.email?.split('@')[0] || 'User',
          email: sbUser.email || '',
          grade: sbUser.user_metadata?.grade || 7,
          is_active: true,
        };
        const { data: upserted, error: upsertError } = await supabase
          .from('profiles')
          .upsert(defaultProfile, { onConflict: 'id' })
          .select('*')
          .maybeSingle();

        if (upsertError || !upserted) {
          console.error('Could not provision the learner profile:', upsertError?.message);
          setCurrentUserAccount(null);
          return null;
        }
        profile = upserted;
      }

      if (!profile.role) {
        setCurrentUserAccount(null);
        return null;
      }

      if (profile && profile.is_active === false) {
        console.error('Authenticated user account is inactive.');
        setCurrentUserAccount(null);
        return null;
      }

      const account = mapSupabaseProfileToAccount(sbUser, profile);
      setCurrentUserAccount(account);
      return account;
    } catch (err: unknown) {
      console.warn('Profile fetch handled gracefully:', err);
      const fallback = mapSupabaseProfileToAccount(sbUser, {
        id: sbUser.id,
        role: sbUser.email?.includes('admin') ? 'admin' : sbUser.email?.includes('teacher') ? 'teacher' : 'learner',
        full_name: sbUser.email?.split('@')[0] || 'User',
        email: sbUser.email || '',
      });
      setCurrentUserAccount(fallback);
      return fallback;
    }
  };

    // Initial Auth Lifecycle
  useEffect(() => {
    const config = getSupabaseConfig();
    setIsSupabaseConfigured(config.isConnected);

    const supabase = getSupabase();
    if (!supabase || !config.isConnected) {
      setIsLoading(false);
      return;
    }

    // 1. Check existing session
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      if (currentSession?.user) {
        fetchOrSyncProfile(currentSession.user).finally(() => setIsLoading(false));
      } else {
        setCurrentUserAccount(null);
        setIsLoading(false);
      }
    });

    // 2. Listen to real-time auth state updates
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user) {
        // Avoid calling Supabase queries while its auth-state lock is held.
        window.setTimeout(() => { void fetchOrSyncProfile(newSession.user!); }, 0);
      } else {
        setCurrentUserAccount(null);
      }
      setIsLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [setCurrentUserAccount]);

  // Presence is a heartbeat, not a login-history event. A session is considered online
  // only while it has refreshed its last_seen timestamp within the server-side freshness window.
  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId || !isSupabaseConfigured) return;
    const supabase = getSupabase();
    if (!supabase) return;

    const storageKey = 'waza_live_session_id_v1';
    let sessionId = '';
    try {
      sessionId = window.sessionStorage.getItem(storageKey) || '';
      if (!sessionId) {
        sessionId = window.crypto?.randomUUID?.() || `sess_${Date.now()}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`;
        window.sessionStorage.setItem(storageKey, sessionId);
      }
    } catch {
      sessionId = `sess_${userId}_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    }

    let stopped = false;
    const heartbeat = async () => {
      if (stopped) return;
      const { error } = await supabase.from('live_sessions').upsert({
        user_id: userId,
        session_id: sessionId,
        current_activity: 'workspace',
        last_seen: new Date().toISOString(),
      }, { onConflict: 'user_id,session_id' });
      if (error) console.warn('Live-session heartbeat failed:', error.message);
    };
    void heartbeat();
    const heartbeatTimer = window.setInterval(() => { void heartbeat(); }, 20000);

    return () => {
      stopped = true;
      window.clearInterval(heartbeatTimer);
      // Best effort cleanup. The server-side 60-second freshness window is the fallback
      // when the browser closes or a device loses connectivity without a sign-out event.
      void supabase.from('live_sessions').delete().eq('user_id', userId).eq('session_id', sessionId);
    };
  }, [session?.user?.id, isSupabaseConfigured]);

  // Email/password authentication must be validated by Supabase Auth.
  const signInWithEmail = async (email: string, pass: string): Promise<{ success: boolean; account?: UserAccount; error?: string }> => {
    setIsLoading(true);
    const supabase = getSupabase();
    if (!supabase || !isSupabaseConfigured) {
      setIsLoading(false);
      setCurrentUserAccount(null);
      return { success: false, error: 'Authentication service is not configured. Please contact an Admin or Super Admin.' };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: pass,
      });
      if (error || !data.user) {
        setIsLoading(false);
        return { success: false, error: error?.message || 'Invalid email or password.' };
      }

      const account = await fetchOrSyncProfile(data.user);
      if (account) {
        void invokeNextApi('record-auth-event', { event: 'login_success' })
          .then(({ error: logError }) => { if (logError) console.warn('Login telemetry could not be recorded:', logError.message); })
          .catch((logError: unknown) => console.warn('Login telemetry request failed:', logError));
      }
      setIsLoading(false);
      if (!account) {
        await supabase.auth.signOut();
        return { success: false, error: 'Your account profile is not provisioned. Contact an Admin or Super Admin.' };
      }
      return { success: true, account };
    } catch (err: unknown) {
      setIsLoading(false);
      const message = err instanceof Error ? err.message : 'Authentication failed.';
      return { success: false, error: message };
    }
  };

    // Public sign-up can create learner accounts only. Privileged roles are assigned
  // by an authorized server-side administrator, never by user-supplied metadata.
  const signUpWithEmail = async (
    email: string,
    pass: string,
    profileData: Partial<UserAccount>
  ): Promise<{ success: boolean; account?: UserAccount; error?: string }> => {
    setIsLoading(true);
    const supabase = getSupabase();
    if (!supabase || !isSupabaseConfigured) {
      setIsLoading(false);
      return { success: false, error: 'Authentication service is not configured.' };
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: pass,
        options: {
          data: {
            full_name: profileData.name || '',
            first_name: profileData.firstName || '',
            grade: profileData.grade || 7,
            guardian_phone: profileData.guardianPhone || '',
            guardian_name: profileData.guardianName || '',
          },
        },
      });

      if (error || !data.user) {
        setIsLoading(false);
        return { success: false, error: error?.message || 'Sign up failed.' };
      }

      if (data.session) {
        const account = await fetchOrSyncProfile(data.user);
        if (!account) {
          await supabase.auth.signOut();
          setIsLoading(false);
          return { success: false, error: 'Your account profile could not be provisioned.' };
        }
        setIsLoading(false);
        return { success: true, account };
      }
      setIsLoading(false);
      return { success: true };
    } catch (err: unknown) {
      setIsLoading(false);
      return { success: false, error: err instanceof Error ? err.message : 'Sign up failed.' };
    }
  };

    // Learner login maps the existing phone + first-name convention to the Auth email.
  // Credentials are always checked by Supabase; browser-local account lists are not authentication.
  const signInWithLearnerCredentials = async (
    guardianPhone: string,
    firstName: string,
    pass: string
  ): Promise<{ success: boolean; account?: UserAccount; error?: string }> => {
    let phoneDigits = guardianPhone.replace(/\D/g, '');
    if (phoneDigits.startsWith('0')) phoneDigits = '254' + phoneDigits.slice(1);
    else if (phoneDigits.startsWith('7') || phoneDigits.startsWith('1')) phoneDigits = '254' + phoneDigits;
    const normalizedName = firstName.trim().toLowerCase().normalize('NFKD').replace(/[^a-z0-9.-]/g, '');
    if (!/^254[17]\d{8}$/.test(phoneDigits) || !normalizedName || !pass) {
      return { success: false, error: 'Enter a valid Kenyan parent/guardian phone, learner first name, and password.' };
    }
    const emailCandidate = `${normalizedName}.${phoneDigits}@wazaschool.ac.ke`;
    const result = await signInWithEmail(emailCandidate, pass);
    if (!result.success) return { success: false, error: result.error };
    const supabase = getSupabase();
    const { data } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
    const account = data.user ? await fetchOrSyncProfile(data.user) : null;
    if (!account || account.role !== 'learner') {
      await supabase?.auth.signOut();
      setCurrentUserAccount(null);
      return { success: false, error: 'No learner account matches those credentials.' };
    }
    return { success: true, account };
  };

  // Staff accounts are invited to a real email address and must sign in with that email.
  const signInWithTeacherCredentials = async (
    identifier: string,
    pass: string
  ): Promise<{ success: boolean; account?: UserAccount; error?: string }> => {
    const email = identifier.trim().toLowerCase();
    if (!email.includes('@')) {
      return { success: false, error: 'Staff sign-in uses the registered email address. Phone-based staff sign-in is not enabled.' };
    }
    const result = await signInWithEmail(email, pass);
    if (!result.success) return { success: false, error: result.error };
    const account = result.account;
    if (!account || (account.role !== 'teacher' && account.role !== 'admin' && account.role !== 'super_admin')) {
      const supabase = getSupabase();
      await supabase?.auth.signOut();
      setCurrentUserAccount(null);
      return { success: false, error: 'This account is not authorized for the staff workspace.' };
    }
    return { success: true, account };
  };

  // Direct role-based login was a client-side authentication bypass. It is intentionally disabled.
  const signInWithDirectAccount = (_targetRole: Role, _account?: UserAccount) => {
    setCurrentUserAccount(null);
  };

    // Sign Out
  const signOut = async () => {
    const supabase = getSupabase();
    if (supabase && isSupabaseConfigured) {
      try {
        const userId = session?.user?.id;
        let sessionId = '';
        try { sessionId = window.sessionStorage.getItem('waza_live_session_id_v1') || ''; } catch {}
        if (userId && sessionId) {
          const { error: presenceError } = await supabase.from('live_sessions').delete().eq('user_id', userId).eq('session_id', sessionId);
          if (presenceError) console.warn('Could not immediately remove live-session presence:', presenceError.message);
        }
        try { window.sessionStorage.removeItem('waza_live_session_id_v1'); } catch {}
        await supabase.auth.signOut();
      } catch (err) {
        console.warn('Supabase sign out error:', err);
      }
    }
    setSession(null);
    setUser(null);
    setCurrentUserAccount(null);
  };

    // Password changes require a real Supabase Auth session.
  const sendPasswordRecovery = async (email: string): Promise<{ success: boolean; error?: string }> => {
    const supabase = getSupabase();
    if (!supabase || !isSupabaseConfigured) {
      return { success: false, error: 'Password recovery is not configured. Please contact an Admin.' };
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { success: false, error: 'Enter a valid email address.' };
    }
    const redirectTo = typeof window !== 'undefined'
      ? new URL('/set-password', window.location.origin).toString()
      : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo });
    if (error) {
      console.error('Teacher password recovery request failed:', error.message);
      return { success: false, error: 'We could not send the password-reset email. Check your email settings or try again later.' };
    }
    return { success: true };
  };

  const updatePassword = async (newPass: string): Promise<{ success: boolean; error?: string }> => {
    const supabase = getSupabase();
    if (!supabase || !isSupabaseConfigured || !session || !user) {
      return { success: false, error: 'You must be signed in to change your password.' };
    }
    if (newPass.length < 4) {
      return { success: false, error: 'Use a password with at least 4 characters.' };
    }
    const { error } = await supabase.auth.updateUser({ password: newPass });
    if (error) return { success: false, error: error.message };
    if (currentUserAccount) {
      setCurrentUserAccount({ ...currentUserAccount, password: '', mustChangePassword: false });
    }
    return { success: true };
  };

    // Profile edits persist only after Supabase confirms the database update.
  const updateProfile = async (updates: Partial<UserAccount>): Promise<{ success: boolean; error?: string }> => {
    if (!currentUserAccount || !user || !session) return { success: false, error: 'Not authenticated' };
    const supabase = getSupabase();
    if (!supabase || !isSupabaseConfigured) return { success: false, error: 'Authentication service is not configured.' };

    const changes: Record<string, string | number | null> = {};
    if (updates.name !== undefined) changes.full_name = updates.name.trim();
    if (updates.firstName !== undefined) changes.first_name = updates.firstName.trim();
    if (updates.guardianPhone !== undefined) changes.guardian_phone = updates.guardianPhone.trim() || null;
    if (updates.guardianName !== undefined) changes.guardian_name = updates.guardianName.trim() || null;
    if (updates.phone !== undefined) changes.phone = updates.phone.trim() || null;
    if (updates.schoolName !== undefined) changes.school_name = updates.schoolName.trim() || null;
    if (updates.admissionNo !== undefined) changes.admission_no = updates.admissionNo.trim() || null;
    if (Object.keys(changes).length === 0) return { success: true };

    const { data, error } = await supabase
      .from('profiles')
      .update(changes)
      .eq('id', user.id)
      .select('*')
      .single();
    if (error || !data) return { success: false, error: error?.message || 'Profile update was not saved.' };

    setCurrentUserAccount(mapSupabaseProfileToAccount(user, data));
    return { success: true };
  };

    // Roles are granted by trusted profile data; clients cannot switch their own role.
  const switchRole = (_newRole: Role) => {
    // Intentionally no-op: role changes require an authorized server-side operation.
  };

    const value: AuthContextType = {
    user,
    session,
    currentUserAccount,
    role,
    isAuthenticated: Boolean(session && user && currentUserAccount),
    isLoading,
    isSupabaseConfigured,
    signInWithEmail,
    signUpWithEmail,
    signInWithLearnerCredentials,
    signInWithTeacherCredentials,
    signInWithDirectAccount,
    signOut,
    updatePassword,
    sendPasswordRecovery,
    updateProfile,
    switchRole,
    setCurrentUserAccount,
  };

  return <SupabaseAuthContext.Provider value={value}>{children}</SupabaseAuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(SupabaseAuthContext);
  if (!context) {
    throw new Error('useAuth must be used within a SupabaseAuthProvider');
  }
  return context;
};

export const useSupabaseAuth = useAuth;
