import React, { useState, useEffect, useMemo } from 'react';
import {
  Video,
  Calendar,
  Clock,
  Users,
  Plus,
  ExternalLink,
  Copy,
  Check,
  Trash2,
  BookOpen,
  Sparkles,
  AlertCircle,
  Radio,
  Share2,
  CalendarDays,
  Shield,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import { Role, SubjectId, Unit } from '../../types/waza';
import {
  initAuth,
  googleSignIn,
  googleSignOut,
  getAccessToken,
  createInstantMeetSpace,
  scheduleMeetClass,
  deleteScheduledClassEvent,
  loadOnlineClasses,
  persistOnlineClass,
  removeOnlineClass,
  cacheOnlineClasses,
  OnlineClassSession,
  GoogleMeetUser,
} from '../../services/googleMeetService';
import { getSupabaseAuthHeaders } from '../../services/supabaseService';

interface LearnerOption {
  id: string;
  full_name: string;
  email: string;
  grade: number;
  stream?: string | null;
}

interface GoogleMeetClassroomProps {
  role: Role;
  units: Unit[];
  currentSubject: SubjectId;
  grade: number;
  userName?: string;
  userEmail?: string;
  onNavigateToLearn?: (subjectId: SubjectId, conceptId?: string) => void;
  onNavigateToWhiteboard?: () => void;
}

const getDefaultScheduleSlot = () => {
  const next = new Date();
  next.setHours(next.getHours() + 1, 0, 0, 0);
  const pad = (value: number) => String(value).padStart(2, '0');
  return {
    startDate: `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`,
    startTime: `${pad(next.getHours())}:${pad(next.getMinutes())}`,
  };
};

const SUBJECT_CONFIG: Record<SubjectId, { title: string; color: string; badgeBg: string; border: string }> = {
  mathematics: {
    title: 'Mathematics',
    color: 'text-blue-600',
    badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
    border: 'border-blue-200',
  },
  integrated_science: {
    title: 'Integrated Science',
    color: 'text-emerald-600',
    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    border: 'border-emerald-200',
  },
  pre_technical: {
    title: 'Pre-Technical Studies',
    color: 'text-amber-600',
    badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
    border: 'border-amber-200',
  },
};

export const GoogleMeetClassroom: React.FC<GoogleMeetClassroomProps> = ({
  role,
  units,
  currentSubject,
  grade = 7,
  userName = 'Educator',
  userEmail = '',
  onNavigateToLearn,
  onNavigateToWhiteboard,
}) => {
  const [googleUser, setGoogleUser] = useState<GoogleMeetUser | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [copiedMeetId, setCopiedMeetId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  // Online Classes State
  const [sessions, setSessions] = useState<OnlineClassSession[]>([]);
  const [filterSubject, setFilterSubject] = useState<SubjectId | 'all'>('all');

  // Modal State for Scheduling
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    title: '',
    subjectId: currentSubject,
    topicTitle: '',
    ...getDefaultScheduleSlot(),
    durationMinutes: 45,
    description: '',
  });
  const [scheduleGrade, setScheduleGrade] = useState<number>(grade);
  const [classLearners, setClassLearners] = useState<LearnerOption[]>([]);
  const [isLoadingLearners, setIsLoadingLearners] = useState(false);
  const [learnerLoadError, setLearnerLoadError] = useState<string | null>(null);
  const [scheduleAllStudents, setScheduleAllStudents] = useState(true);
  const [selectedLearnerIds, setSelectedLearnerIds] = useState<string[]>([]);

  // Load active learners for the selected grade whenever the scheduling dialog opens or its class changes.
  useEffect(() => {
    if (!showScheduleModal) return;
    let cancelled = false;
    const loadClassLearners = async () => {
      setIsLoadingLearners(true);
      setLearnerLoadError(null);
      setClassLearners([]);
      setSelectedLearnerIds([]);
      setScheduleAllStudents(true);
      try {
        const headers = await getSupabaseAuthHeaders();
        if (!headers.Authorization) throw new Error('Sign in to your WazaSchool account to load the class roster.');
        const response = await fetch(`/api/meet/learners?grade=${scheduleGrade}`, { headers });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || 'Could not load this class roster.');
        if (!cancelled) {
          setClassLearners((payload.learners || []).map((learner: any) => ({
            id: String(learner.id),
            full_name: String(learner.full_name || 'Learner'),
            email: String(learner.email || ''),
            grade: Number(learner.grade || scheduleGrade),
            stream: learner.stream || null,
          })));
        }
      } catch (error) {
        console.error('Unable to load learners for online lesson scheduling:', error);
        if (!cancelled) setLearnerLoadError(error instanceof Error ? error.message : 'Could not load this class roster. Check your learner-directory permissions.');
      } finally {
        if (!cancelled) setIsLoadingLearners(false);
      }
    };
    void loadClassLearners();
    return () => { cancelled = true; };
  }, [showScheduleModal, scheduleGrade]);

  // Modal State for Instant Meet
  const [showInstantModal, setShowInstantModal] = useState(false);
  const [instantSubject, setInstantSubject] = useState<SubjectId>(currentSubject);
  const [instantTopic, setInstantTopic] = useState('');

  // Delete Confirmation Modal (Workspace destructive operation requirement)
  const [deleteTarget, setDeleteTarget] = useState<OnlineClassSession | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Initialize and check Google Auth on mount
  useEffect(() => {
    const unsubscribe = initAuth(
      (user) => {
        setGoogleUser(user);
        setAuthError(null);
      },
      () => {
        setGoogleUser(null);
      }
    );

    let mounted = true;
    void loadOnlineClasses()
      .then((loaded) => { if (mounted) setSessions(loaded); })
      .catch((error) => {
        console.error('Failed to load shared online classes:', error);
        if (mounted) showToast(error instanceof Error ? error.message : 'Could not load shared online classes.');
      });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const handleGoogleConnect = async () => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setGoogleUser(res.user);
        showToast(`Connected as ${res.user.displayName || res.user.email}`);
      }
    } catch (err: any) {
      console.error('Google Auth Failed:', err);
      setAuthError(err.message || 'Failed to authenticate with Google. Please retry.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleGoogleDisconnect = async () => {
    try {
      await googleSignOut();
      setGoogleUser(null);
      showToast('Disconnected Google account.');
    } catch (err: any) {
      console.error('Sign out error:', err);
    }
  };

  // Launch Instant Google Meet Space
  const handleStartInstantMeet = async () => {
    if (!googleUser) {
      handleGoogleConnect();
      return;
    }

    setIsCreatingSession(true);
    try {
      const title = instantTopic.trim()
        ? `Grade ${grade} ${SUBJECT_CONFIG[instantSubject]?.title}: ${instantTopic.trim()}`
        : `Grade ${grade} ${SUBJECT_CONFIG[instantSubject]?.title} Live Online Lesson`;

      const meetResult = await createInstantMeetSpace(title);

      const now = new Date();
      const end = new Date(now.getTime() + 60 * 60 * 1000);

      const newSession: OnlineClassSession = {
        id: crypto.randomUUID(),
        title,
        subjectId: instantSubject,
        grade,
        teacherName: userName || googleUser.displayName || 'Faculty Educator',
        teacherEmail: googleUser.email || userEmail,
        meetUrl: meetResult.meetUrl,
        meetingCode: meetResult.meetingCode,
        googleSpaceName: meetResult.name,
        scheduledStartTime: now.toISOString(),
        scheduledEndTime: end.toISOString(),
        status: 'live',
        topicTitle: instantTopic || 'Interactive CBC Lesson',
        createdAt: now.toISOString(),
      };

      await persistOnlineClass(newSession);
      const updated = [newSession, ...sessions.filter((item) => item.id !== newSession.id)];
      setSessions(updated);
      cacheOnlineClasses(updated);

      setShowInstantModal(false);
      setInstantTopic('');
      showToast('Live Google Meet space created successfully!');

      // Open Meet in a new tab for host
      window.open(meetResult.meetUrl, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      console.error('Failed to create instant Google Meet:', err);
      showToast(err.message || 'Could not launch Google Meet room. Please check permissions.');
    } finally {
      setIsCreatingSession(false);
    }
  };

  // Schedule Future Google Meet Lesson via Calendar
  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setScheduleError(null);
    if (!googleUser) {
      handleGoogleConnect();
      return;
    }

    if (!scheduleForm.title.trim()) {
      setScheduleError('Please specify a lesson title.');
      showToast('Please specify a lesson title.');
      return;
    }

    if (isLoadingLearners || learnerLoadError || classLearners.length === 0) {
      const message = learnerLoadError || `No active learners were found in Grade ${scheduleGrade}. Please check the class roster.`;
      setScheduleError(message);
      showToast(message);
      return;
    }
    const invitedLearners = scheduleAllStudents
      ? classLearners
      : classLearners.filter((learner) => selectedLearnerIds.includes(learner.id));
    if (invitedLearners.length === 0) {
      setScheduleError('Select all students or choose at least one learner for this lesson.');
      showToast('Select all students or choose at least one learner for this lesson.');
      return;
    }
    const learnerEmails = invitedLearners.map((learner) => learner.email.trim()).filter(Boolean);
    if (learnerEmails.length !== invitedLearners.length) {
      const message = 'One or more selected learners do not have an email address for the Google Calendar invitation. Update their profiles first.';
      setScheduleError(message);
      showToast(message);
      return;
    }

    setIsCreatingSession(true);
    try {
      const startDateTime = new Date(`${scheduleForm.startDate}T${scheduleForm.startTime}:00`).toISOString();

      const newSession = await scheduleMeetClass({
        title: scheduleForm.title.trim(),
        description: scheduleForm.description.trim() || `CBC Grade ${scheduleGrade} live online lesson.`,
        subjectId: scheduleForm.subjectId,
        grade: scheduleGrade,
        startTime: startDateTime,
        durationMinutes: Number(scheduleForm.durationMinutes) || 45,
        teacherName: userName || googleUser.displayName || 'Faculty Educator',
        teacherEmail: googleUser.email || userEmail,
        learnerEmails,
        targetAllLearners: scheduleAllStudents,
        targetLearnerIds: scheduleAllStudents ? [] : invitedLearners.map((learner) => learner.id),
      });

      const updated = [newSession, ...sessions.filter((s) => s.id !== newSession.id)];
      setSessions(updated);
      setShowScheduleModal(false);
      setScheduleGrade(grade);
      setScheduleAllStudents(true);
      setSelectedLearnerIds([]);
      setScheduleForm({
        title: '',
        subjectId: currentSubject,
        topicTitle: '',
        ...getDefaultScheduleSlot(),
        durationMinutes: 45,
        description: '',
      });
      showToast('Online class scheduled with Google Meet video link!');
    } catch (err: any) {
      console.error('Failed to schedule class:', err);
      const message = err instanceof Error ? err.message : 'Scheduling failed. Please verify Google Calendar access and WazaSchool save permissions.';
      setScheduleError(message);
      showToast(message);
    } finally {
      setIsCreatingSession(false);
    }
  };

  // End or Delete an Online Class
  const confirmDeleteSession = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    try {
      await removeOnlineClass(target);
      const calendarRemoved = target.calendarEventId
        ? await deleteScheduledClassEvent(target.calendarEventId)
        : true;
      const updated = sessions.filter((session) => session.id !== target.id);
      setSessions(updated);
      cacheOnlineClasses(updated);
      setDeleteTarget(null);
      showToast(calendarRemoved
        ? 'Class session removed from WazaSchool.'
        : 'Class removed from WazaSchool, but its Google Calendar event could not be deleted.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not remove the class session.');
    }
  };

  const handleCopyLink = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedMeetId(id);
    showToast('Google Meet link copied to clipboard!');
    setTimeout(() => setCopiedMeetId(null), 3000);
  };

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (filterSubject !== 'all' && s.subjectId !== filterSubject) return false;
      return true;
    });
  }, [sessions, filterSubject]);

  const liveSessions = useMemo(() => {
    return filteredSessions.filter((s) => s.status === 'live');
  }, [filteredSessions]);

  const upcomingSessions = useMemo(() => {
    return filteredSessions.filter((s) => s.status === 'upcoming');
  }, [filteredSessions]);

  const canManageClasses = role === 'teacher' || role === 'admin' || role === 'super_admin';

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-300">
      {/* Toast Notification */}
      {toastMessage && (
        <div role="status" aria-live="polite" className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-[100] sm:max-w-lg bg-slate-950 text-white px-5 py-4 rounded-2xl shadow-2xl border border-slate-600 flex items-start gap-3 animate-in slide-in-from-bottom-5 pointer-events-none">
          {scheduleError && toastMessage === scheduleError
            ? <AlertCircle className="w-5 h-5 text-rose-300 shrink-0" />
            : <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
          <span className="text-xs font-bold leading-relaxed">{toastMessage}</span>
        </div>
      )}

      {/* 1. Header Banner */}
      <div className="waza-card p-6 sm:p-7 bg-gradient-to-r from-blue-700 via-indigo-700 to-emerald-700 text-white rounded-3xl border border-white/20 shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-80 bg-white/5 blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-white font-extrabold text-xs tracking-wider border border-white/25">
              <Video className="w-3.5 h-3.5 text-emerald-300" />
              <span>Google Meet Online Classroom</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Live Interactive CBC Virtual Lessons
            </h1>
            <p className="text-xs sm:text-sm text-blue-100 max-w-2xl leading-relaxed">
              Connect teachers and learners with HD Google Meet video conferences, synchronized whiteboards, and real-time curriculum explanations.
            </p>
          </div>

          {/* Google Auth Status / Sign-in */}
          <div className="shrink-0 flex flex-col items-start md:items-end gap-2.5">
            {googleUser ? (
              <div className="flex items-center gap-3 bg-white/15 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/25 shadow-xs">
                {googleUser.photoURL ? (
                  <img
                    src={googleUser.photoURL}
                    alt={googleUser.displayName || 'Google Account'}
                    className="w-8 h-8 rounded-full border border-white/40"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-emerald-500 text-white font-bold flex items-center justify-center text-xs">
                    {googleUser.displayName?.charAt(0) || 'G'}
                  </div>
                )}
                <div className="text-left">
                  <div className="text-xs font-bold text-white truncate max-w-[150px]">
                    {googleUser.displayName || 'Google Account'}
                  </div>
                  <div className="text-[10px] text-emerald-200 flex items-center gap-1 font-mono">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Meet &amp; Calendar Linked</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleGoogleDisconnect}
                  className="text-[10px] text-white/70 hover:text-white underline cursor-pointer ml-1"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <div>
                <button
                  type="button"
                  onClick={handleGoogleConnect}
                  disabled={isAuthenticating}
                  className="flex items-center gap-2.5 px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 rounded-xl font-bold text-xs shadow-md transition-all cursor-pointer border border-slate-200 hover:shadow-lg disabled:opacity-50"
                >
                  <svg className="w-4 h-4" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                  <span>{isAuthenticating ? 'Connecting...' : 'Sign in with Google'}</span>
                </button>
                {authError && (
                  <p className="text-[11px] text-rose-200 mt-1 max-w-[200px] text-right font-medium">
                    {authError}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Teacher Action Row */}
        {canManageClasses && (
          <div className="mt-5 pt-4 border-t border-white/20 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowInstantModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-extrabold text-xs rounded-xl shadow-sm transition-all cursor-pointer"
            >
              <Radio className="w-4 h-4 animate-pulse" />
              <span>Start Instant Google Meet</span>
            </button>

            <button
              type="button"
              onClick={() => { setScheduleError(null); setShowScheduleModal(true); }}
              className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white font-extrabold text-xs rounded-xl border border-white/30 transition-all cursor-pointer"
            >
              <CalendarDays className="w-4 h-4 text-cyan-200" />
              <span>Schedule Online Lesson</span>
            </button>

            {onNavigateToWhiteboard && (
              <button
                type="button"
                onClick={onNavigateToWhiteboard}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 text-blue-100 hover:text-white text-xs font-bold rounded-xl transition-all cursor-pointer ml-auto"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Open Lesson Whiteboard</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 2. Subject Filter & Stats Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setFilterSubject('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filterSubject === 'all'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            All Subjects ({sessions.length})
          </button>
          {(['mathematics', 'integrated_science', 'pre_technical'] as SubjectId[]).map((subId) => {
            const count = sessions.filter((s) => s.subjectId === subId).length;
            const config = SUBJECT_CONFIG[subId];
            return (
              <button
                key={subId}
                type="button"
                onClick={() => setFilterSubject(subId)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                  filterSubject === subId
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {config.title} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500 font-medium self-end sm:self-auto">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="font-bold text-slate-800">{liveSessions.length} Live Now</span>
          </span>
          <span>·</span>
          <span>{upcomingSessions.length} Scheduled</span>
        </div>
      </div>

      {/* 3. LIVE SESSIONS SECTION */}
      {liveSessions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-rose-600 font-black text-sm uppercase tracking-wider">
            <Radio className="w-4 h-4 animate-pulse" />
            <span>Currently Active Live Online Classes</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {liveSessions.map((session) => {
              const subConfig = SUBJECT_CONFIG[session.subjectId] || SUBJECT_CONFIG.mathematics;
              return (
                <div
                  key={session.id}
                  className="waza-card p-5 bg-gradient-to-br from-white to-emerald-50/50 rounded-3xl border-2 border-emerald-400 shadow-md space-y-4 relative overflow-hidden"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-extrabold text-[10px] tracking-wider uppercase animate-pulse">
                          ● Live Class
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${subConfig.badgeBg}`}>
                          {subConfig.title}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                        {session.title}
                      </h3>
                      <p className="text-xs text-slate-600">
                        Educator: <strong className="text-slate-800">{session.teacherName}</strong>
                      </p>
                    </div>

                    <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <Video className="w-5 h-5" />
                    </div>
                  </div>

                  {session.topicTitle && (
                    <div className="p-3 bg-white rounded-xl border border-emerald-200/80 text-xs text-slate-700 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="font-medium truncate">{session.topicTitle}</span>
                    </div>
                  )}

                  <div className="pt-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono">
                      <span>Code:</span>
                      <strong className="text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md font-bold">
                        {session.meetingCode || 'meet.google'}
                      </strong>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyLink(session.meetUrl, session.id)}
                        className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                        title="Copy Meet Link"
                      >
                        {copiedMeetId === session.id ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>

                      <a
                        href={session.meetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer"
                      >
                        <span>Join Google Meet</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. UPCOMING SCHEDULED CLASSES */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-600" />
            <h2 className="text-base font-extrabold text-slate-900">Scheduled Online Lessons</h2>
          </div>
          <span className="text-xs text-slate-500">
            {upcomingSessions.length} classes on schedule
          </span>
        </div>

        {upcomingSessions.length === 0 ? (
          <div className="waza-card p-10 bg-white rounded-3xl border border-slate-200 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
              <Calendar className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">No upcoming online classes scheduled yet</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {canManageClasses
                ? 'Schedule a lesson to synchronize with Google Calendar and automatically generate a Google Meet video link for your learners.'
                : 'Your educators have not scheduled any upcoming live lessons yet. Check back soon or join instant classes when they launch.'}
            </p>
            {canManageClasses && (
              <button
                type="button"
                onClick={() => setShowScheduleModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer mt-2"
              >
                <Plus className="w-4 h-4" />
                <span>Schedule First Lesson</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {upcomingSessions.map((session) => {
              const subConfig = SUBJECT_CONFIG[session.subjectId] || SUBJECT_CONFIG.mathematics;
              const startDate = new Date(session.scheduledStartTime);
              const formattedDate = startDate.toLocaleDateString(undefined, {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              });
              const formattedTime = startDate.toLocaleTimeString(undefined, {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={session.id}
                  className="waza-card p-5 bg-white rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-300 transition-all"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${subConfig.badgeBg}`}>
                        {subConfig.title}
                      </span>
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{formattedDate} · {formattedTime}</span>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                        {session.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Teacher: <span className="font-semibold text-slate-700">{session.teacherName}</span>
                      </p>
                    </div>

                    {session.description && (
                      <p className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                        {session.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyLink(session.meetUrl, session.id)}
                        className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                        title="Copy Meet Link"
                      >
                        {copiedMeetId === session.id ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>

                      {canManageClasses && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(session)}
                          className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Remove Class"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <a
                      href={session.meetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Join Meet</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. Online Learning Best Practice Guidelines */}
      <div className="waza-card p-6 bg-slate-50 rounded-3xl border border-slate-200 space-y-3">
        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
          <Shield className="w-4 h-4 text-blue-600" />
          <span>CBC Online Classroom Guidelines</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600">
          <div className="p-3 bg-white rounded-2xl border border-slate-200 space-y-1">
            <strong className="text-slate-800 block">Camera &amp; Audio</strong>
            <p>Ensure microphones are muted upon joining. Use headset audio to prevent feedback during live lessons.</p>
          </div>
          <div className="p-3 bg-white rounded-2xl border border-slate-200 space-y-1">
            <strong className="text-slate-800 block">Interactive Exercises</strong>
            <p>Keep your CBC whiteboard solver or workbook open alongside Google Meet to follow along with step-by-step proofs.</p>
          </div>
          <div className="p-3 bg-white rounded-2xl border border-slate-200 space-y-1">
            <strong className="text-slate-800 block">Google Calendar Sync</strong>
            <p>Scheduled sessions automatically generate Google Calendar reminders so learners never miss an online lecture.</p>
          </div>
        </div>
      </div>

      {/* --- MODAL: START INSTANT MEET --- */}
      {showInstantModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="waza-card max-w-md w-full bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Radio className="w-4 h-4" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900">Start Instant Google Meet</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowInstantModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Select Subject Area
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['mathematics', 'integrated_science', 'pre_technical'] as SubjectId[]).map((subId) => (
                    <button
                      key={subId}
                      type="button"
                      onClick={() => setInstantSubject(subId)}
                      className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer truncate ${
                        instantSubject === subId
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {SUBJECT_CONFIG[subId].title}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Lesson Topic / Concept Focus
                </label>
                <input
                  type="text"
                  value={instantTopic}
                  onChange={(e) => setInstantTopic(e.target.value)}
                  placeholder="e.g. Solving Linear Inequalities Step-by-Step"
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 text-[11px] text-emerald-800 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Launching will generate an active Google Meet video space and open the meeting in a new tab. All enrolled Grade {grade} learners will immediately see the class as <strong>Live Now</strong>.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowInstantModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStartInstantMeet}
                disabled={isCreatingSession}
                className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                <Video className="w-4 h-4" />
                <span>{isCreatingSession ? 'Generating Room...' : 'Launch Live Meet'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: SCHEDULE ONLINE LESSON --- */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <form
            onSubmit={handleScheduleSubmit}
            className="waza-card max-w-lg w-full bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900">Schedule Online Lesson</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            {scheduleError && (
              <div role="alert" aria-live="assertive" className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-3 text-xs font-semibold leading-relaxed text-rose-800">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{scheduleError}</span>
                </div>
              </div>
            )}

            <div className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Class / Grade *
                </label>
                <select
                  value={scheduleGrade}
                  onChange={(e) => setScheduleGrade(Number(e.target.value))}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-medium"
                >
                  <option value={7}>Grade 7</option>
                  <option value={8}>Grade 8</option>
                  <option value={9}>Grade 9</option>
                </select>
                <p className="text-[11px] text-slate-500 mt-1">Choose the class first, then choose who should receive the lesson invitation.</p>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Lesson Title *
                </label>
                <input
                  type="text"
                  required
                  value={scheduleForm.title}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, title: e.target.value })}
                  placeholder="e.g. Grade 7 Mathematics: Linear Equations and Problem Solving"
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Subject Area
                  </label>
                  <select
                    value={scheduleForm.subjectId}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, subjectId: e.target.value as SubjectId })}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-medium"
                  >
                    <option value="mathematics">Mathematics</option>
                    <option value="integrated_science">Integrated Science</option>
                    <option value="pre_technical">Pre-Technical Studies</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Duration (Minutes)
                  </label>
                  <select
                    value={scheduleForm.durationMinutes}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, durationMinutes: Number(e.target.value) })}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-medium"
                  >
                    <option value={30}>30 Minutes</option>
                    <option value={45}>45 Minutes (Standard Lesson)</option>
                    <option value={60}>60 Minutes (Double Period)</option>
                    <option value={90}>90 Minutes (Revision Seminar)</option>
                  </select>
                </div>
              </div>

              <section className="rounded-2xl border border-slate-200 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-900">Students for this lesson</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">Grade {scheduleGrade} · {isLoadingLearners ? 'Loading class roster…' : `${classLearners.length} active students`}</p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 shrink-0">
                    <input
                      type="checkbox"
                      checked={scheduleAllStudents}
                      disabled={isLoadingLearners || classLearners.length === 0}
                      onChange={(e) => {
                        setScheduleAllStudents(e.target.checked);
                        if (e.target.checked) setSelectedLearnerIds([]);
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    All students
                  </label>
                </div>
                {isLoadingLearners ? (
                  <p className="text-xs text-slate-500 py-3">Loading learners for Grade {scheduleGrade}…</p>
                ) : learnerLoadError ? (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
                    Could not load this class roster. {learnerLoadError}
                  </p>
                ) : classLearners.length === 0 ? (
                  <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3">No active learners were found in Grade {scheduleGrade}.</p>
                ) : (
                  <>
                    {!scheduleAllStudents && <p className="text-[11px] text-blue-700">Check each learner you want to invite.</p>}
                    <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-100">
                      {classLearners.map((learner) => (
                        <label key={learner.id} className="flex items-center gap-3 px-3 py-2.5 hover:bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={scheduleAllStudents || selectedLearnerIds.includes(learner.id)}
                            disabled={scheduleAllStudents}
                            onChange={(e) => {
                              setScheduleAllStudents(false);
                              setSelectedLearnerIds((current) =>
                                e.target.checked
                                  ? [...current, learner.id]
                                  : current.filter((id) => id !== learner.id)
                              );
                            }}
                            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-semibold text-slate-800 truncate">{learner.full_name}</span>
                            <span className="block text-[10px] text-slate-500 truncate">{learner.email || 'No email address on profile'}</span>
                          </span>
                          {learner.stream && <span className="text-[10px] text-slate-500 shrink-0">{learner.stream}</span>}
                        </label>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {scheduleAllStudents
                        ? `All ${classLearners.length} students will be invited through Google Calendar.`
                        : `${selectedLearnerIds.filter((id) => classLearners.some((learner) => learner.id === id)).length} student(s) selected.`}
                    </p>
                  </>
                )}
              </section>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={scheduleForm.startDate}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, startDate: e.target.value })}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Time (EAT)
                  </label>
                  <input
                    type="time"
                    required
                    value={scheduleForm.startTime}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, startTime: e.target.value })}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Lesson Agenda &amp; Teacher Notes
                </label>
                <textarea
                  rows={3}
                  value={scheduleForm.description}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, description: e.target.value })}
                  placeholder="Outline the concepts covered, exercises to bring, and expectations for the live session."
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium resize-none"
                />
              </div>

              <div className="p-3 bg-blue-50 rounded-2xl border border-blue-200 text-[11px] text-blue-900 flex items-start gap-2">
                <CalendarDays className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  This automatically creates an event on your <strong>Google Calendar</strong> with an attached <strong>Google Meet</strong> link and syncs it with the class timetable.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreatingSession}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>{isCreatingSession ? 'Saving to Calendar...' : 'Confirm & Schedule'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* --- MODAL: CONFIRM DELETION (WORKSPACE MANDATORY DESTRUCTIVE DIALOG) --- */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="waza-card max-w-md w-full bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Cancel Online Class</h3>
                <p className="text-xs text-slate-500">Google Calendar &amp; Meet Synchronization</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to cancel and remove <strong>"{deleteTarget.title}"</strong>?
              {deleteTarget.calendarEventId && ' This will also remove the scheduled event from your linked Google Calendar.'}
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Keep Class
              </button>
              <button
                type="button"
                onClick={confirmDeleteSession}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};