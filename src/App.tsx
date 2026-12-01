'use client';

import { MASTERY_THRESHOLDS, hasMastery } from './config/mastery';

import React, { useState, useEffect, useMemo } from 'react';

// Load the celebration effect only when it is needed, keeping it out of the initial app bundle.
const celebrate = (options: import('canvas-confetti').Options) => {
  void import('canvas-confetti').then(({ default: confetti }) => confetti(options));
};

import { CheckCircle2 } from 'lucide-react';
import {
  Role,
  Grade,
  SubjectId,
  Unit,
  Lesson,
  Question,
  LearnerMasteryRecord,
  Intervention,
  PlatformPlan,
  School,
  SchoolClass,
  AuditLog,
  HandwrittenSubmission,
  JuniorEliteStats,
  AssessmentResult,
  EnrolledLearner,
  SubscriptionAuditLog,
} from './types/waza';
import { DarajaCallbackPayload } from './services/mpesaService';
import { curriculumService, saveLessonEditsToCurriculumSource, saveQuestionEditsToCurriculumSource, republishApprovedCurriculumUnit } from './services/curriculumService';


import { SUBJECTS, INITIAL_PLANS } from './data/platformConfig';
import { INITIAL_BADGES } from './data/badgeData';
import {
  evaluateConceptMasteryBadge,
  evaluateStreakBadge,
  evaluateMistakeCrusherBadge,
  evaluateImprovementBadge,
} from './services/badgeService';

const Header = React.lazy(() => import('./components/common/Header').then((module) => ({ default: module.Header })));
const Sidebar = React.lazy(() => import('./components/common/Sidebar').then((module) => ({ default: module.Sidebar })));
const LearnerMobileBottomNav = React.lazy(() => import('./components/common/LearnerMobileBottomNav').then((module) => ({ default: module.LearnerMobileBottomNav })));
const GoogleMeetClassroom = React.lazy(() => import('./components/common/GoogleMeetClassroom').then((module) => ({ default: module.GoogleMeetClassroom })));
const OnlineClassInviteNotification = React.lazy(() => import('./components/common/OnlineClassInviteNotification').then((module) => ({ default: module.OnlineClassInviteNotification })));
const BadgeCelebrationModal = React.lazy(() => import('./components/common/BadgeCelebrationModal').then((module) => ({ default: module.BadgeCelebrationModal })));
const ForcePasswordChangeModal = React.lazy(() => import('./components/common/ForcePasswordChangeModal').then((module) => ({ default: module.ForcePasswordChangeModal })));
import { UserAccount } from './services/authService';

import { SupabaseAuthProvider, useAuth } from './context/SupabaseAuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import { Badge } from './types/waza';
import { ArrowRight } from 'lucide-react';
import {
  fetchSchoolsFromSupabase,
  upsertSchoolToSupabase,
  fetchLearnersFromSupabase,
  upsertLearnerToSupabase,
  updateLearnerProfileInSupabase,
  fetchCurriculumUnitsFromSupabase,
  fetchSubmissionsFromSupabase,
  saveSubmissionToSupabase,
  updateSubmissionReviewInSupabase,
  fetchSubscriptionLogsFromSupabase,
  recordSubscriptionLogToSupabase,
  fetchAuditLogsFromSupabase,
  recordAuditLogToSupabase,
  fetchMasteryFromSupabase,
  upsertMasteryToSupabase,
  subscribeToSupabaseTable,
  ingestMathematicsCurriculumToSupabase,
} from './services/supabaseDataService';


// Learner Views
const LearnerOverview = React.lazy(() => import('./components/learner/LearnerOverview').then((module) => ({ default: module.LearnerOverview })));
const LearnerBilling = React.lazy(() => import('./components/learner/LearnerBilling').then((module) => ({ default: module.LearnerBilling })));
const LearnerLearn = React.lazy(() => import('./components/learner/LearnerLearn').then((module) => ({ default: module.LearnerLearn })));
const CurriculumWorkspace = React.lazy(() => import('./curriculum/CurriculumWorkspace').then((module) => ({ default: module.CurriculumWorkspace })));
const LearnerPractice = React.lazy(() => import('./components/learner/LearnerPractice').then((module) => ({ default: module.LearnerPractice })));
const LearnerAssessments = React.lazy(() => import('./components/learner/LearnerAssessments').then((module) => ({ default: module.LearnerAssessments })));
const AssignedAssessmentsPanel = React.lazy(() => import('./components/learner/AssignedAssessmentsPanel').then((module) => ({ default: module.AssignedAssessmentsPanel })));
const LearnerProgress = React.lazy(() => import('./components/learner/LearnerProgress').then((module) => ({ default: module.LearnerProgress })));
const LearnerJeaf = React.lazy(() => import('./components/learner/LearnerJeaf').then((module) => ({ default: module.LearnerJeaf })));
const LearnerResults = React.lazy(() => import('./components/learner/LearnerResults').then((module) => ({ default: module.LearnerResults })));
const LearnerAskAI = React.lazy(() => import('./components/learner/LearnerAskAI').then((module) => ({ default: module.LearnerAskAI })));
// Teacher Views
const TeacherOverview = React.lazy(() => import('./components/teacher/TeacherOverview').then((module) => ({ default: module.TeacherOverview })));
const TeacherLearners = React.lazy(() => import('./components/teacher/TeacherLearners').then((module) => ({ default: module.TeacherLearners })));
const TeacherAssessments = React.lazy(() => import('./components/teacher/TeacherAssessments').then((module) => ({ default: module.TeacherAssessments })));
const TeacherQuestionBank = React.lazy(() => import('./components/teacher/TeacherQuestionBank').then((module) => ({ default: module.TeacherQuestionBank })));
const TeacherMathLessons = React.lazy(() => import('./components/teacher/TeacherMathLessons').then((module) => ({ default: module.TeacherMathLessons })));
const TeacherInterventions = React.lazy(() => import('./components/teacher/TeacherInterventions').then((module) => ({ default: module.TeacherInterventions })));
const TeacherAnalytics = React.lazy(() => import('./components/teacher/TeacherAnalytics').then((module) => ({ default: module.TeacherAnalytics })));
// Admin & Super Admin Views
const AdminViews = React.lazy(() => import('./components/school_admin/AdminViews').then((module) => ({ default: module.AdminViews })));
const SuperAdminViews = React.lazy(() => import('./components/super_admin/SuperAdminViews').then((module) => ({ default: module.SuperAdminViews })));
const TeacherAdminWazaAI = React.lazy(() => import('./components/common/TeacherAdminWazaAI').then((module) => ({ default: module.TeacherAdminWazaAI })));
// Public Landing & Auth Views
import { HomePage } from './components/home/HomePage';
import { LoginPage } from './components/auth/LoginPage';

export const DEFAULT_SCHOOL: School = {
  id: 'sch-default',
  name: 'No school selected',
  code: '',
  county: '',
  planId: '',
  planName: 'Not configured',
  billingStatus: 'active',
  learnerCount: 0,
  teacherCount: 0,
  averageMastery: 0,
  joinedDate: '',
};

function formatSubscriptionCountdown(expiry: string | undefined, now = Date.now()): string {
  if (!expiry) return 'No expiry recorded';
  const expiryMs = Date.parse(expiry);
  if (!Number.isFinite(expiryMs)) return 'No expiry recorded';
  const remainingMs = expiryMs - now;
  if (remainingMs <= 0) return 'Expired';

  const totalSeconds = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  const clock = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return days > 0 ? `${days}d ${clock}` : clock;
}

function AppContent() {
  const {
    currentUserAccount,
    setCurrentUserAccount,
    role,
    switchRole,
    signOut,
    updateProfile,
    updatePassword,
    isAuthenticated,
  } = useAuth();
  const { notifyAssessmentPublished, notifySubmissionReviewed, notifyNewLearnerEnrolled, showToast } = useToast();

  // Navigation View Mode: 'home' | 'login' | 'workspace' (home is first view on reload)
  const [viewMode, setViewMode] = useState<'home' | 'login' | 'workspace'>(() => {
    if (typeof window === 'undefined') return 'home';
    const params = new URLSearchParams(window.location.search);
    return (window.location.pathname.replace(/\/+$/, '') === '/staff/login' || window.location.pathname.replace(/\/+$/, '') === '/login') || params.get('teacherSetup') === '1' || params.get('teacherReset') === '1' || params.get('registerTeacher') === '1' || params.get('login') === '1' ? 'login' : 'home';
  });

  // Authentication and recovery screens need document scrolling because global app styles lock the body.
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    if (viewMode === 'login') {
      html.classList.add('auth-page-scroll');
      body.classList.add('auth-page-scroll');
    } else {
      html.classList.remove('auth-page-scroll');
      body.classList.remove('auth-page-scroll');
    }
    return () => {
      html.classList.remove('auth-page-scroll');
      body.classList.remove('auth-page-scroll');
    };
  }, [viewMode]);

  // Global Session State. Learners must always use the grade saved on their own profile.
  const [currentGrade, setCurrentGrade] = useState<Grade>(7);
  const [currentSubject, setCurrentSubject] = useState<SubjectId>('mathematics');

  useEffect(() => {
    if (role !== 'learner' || !currentUserAccount) return;
    const savedGrade = Number(currentUserAccount.grade);
    if (savedGrade === 7 || savedGrade === 8 || savedGrade === 9) {
      setCurrentGrade(savedGrade as Grade);
      // Do not carry a selected Grade 7 concept into another grade's workspace.
      setActiveConceptId('');
    }
  }, [role, currentUserAccount?.id, currentUserAccount?.grade]);
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [activeSchool, setActiveSchool] = useState<School>(DEFAULT_SCHOOL);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [showForcePasswordChangeModal, setShowForcePasswordChangeModal] = useState<boolean>(false);

  // Core Data Stores
  const [units, setUnits] = useState<Unit[]>([]);
  const [lessons, setLessons] = useState<Record<string, Lesson>>({});
  const [questions, setQuestions] = useState<Question[]>([]);
  const [masteryList, setMasteryList] = useState<LearnerMasteryRecord[]>([]);
  const [submissions, setSubmissions] = useState<HandwrittenSubmission[]>([]);
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [plans, setPlans] = useState<PlatformPlan[]>(INITIAL_PLANS);
  const [schools, setSchools] = useState<School[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [jeafStats, setJeafStats] = useState<JuniorEliteStats>({
    daysAttended: 0,
    targetDays: 0,
    currentStreak: 0,
    restDayChoice: '',
    qualifyingRank: 0,
    isQualified: false,
  });
  const [points, setPoints] = useState<number>(0);
  const [badges, setBadges] = useState<Badge[]>(INITIAL_BADGES.map((badge) => ({
    ...badge,
    unlocked: false,
    unlockedAt: undefined,
    currentProgress: 0,
    encouragementVoiceText: '',
  })));
  const [celebrationBadge, setCelebrationBadge] = useState<Badge | null>(null);
  const [showCelebrationModal, setShowCelebrationModal] = useState<boolean>(false);

  // Mandatory check: if current user has default password, enforce password change
  useEffect(() => {
    if (currentUserAccount && viewMode === 'workspace') {
      const isDefault = currentUserAccount.mustChangePassword;
      if (isDefault) {
        setShowForcePasswordChangeModal(true);
      }
    }
  }, [currentUserAccount, viewMode]);

  // Learner Subscription Billing State
  const [learnerSubscription, setLearnerSubscription] = useState({
    status: 'unpaid' as 'paid' | 'unpaid' | 'overdue',
    daysRemaining: 0,
    countdownLabel: 'No expiry recorded',
    guardianPhone: '',
    planName: '',
    expiresAt: '',
  });

  // Multi-School Enrolled Learners (Starts completely clean for brand new system)
  const [enrolledLearners, setEnrolledLearners] = useState<EnrolledLearner[]>([]);

  const [subscriptionLogs, setSubscriptionLogs] = useState<SubscriptionAuditLog[]>([]);

  const activeLearner = enrolledLearners.find((learner) => learner.id === currentUserAccount?.id) || enrolledLearners[0];

  // Keep the learner's own access status synchronized with the live Supabase profile.
  // Never use the first roster row as the subscription state for every learner.
  useEffect(() => {
    if (role !== 'learner' || !currentUserAccount?.id) return;
    const ownProfile = enrolledLearners.find((learner) => learner.id === currentUserAccount.id);
    if (!ownProfile) return;
    const expiryMs = ownProfile.subscriptionExpiresAt ? Date.parse(ownProfile.subscriptionExpiresAt) : Number.NaN;
    const remainingMs = Number.isFinite(expiryMs) ? Math.max(0, expiryMs - Date.now()) : 0;
    const hasValidAccess = Number.isFinite(expiryMs)
      && remainingMs > 0
      && ownProfile.paymentStatus === 'paid'
      && ownProfile.status !== 'inactive';
    setLearnerSubscription((previous) => ({
      ...previous,
      status: hasValidAccess ? 'paid' : 'overdue',
      daysRemaining: Math.max(0, Math.ceil(remainingMs / 86400000)),
      countdownLabel: formatSubscriptionCountdown(ownProfile.subscriptionExpiresAt),
      expiresAt: ownProfile.subscriptionExpiresAt || '',
      guardianPhone: ownProfile.guardianPhone || currentUserAccount.guardianPhone || previous.guardianPhone,
      planName: ownProfile.feePlan || previous.planName,
    }));
  }, [role, currentUserAccount?.id, currentUserAccount?.guardianPhone, enrolledLearners]);

  const assignedSubjectsForLearner: SubjectId[] = useMemo(() => {
    // An explicit Admin/Super Admin assignment overrides the subscription plan,
    // allowing a learner to be assigned one or more individual learning areas.
    const savedSubjects = activeLearner?.assignedSubjects;
    if (savedSubjects && savedSubjects.length > 0) return savedSubjects;

    const plan = learnerSubscription.planName.toLowerCase();
    if (plan.includes('full cbe') || plan.includes('all')) {
      return ['mathematics', 'pre_technical', 'integrated_science'];
    }
    if (plan.includes('math')) {
      return ['mathematics'];
    }

    // Legacy profiles without an explicit assignment retain their existing
    // subscription-based access defaults.
    const hasActiveExpiry = Boolean(
      learnerSubscription.expiresAt &&
      Number.isFinite(Date.parse(learnerSubscription.expiresAt)) &&
      Date.parse(learnerSubscription.expiresAt) > Date.now()
    );
    if (role === 'learner' && hasActiveExpiry) return ['mathematics', 'integrated_science', 'pre_technical'];
    return [];
  }, [role, currentGrade, learnerSubscription.planName, learnerSubscription.expiresAt, activeLearner?.assignedSubjects]);

  useEffect(() => {
    if (role === 'learner' && !assignedSubjectsForLearner.includes(currentSubject)) {
      setCurrentSubject(assignedSubjectsForLearner[0] || 'mathematics');
    }
  }, [role, currentSubject, assignedSubjectsForLearner]);

  // Expiry is the subscription source of truth; update the access gate while the learner remains signed in.
  useEffect(() => {
    if (role !== 'learner' || !currentUserAccount?.id) return;
    const refreshRemaining = () => {
      const ownProfile = enrolledLearners.find((learner) => learner.id === currentUserAccount.id);
      if (!ownProfile) return;
      const expiryMs = ownProfile.subscriptionExpiresAt ? Date.parse(ownProfile.subscriptionExpiresAt) : Number.NaN;
      const remainingMs = Number.isFinite(expiryMs) ? Math.max(0, expiryMs - Date.now()) : 0;
      const hasValidAccess = Number.isFinite(expiryMs)
        && remainingMs > 0
        && ownProfile.paymentStatus === 'paid'
        && ownProfile.status !== 'inactive';
      setLearnerSubscription((previous) => ({
        ...previous,
        daysRemaining: Math.max(0, Math.ceil(remainingMs / 86400000)),
        countdownLabel: formatSubscriptionCountdown(ownProfile.subscriptionExpiresAt),
        expiresAt: ownProfile.subscriptionExpiresAt || '',
        status: hasValidAccess ? 'paid' : 'overdue',
      }));
    };
    refreshRemaining();
    const timer = window.setInterval(refreshRemaining, 1_000);
    return () => window.clearInterval(timer);
  }, [role, currentUserAccount?.id, enrolledLearners]);

  // HYDRATE FROM SUPABASE POSTGRESQL (NEXT.JS 15 + SUPABASE ARCHITECTURE)
  useEffect(() => {
    if (!isAuthenticated) return;
    let isMounted = true;

    async function loadSupabaseData() {
      try {
        const [
          remoteSchools,
          remoteLearners,
          remoteUnits,
          remoteSubmissions,
          remoteSubLogs,
          remoteAuditLogs,
          remoteMastery,
        ] = await Promise.all([
          fetchSchoolsFromSupabase(),
          fetchLearnersFromSupabase().catch((error) => { console.error('Learner roster refresh failed; retaining existing data:', error); return null; }),
          curriculumService.loadApprovedCurriculum().catch((error) => {
            // Never replace an already loaded curriculum with an empty fallback.
            // CurriculumService first attempts its last-known-good local cache.
            console.error('Published curriculum hydration failed; keeping current learner curriculum:', error);
            return null;
          }),
          fetchSubmissionsFromSupabase(),
          fetchSubscriptionLogsFromSupabase(),
          fetchAuditLogsFromSupabase(),
          fetchMasteryFromSupabase(role === 'learner' ? currentUserAccount?.id : undefined).catch((error) => { console.error('Progress hydration failed; preserving current learner progression:', error); return null; }),
        ]);

        if (!isMounted) return;

        if (remoteSchools && remoteSchools.length > 0) {
          setSchools(remoteSchools);
          setActiveSchool(remoteSchools[0]);
        }
        if (Array.isArray(remoteLearners)) {
          // Load the canonical profile list only. The learner-specific effect below
          // derives subscription state from the signed-in learner's own saved expiry;
          // never initialize access from the first row in the roster.
          setEnrolledLearners(remoteLearners);
        }
        if (remoteUnits && remoteUnits.units.length > 0 && Object.keys(remoteUnits.lessons).length > 0) {
          setUnits(remoteUnits.units);
          setLessons(remoteUnits.lessons);
          setQuestions(remoteUnits.questions);
          if (!activeConceptId && remoteUnits.units[0]?.concepts[0]?.id) {
            setActiveConceptId(remoteUnits.units[0].concepts[0].id);
          }
        }
        if (remoteSubmissions && remoteSubmissions.length > 0) {
          setSubmissions(remoteSubmissions);
        }
        if (remoteSubLogs && remoteSubLogs.length > 0) {
          setSubscriptionLogs(remoteSubLogs);
        }
        if (remoteAuditLogs && remoteAuditLogs.length > 0) {
          setAuditLogs(remoteAuditLogs);
        }
        if (Array.isArray(remoteMastery)) {
          // An empty array is a valid database result; null means the read failed.
          // Only the latter must preserve the existing in-memory progression.
          setMasteryList(remoteMastery);
        }
      } catch (err) {
        console.warn('Initial Supabase data load:', err);
      }
    }

    loadSupabaseData();

    // Live multi-client Realtime Synchronization
    const subProfiles = subscribeToSupabaseTable('profiles', async () => {
      try {
        const freshLearners = await fetchLearnersFromSupabase();
        if (Array.isArray(freshLearners) && isMounted) setEnrolledLearners(freshLearners);
      } catch (error) {
        // A transient API/RLS/network failure must never clear the last good roster.
        console.error('Realtime learner refresh failed; keeping the last successful roster:', error);
      }
    });

    const subSubs = subscribeToSupabaseTable('subscription_audit_logs', async () => {
      const freshLogs = await fetchSubscriptionLogsFromSupabase();
      if (freshLogs && freshLogs.length > 0 && isMounted) {
        setSubscriptionLogs(freshLogs);
      }
    });

    const subSubmissions = subscribeToSupabaseTable('assessment_submissions', async () => {
      const freshSubmissions = await fetchSubmissionsFromSupabase();
      if (freshSubmissions && freshSubmissions.length > 0 && isMounted) {
        setSubmissions(freshSubmissions);
      }
    });

    const refreshProgress = async () => {
      try {
        const freshMastery = await fetchMasteryFromSupabase(role === 'learner' ? currentUserAccount?.id : undefined);
        if (isMounted && Array.isArray(freshMastery)) setMasteryList(freshMastery);
      } catch (error) {
        console.error('Progress refresh failed; preserving last successfully loaded learner progression:', error);
      }
    };
    const subProgress = subscribeToSupabaseTable('subtopic_progress', refreshProgress);
    const subMastery = subscribeToSupabaseTable('learner_mastery', refreshProgress);
    const subSubtopicAttempts = subscribeToSupabaseTable('subtopic_assessment_attempts', refreshProgress);
    const subLevelAttempts = subscribeToSupabaseTable('level_attempts', refreshProgress);

    const subSchools = subscribeToSupabaseTable('schools', async () => {
      const freshSchools = await fetchSchoolsFromSupabase();
      if (freshSchools && freshSchools.length > 0 && isMounted) {
        setSchools(freshSchools);
      }
    });

    return () => {
      isMounted = false;
      subProfiles.unsubscribe();
      subSubs.unsubscribe();
      subSubmissions.unsubscribe();
      subProgress.unsubscribe();
      subMastery.unsubscribe();
      subSubtopicAttempts.unsubscribe();
      subLevelAttempts.unsubscribe();
      subSchools.unsubscribe();
    };
  }, [isAuthenticated, currentUserAccount?.id]);

  const handleEnrollStudent = (newLearner: EnrolledLearner) => {
    // Optimistic UI state update
    setEnrolledLearners((prev) => [newLearner, ...prev]);
    // Persist live to Supabase PostgreSQL profiles table
    upsertLearnerToSupabase(newLearner);
    notifyNewLearnerEnrolled(newLearner.name, String(newLearner.grade));
  };

  const handleUpdateLearnerProfile = async (updated: EnrolledLearner): Promise<boolean> => {
    if (!updated.id || !updated.name?.trim()) {
      showToast('Learner profile update failed: a valid learner ID and name are required.');
      return false;
    }
    // The roster is an asynchronously refreshed UI cache, not the authority for whether a
    // learner exists. Persist by ID first so a valid learner can still be edited when the
    // roster is stale, filtered, or has not finished loading.
    const existing = enrolledLearners.find((learner) => learner.id === updated.id);
    try {
      await updateLearnerProfileInSupabase(updated);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected save error.';
      showToast('Learner profile update failed: ' + message);
      return false;
    }
    const hasAccessDays = (updated.daysRemaining ?? 0) > 0;
    const { subscriptionExtensionOnly: _subscriptionExtensionOnly, ...profileUpdated } = updated;
    const normalized = {
      ...profileUpdated,
      paymentStatus: hasAccessDays ? 'paid' as const : 'unpaid' as const,
      // A learner whose subscription has expired may be marked inactive. Saving
      // positive days must update the local roster to match the server-side unlock.
      status: hasAccessDays ? 'nominal' as const : updated.status,
    };
    setEnrolledLearners((previous) => {
      const found = previous.some((learner) => learner.id === normalized.id);
      return found
        ? previous.map((learner) => learner.id === normalized.id ? { ...learner, ...normalized } : learner)
        : [normalized, ...previous];
    });
    if (currentUserAccount?.id === updated.id) {
      setLearnerSubscription((previous) => ({
        ...previous,
        daysRemaining: normalized.daysRemaining ?? 0,
        status: (normalized.daysRemaining ?? 0) > 0 ? 'paid' : 'overdue',
        guardianPhone: normalized.guardianPhone || '',
        planName: normalized.feePlan || previous.planName,
      }));
    }
    const previousDays = existing?.daysRemaining ?? normalized.daysRemaining ?? 0;
    const nextDays = normalized.daysRemaining ?? 0;
    if (previousDays !== nextDays) {
      const log: SubscriptionAuditLog = {
        id: `sub-log-${Date.now()}`,
        learnerId: normalized.id,
        learnerName: normalized.name,
        admissionNo: normalized.admissionNo,
        schoolName: normalized.schoolName || 'Not recorded',
        adminName: currentUserAccount?.name || 'Administrator',
        adminRole: role,
        previousDays,
        newDays: nextDays,
        deltaDays: nextDays - previousDays,
        feePlan: normalized.feePlan || 'Not recorded',
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
        reason: `Profile edit access adjustment (${nextDays - previousDays > 0 ? '+' : ''}${nextDays - previousDays} days)`,
      };
      setSubscriptionLogs((previous) => [log, ...previous]);
      void recordSubscriptionLogToSupabase(log);
    }
    showToast('Learner profile saved successfully.');
    return true;
  };

  const handleUpdateLearnerSubscription = (updated: {
    daysRemaining: number;
    guardianPhone: string;
    planName: string;
    status: 'paid' | 'unpaid' | 'overdue';
  }) => {
    setLearnerSubscription((prev) => ({ ...prev, ...updated }));
    setEnrolledLearners((prev) =>
      prev.map((l) =>
        l.id === currentUserAccount?.id
          ? {
              ...l,
              daysRemaining: updated.daysRemaining,
              paymentStatus: updated.status === 'paid' ? 'paid' : 'unpaid',
              feePlan: updated.planName,
            }
          : l
      )
    );
  };

  const handleToggleLearnerStatus = (learnerId: string, targetStatus?: 'active' | 'deactivated') => {

    setEnrolledLearners((prev) =>
      prev.map((l) => {
        if (l.id === learnerId) {
          const isCurrentlyInactive = targetStatus
            ? targetStatus === 'deactivated'
            : l.status === 'inactive' || l.isDeactivated;
          return {
            ...l,
            status: isCurrentlyInactive ? 'inactive' : 'nominal',
            isDeactivated: isCurrentlyInactive,
          };
        }
        return l;
      })
    );
  };

  // Daraja M-Pesa Callback Notification State
  const [darajaToast, setDarajaToast] = useState<{
    visible: boolean;
    title: string;
    message: string;
    receipt?: string;
  }>({
    visible: false,
    title: '',
    message: '',
  });

  // Event listener simulating/handling Daraja API Callbacks (STK Push & C2B)
  useEffect(() => {
    let lastProcessedTimestamp = '';

    const handleCallbackEvent = (payload: any) => {
      if (!payload) return;
      const isSuccess =
        payload.ResultCode === 0 ||
        payload.ResultCode === undefined ||
        payload.status === 'paid' ||
        payload.status === 'COMPLETED';

      const amount = Number(payload.Amount || 600);
      const daysToAdd = amount >= 1500 ? 30 : 7;
      const phone = payload.Msisdn || '+254708374149';
      const transId = payload.TransID || `QDE${Math.floor(100000 + Math.random() * 900000)}`;
      const billRef = payload.BillRefNumber || '0707604313';

      if (isSuccess) {
        // 1. Programmatically update learner's subscription status from 'unpaid' / 'overdue' to 'paid'
        setLearnerSubscription((prev) => ({
          ...prev,
          status: 'paid',
          daysRemaining: Math.max(prev.daysRemaining, 0) + daysToAdd,
          guardianPhone: phone,
          planName: prev.planName,
        }));

        // 2. Update matching enrolled learner
        setEnrolledLearners((prev) => {
          let idx = prev.findIndex(
            (l) =>
              l.admissionNo === billRef ||
              l.guardianPhone?.replace(/\D/g, '') === phone.replace(/\D/g, '') ||
              l.guardianPhone?.replace(/\D/g, '') === billRef.replace(/\D/g, '')
          );

          if (idx === -1) {
            // Find unpaid learner or default to first learner
            const unpaidIdx = prev.findIndex((l) => l.paymentStatus === 'unpaid' || l.daysRemaining === 0);
            idx = unpaidIdx !== -1 ? unpaidIdx : 0;
          }

          const updated = [...prev];
          const learner = updated[idx];
          if (learner) {
            const oldDays = learner.daysRemaining ?? 0;
            const newDays = Math.max(oldDays, 0) + daysToAdd;

            updated[idx] = {
              ...learner,
              paymentStatus: 'paid',
              daysRemaining: newDays,
              amountPaid: (learner.amountPaid || 0) + amount,
              paidDate: new Date().toISOString().slice(0, 10),
            };

            // Log to Subscription Audit
            const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
            const auditLog: SubscriptionAuditLog = {
              id: `sub-log-${Date.now()}`,
              learnerId: learner.id,
              learnerName: learner.name,
              admissionNo: learner.admissionNo,
              schoolName: learner.schoolName || 'Not recorded',
              adminName: 'Safaricom Daraja API Gateway',
              adminRole: 'daraja_gateway',
              previousDays: oldDays,
              newDays: newDays,
              deltaDays: daysToAdd,
              feePlan: learner.feePlan || 'Not recorded',
              timestamp: nowStr,
              reason: `Safaricom Daraja Verified: Ref ${billRef} | KES ${amount} | ${transId}`,
              mpesaReceiptNumber: transId,
              amount: amount,
              phoneNumber: phone,
            };
            setSubscriptionLogs((logs) => [auditLog, ...logs]);

          }
          return updated;
        });

        // Trigger confetti celebration
        try {
          celebrate({
            particleCount: 50,
            spread: 60,
            origin: { y: 0.6 },
          });
        } catch (e) {}

        // 3. Show Daraja Callback Banner / Notification
        setDarajaToast({
          visible: true,
          title: 'Daraja M-Pesa Payment Received & Verified!',
          message: `Receipt ${transId}: KES ${amount} received from ${phone} (Ref: ${billRef}). Subscription status updated to PAID (+${daysToAdd} days).`,
          receipt: transId,
        });

        setTimeout(() => {
          setDarajaToast((t) => ({ ...t, visible: false }));
        }, 6000);
      } else {
        setDarajaToast({
          visible: true,
          title: 'Daraja M-Pesa Payment Rejected',
          message: payload.ResultDesc || 'The transaction was cancelled or rejected by user.',
        });
        setTimeout(() => {
          setDarajaToast((t) => ({ ...t, visible: false }));
        }, 5000);
      }
    };

    // Custom window event listener for in-app callbacks
    const windowCallbackListener = (e: Event) => {
      const customEvent = e as CustomEvent<DarajaCallbackPayload>;
      handleCallbackEvent(customEvent.detail);
    };

    window.addEventListener('daraja:callback', windowCallbackListener);
    window.addEventListener('mpesa:callback', windowCallbackListener);

    // Periodic check for backend server callbacks (e.g. webhooks posted to /api/mpesa/c2b-callback or /api/mpesa/simulate-callback)
    const pollBackendInterval = setInterval(async () => {
      try {
        const res = await fetch('/api/mpesa/latest-callback');
        if (res.ok) {
          const data = await res.json();
          if (data.latestCallback && data.latestCallback.timestamp !== lastProcessedTimestamp) {
            lastProcessedTimestamp = data.latestCallback.timestamp;
            handleCallbackEvent(data.latestCallback);
          }
        }
      } catch (err) {
        // Ignore network glitches
      }
    }, 2500);

    return () => {
      window.removeEventListener('daraja:callback', windowCallbackListener);
      window.removeEventListener('mpesa:callback', windowCallbackListener);
      clearInterval(pollBackendInterval);
    };
  }, [isAuthenticated, currentUserAccount?.id, role]);


  // Active Mathematics Concept ID
  const [activeConceptId, setActiveConceptId] = useState<string>('');

  // Trigger celebration modal for any badge
  const handleOpenBadgeCelebration = (b: Badge) => {
    setCelebrationBadge(b);
    setShowCelebrationModal(true);
  };

  // Milestone Simulator for live testing/triggers
  const handleSimulateMilestone = (type: 'concept' | 'streak' | 'fractions' | 'mistake') => {
    if (type === 'concept') {
      const target = badges.find((b) => b.id === 'badge-concept-master') || badges[0];
      const triggered: Badge = {
        ...target,
        unlocked: true,
        unlockedAt: new Date().toISOString(),
        currentProgress: 1,
        encouragementVoiceText:
          'Concept mastery milestone simulated for testing. Confirm the actual learner result before awarding this badge.',
      };
      setBadges((prev) => prev.map((b) => (b.id === triggered.id ? triggered : b)));
      setPoints((p) => p + triggered.rewardPoints);
      handleOpenBadgeCelebration(triggered);
    } else if (type === 'streak') {
      const target = badges.find((b) => b.id === 'badge-weekly-streak') || badges[1];
      const triggered: Badge = {
        ...target,
        unlocked: true,
        unlockedAt: new Date().toISOString(),
        currentProgress: 7,
        encouragementVoiceText:
          'Sensational dedication! You have achieved the Weekly Streak Achiever milestone with 7 uninterrupted learning days. Daily consistency builds true mastery.',
      };
      setBadges((prev) => prev.map((b) => (b.id === triggered.id ? triggered : b)));
      setPoints((p) => p + triggered.rewardPoints);
      handleOpenBadgeCelebration(triggered);
    } else if (type === 'fractions') {
      const target = badges.find((b) => b.id === 'badge-fractions-master') || badges[4];
      const triggered: Badge = {
        ...target,
        unlocked: true,
        unlockedAt: new Date().toISOString(),
        currentProgress: 2,
        encouragementVoiceText:
          'Fabulous achievement! You have mastered all Fraction concepts including visual fraction bars and reciprocal division. Fractions Master unlocked!',
      };
      setBadges((prev) => prev.map((b) => (b.id === triggered.id ? triggered : b)));
      setPoints((p) => p + triggered.rewardPoints);
      handleOpenBadgeCelebration(triggered);
    } else if (type === 'mistake') {
      const target = badges.find((b) => b.id === 'badge-mistake-crusher') || badges[2];
      const triggered: Badge = {
        ...target,
        unlocked: true,
        unlockedAt: new Date().toISOString(),
        currentProgress: 2,
        encouragementVoiceText:
          'Mistake Conquered! You corrected recurring division and sign slips. Mistakes are the stepping stones to perfection. Mistake Crusher badge unlocked!',
      };
      setBadges((prev) => prev.map((b) => (b.id === triggered.id ? triggered : b)));
      setPoints((p) => p + triggered.rewardPoints);
      handleOpenBadgeCelebration(triggered);
    }
  };

  // Assessment results are hydrated from persisted submissions; never show demo learner scores.
  const [assessmentResults, setAssessmentResults] = useState<AssessmentResult[]>([]);


  // Role switch handler
  const handleRoleChange = (newRole: Role) => {
    switchRole(newRole);
    setActiveTab('overview');
  };

  // Complete lesson handler
  const handleCompleteLesson = (conceptId: string) => {
    setPoints((p) => p + 2);
    celebrate({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.8 },
      colors: ['#2563EB', '#10B981', '#F59E0B'],
    });

    // Update mastery status
    setMasteryList((prev) =>
      prev.map((m) =>
        m.conceptId === conceptId
          ? { ...m, status: 'in_progress', attemptsCount: m.attemptsCount + 1 }
          : m
      )
    );
  };

  // Record practice item
  const handleAnswerLogged = (isCorrect: boolean, qId: string) => {
    if (isCorrect) {
      setPoints((p) => p + 1);
    }
  };

  // Record every assessment attempt, not only passes. A failed attempt is still
  // valuable learner progression and must survive reloads and device changes.
  const handleRecordAssessmentResult = (res: AssessmentResult) => {
    setAssessmentResults((prev) => [res, ...prev]);
    const masteryLearnerId = res.learnerId || currentUserAccount?.id;
    if (masteryLearnerId && activeConceptId) {
      const existing = masteryList.find((record) =>
        record.learnerId === masteryLearnerId && record.conceptId === activeConceptId
      );
      const bestScore = Math.max(existing?.score || 0, Number(res.percentage) || 0);
      const attemptsCount = (existing?.attemptsCount || 0) + 1;
      const record: LearnerMasteryRecord = {
        learnerId: masteryLearnerId,
        subjectId: currentSubject,
        conceptId: activeConceptId,
        score: bestScore,
        status: hasMastery(bestScore) ? 'mastered' : bestScore > 0 ? 'in_progress' : 'requires_revision',
        attemptsCount,
        lastAttemptAt: new Date().toISOString(),
      };
      setMasteryList((prev) => {
        const index = prev.findIndex((item) => item.learnerId === masteryLearnerId && item.conceptId === activeConceptId);
        if (index < 0) return [...prev, record];
        return prev.map((item, i) => i === index ? record : item);
      });
      void upsertMasteryToSupabase(record).then((saved) => {
        if (!saved) console.error('Assessment result remains in the current session but could not be saved to Supabase.');
      });
    } else {
      console.warn('Assessment result could not be persisted because the learner or concept ID is missing.');
    }

    if (hasMastery(res.percentage)) {
      // Unlocking/celebration remains tied to the mastery threshold.
      const evalRes = evaluateConceptMasteryBadge(res.assessmentTitle, res.percentage, badges);
      if (evalRes.newlyUnlockedBadge) {
        setBadges(evalRes.updatedBadges);
        setPoints((p) => p + evalRes.pointsAwarded);
        handleOpenBadgeCelebration(evalRes.newlyUnlockedBadge);
      } else {
        celebrate({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.7 },
          colors: ['#10B981', '#2563EB', '#8B5CF6'],
        });
      }
    }
  };

  // Add submission
  const handleAddSubmission = (sub: HandwrittenSubmission) => {
    setSubmissions((prev) => [sub, ...prev]);
    // Persist live to Supabase assessment_submissions table
    saveSubmissionToSupabase(sub);

    const auditEntry: AuditLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      actorName: sub.learnerName,
      actorRole: 'learner',
      action: 'SUBMIT_HANDWRITTEN_WORK',
      entity: sub.questionStem,
      metadata: { submissionId: sub.id, errorClass: sub.errorClassification },
    };
    setAuditLogs((prev) => [auditEntry, ...prev]);
    // Persist live to Supabase audit_logs table
    recordAuditLogToSupabase(auditEntry);
  };

  // Teacher review submission
  const handleReviewSubmission = (subId: string, comment: string) => {
    const targetSub = submissions.find((s) => s.id === subId);
    setSubmissions((prev) =>
      prev.map((s) =>
        s.id === subId ? { ...s, teacherComment: comment, status: 'teacher_reviewed' } : s
      )
    );
    // Persist review comment & verified status to Supabase PostgreSQL
    updateSubmissionReviewInSupabase(subId, comment);
    const learnerName = targetSub
      ? enrolledLearners.find((l) => l.id === targetSub.learnerId)?.name || targetSub.learnerName || 'Learner'
      : 'Learner';
    notifySubmissionReviewed(learnerName);
  };

  // Update lesson
  const handleUpdateLesson = async (lessonId: string, updated: Partial<Lesson>): Promise<boolean> => {
    const existing = Object.values(lessons).find((lesson) => lesson.id === lessonId);
    if (!existing) {
      showToast('Lesson edit was not saved: lesson not found in the current curriculum.');
      return false;
    }
    try {
      const saved = await saveLessonEditsToCurriculumSource(lessonId, {
        title: updated.title ?? existing.title,
        introduction: updated.introduction ?? existing.introduction,
        teacherNotes: updated.teacherNotes ?? existing.teacherNotes ?? '',
      });
      if (!saved) {
        showToast('Lesson edit could not be saved to the curriculum database. Your changes were not marked as saved.');
        return false;
      }
      setLessons((previous) => ({
        ...previous,
        [existing.conceptId]: { ...existing, ...updated, status: 'published', updatedAt: new Date().toISOString() },
      }));
      showToast('Lesson changes saved to the approved curriculum source.');
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected save error.';
      showToast('Lesson edit failed to save: ' + message);
      return false;
    }
  };

  const handleUpdateQuestion = async (updated: Question): Promise<boolean> => {
    try {
      await saveQuestionEditsToCurriculumSource(updated);
      setQuestions((previous) => previous.map((question) => question.id === updated.id ? { ...updated, status: 'published' } : question));
      showToast('Question saved to the approved curriculum source and republished.');
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Question save failed.';
      showToast('Question edit failed to save: ' + message);
      return false;
    }
  };

  // Verify and republish an existing approved unit to the same learner curriculum source.
  const handlePublishUnit = async (unitId: string): Promise<{ success: boolean; message: string }> => {
    const targetUnit = units.find((u) => u.id === unitId);
    if (!targetUnit) return { success: false, message: 'Unit not found.' };

    const unitQuestions = questions.filter((q) =>
      targetUnit.concepts.some((concept) => concept.id === q.conceptId)
    );
    const approvedCount = unitQuestions.filter(
      (question) => question.status === 'approved' || question.status === 'published'
    ).length;
    const hardCount = unitQuestions.filter(
      (question) => (question.status === 'approved' || question.status === 'published') && question.difficulty >= 3
    ).length;

    const alreadyPublished = targetUnit.status === 'published' || targetUnit.status === 'approved';
    if (!alreadyPublished && approvedCount < 10) {
      return { success: false, message: `Republish blocked: this unit has ${approvedCount} approved questions; at least 10 are required.` };
    }
    if (!alreadyPublished && hardCount < 4) {
      return { success: false, message: `Republish blocked: this unit has ${hardCount} approved questions at difficulty 3 or higher; at least 4 are required.` };
    }

    try {
      await republishApprovedCurriculumUnit(unitId);
      setUnits((previous) => previous.map((unit) => unit.id === unitId ? { ...unit, status: 'published' } : unit));
      setAuditLogs((previous) => [{
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorName: currentUserAccount?.name || 'Authenticated user',
        actorRole: role,
        action: 'PUBLISHED_CURRICULUM_UNIT_REPUBLISHED',
        entity: targetUnit.title,
        metadata: { unitId, approvedCount, hardCount },
      }, ...previous]);
      notifyAssessmentPublished(targetUnit.title);
      return { success: true, message: 'Approved curriculum unit was saved and republished to the learner curriculum.' };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Republish failed.';
      return { success: false, message };
    }
  };

  // Update plan price
  const handleUpdatePlanPrice = (planId: string, newPrice: number) => {
    setPlans((prev) =>
      prev.map((p) => (p.id === planId ? { ...p, price: newPrice } : p))
    );
  };

  const handleLoginSuccess = (targetRole: Role, account?: UserAccount) => {
    // LoginPage calls this only after Supabase Auth verifies credentials and loads the role.
    // Do not re-authenticate or switch roles through a client-created account object.
    void targetRole;
    setViewMode('workspace');
    setActiveTab('overview');

    const isDefault =
      account?.mustChangePassword;

    if (isDefault) {
      setShowForcePasswordChangeModal(true);
    }
  };

  const handleRegisterLearnerSuccess = (account: UserAccount) => {
    // Use the expiry saved by the registration service. The fallback is only for
    // older profiles that predate persisted trial expiry; never truncate to midnight.
    const recordedExpiry = account.subscriptionExpiresAt && Number.isFinite(Date.parse(account.subscriptionExpiresAt))
      ? new Date(account.subscriptionExpiresAt).toISOString()
      : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const expiryMs = Date.parse(recordedExpiry);
    const remainingMs = Math.max(0, expiryMs - Date.now());
    const accessActive = account.isActive !== false
      && remainingMs > 0
      && account.paymentStatus === 'paid';

    const newEnrolled: EnrolledLearner = {
      id: account.id,
      name: account.name,
      admissionNo: account.admissionNo || 'TRIAL-REG',
      grade: account.grade || 7,
      stream: 'Trial',
      schoolName: account.schoolName,
      guardianName: account.guardianName,
      guardianPhone: account.guardianPhone,
      streak: 0,
      mastery: 0,
      status: accessActive ? 'nominal' : 'inactive',
      joinedDate: account.createdAt,
      assignedSubjects: account.assignedSubjects || ['mathematics'],
      activityStatus: 'active_now',
      lastActiveText: 'Active now · 1-Day Trial Self-Registered',
      paymentStatus: accessActive ? 'paid' : 'unpaid',
      feePlan: '1-Day Free Trial Pass',
      daysRemaining: Math.max(0, Math.ceil(remainingMs / 86400000)),
      subscriptionExpiresAt: recordedExpiry,
      termAssessmentScore: undefined,
    };

    setEnrolledLearners((prev) => [newEnrolled, ...prev]);
    // The server writes subscription expiry. This client-side upsert only hydrates
    // the local application and must not invent or extend a subscription.
    setLearnerSubscription({
      status: accessActive ? 'paid' : 'overdue',
      daysRemaining: Math.max(0, newEnrolled.daysRemaining ?? 0),
      countdownLabel: formatSubscriptionCountdown(recordedExpiry),
      guardianPhone: account.guardianPhone || '',
      planName: '1-Day Free Trial Pass',
      expiresAt: recordedExpiry,
    });

    handleLoginSuccess('learner', account);
  };

  const handleLogout = async () => {
    // Terminates workspace session via Supabase Auth and returns to login page
    await signOut();
    setViewMode('login');
    setActiveTab('overview');
  };

  // Find active concept title for Ask AI
  const currentConcept = units.flatMap((u) => u.concepts).find((c) => c.id === activeConceptId) || units[0]?.concepts[0];

  // 1. PUBLIC LANDING / HOME PAGE
  if (viewMode === 'home') {
    return (
      <HomePage
        plans={plans}
        onEnterApp={(targetRole, account) => {
          if (account) {
            handleLoginSuccess('learner', account);
          } else {
            handleLoginSuccess(targetRole);
          }
        }}
        onOpenLogin={() => { window.history.pushState({}, document.title, '/login'); setViewMode('login'); }}
        onOpenAdminLogin={() => { window.history.pushState({}, document.title, '/staff/login'); setViewMode('login'); }}
        onRegisterLearner={handleRegisterLearnerSuccess}
      />
    );
  }

  // 2. AUTHENTICATION / LOGIN PAGE
  if (viewMode === 'login') {
    const isAdministrationPortal = typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === '/staff/login';
    return (
      <LoginPage
        onLoginSuccess={(targetRole, account) => {
          handleLoginSuccess(targetRole, account);
        }}
        portal={isAdministrationPortal ? 'administration' : 'client'}
        onBackToHome={() => { window.history.pushState({}, document.title, '/'); setViewMode('home'); }}
      />
    );
  }

  const hasValidSubscriptionExpiry = learnerSubscription.status === 'paid'
    && Boolean(learnerSubscription.expiresAt)
    && Number.isFinite(Date.parse(learnerSubscription.expiresAt))
    && Date.parse(learnerSubscription.expiresAt) > Date.now();
  const isSubscriptionOverdue = role === 'learner' && !hasValidSubscriptionExpiry;

  // 3. AUTHORIZED ROLE WORKSPACES
  return (
    <React.Suspense fallback={<div className="min-h-screen w-full flex items-center justify-center bg-[#F4F8FC] text-slate-600">Loading WazaSchool…</div>}>
    <div className="h-screen h-[100dvh] w-full overflow-hidden text-slate-800 flex flex-col antialiased super-admin-theme bg-[#F4F8FC]">
      {/* Mandatory First-Time Password Change Modal */}
      {showForcePasswordChangeModal && currentUserAccount && (
        <ForcePasswordChangeModal
          isOpen={showForcePasswordChangeModal}
          currentUser={currentUserAccount}
          onPasswordChanged={(updated) => {
            setCurrentUserAccount(updated);
            updateProfile(updated);
            setShowForcePasswordChangeModal(false);
          }}
        />
      )}

      {/* Top Header */}
      <Header
        currentRole={role}
        onRoleChange={handleRoleChange}
        currentGrade={currentGrade}
        onGradeChange={setCurrentGrade}
        currentSubject={currentSubject}
        onSubjectChange={setCurrentSubject}
        activeSchoolName={activeSchool.name}
        assignedSubjects={assignedSubjectsForLearner}
        currentUser={currentUserAccount || undefined}
        onPasswordChange={updatePassword}
        onUserAccountUpdated={async (updated) => {
          const result = await updateProfile(updated);
          if (!result.success) {
            showToast('Profile update failed to save: ' + (result.error || 'Please retry.'));
            return false;
          }
          setCurrentUserAccount(updated);
          return true;
        }}
        onOpenAskAi={() => {
          if (role === 'learner' && isSubscriptionOverdue) {
            setActiveTab('billing');
          } else {
            setActiveTab('ask_waza_ai');
          }
        }}
        onLogout={handleLogout}
        onNavigateHome={() => setViewMode('home')}
        onToggleSidebar={() => setIsMobileNavOpen((prev) => !prev)}
        isMobileNavOpen={isMobileNavOpen}
        points={points}
      />

      <div className="flex-1 flex w-full h-full min-h-0 overflow-hidden relative">
        {/* Persistent Left Sidebar with 7 items per role + bottom logout */}
        <Sidebar
          role={role}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onLogout={handleLogout}
          onNavigateHome={() => setViewMode('home')}
          isMobileOpen={isMobileNavOpen}
          onCloseMobile={() => setIsMobileNavOpen(false)}
          isSubscriptionOverdue={isSubscriptionOverdue}
        />

        {/* Main Content Area - Only scrollable area in the entire application */}
        <main className="flex-1 h-full min-w-0 overflow-y-auto overflow-x-hidden lg:ml-[268px] pt-[84px] sm:pt-[92px] pb-[88px] lg:pb-8 px-3 sm:px-5 lg:px-6 super-admin-main">
          {/* LEARNER WORKSPACE */}
          {role === 'learner' && (
            <>
              {isSubscriptionOverdue && activeTab !== 'billing' ? (
                <div className="p-8 sm:p-12 bg-white rounded-3xl border-2 border-rose-200 shadow-xl text-center space-y-6 max-w-2xl mx-auto my-8 animate-in zoom-in-95">
                  <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto text-3xl font-bold shadow-sm">
                    🔒
                  </div>
                  <div className="space-y-2">
                    <h2 className="text-2xl font-black text-slate-900">Tuition Subscription Expired / Overdue</h2>
                    <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
                      Your tuition subscription has expired (<strong>0 Days Remaining</strong>). Access to Lessons, Practice, Assessments, Progress, and Waza AI is locked until tuition payment is completed.
                    </p>
                  </div>

                  <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200 text-xs text-rose-900 font-medium">
                    Please navigate to the <strong>Tuition &amp; Billing</strong> page to pay via Safaricom M-Pesa STK Push and instantly restore access.
                  </div>

                  <button
                    onClick={() => setActiveTab('billing')}
                    className="px-8 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-emerald-600/30 transition-all cursor-pointer inline-flex items-center gap-2"
                  >
                    <span>Go to Tuition &amp; Billing &amp; Pay via M-Pesa</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  {activeTab === 'overview' && (
                    <LearnerOverview
                      grade={currentGrade}
                      currentSubject={currentSubject}
                      units={units}
                      masteryList={masteryList}
                      jeafStats={jeafStats}
                      points={points}
                      badgesCount={badges.filter((b) => b.unlocked).length}
                      learnerSubscription={learnerSubscription}
                      onNavigate={setActiveTab}
                      onSelectConcept={setActiveConceptId}
                      onSubjectChange={setCurrentSubject}
                      assignedSubjects={assignedSubjectsForLearner}
                      learnerName={currentUserAccount?.name || ''}
                      schoolName={currentUserAccount?.schoolName || ''}
                      assignedClass={currentUserAccount?.grade ? `Grade ${currentUserAccount.grade}` : ''}
                    />
                  )}


                  {activeTab === 'billing' && (
                    <LearnerBilling
                      learnerSubscription={learnerSubscription}
                      plans={plans}
                      onUpdateSubscription={handleUpdateLearnerSubscription}
                      subscriptionLogs={subscriptionLogs}
                    />
                  )}


                  {activeTab === 'learn' && (
                    <CurriculumWorkspace
                      grade={currentGrade as 7 | 8 | 9}
                      mode="learn"
                      subjectId={currentSubject}
                      assignedSubjects={assignedSubjectsForLearner}
                      onSubjectChange={(subject) => setCurrentSubject(subject as SubjectId)}
                    />
                  )}


                  {activeTab === 'practice' && (
                    <CurriculumWorkspace
                      grade={currentGrade as 7 | 8 | 9}
                      mode="practice"
                      subjectId={currentSubject}
                      assignedSubjects={assignedSubjectsForLearner}
                      onSubjectChange={(subject) => setCurrentSubject(subject as SubjectId)}
                    />
                  )}
                  {activeTab === 'assessments' && (
                    <div className="space-y-5">
                      <AssignedAssessmentsPanel
                        learnerId={currentUserAccount?.id || ''}
                        grade={currentGrade}
                        subjectId={currentSubject}
                      />
                      <CurriculumWorkspace
                        grade={currentGrade as 7 | 8 | 9}
                        mode="assessments"
                        subjectId={currentSubject}
                        assignedSubjects={assignedSubjectsForLearner}
                        onSubjectChange={(subject) => setCurrentSubject(subject as SubjectId)}
                        onNavigateToPractice={() => setActiveTab('practice')}
                      />
                    </div>
                  )}
                  {(activeTab === 'live_classes' || activeTab === 'online_classes') && (
                    <GoogleMeetClassroom
                      role={role}
                      units={units}
                      currentSubject={currentSubject}
                      grade={currentGrade}
                      userName={currentUserAccount?.name || 'Learner'}
                      userEmail={currentUserAccount?.email || ''}
                      onNavigateToLearn={(subId, conceptId) => {
                        setCurrentSubject(subId);
                        if (conceptId) setActiveConceptId(conceptId);
                        setActiveTab('learn');
                      }}
                    />
                  )}
                  {activeTab === 'jeaf' && (
                    <LearnerJeaf
                      learnerName={currentUserAccount?.name || 'Learner'}
                      grade={currentGrade}
                      jeafStats={jeafStats}
                    />
                  )}

                  {activeTab === 'progress' && (
                    <LearnerProgress
                      units={units}
                      masteryList={masteryList}
                      jeafStats={jeafStats}
                      points={points}
                      grade={currentGrade}
                      badges={badges}
                      onSelectBadge={handleOpenBadgeCelebration}
                      onSimulateMilestone={handleSimulateMilestone}
                      assignedSubjects={assignedSubjectsForLearner}
                      learnerId={currentUserAccount?.id || ''}
                      learnerName={currentUserAccount?.name || ''}
                      admissionNo={currentUserAccount?.admissionNo || ''}
                      schoolName={currentUserAccount?.schoolName || ''}
                      assessmentResults={assessmentResults}
                      submissions={submissions}
                    />
                  )}


                  {activeTab === 'results' && (
                    <LearnerResults
                      results={assessmentResults}
                      submissions={submissions}
                      assignedSubjects={assignedSubjectsForLearner}
                      onNavigateToAssessments={(subId) => {
                        setCurrentSubject(subId);
                        setActiveTab('assessments');
                      }}
                      onNavigateToPractice={(subId) => {
                        setCurrentSubject(subId);
                        setActiveTab('practice');
                      }}
                      onNavigateToLearn={(subId, conceptId) => {
                        setCurrentSubject(subId);
                        if (conceptId) setActiveConceptId(conceptId);
                        setActiveTab('learn');
                      }}
                    />
                  )}


                  {activeTab === 'ask_waza_ai' && (
                    <LearnerAskAI
                      currentSubject={currentSubject}
                      grade={currentGrade}
                      currentConceptTitle={currentConcept?.title || 'Place Value and Total Value up to Millions'}
                      activeConceptId={activeConceptId}
                      studentName={currentUserAccount?.firstName || currentUserAccount?.name || ''}
                      handwrittenSubmissions={submissions}
                      lesson={currentConcept ? lessons[currentConcept.id] : undefined}
                      masteryRecord={masteryList.find((m) => m.conceptId === currentConcept?.id)}
                      assessmentResults={assessmentResults}
                      onAddSubmission={handleAddSubmission}
                      units={units}
                      onSelectConcept={setActiveConceptId}
                      onSubjectChange={setCurrentSubject}
                      assignedSubjects={assignedSubjectsForLearner}
                    />
                  )}
                </>
              )}
            </>
          )}

          {/* TEACHER WORKSPACE */}
          {role === 'teacher' && (
            <>
              {activeTab === 'overview' && (
                <TeacherOverview
                  interventions={interventions}
                  submissions={submissions}
                  units={units}
                  learners={enrolledLearners}
                  onNavigate={setActiveTab}
                  onEnrollStudent={handleEnrollStudent}
                />
              )}
              {activeTab === 'learners' && (
                <TeacherLearners
                  submissions={submissions}
                  masteryList={masteryList}
                  learners={enrolledLearners}
                  onReviewSubmission={handleReviewSubmission}
                  onEnrollStudent={handleEnrollStudent}
                />
              )}


              {activeTab === 'assessments' && (
                <TeacherAssessments
                  questions={questions}
                  currentSubject={currentSubject}
                  grade={currentGrade}
                  learners={enrolledLearners}
                  schoolId={activeSchool.id}
                  schoolName={activeSchool.name}
                />
              )}
              {(activeTab === 'live_classes' || activeTab === 'online_classes') && (
                <GoogleMeetClassroom
                  role={role}
                  units={units}
                  currentSubject={currentSubject}
                  grade={currentGrade}
                  userName={currentUserAccount?.name || 'Teacher'}
                  userEmail={currentUserAccount?.email || ''}
                  onNavigateToLearn={(subId, conceptId) => {
                    setCurrentSubject(subId);
                    if (conceptId) setActiveConceptId(conceptId);
                    setActiveTab('learn');
                  }}
                />
              )}
              {activeTab === 'question_bank' && (
                <TeacherQuestionBank
                  questions={questions}
                  units={units}
                  currentSubject={currentSubject}
                  grade={currentGrade}
                  onUpdateQuestion={handleUpdateQuestion}
                />
              )}
              {activeTab === 'math_lessons' && (
                <TeacherMathLessons
                  units={units}
                  lessons={lessons}
                  questions={questions}
                  onUpdateLesson={handleUpdateLesson}
                  onPublishUnit={handlePublishUnit}
                  onNavigateToAssessments={() => setActiveTab('assessments')}
                />
              )}

              {activeTab === 'interventions' && (
                <TeacherInterventions
                  interventions={interventions}
                  onUpdateStatus={(id, status, notes) => {
                    setInterventions((prev) =>
                      prev.map((i) =>
                        i.id === id ? { ...i, status, teacherNotes: notes || i.teacherNotes } : i
                      )
                    );
                  }}
                  onAddIntervention={(inv) => setInterventions((prev) => [inv, ...prev])}
                />
              )}
              {activeTab === 'analytics' && <TeacherAnalytics units={units} masteryList={masteryList} submissions={submissions} />}
              {activeTab === 'ask_waza_ai' && (
                <TeacherAdminWazaAI
                  role={role}
                  units={units}
                  lessons={lessons}
                  questions={questions}
                  learners={enrolledLearners}
                  schoolId={activeSchool.id}
                  schoolName={activeSchool.name}
                  onAddLesson={(newLesson, targetUnitId) => {
                    setLessons((prev) => ({ ...prev, [newLesson.conceptId]: newLesson }));
                    setUnits((prev) =>
                      prev.map((u) => {
                        if (u.id === targetUnitId) {
                          const existing = u.concepts.some((c) => c.id === newLesson.conceptId);
                          if (existing) return u;
                          return {
                            ...u,
                            concepts: [
                              ...u.concepts,
                              {
                                id: newLesson.conceptId,
                                unitId: u.id,
                                subjectId: u.subjectId,
                                grade: u.grade,
                                strand: u.strand,
                                title: newLesson.title,
                                orderIndex: u.concepts.length + 1,
                                isActive: true,
                                masteryThreshold: MASTERY_THRESHOLDS.exceeding,
                                description: newLesson.introduction || 'CBE verified competency',
                              },
                            ],
                          };
                        }
                        return u;
                      })
                    );
                  }}
                  onAddQuestions={(newQs) => setQuestions((prev) => [...newQs, ...prev])}
                  onAddAssessment={() => setActiveTab('assessments')}
                />
              )}
            </>
          )}

          {/* ADMIN WORKSPACE */}
          {role === 'admin' && (
            <>
              {activeTab === 'ask_waza_ai' ? (
                <>
                  <section className="sa-page-header mb-7 flex flex-col justify-center gap-2 rounded-[22px] px-6 py-6 text-white shadow-lg">
                    <span className="text-[11px] font-extrabold uppercase tracking-[.18em] text-blue-100">Super Admin · Intelligence</span>
                    <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Waza AI Engine</h1>
                    <p className="max-w-2xl text-sm leading-relaxed text-blue-100">Manage platform-wide AI teaching tools, content generation and assessment workflows.</p>
                  </section>
                  <TeacherAdminWazaAI
                  role={role}
                  units={units}
                  lessons={lessons}
                  questions={questions}
                  learners={enrolledLearners}
                  schoolId={activeSchool.id}
                  schoolName={activeSchool.name}
                  onAddLesson={(newLesson, targetUnitId) => {
                    setLessons((prev) => ({ ...prev, [newLesson.conceptId]: newLesson }));
                    setUnits((prev) =>
                      prev.map((u) => {
                        if (u.id === targetUnitId) {
                          const existing = u.concepts.some((c) => c.id === newLesson.conceptId);
                          if (existing) return u;
                          return {
                            ...u,
                            concepts: [
                              ...u.concepts,
                              {
                                id: newLesson.conceptId,
                                unitId: u.id,
                                subjectId: u.subjectId,
                                grade: u.grade,
                                strand: u.strand,
                                title: newLesson.title,
                                orderIndex: u.concepts.length + 1,
                                isActive: true,
                                masteryThreshold: MASTERY_THRESHOLDS.exceeding,
                                description: newLesson.introduction || 'CBE verified competency',
                              },
                            ],
                          };
                        }
                        return u;
                      })
                    );
                  }}
                  onAddQuestions={(newQs) => setQuestions((prev) => [...newQs, ...prev])}
                  onAddAssessment={() => setActiveTab('assessments')}
                />
              ) : (
                <AdminViews
                  activeTab={activeTab}
                  school={activeSchool}
                  schools={schools}
                  classes={classes}
                  plans={plans}
                  learners={enrolledLearners}
                  questions={questions}
                  units={units}
                  lessons={lessons}
                  submissions={submissions}
                  masteryList={masteryList}
                  onUpdateLesson={handleUpdateLesson}
                  onPublishUnit={handlePublishUnit}
                  onUpdateQuestion={handleUpdateQuestion}
                  onReviewSubmission={handleReviewSubmission}
                  onEnrollStudent={handleEnrollStudent}
                  onUpdateLearnerStatus={handleToggleLearnerStatus}
                  onUpdateLearnerProfile={handleUpdateLearnerProfile}
                />
              )}
            </>
          )}

          {/* SUPER ADMIN WORKSPACE */}
          {role === 'super_admin' && (
            <>
              {activeTab === 'ask_waza_ai' ? (
                <>
                  <section className="sa-page-header mb-7 flex flex-col justify-center gap-2 rounded-[22px] px-6 py-6 text-white shadow-lg">
                    <span className="text-[11px] font-extrabold uppercase tracking-[.18em] text-blue-100">Super Admin · Intelligence</span>
                    <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Waza AI Engine</h1>
                    <p className="max-w-2xl text-sm leading-relaxed text-blue-100">Manage platform-wide AI teaching tools, content generation and assessment workflows.</p>
                  </section>
                  <TeacherAdminWazaAI
                    role={role}
                    units={units}
                    lessons={lessons}
                    questions={questions}
                    learners={enrolledLearners}
                    schoolId={activeSchool.id}
                    schoolName={activeSchool.name}
                    onAddLesson={(newLesson) => {
                      setLessons((prev) => ({ ...prev, [newLesson.conceptId]: newLesson }));
                    }}
                    onAddQuestions={(newQs) => setQuestions((prev) => [...newQs, ...prev])}
                    onAddAssessment={() => setActiveTab('overview')}
                  />
                </>
              ) : (
                <>
                  <SuperAdminViews
                    activeTab={activeTab}
                    schools={schools}
                    plans={plans}
                    auditLogs={auditLogs}
                    subscriptionLogs={subscriptionLogs}
                    learners={enrolledLearners}
                    onUpdatePlanPrice={handleUpdatePlanPrice}
                    onAddSchool={(newSch) => {
                      setSchools((prev) => [...prev, newSch]);
                      upsertSchoolToSupabase(newSch);
                    }}
                    onUpdateLearnerProfile={handleUpdateLearnerProfile}
                  />
                  {activeTab === 'content' && <div className="mt-7"><CurriculumWorkspace isAdmin /></div>}
                </>
              )}
            </>
          )}


          {/* Help & Support */}
          {activeTab === 'help' && (
            <div className={`mx-auto w-full space-y-6 ${role === 'super_admin' ? 'max-w-[1680px]' : 'max-w-4xl'}`}>
              {role === 'super_admin' && (
                <section className="sa-page-header flex flex-col justify-center gap-2 rounded-[22px] px-6 py-6 text-white shadow-lg">
                  <span className="text-[11px] font-extrabold uppercase tracking-[.18em] text-blue-100">Super Admin · Support</span>
                  <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Help &amp; Support Centre</h1>
                  <p className="max-w-2xl text-sm leading-relaxed text-blue-100">Platform guidance, account support and operational assistance.</p>
                </section>
              )}
              <div className="waza-card space-y-2 p-6">
                <h2 className="text-2xl font-bold text-slate-900">Help & Support</h2>
                <p className="text-sm leading-relaxed text-slate-600">
                  Welcome to WazaSchool. Find quick guidance for using the learning platform, managing your account, and getting technical help.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <section className="waza-card space-y-3 p-5">
                  <h3 className="font-bold text-slate-900">Getting started</h3>
                  <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600">
                    <li>Sign in with the email address registered to your WazaSchool account.</li>
                    <li>Learners can open My Learning, choose an available topic, and work through the lesson before attempting practice.</li>
                    <li>Complete practice and assessments to check understanding and track learning progress.</li>
                    <li>Teachers and administrators can use their workspace menus to manage learners, classes, lessons, and assessments according to their access.</li>
                  </ul>
                </section>
                <section className="waza-card space-y-3 p-5">
                  <h3 className="font-bold text-slate-900">Learning on WazaSchool</h3>
                  <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600">
                    <li>Curriculum content is organised for Kenya CBE/CBE Junior Secondary Grades 7–9.</li>
                    <li>Learning areas include Mathematics, Integrated Science, and Pre-Technical Studies where assigned.</li>
                    <li>Use Ask Waza AI for explanations and learning support; check your teacher’s instructions for assigned work.</li>
                    <li>Use Progress and Results to review recorded learning and assessment outcomes.</li>
                  </ul>
                </section>
                <section className="waza-card space-y-3 p-5">
                  <h3 className="font-bold text-slate-900">Account, access & subscriptions</h3>
                  <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600">
                    <li>Keep your account email and profile details up to date.</li>
                    <li>If you are a teacher, verify your registration email and complete password setup before signing in.</li>
                    <li>If learning access is locked or a subscription appears incorrect, contact support with your registered email and a brief description of the issue.</li>
                    <li>Never share your password or verification link with anyone.</li>
                  </ul>
                </section>
                <section className="waza-card space-y-3 p-5">
                  <h3 className="font-bold text-slate-900">Live classes & troubleshooting</h3>
                  <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600">
                    <li>For a live class, open Live Classes and follow the scheduled session details provided by your teacher.</li>
                    <li>Allow your browser to use the microphone and camera when joining a session that requires them.</li>
                    <li>If a page does not load, refresh it, check your internet connection, and sign in again if needed.</li>
                    <li>When reporting a problem, include the page name, what you were trying to do, and a screenshot if possible. Do not send passwords or payment PINs.</li>
                  </ul>
                </section>
              </div>

              <div className="waza-card space-y-3 border border-blue-200 p-5">
                <h3 className="font-bold text-slate-900">Contact Us</h3>
                <p className="text-sm text-slate-600">For account, learning, billing, or technical assistance, contact the WazaSchool support team.</p>
                <div className="space-y-2 rounded-xl bg-blue-50/70 p-4 text-sm">
                  <div><span className="font-semibold text-blue-950">Support email: </span><a className="font-semibold text-blue-700 underline" href="mailto:support@wazaschool.app">support@wazaschool.app</a></div>
                  <div className="text-slate-700"><span className="font-semibold">Contact us on WhatsApp or call: </span><a className="font-semibold text-blue-700 underline" href="https://wa.me/254717072846">0717072846</a><span> / </span><a className="font-semibold text-blue-700 underline" href="tel:0180229134">0180 229134</a></div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Dedicated Learner Mobile Bottom Navigation Bar (Phone & Tablet) */}
      {role === 'learner' && (
        <LearnerMobileBottomNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          isSubscriptionOverdue={isSubscriptionOverdue}
          onOpenAskAi={() => {
            if (isSubscriptionOverdue) setActiveTab('billing');
            else setActiveTab('ask_waza_ai');
          }}
        />
      )}

      {/* Badge Milestone Celebration Modal */}
      <BadgeCelebrationModal
        badge={celebrationBadge}
        isOpen={showCelebrationModal}
        onClose={() => setShowCelebrationModal(false)}
        onViewBadges={() => {
          setShowCelebrationModal(false);
          setActiveTab('progress');
        }}
      />

      {/* Real-time Online Class Invite Notification Popup */}
      <OnlineClassInviteNotification />

      {/* Real-time Daraja M-Pesa Callback Toast Banner */}
      {darajaToast.visible && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md bg-[#0F172A] text-white p-4 rounded-3xl shadow-2xl border border-emerald-500/50 flex items-start gap-3.5 animate-in slide-in-from-bottom-5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="space-y-1 flex-1 text-xs">
            <div className="font-bold text-white flex items-center justify-between">
              <span>{darajaToast.title}</span>
              {darajaToast.receipt && (
                <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {darajaToast.receipt}
                </span>
              )}
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed">{darajaToast.message}</p>
          </div>
          <button
            onClick={() => setDarajaToast((t) => ({ ...t, visible: false }))}
            className="text-slate-400 hover:text-white p-1 cursor-pointer text-sm"
          >
            ✕
          </button>
        </div>
      )}
    </div>
    </React.Suspense>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <SupabaseAuthProvider>
        <ToastProvider>
          <AppContent />
        </ToastProvider>
      </SupabaseAuthProvider>
    </ThemeProvider>
  );
}


