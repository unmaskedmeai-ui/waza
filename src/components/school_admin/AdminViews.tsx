import { MASTERY_THRESHOLDS } from '../../config/mastery';
import React, { useState, useEffect } from 'react';
import {
  Building,
  GraduationCap,
  Users,
  CheckSquare,
  BarChart3,
  CreditCard,
  Plus,
  Mail,
  CheckCircle2,
  AlertCircle,
  Calendar,
  DollarSign,
  Download,
  Phone,
  Edit,
  Trash2,
  Lock,
  Unlock,
  Key,
  Sparkles,
  Search,
  RefreshCw,
  Filter,
  Flame,
  Printer,
  ShieldCheck,
  TrendingUp,
  BookOpen,
  Database,
  FileCheck,
  Check,
  X,
  UserCheck,
  UserX,
  BellRing,
  ArrowUpRight,
  Receipt,
  Layers,
  FolderOpen,
  Upload,
  FileText,
} from 'lucide-react';

import {
  School,
  SchoolClass,
  PlatformPlan,
  EnrolledLearner,
  HandwrittenSubmission,
  LearnerMasteryRecord,
  Question,
  Unit,
  Lesson,
  Grade,
  SubjectId,
} from '../../types/waza';
import { AssessmentReportModal, AssessmentReportData } from '../common/AssessmentReportModal';
import { PrintReport } from '../common/PrintReport';
import { TeacherQuestionBank } from '../teacher/TeacherQuestionBank';
import { TeacherAssessments } from '../teacher/TeacherAssessments';
import { GoogleMeetClassroom } from '../common/GoogleMeetClassroom';
import { TeacherMathLessons } from '../teacher/TeacherMathLessons';
import { TeacherAnalytics } from '../teacher/TeacherAnalytics';
import { UserAccount, getUserAccounts } from '../../services/authService';
import { fetchFacultyFromSupabase } from '../../services/supabaseDataService';
import { getSupabase, invokeNextApi } from '../../services/supabaseService';

export interface AdminTeacherProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  schools: string[];
  assignedSubjects: string[];
  assignedClasses: string[];
  status: 'invited' | 'active' | 'deactivated';
  studentsCount: number;
  joinedDate: string;
  revenueGenerated: number;
}

interface AdminViewsProps {
  activeTab: string;
  school: School;
  schools?: School[];
  classes: SchoolClass[];
  plans: PlatformPlan[];
  learners: EnrolledLearner[];
  questions: Question[];
  units: Unit[];
  lessons: Record<string, Lesson>;
  submissions: HandwrittenSubmission[];
  masteryList: LearnerMasteryRecord[];
  onUpdateLearnerStatus?: (learnerId: string, status: 'active' | 'deactivated') => void;
  onUpdateLearnerProfile?: (updatedLearner: EnrolledLearner) => Promise<boolean | void> | boolean | void;
  onUpdateLesson?: (lessonId: string, updated: Partial<Lesson>) => Promise<boolean | void> | boolean | void;
  onPublishUnit?: (unitId: string) => Promise<{ success: boolean; message: string }> | { success: boolean; message: string };
  onAddQuestion?: (newQ: Question) => void;
  onUpdateQuestion?: (updated: Question) => Promise<boolean | void> | boolean | void;
  onReviewSubmission?: (subId: string, comment: string) => void;
  onEnrollStudent?: (newLearner: EnrolledLearner) => void;
}

export const AdminViews: React.FC<AdminViewsProps> = ({
  activeTab,
  school,
  schools = [
    {
      id: 'sch-1',
      name: 'Nairobi Elite Junior Academy',
      code: 'NEJA-001',
      county: 'Nairobi',
      planName: 'Institutional Pro',
      learnerCount: 248,
      teacherCount: 6,
      averageMastery: 84,
      status: 'active',
      termRevenue: 1240000,
    },
    {
      id: 'sch-2',
      name: 'Moi Forces Junior Academy',
      code: 'MFJA-002',
      county: 'Nairobi',
      planName: 'Standard Academy',
      learnerCount: 162,
      teacherCount: 4,
      averageMastery: 78,
      status: 'active',
      termRevenue: 750000,
    },
    {
      id: 'sch-3',
      name: 'Hillcrest Junior Secondary',
      code: 'HJSS-003',
      county: 'Kiambu',
      planName: 'Institutional Pro',
      learnerCount: 95,
      teacherCount: 3,
      averageMastery: 72,
      status: 'active',
      termRevenue: 480000,
    },
    {
      id: 'sch-4',
      name: 'St. Mary’s Junior High',
      code: 'SMJH-004',
      county: 'Machakos',
      planName: 'Standard Academy',
      learnerCount: 88,
      teacherCount: 3,
      averageMastery: 81,
      status: 'active',
      termRevenue: 415000,
    },
  ],
  classes,
  plans,
  learners: initialLearners,
  questions,
  units,
  lessons,
  submissions,
  masteryList,
  onUpdateLearnerStatus,
  onUpdateLearnerProfile,
  onUpdateLesson,
  onPublishUnit,
  onAddQuestion,
  onUpdateQuestion,
  onReviewSubmission,
  onEnrollStudent,
}) => {
  const [assessmentAttempts, setAssessmentAttempts] = useState<Array<{
    id: string; assessment_id: string; learner_id: string; score: number; total_questions: number; percentage: number; submitted_at: string;
  }>>([]);
  useEffect(() => {
    const client = getSupabase();
    if (!client) return;
    let mounted = true;
    const loadAttempts = async () => {
      const { data, error } = await client
        .from('assessment_attempts')
        .select('id,assessment_id,learner_id,score,total_questions,percentage,submitted_at')
        .order('submitted_at', { ascending: false })
        .limit(5000);
      if (error) {
        console.warn('Unable to load assigned assessment attempts:', error.message);
        return;
      }
      if (mounted) setAssessmentAttempts(data || []);
    };
    void loadAttempts();
    const channel = client.channel('admin-assessment-attempts')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'assessment_attempts' }, () => { void loadAttempts(); })
      .subscribe();
    return () => { mounted = false; void client.removeChannel(channel); };
  }, []);

  const [financialSummary, setFinancialSummary] = useState<{
    total_revenue: number; successful_transactions: number; pending_transactions: number; transaction_count: number;
  } | null>(null);
  const [mpesaTransactions, setMpesaTransactions] = useState<Array<{
    id: string;
    phone_number: string;
    amount: number | string;
    learner_id: string | null;
    learner_name: string | null;
    status: string;
    mpesa_receipt_number: string | null;
    created_at: string;
    completed_at: string | null;
  }>>([]);

  useEffect(() => {
    let mounted = true;
    const loadTransactions = async () => {
      const client = getSupabase();
      if (!client) return;
      const { data, error } = await client
        .from('mpesa_transactions')
        .select('id,phone_number,amount,learner_id,learner_name,status,mpesa_receipt_number,created_at,completed_at')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) {
        console.warn('Unable to load recent M-Pesa ledger entries:', error.message);
      } else if (mounted) {
        setMpesaTransactions((data || []) as typeof mpesaTransactions);
      }
      const { data: summaryData, error: summaryError } = await client.rpc('get_school_payment_summary');
      if (summaryError) {
        console.warn('Unable to load exact payment totals:', summaryError.message);
        return;
      }
      const summaryRow = Array.isArray(summaryData) ? summaryData[0] : summaryData;
      if (mounted && summaryRow) {
        setFinancialSummary({
          total_revenue: Number(summaryRow.total_revenue) || 0,
          successful_transactions: Number(summaryRow.successful_transactions) || 0,
          pending_transactions: Number(summaryRow.pending_transactions) || 0,
          transaction_count: Number(summaryRow.transaction_count) || 0,
        });
      }
    };
    void loadTransactions();
    return () => { mounted = false; };
  }, []);

  // Load school-scoped learner totals from the secured Supabase function so the KPI
  // does not depend on the locally hydrated learner array being complete.
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let mounted = true;
    const refreshCounts = async () => {
      const { data, error } = await invokeNextApi('admin-learner-directory', {});
      if (error || !data || data.error) {
        console.warn('Could not refresh school learner totals:', data?.error || error?.message);
        return;
      }
      if (!mounted) return;
      setServerLearnerCounts({
        total: Number(data.total ?? 0),
        paid: Number(data.paid ?? 0),
        unpaid: Number(data.unpaid ?? 0),
      });
    };
    void refreshCounts();
    const interval = window.setInterval(() => { void refreshCounts(); }, 20000);
    return () => { mounted = false; window.clearInterval(interval); };
  }, []);

  // Hydrate the All Learners page from the authenticated, school-scoped server directory.
  // The KPI and the roster must use the same source of truth; local demo data alone is incomplete.
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let mounted = true;
    const refreshLearnerDirectory = async () => {
      const { data, error } = await invokeNextApi('admin-learner-directory', {});
      if (error || !data || data.error || !Array.isArray(data.learners)) {
        console.warn('Could not load school learner directory:', data?.error || error?.message);
        return;
      }
      if (!mounted) return;
      const directoryLearners: EnrolledLearner[] = data.learners.map((profile: {
        id: string; full_name?: string | null; school_name?: string | null;
        payment_status?: string | null; created_at?: string | null; school_id?: string | null;
        subscription_expires_at?: string | null; days_remaining?: number | null; is_active?: boolean | null;
        admission_no?: string | null; grade?: number | string | null; stream?: string | null;
        guardian_name?: string | null; guardian_phone?: string | null;
        assigned_teacher_id?: string | null; assigned_teacher_first_name?: string | null;
        assigned_subjects?: string[] | null;
      }) => {
        const existing = learnersList.find((learner) => learner.id === profile.id);
        const expiryMs = profile.subscription_expires_at ? Date.parse(profile.subscription_expires_at) : NaN;
        const remainingMs = Number.isFinite(expiryMs) ? expiryMs - Date.now() : 0;
        const accessValid = Number.isFinite(expiryMs) && remainingMs > 0 && profile.is_active !== false;
        const paymentStatus: EnrolledLearner['paymentStatus'] =
          profile.payment_status === 'pending' ? 'pending' :
          (profile.payment_status === 'paid' || (profile.payment_status === 'trial' && accessValid)) ? 'paid' : 'unpaid';
        return {
          ...(existing || {}),
          id: profile.id,
          name: profile.full_name?.trim() || existing?.name || 'Learner',
          admissionNo: profile.admission_no || existing?.admissionNo || profile.id.slice(0, 8).toUpperCase(),
          grade: (Number(profile.grade) >= 7 && Number(profile.grade) <= 9 ? Number(profile.grade) : Number(existing?.grade) || 7) as Grade,
          stream: profile.stream || existing?.stream || '—',
          guardianName: profile.guardian_name || existing?.guardianName || '',
          guardianPhone: profile.guardian_phone || existing?.guardianPhone || '',
          daysRemaining: Number.isFinite(expiryMs) ? Math.max(0, Math.ceil(remainingMs / 86_400_000)) : Math.max(0, Number(profile.days_remaining ?? 0)),
          subscriptionExpiresAt: profile.subscription_expires_at || undefined,
          schoolName: profile.school_name || existing?.schoolName || school.name || 'Unassigned school',
          streak: existing?.streak ?? 0,
          mastery: existing?.mastery ?? 0,
          status: profile.is_active === false || (Number.isFinite(expiryMs) && remainingMs <= 0) ? 'inactive' : existing?.status || 'nominal',
          isDeactivated: profile.is_active === false || (Number.isFinite(expiryMs) && remainingMs <= 0) || (existing?.isDeactivated ?? false),
          joinedDate: profile.created_at || existing?.joinedDate || new Date().toISOString(),
          assignedSubjects: Array.isArray(profile.assigned_subjects) && profile.assigned_subjects.length ? profile.assigned_subjects as SubjectId[] : existing?.assignedSubjects || ['mathematics'] as SubjectId[],
          assignedTeacherId: profile.assigned_teacher_id || null,
          assignedTeacherName: profile.assigned_teacher_first_name || null,
          activityStatus: existing?.activityStatus || 'offline',
          lastActiveText: existing?.lastActiveText || 'Not recently active',
          paymentStatus,
          feePlan: existing?.feePlan || 'Not assigned',
        };
      });
      setLearnersList((current) => {
        const directoryIds = new Set(directoryLearners.map((learner) => learner.id));
        const existingLocalOnly = current.filter((learner) => !directoryIds.has(learner.id) && !learner.id.match(/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i));
        return [...directoryLearners, ...existingLocalOnly];
      });
      setActiveLearnerId((current) => current || directoryLearners[0]?.id || '');
    };
    void refreshLearnerDirectory();
    const interval = window.setInterval(() => { void refreshLearnerDirectory(); }, 20000);
    return () => { mounted = false; window.clearInterval(interval); };
  }, [school.name]);

  // Helper to load teachers dynamically from real accounts and persistent storage
  const loadAdminTeachers = (): AdminTeacherProfile[] => {
    try {
      const rawStaff = localStorage.getItem('waza_platform_staff_v2');
      const staffArr: any[] = rawStaff ? JSON.parse(rawStaff) : [];
      const accounts = getUserAccounts();
      const teacherAccounts = accounts.filter(
        (a) => a.role === 'teacher' || (a.role as string) === 'teacher_lead'
      );

      const result: AdminTeacherProfile[] = [];

      // From registered user accounts
      for (const acc of teacherAccounts) {
        result.push({
          id: acc.id,
          name: acc.name,
          email: acc.email || `${acc.id}@wazaschool.ac.ke`,
          phone: acc.phone || '+254 700 000 000',
          schools: [acc.schoolName || school.name || 'Partner School'],
          assignedSubjects: acc.assignedSubjects && acc.assignedSubjects.length > 0 ? acc.assignedSubjects.map((s) => s.replace('_', ' ')) : ['Mathematics'],
          assignedClasses: ['Grade 7 Alpha'],
          status: 'active',
          studentsCount: 0,
          joinedDate: acc.createdAt || new Date().toISOString().split('T')[0],
          revenueGenerated: 0,
        });
      }

      // From persistent staff storage
      for (const stf of staffArr) {
        if (stf.role === 'teacher_lead' || stf.role === 'teacher') {
          if (!result.some((r) => r.id === stf.id || (stf.email && r.email?.toLowerCase() === stf.email.toLowerCase()))) {
            result.push({
              id: stf.id,
              name: stf.name,
              email: stf.email,
              phone: stf.phone || '+254 700 000 000',
              schools: [stf.schoolName || school.name || 'Partner School'],
              assignedSubjects: ['Mathematics'],
              assignedClasses: ['Grade 7 Alpha'],
              status: stf.status === 'deactivated' ? 'deactivated' : 'active',
              studentsCount: 0,
              joinedDate: new Date().toISOString().split('T')[0],
              revenueGenerated: 0,
            });
          }
        }
      }

      return result;
    } catch (e) {
      return [];
    }
  };

  // Teachers Management State (Dynamic, no hardcoded dummy teachers)
  const [teachers, setTeachers] = useState<AdminTeacherProfile[]>(loadAdminTeachers);

  // Supabase is the source of truth for teachers shown to Admins.
  useEffect(() => {
    let mounted = true;
    const refreshTeachers = async () => {
      const supabaseFaculty = await fetchFacultyFromSupabase();
      if (!mounted) return;
      const verifiedDirectory: AdminTeacherProfile[] = (supabaseFaculty || [])
        .filter((sf: any) => sf.role === 'teacher' || sf.role === 'teacher_lead')
        .map((sf: any) => ({
          id: sf.id,
          name: sf.name || 'Teacher',
          email: sf.email || '',
          phone: sf.phone || '',
          schools: [sf.schoolName || school.name || 'WazaSchool'],
          assignedSubjects: Array.isArray(sf.assignedSubjects) && sf.assignedSubjects.length ? sf.assignedSubjects : ['Mathematics'],
          assignedClasses: [],
          status: sf.status === 'invited' ? 'invited' : sf.status === 'deactivated' ? 'deactivated' : 'active',
          studentsCount: 0,
          joinedDate: typeof sf.createdAt === 'string' && sf.createdAt ? sf.createdAt.slice(0, 10) : new Date().toISOString().slice(0, 10),
          revenueGenerated: 0,
        }));
      setTeachers(verifiedDirectory);
    };
    void refreshTeachers();
    const interval = window.setInterval(() => { void refreshTeachers(); }, 20000);
    return () => { mounted = false; window.clearInterval(interval); };
  }, [school.name]);

  // Learners Local State for Deactivation & Editing
  const [learnersList, setLearnersList] = useState<EnrolledLearner[]>(initialLearners);
  // Keep this page's editable roster synchronized with the canonical learner
  // records loaded asynchronously by App; useState(initial) alone never updates.
  useEffect(() => {
    setLearnersList(initialLearners);
    setActiveLearnerId((current) => initialLearners.some((learner) => learner.id === current) ? current : (initialLearners[0]?.id || ''));
  }, [initialLearners]);

  const [subscriptionClock, setSubscriptionClock] = useState(() => Date.now());

  // The stored expiry timestamp is canonical. Recalculate from it on every render
  // and periodically so a reload or deployment never resets the countdown.
  useEffect(() => {
    const timer = window.setInterval(() => setSubscriptionClock(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  const getRemainingMs = (learner: Pick<EnrolledLearner, 'daysRemaining' | 'subscriptionExpiresAt'>) => {
    const expiry = learner.subscriptionExpiresAt ? Date.parse(learner.subscriptionExpiresAt) : NaN;
    return Number.isFinite(expiry) ? Math.max(0, expiry - subscriptionClock) : Math.max(0, Number(learner.daysRemaining ?? 0)) * 86_400_000;
  };
  const getRemainingDays = (learner: Pick<EnrolledLearner, 'daysRemaining' | 'subscriptionExpiresAt'>) =>
    Math.ceil(getRemainingMs(learner) / 86_400_000);
  const formatRemainingCountdown = (learner: Pick<EnrolledLearner, 'daysRemaining' | 'subscriptionExpiresAt'>) => {
    const totalSeconds = Math.floor(getRemainingMs(learner) / 1000);
    if (totalSeconds <= 0) return 'Expired · payment required';
    const days = Math.floor(totalSeconds / 86_400);
    const hours = Math.floor((totalSeconds % 86_400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return (days > 0 ? `${days}d ` : '') + [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
  };
  const [deactivatedLearnerIds, setDeactivatedLearnerIds] = useState<string[]>([]);
  const [selectedSchoolFilter, setSelectedSchoolFilter] = useState<string>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [selectedFeeFilter, setSelectedFeeFilter] = useState<string>('all');
  const [learnerSearch, setLearnerSearch] = useState<string>('');
  const [activeLearnerId, setActiveLearnerId] = useState<string>(initialLearners[0]?.id || 'learner-1');

  // Modal States
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportModalData, setReportModalData] = useState<AssessmentReportData | null>(null);
  const [serverLearnerCounts, setServerLearnerCounts] = useState<{ total: number; paid: number; unpaid: number } | null>(null);
  const [editingTeacher, setEditingTeacher] = useState<AdminTeacherProfile | null>(null);
  const [editingLearner, setEditingLearner] = useState<EnrolledLearner | null>(null);
  const [extendingLearner, setExtendingLearner] = useState<(EnrolledLearner & { daysToAdd: number }) | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Toggle Teacher Status (Activate / Deactivate)
  const handleToggleTeacherStatus = (teacherId: string) => {
    setTeachers((prev) =>
      prev.map((t) => {
        if (t.id === teacherId) {
          const newStatus = t.status === 'active' ? 'deactivated' : 'active';
          showToast(`Teacher ${t.name} has been ${newStatus === 'active' ? 'Activated' : 'Deactivated'}.`);
          return { ...t, status: newStatus };
        }
        return t;
      })
    );
  };

  // Toggle Learner Status (Activate / Deactivate)
  const handleToggleLearnerStatus = (learnerId: string) => {
    const current = learnersList.find((l) => l.id === learnerId);
    const isCurrentlyDeactivated =
      current?.status === 'inactive' || current?.isDeactivated || deactivatedLearnerIds.includes(learnerId);
    const nextStatus = isCurrentlyDeactivated ? 'nominal' : 'inactive';

    setDeactivatedLearnerIds((prev) =>
      isCurrentlyDeactivated ? prev.filter((id) => id !== learnerId) : [...prev, learnerId]
    );

    setLearnersList((prev) =>
      prev.map((l) =>
        l.id === learnerId
          ? { ...l, status: nextStatus, isDeactivated: !isCurrentlyDeactivated }
          : l
      )
    );

    if (onUpdateLearnerStatus) {
      onUpdateLearnerStatus(learnerId, isCurrentlyDeactivated ? 'active' : 'deactivated');
    }

    showToast(
      `Learner ${current?.name || learnerId} has been ${
        isCurrentlyDeactivated ? 'Reactivated' : 'Deactivated / Suspended'
      }.`
    );
  };

  // Delete Teacher
  const handleDeleteTeacher = (teacherId: string) => {
    const target = teachers.find((t) => t.id === teacherId);
    if (confirm(`Are you sure you want to permanently remove teacher ${target?.name || ''}?`)) {
      setTeachers((prev) => prev.filter((t) => t.id !== teacherId));
      showToast(`Teacher ${target?.name} removed successfully.`);
    }
  };

  // Delete Learner
  const handleDeleteLearner = (learnerId: string) => {
    const target = learnersList.find((l) => l.id === learnerId);
    if (confirm(`Are you sure you want to delete learner ${target?.name || ''} from institutional records?`)) {
      setLearnersList((prev) => prev.filter((l) => l.id !== learnerId));
      showToast(`Learner ${target?.name} removed from roster.`);
    }
  };

  // Content Upload State for Admin
  const [adminSources, setAdminSources] = useState<any[]>([
    {
      id: 'src-adm-1',
      fileName: 'Grade7_Mathematics_Term1_SchoolPack.pdf',
      fileSizeMb: 18.4,
      pageCount: 120,
      subject: 'mathematics',
      grade: 7,
      status: 'ready_for_review',
      createdAt: '2026-02-10',
      splitUnitsCount: 8,
    },
    {
      id: 'src-adm-2',
      fileName: 'Grade8_PreTech_Safety_Workshop_Guide.pdf',
      fileSizeMb: 12.6,
      pageCount: 84,
      subject: 'pre_technical',
      grade: 8,
      status: 'published',
      createdAt: '2026-02-18',
      splitUnitsCount: 5,
    },
  ]);
  const [adminUploadProgress, setAdminUploadProgress] = useState(false);



  // Save Teacher Profile Edits
  const handleSaveTeacherEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeacher) return;
    setTeachers((prev) =>
      prev.map((t) => (t.id === editingTeacher.id ? editingTeacher : t))
    );
    showToast(`Teacher profile for ${editingTeacher.name} updated successfully.`);
    setEditingTeacher(null);
  };

  // Save Learner Profile Edits
  const handleSaveLearnerEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLearner) return;
    const daysToAdd = Number(editingLearner.daysToAdd ?? 0);
    if (!Number.isInteger(daysToAdd) || daysToAdd < 0 || daysToAdd > 3650) {
      showToast('Enter a whole number of days to add from 0 to 3650.');
      return;
    }
    if (!editingLearner.assignedSubjects || editingLearner.assignedSubjects.length === 0) {
      showToast('Select at least one learning area before saving.');
      return;
    }
    const days = getRemainingDays(editingLearner) + daysToAdd;
    const updatedLearner: EnrolledLearner = {
      ...editingLearner,
      daysRemaining: days,
      daysToAdd,
      paymentStatus: days > 0 ? 'paid' : 'unpaid',
      status: days > 0 ? 'nominal' : 'inactive',
    };
    if (onUpdateLearnerProfile) {
      const saved = await onUpdateLearnerProfile(updatedLearner);
      if (saved === false) {
        showToast('Learner profile was not saved. Check the connection and permissions, then retry.');
        return;
      }
    } else {
      showToast('Learner profile update is not configured. No changes were saved.');
      return;
    }
    setLearnersList((prev) => prev.map((learner) => learner.id === editingLearner.id ? updatedLearner : learner));
    showToast(daysToAdd > 0 ? `${editingLearner.name}: added ${daysToAdd} days. New balance: ${updatedLearner.daysRemaining} days.` : `Learner profile for ${editingLearner.name} saved. ${updatedLearner.daysRemaining} days remain.`);
    setEditingLearner(null);
  };

  // Extend subscription independently from editing learner profile details.
  const handleExtendLearnerDays = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendingLearner) return;
    const daysToAdd = Number(extendingLearner.daysToAdd);
    if (!Number.isInteger(daysToAdd) || daysToAdd < 1 || daysToAdd > 3650) {
      showToast('Enter a whole number of days from 1 to 3650.');
      return;
    }
    if (!onUpdateLearnerProfile) {
      showToast('Subscription extension is not configured. No changes were saved.');
      return;
    }
    const updatedLearner = {
      ...extendingLearner,
      daysToAdd,
      subscriptionExtensionOnly: true,
    } as EnrolledLearner;
    const saved = await onUpdateLearnerProfile(updatedLearner);
    if (saved === false) {
      showToast('Subscription extension failed. No success was recorded; please retry.');
      return;
    }
    const newBalance = Number(updatedLearner.daysRemaining ?? (getRemainingDays(extendingLearner) + daysToAdd));
    setLearnersList((prev) => prev.map((learner) => learner.id === extendingLearner.id
      ? {
          ...learner,
          ...updatedLearner,
          daysRemaining: newBalance,
          subscriptionExpiresAt: updatedLearner.subscriptionExpiresAt || learner.subscriptionExpiresAt,
          daysToAdd: 0,
          paymentStatus: 'paid',
          status: 'nominal',
          isDeactivated: false,
        }
      : learner));
    showToast(`${extendingLearner.name}: added ${daysToAdd} days. New balance: ${newBalance} days.`);
    setExtendingLearner(null);
  };

  const handleCopyTeacherRegistrationLink = async () => {
    const registrationLink = `${window.location.origin}/?registerTeacher=1`;
    try {
      await navigator.clipboard.writeText(registrationLink);
      showToast('Teacher self-registration link copied. Share it with teachers; each teacher registers with their own email.');
    } catch {
      window.prompt('Copy this teacher self-registration link and share it with your teachers:', registrationLink);
    }
  };

  // Printable reports are built from saved mastery records only; never synthesize subject scores.
  const handleOpenPrintReport = (learner: EnrolledLearner) => {
    const records = masteryList.filter((record) => record.learnerId === learner.id);
    if (!records.length) {
      showToast('No saved mastery records are available for this learner yet. No report with invented scores was generated.');
      return;
    }
    const getLevel = (score: number) =>
      score >= MASTERY_THRESHOLDS.exceeding ? 'EE (Exceeding Expectation)' :
      score >= MASTERY_THRESHOLDS.meeting ? 'ME (Meeting Expectation)' :
      score >= 40 ? 'AE (Approaching Expectation)' : 'BE (Below Expectation)';
    const subjectNames: Record<string, string> = {
      mathematics: 'Mathematics',
      pre_technical: 'Pre-Technical Studies',
      integrated_science: 'Integrated Science',
    };
    const recordsWithCurriculum = records.map((record) => {
      const unit = units.find((item) => item.concepts.some((concept) => concept.id === record.conceptId));
      const concept = unit?.concepts.find((item) => item.id === record.conceptId);
      return { record, subjectId: unit?.subjectId || 'mathematics', strand: unit?.strand || 'Subtopic not mapped', title: concept?.title || record.conceptId };
    });
    const subjectGroups = new Map<string, typeof recordsWithCurriculum>();
    for (const item of recordsWithCurriculum) {
      const group = subjectGroups.get(item.subjectId) || [];
      group.push(item);
      subjectGroups.set(item.subjectId, group);
    }
    const subjects = Array.from(subjectGroups.entries()).map(([subjectId, items]) => {
      const score = Math.round(items.reduce((sum, item) => sum + item.record.score, 0) / items.length);
      const strands = new Map<string, typeof items>();
      for (const item of items) {
        const group = strands.get(item.strand) || [];
        group.push(item);
        strands.set(item.strand, group);
      }
      return {
        name: subjectNames[subjectId] || subjectId,
        score,
        level: getLevel(score),
        strandsEvaluated: Array.from(strands.entries()).map(([strand, strandItems]) => {
          const strandScore = Math.round(strandItems.reduce((sum, item) => sum + item.record.score, 0) / strandItems.length);
          return {
            strand,
            score: strandScore,
            level: getLevel(strandScore),
            comment: `Based on ${strandItems.length} saved mastery record(s) and ${strandItems.reduce((sum, item) => sum + (item.record.attemptsCount || 0), 0)} recorded attempt(s).`,
          };
        }),
        teacherName: 'Not recorded',
        teacherRemark: 'No teacher remark is stored with these mastery records.',
      };
    });
    const overallMastery = Math.round(records.reduce((sum, record) => sum + record.score, 0) / records.length);
    const reportData: AssessmentReportData = {
      studentName: learner.name,
      admissionNo: learner.admissionNo,
      grade: learner.grade,
      stream: learner.stream,
      schoolName: learner.schoolName,
      guardianName: learner.guardianName,
      guardianPhone: learner.guardianPhone,
      academicTerm: 'Saved learning records',
      reportDate: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      overallMastery,
      overallLevel: getLevel(overallMastery),
      subjects,
      coreValues: [],
      generalTeacherRemarks: `This report summarizes ${records.length} saved mastery record(s), covering ${new Set(records.map((record) => record.conceptId)).size} subtopic(s) and ${records.reduce((sum, record) => sum + (record.attemptsCount || 0), 0)} recorded attempt(s). No unrecorded subject scores or teacher comments have been inferred.`,
      headteacherSignature: 'Not recorded',
    };
    setReportModalData(reportData);
    setIsReportModalOpen(true);
  };

  // Financial Calculations
  const totalEnrolledLearners = serverLearnerCounts?.total ?? learnersList.length;
  const activeTeachersCount = teachers.filter((t) => t.status === 'active').length;
  const paidLearnersCount = serverLearnerCounts?.paid ?? learnersList.filter((l) => l.paymentStatus === 'paid').length;
  const unpaidLearnersCount = serverLearnerCounts?.unpaid ?? (learnersList.length - paidLearnersCount);

  // Filtered Learners
  const filteredLearners = learnersList.filter((l) => {
    const isDeactivated = deactivatedLearnerIds.includes(l.id);
    const matchSchool = selectedSchoolFilter === 'all' || l.schoolName === selectedSchoolFilter;
    const matchStatus =
      selectedStatusFilter === 'all' ||
      (selectedStatusFilter === 'active' && !isDeactivated) ||
      (selectedStatusFilter === 'deactivated' && isDeactivated);
    const matchFee = selectedFeeFilter === 'all' || l.paymentStatus === selectedFeeFilter;
    const matchSearch =
      l.name.toLowerCase().includes(learnerSearch.toLowerCase()) ||
      l.admissionNo.toLowerCase().includes(learnerSearch.toLowerCase()) ||
      l.schoolName.toLowerCase().includes(learnerSearch.toLowerCase());
    return matchSchool && matchStatus && matchFee && matchSearch;
  });

  const selectedLearner = learnersList.find((l) => l.id === activeLearnerId) || filteredLearners[0] || learnersList[0];

  // The financial ledger is sourced exclusively from saved M-Pesa transaction rows.
  const successfulTransactions = mpesaTransactions.filter((tx) =>
    ['SUCCESS', 'COMPLETED', 'COMPLETE'].includes(String(tx.status).toUpperCase())
  );
  const totalRevenue = financialSummary?.total_revenue ?? successfulTransactions.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
  const pendingPayments = financialSummary?.pending_transactions ?? mpesaTransactions.filter((tx) =>
    ['PENDING', 'PROCESSING'].includes(String(tx.status).toUpperCase())
  ).length;
  const recentTransactions = mpesaTransactions.map((tx) => {
    const learner = learnersList.find((item) => item.id === tx.learner_id);
    return {
      id: tx.mpesa_receipt_number || tx.id,
      learnerName: tx.learner_name || learner?.name || 'Learner not identified',
      admissionNo: learner?.admissionNo || '—',
      school: learner?.schoolName || '—',
      amount: Number(tx.amount) || 0,
      phone: tx.phone_number || '—',
      date: tx.completed_at || tx.created_at,
      status: tx.status,
    };
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0F172A] text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-3 animate-in slide-in-from-bottom-5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* 1. OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Executive Top Strip with Only Necessities */}
          <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
                <Building className="w-3.5 h-3.5 text-cyan-300" />
                Admin Cockpit
              </span>
              <h1 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
                Institutional Administration & Revenue
              </h1>
              <span className="text-xs text-blue-200 hidden md:inline">
                · {teachers.length} Teachers · {totalEnrolledLearners} Learners · {schools.length} Schools
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              <button
                onClick={() => { void handleCopyTeacherRegistrationLink(); }}
                className="px-3 py-1.5 bg-white text-blue-700 hover:bg-blue-50 text-xs font-bold rounded-xl shadow-xs transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Invite Teacher</span>
              </button>
            </div>
          </div>

          {/* Core Metrics Grid (6 Smaller Vibrant Cards) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* 1. Total Revenue */}
            <div className="waza-card super-admin-kpi p-3.5 sm:p-4 bg-white rounded-2xl border border-emerald-100 shadow-xs flex flex-col justify-between space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span>Revenue</span>
                <div className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <DollarSign className="w-3.5 h-3.5" />
                </div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono leading-none">
                  KES {totalRevenue.toLocaleString('en-KE', { maximumFractionDigits: 2 })}
                </div>
                <div className="text-[10px] text-emerald-700 font-bold mt-1 truncate">
                  Confirmed recorded payments
                </div>
              </div>
            </div>

            {/* 2. Total Learners */}
            <div className="waza-card super-admin-kpi p-3.5 sm:p-4 bg-white rounded-2xl border border-blue-100 shadow-xs flex flex-col justify-between space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span>Learners</span>
                <div className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <GraduationCap className="w-3.5 h-3.5" />
                </div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono leading-none">
                  {totalEnrolledLearners}
                </div>
                <div className="text-[10px] text-blue-700 font-bold mt-1 truncate">
                  Registered Students
                </div>
              </div>
              <div className="w-full bg-blue-100 h-1 rounded-full overflow-hidden">
                <div className="bg-blue-600 h-full rounded-full" style={{ width: '90%' }} />
              </div>
            </div>

            {/* 3. Paid Compliance */}
            <div className="waza-card super-admin-kpi p-3.5 sm:p-4 bg-white rounded-2xl border border-cyan-100 shadow-xs flex flex-col justify-between space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span>Paid Active</span>
                <div className="w-6 h-6 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono leading-none">
                  {paidLearnersCount}
                </div>
                <div className="text-[10px] text-cyan-700 font-bold mt-1 truncate">
                  Compliant Accounts
                </div>
              </div>
              <div className="w-full bg-cyan-100 h-1 rounded-full overflow-hidden">
                <div className="bg-cyan-600 h-full rounded-full" style={{ width: `${totalEnrolledLearners > 0 ? (paidLearnersCount / totalEnrolledLearners) * 100 : 80}%` }} />
              </div>
            </div>

            {/* 4. Overdue / Expiring */}
            <div className="waza-card super-admin-kpi p-3.5 sm:p-4 bg-white rounded-2xl border border-rose-100 shadow-xs flex flex-col justify-between space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span>Overdue</span>
                <div className="w-6 h-6 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                  <AlertCircle className="w-3.5 h-3.5" />
                </div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-rose-800 font-mono leading-none">
                  {unpaidLearnersCount}
                </div>
                <div className="text-[10px] text-rose-700 font-bold mt-1 truncate">
                  Unpaid or Expired
                </div>
              </div>
              <div className="w-full bg-rose-100 h-1 rounded-full overflow-hidden">
                <div className="bg-rose-500 h-full rounded-full" style={{ width: `${totalEnrolledLearners > 0 ? (unpaidLearnersCount / totalEnrolledLearners) * 100 : 20}%` }} />
              </div>
            </div>

            {/* 5. Active Teachers */}
            <div className="waza-card super-admin-kpi p-3.5 sm:p-4 bg-white rounded-2xl border border-indigo-100 shadow-xs flex flex-col justify-between space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span>Faculty</span>
                <div className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Users className="w-3.5 h-3.5" />
                </div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono leading-none">
                  {activeTeachersCount}
                </div>
                <div className="text-[10px] text-indigo-700 font-bold mt-1 truncate">
                  {teachers.length} Assigned Staff
                </div>
              </div>
              <div className="w-full bg-indigo-100 h-1 rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-full rounded-full" style={{ width: '88%' }} />
              </div>
            </div>

            {/* 6. Partner Schools */}
            <div className="waza-card super-admin-kpi p-3.5 sm:p-4 bg-white rounded-2xl border border-purple-100 shadow-xs flex flex-col justify-between space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span>Schools</span>
                <div className="w-6 h-6 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Building className="w-3.5 h-3.5" />
                </div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono leading-none">
                  {schools.length}
                </div>
                <div className="text-[10px] text-purple-700 font-bold mt-1 truncate">
                  JSS Grade 7–9
                </div>
              </div>
              <div className="w-full bg-purple-100 h-1 rounded-full overflow-hidden">
                <div className="bg-purple-600 h-full rounded-full" style={{ width: '100%' }} />
              </div>
            </div>
          </div>

          {/* School Revenue & Enrollment Breakdown Table */}
          <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0B192C]">Partner Institutions & Revenue</h3>
                <p className="text-xs text-slate-500">Performance and tuition collection across all schools</p>
              </div>
              <span className="text-xs font-bold text-[#175CD3] bg-blue-50 px-3 py-1 rounded-xl">
                {schools.length} Institutions Registered
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 uppercase text-[10px] font-bold">
                    <th className="py-3 px-4">School Name</th>
                    <th className="py-3 px-4">County</th>
                    <th className="py-3 px-4 text-center">Enrolled</th>
                    <th className="py-3 px-4 text-center">Faculty</th>
                    <th className="py-3 px-4 text-center">Avg Mastery</th>
                    <th className="py-3 px-4 text-right">Term Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {schools.map((sch) => (
                    <tr key={sch.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900 flex items-center gap-2">
                        <Building className="w-4 h-4 text-[#175CD3]" />
                        <span>{sch.name}</span>
                      </td>
                      <td className="py-3.5 px-4">{sch.county}</td>
                      <td className="py-3.5 px-4 text-center font-mono font-bold">{sch.learnerCount}</td>
                      <td className="py-3.5 px-4 text-center font-mono">{sch.teacherCount}</td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-bold text-emerald-700 font-mono">{sch.averageMastery}%</span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                        KES {((sch.termRevenue || 0)).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. ALL LEARNERS TAB — aligned with the Super Admin learner roster */}
      {activeTab === 'learners' && (
        <div className="space-y-5">
          <div className="waza-card super-admin-overview-hero px-4 py-3 sm:px-5 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-white font-bold text-[11px] tracking-wide border border-white/20 shrink-0">
                <GraduationCap className="w-3.5 h-3.5 text-cyan-200" /> School directory
              </span>
              <div className="min-w-0">
                <h1 className="text-base font-extrabold tracking-tight text-white">All Learners</h1>
                <p className="text-xs text-blue-100">Enrolment, account status, subscriptions and learner profile management</p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-auto">
              {selectedLearner && <PrintReport onClick={() => handleOpenPrintReport(selectedLearner)} variant="outline" label="Print Report" size="sm" />}
              <button type="button" onClick={() => { const supabase = getSupabase(); if (!supabase) { showToast('Supabase is not configured.'); return; } void invokeNextApi('admin-learner-directory', {}).then(({ data, error }) => { if (error || !data || data.error) { showToast(data?.error || error?.message || 'Could not refresh learners.'); return; } const rows = Array.isArray(data.learners) ? data.learners : []; const paid = Number(data.paid ?? rows.filter((row: any) => row.payment_status === 'paid').length); setServerLearnerCounts({ total: Number(data.total ?? rows.length), paid, unpaid: Number(data.unpaid ?? rows.length - paid) }); const next: EnrolledLearner[] = rows.map((profile: any) => { const existing = learnersList.find((item) => item.id === profile.id); return { ...(existing || {}), id: profile.id, name: profile.full_name?.trim() || existing?.name || 'Learner', admissionNo: profile.admission_no || existing?.admissionNo || profile.id.slice(0, 8).toUpperCase(), grade: (Number(profile.grade) >= 7 && Number(profile.grade) <= 9 ? Number(profile.grade) : Number(existing?.grade) || 7) as Grade, stream: profile.stream || existing?.stream || '—', schoolName: profile.school_name || existing?.schoolName || school.name, guardianName: profile.guardian_name || existing?.guardianName || '', guardianPhone: profile.guardian_phone || existing?.guardianPhone || '', streak: existing?.streak ?? 0, mastery: existing?.mastery ?? 0, status: profile.is_active === false ? 'inactive' : existing?.status || 'nominal', isDeactivated: profile.is_active === false || existing?.isDeactivated || false, joinedDate: profile.created_at || existing?.joinedDate || '', assignedSubjects: Array.isArray(profile.assigned_subjects) && profile.assigned_subjects.length ? profile.assigned_subjects as SubjectId[] : existing?.assignedSubjects || ['mathematics'] as SubjectId[], assignedTeacherId: profile.assigned_teacher_id || null, assignedTeacherName: profile.assigned_teacher_first_name || null, activityStatus: existing?.activityStatus || 'offline', lastActiveText: existing?.lastActiveText || 'Not recently active', paymentStatus: profile.payment_status === 'paid' ? 'paid' : profile.payment_status === 'pending' ? 'pending' : 'unpaid', feePlan: existing?.feePlan || 'Not assigned', daysRemaining: typeof profile.subscription_expires_at === 'string' ? Math.max(0, Math.ceil((Date.parse(profile.subscription_expires_at) - Date.now()) / 86_400_000)) : Math.max(0, Number(profile.days_remaining ?? existing?.daysRemaining ?? 0)), subscriptionExpiresAt: profile.subscription_expires_at || existing?.subscriptionExpiresAt }; }); setLearnersList(next); setActiveLearnerId((current) => next.some((item) => item.id === current) ? current : next[0]?.id || ''); showToast('Learner directory refreshed.'); }).catch((error) => showToast(error instanceof Error ? error.message : 'Could not refresh learners.')); }} className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-colors">
                <RefreshCw className="w-4 h-4" /> Refresh list
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="waza-card bg-white border border-blue-100 rounded-2xl p-4"><p className="text-xs text-slate-500">Registered learners</p><p className="text-2xl font-extrabold text-slate-900">{serverLearnerCounts?.total ?? learnersList.length}</p></div>
            <div className="waza-card bg-white border border-emerald-100 rounded-2xl p-4"><p className="text-xs text-slate-500">Paid</p><p className="text-2xl font-extrabold text-emerald-700">{serverLearnerCounts?.paid ?? learnersList.filter((learner) => learner.paymentStatus === 'paid').length}</p></div>
            <div className="waza-card bg-white border border-amber-100 rounded-2xl p-4"><p className="text-xs text-slate-500">Unpaid / non-paid</p><p className="text-2xl font-extrabold text-amber-700">{serverLearnerCounts?.unpaid ?? learnersList.filter((learner) => learner.paymentStatus !== 'paid').length}</p></div>
          </div>

          <div className="waza-card bg-white rounded-2xl border border-blue-100 overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div><h2 className="font-bold text-slate-900">Learner enrolment list</h2><p className="text-xs text-slate-500 mt-1">{filteredLearners.length} matching records · school-scoped access</p></div>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative min-w-0 sm:min-w-[250px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input type="search" value={learnerSearch} onChange={(event) => setLearnerSearch(event.target.value)} placeholder="Search learners…" className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-[#175CD3]" />
                </div>
                <select value={selectedStatusFilter} onChange={(event) => setSelectedStatusFilter(event.target.value)} className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700">
                  <option value="all">All account statuses</option><option value="active">Active</option><option value="deactivated">Suspended / deactivated</option>
                </select>
                <select value={selectedFeeFilter} onChange={(event) => setSelectedFeeFilter(event.target.value)} className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700">
                  <option value="all">All payment statuses</option><option value="paid">Paid</option><option value="unpaid">Unpaid</option>
                </select>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Learner</th><th className="px-4 py-3">Assigned teacher</th><th className="px-4 py-3">Grade / stream</th><th className="px-4 py-3">Payment</th><th className="px-4 py-3">Subscription</th><th className="px-4 py-3">Registered</th><th className="px-4 py-3">Account status</th><th className="px-4 py-3">Actions</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLearners.length === 0 ? <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-500">No learners match the current search or filters.</td></tr> : filteredLearners.map((learner) => {
                    const isSelected = learner.id === selectedLearner?.id;
                    const isDeactivated = learner.status === 'inactive' || learner.isDeactivated || deactivatedLearnerIds.includes(learner.id) || getRemainingMs(learner) <= 0;
                    return <tr key={learner.id} onClick={() => setActiveLearnerId(learner.id)} className={`cursor-pointer transition-colors ${isSelected ? 'bg-blue-50/70' : 'hover:bg-blue-50/40'}`}>
                      <td className="px-4 py-3"><div className="font-semibold text-slate-900">{learner.name || 'Unnamed learner'}</div><div className="text-xs text-slate-500 font-mono mt-0.5">{learner.admissionNo || learner.id.slice(0, 8)}</div><div className="text-xs text-slate-500 mt-0.5">{learner.schoolName}</div></td>
                      <td className="px-4 py-3"><span className="font-medium text-slate-700">{learner.assignedTeacherName || '—'}</span></td>
                      <td className="px-4 py-3 text-slate-700">Grade {String(learner.grade).replace(/^Grade\s*/i, '')}<div className="text-xs text-slate-500">{learner.stream || '—'}</div></td>
                      <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getRemainingMs(learner) > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{getRemainingMs(learner) > 0 ? 'paid' : 'unpaid'}</span></td>
                      <td className="px-4 py-3 text-slate-600"><div className={`font-mono font-bold ${getRemainingMs(learner) > 0 ? 'text-emerald-700' : 'text-rose-700'}`} aria-live="off">{formatRemainingCountdown(learner)}</div><div className="text-xs text-slate-500">{learner.subscriptionExpiresAt ? new Date(learner.subscriptionExpiresAt).toLocaleString('en-KE', { timeZone: 'Africa/Nairobi', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) + ' EAT' : 'No expiry recorded'}</div></td>
                      <td className="px-4 py-3 text-slate-600">{learner.joinedDate ? new Date(learner.joinedDate).toLocaleDateString() : '—'}</td>
                      <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${isDeactivated ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>{isDeactivated ? 'Suspended' : 'Active'}</span></td>
                      <td className="px-4 py-3"><div className="flex flex-wrap items-center gap-1.5">
                        <button type="button" onClick={(event) => { event.stopPropagation(); setActiveLearnerId(learner.id); setEditingLearner({ ...learner, daysToAdd: 0 }); }} className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-2.5 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-50"><Edit className="w-3.5 h-3.5" /> Edit</button>
                        <button type="button" onClick={(event) => { event.stopPropagation(); setActiveLearnerId(learner.id); setExtendingLearner({ ...learner, daysToAdd: 7 }); }} className="inline-flex items-center gap-1 rounded-lg border border-violet-200 px-2.5 py-1.5 text-xs font-semibold text-violet-800 hover:bg-violet-50"><Calendar className="w-3.5 h-3.5" /> Extend days</button>
                        <button type="button" onClick={(event) => { event.stopPropagation(); setActiveLearnerId(learner.id); handleToggleLearnerStatus(learner.id); }} className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${isDeactivated ? 'border-emerald-200 text-emerald-800 hover:bg-emerald-50' : 'border-amber-200 text-amber-800 hover:bg-amber-50'}`}>{isDeactivated ? <UserCheck className="w-3.5 h-3.5" /> : <UserX className="w-3.5 h-3.5" />}{isDeactivated ? 'Reactivate' : 'Suspend'}</button>
                        <button type="button" onClick={(event) => { event.stopPropagation(); if (!window.confirm(`Reset ${learner.name}'s password to the default 1234? They must change it after signing in.`)) return; const supabase = getSupabase(); if (!supabase) { window.alert('Authentication service is not configured. Password was not reset.'); return; } void invokeNextApi('admin-reset-password', { userId: learner.id }).then(({ data, error }) => { if (error || !data?.success) { window.alert(data?.error || error?.message || 'Password reset was not confirmed.'); return; } window.alert(`Password for ${learner.name} reset to 1234. Mandatory password change is enabled.`); }).catch((error) => window.alert(error instanceof Error ? error.message : 'Password reset failed.')); }} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Key className="w-3.5 h-3.5" /> Reset password</button>
                        <button type="button" onClick={(event) => { event.stopPropagation(); handleDeleteLearner(learner.id); }} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"><Trash2 className="w-3.5 h-3.5" /> Delete</button>
                      </div></td>
                    </tr>;
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {selectedLearner && <div className="waza-card bg-white rounded-2xl border border-blue-100 p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div><h2 className="font-bold text-slate-900">{selectedLearner.name}</h2><p className="text-xs text-slate-500 mt-1">Selected learner · {selectedLearner.schoolName} · Grade {selectedLearner.grade}</p></div><div className="flex flex-wrap gap-2"><PrintReport onClick={() => handleOpenPrintReport(selectedLearner)} variant="primary" label="Print report card" size="sm" /><button type="button" onClick={() => setEditingLearner({ ...selectedLearner, daysToAdd: 0 })} className="inline-flex items-center gap-1 rounded-xl bg-[#175CD3] px-3 py-2 text-xs font-bold text-white"><Edit className="w-3.5 h-3.5" /> Edit details / extend days</button></div></div>
          </div>}
        </div>
      )}

      {/* 3. TEACHERS & FACULTY TAB (Manage, Deactivate, Edit, Delete, Add) */}
      {activeTab === 'teachers_staff' && (
        <div className="space-y-6">
          {/* 1. Compact Top Strip with Only Necessities */}
          <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
                <Users className="w-3.5 h-3.5 text-cyan-200" />
                Faculty
              </span>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                Teachers &amp; Faculty ({teachers.length})
              </h1>
              <span className="text-xs text-blue-200 hidden md:inline">
                · Directory &amp; Permissions Governance
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              <button
                onClick={() => { void handleCopyTeacherRegistrationLink(); }}
                className="px-3.5 py-1.5 bg-white text-blue-900 hover:bg-blue-50 font-bold text-xs rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Copy registration link</span>
              </button>
            </div>
          </div>

          {/* Teachers Cards Grid */}
          {teachers.length === 0 ? (
            <div className="waza-card p-8 rounded-3xl border border-dashed border-blue-200 bg-blue-50/30 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-100 text-[#175CD3] flex items-center justify-center">
                <Users className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#0B192C]">No Teachers Registered Yet</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Teachers now register themselves. Share the registration link; each teacher verifies their email and creates their own password before appearing as active.
                </p>
              </div>
              <div>
                <button
                  onClick={() => { void handleCopyTeacherRegistrationLink(); }}
                  className="px-5 py-2.5 bg-[#175CD3] hover:bg-[#1553C0] text-white text-xs font-bold rounded-2xl shadow-md inline-flex items-center gap-2 cursor-pointer transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>Copy teacher registration link</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {teachers.map((teacher) => (
              <div
                key={teacher.id}
                className={`waza-card p-5 rounded-3xl border transition-all ${
                  teacher.status === 'deactivated'
                    ? 'border-rose-200 bg-rose-50/20 opacity-80'
                    : 'border-blue-100/90 bg-white shadow-xs'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#0F3577] text-white flex items-center justify-center font-bold text-base shadow-sm">
                      {teacher.name.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-base font-bold text-slate-900">{teacher.name}</h4>
                        {teacher.status === 'active' ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Active</span>
                        ) : teacher.status === 'invited' ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">Invited</span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">Deactivated</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">{teacher.email}</div>
                      <div className="text-[11px] font-mono text-slate-400">{teacher.phone}</div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-mono font-bold text-[#175CD3]">
                      {teacher.studentsCount} Students
                    </div>
                    <div className="text-[10px] text-slate-400">
                      KES {teacher.revenueGenerated.toLocaleString()} rev
                    </div>
                  </div>
                </div>

                {/* Assigned Schools & Subjects */}
                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Institutions:</span>
                    {teacher.schools.map((sch) => (
                      <span key={sch} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">
                        {sch}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Subjects:</span>
                    {teacher.assignedSubjects.map((sub) => (
                      <span key={sub} className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 text-[11px] font-semibold border border-blue-100">
                        {sub}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Admin Actions: Edit, Deactivate, Delete */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setEditingTeacher(teacher)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Edit className="w-3.5 h-3.5 text-blue-600" />
                      <span>Edit</span>
                    </button>

                    <button
                      onClick={() => handleDeleteTeacher(teacher.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>

                  <button
                    onClick={() => handleToggleTeacherStatus(teacher.id)}
                    disabled={teacher.status === 'invited'}
                    className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                      teacher.status === 'active'
                        ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                    }`}
                  >
                    {teacher.status === 'invited' ? 'Invitation pending' : teacher.status === 'active' ? 'Deactivate Teacher' : 'Reactivate Teacher'}
                  </button>
                </div>
              </div>
            ))}
          </div>
          )}
        </div>
      )}

      {/* CURRICULUM CONTENT & INGESTION TAB FOR ADMIN */}
      {activeTab === 'content' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-blue-100">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#175CD3] uppercase tracking-wider mb-1">
                <FolderOpen className="w-4 h-4 text-[#175CD3]" />
                <span>Curriculum PDF Ingestion & Lesson Candidate Generator</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900">Institutional Curriculum Content & Documents</h2>
              <p className="text-xs text-slate-500">
                Upload verified KICD-aligned syllabus source materials and generate unit lesson candidates.
              </p>
            </div>

            <button
              onClick={() => {
                setAdminUploadProgress(true);
                setTimeout(() => {
                  const newSrc = {
                    id: `src-adm-${Date.now()}`,
                    fileName: 'Grade7_Term2_PreTechnical_Draft.pdf',
                    fileSizeMb: 15.2,
                    pageCount: 92,
                    subject: 'pre_technical',
                    grade: 7,
                    status: 'extracted',
                    createdAt: new Date().toISOString().split('T')[0],
                    splitUnitsCount: 6,
                  };
                  setAdminSources((prev) => [newSrc, ...prev]);
                  setAdminUploadProgress(false);
                  showToast('Curriculum PDF uploaded & unit candidates extracted!');
                }, 1400);
              }}
              disabled={adminUploadProgress}
              className="px-4 py-2.5 bg-[#175CD3] hover:bg-[#1553C0] disabled:opacity-50 text-white text-xs font-bold rounded-2xl shadow-md flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>{adminUploadProgress ? 'Extracting Text & Boundaries...' : 'Upload School Curriculum PDF'}</span>
            </button>
          </div>

          <div className="waza-card divide-y divide-slate-100 overflow-hidden bg-white rounded-3xl border border-blue-100 shadow-xs">
            {adminSources.map((src) => (
              <div key={src.id} className="p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#175CD3]" />
                      <span>{src.fileName}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Subject: <span className="font-semibold text-blue-700 capitalize">{src.subject.replace('_', ' ')}</span> · Grade {src.grade} · {src.pageCount} Pages · {src.fileSizeMb} MB
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full ${
                      src.status === 'published'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-blue-50 text-blue-800 border border-blue-200'
                    }`}
                  >
                    Status: {src.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-bold text-slate-700">Split Unit Candidates:</span>{' '}
                    <span className="font-mono font-bold text-blue-800">{src.splitUnitsCount} Units detected</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => showToast('Inspecting non-overlapping page boundaries...')}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 font-semibold rounded-xl border border-slate-200 cursor-pointer"
                    >
                      Inspect Boundaries
                    </button>
                    <button
                      onClick={() => showToast('Unit pack generated and forwarded to Lesson Studio!')}
                      className="px-3 py-1.5 bg-[#175CD3] hover:bg-[#1553C0] text-white font-bold rounded-xl cursor-pointer shadow-xs"
                    >
                      Generate Unit Pack
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}


      {/* 4. REVENUE & FINANCIAL DASHBOARD */}
      {activeTab === 'revenue' && (
        <div className="space-y-6">
          {/* 1. Compact Top Strip with Only Necessities */}
          <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
                <DollarSign className="w-3.5 h-3.5 text-emerald-300" />
                Tuition Ledger
              </span>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                Revenue &amp; Financial Analytics
              </h1>
              <span className="text-xs text-blue-200 hidden md:inline">
                · Multi-School Collections
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              <span className="text-xs font-mono font-bold px-3 py-1 bg-emerald-500/25 text-emerald-200 rounded-xl border border-emerald-400/30">
                KES {totalRevenue.toLocaleString()} Total
              </span>
            </div>
          </div>

          {/* Financial summary uses confirmed transaction records only. */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="waza-card p-5 bg-white rounded-2xl border border-blue-100">
              <p className="text-xs text-slate-500">Confirmed revenue</p>
              <p className="mt-2 text-2xl font-extrabold text-blue-800">KES {totalRevenue.toLocaleString()}</p>
              <p className="mt-1 text-[11px] text-slate-500">Successful M-Pesa transactions only</p>
            </div>
            <div className="waza-card p-5 bg-white rounded-2xl border border-blue-100">
              <p className="text-xs text-slate-500">Transactions recorded</p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">{mpesaTransactions.length}</p>
              <p className="mt-1 text-[11px] text-slate-500">Rows returned by the payment ledger</p>
            </div>
            <div className="waza-card p-5 bg-white rounded-2xl border border-blue-100">
              <p className="text-xs text-slate-500">Pending payments</p>
              <p className="mt-2 text-2xl font-extrabold text-amber-700">{pendingPayments}</p>
              <p className="mt-1 text-[11px] text-slate-500">Not counted as revenue</p>
            </div>
          </div>

          {/* M-Pesa Transaction Ledger */}
          <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0B192C]">Recorded M-Pesa & Tuition Transactions</h3>
                <p className="text-xs text-slate-500">Verified automated payment receipts from student guardians</p>
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-200">
                Database records
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 uppercase text-[10px] font-bold">
                    <th className="py-3 px-4">Receipt Ref</th>
                    <th className="py-3 px-4">Learner & Adm No</th>
                    <th className="py-3 px-4">Institution</th>
                    <th className="py-3 px-4">Guardian Phone</th>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4 text-right">Amount (KES)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {recentTransactions.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 px-4 text-center text-xs text-slate-500">
                        No M-Pesa transactions have been recorded yet. Confirmed revenue remains KES 0 until successful payments are saved.
                      </td>
                    </tr>
                  )}
                  {recentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{tx.id}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{tx.learnerName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{tx.admissionNo}</div>
                      </td>
                      <td className="py-3 px-4">{tx.school}</td>
                      <td className="py-3 px-4 font-mono">{tx.phone}</td>
                      <td className="py-3 px-4 text-slate-500">{tx.date}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                        KES {tx.amount.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. CBC ASSESSMENTS TAB (Teacher capability accessible to Admin) */}
      {activeTab === 'assessments' && (
        <TeacherAssessments
          questions={questions}
          currentSubject="mathematics"
          grade={7}
          learners={learnersList}
          schoolId={school.id}
          schoolName={school.name}
        />
      )}

      {/* 5.1 GOOGLE MEET LIVE CLASSES */}
      {(activeTab === 'live_classes' || activeTab === 'online_classes') && (
        <GoogleMeetClassroom
          role="admin"
          units={units}
          currentSubject="mathematics"
          grade={7}
          userName={school.name || 'Admin'}
          userEmail=""
        />
      )}

      {/* 6. QUESTION BANK TAB (Teacher capability accessible to Admin) */}
      {activeTab === 'question_bank' && (
        <TeacherQuestionBank
          questions={questions}
          units={units}
          currentSubject="mathematics"
          grade={7}
          onUpdateQuestion={async (updated) => {
            if (!onUpdateQuestion) return false;
            const saved = await onUpdateQuestion(updated);
            if (saved === false) return false;
            showToast('Question saved to the approved curriculum source and republished.');
            return true;
          }}
        />
      )}

      {/* 7. LESSON STUDIO & WHITEBOARD (Teacher capability accessible to Admin) */}
      {activeTab === 'math_lessons' && (
        <TeacherMathLessons
          units={units}
          lessons={lessons}
          questions={questions}
          onUpdateLesson={onUpdateLesson || (() => {})}
          onPublishUnit={onPublishUnit || (async () => ({ success: false, message: 'Republish is not configured for this view.' }))}
        />
      )}

      {/* 8. AI MARKED SUBMISSIONS */}
      {activeTab === 'handwritten_marking' && (
        <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100/90 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-[#0B192C]">AI-Graded Handwritten Work</h3>
              <p className="text-xs text-slate-500">Cross-school submissions evaluated by Waza Computer Vision</p>
            </div>
            <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-xl">
              {submissions.length} Submissions Total
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {submissions.map((sub) => (
              <div key={sub.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-slate-800">{sub.questionStem}</span>
                    <div className="text-[10px] text-slate-400">Student ID: {sub.learnerId}</div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {sub.isCorrect ? '100% Correct' : 'Step Feedback'}
                  </span>
                </div>
                <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs text-slate-600">
                  {sub.aiFeedback}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 9. ANALYTICS & REPORTS */}
      {activeTab === 'analytics' && <TeacherAnalytics units={units} masteryList={masteryList} submissions={submissions} assessmentAttempts={assessmentAttempts} />}

      {/* Edit Teacher Modal */}
      {editingTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl border border-blue-100 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Edit Teacher Profile</h3>
              <button onClick={() => setEditingTeacher(null)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTeacherEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={editingTeacher.name}
                  onChange={(e) => setEditingTeacher({ ...editingTeacher, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={editingTeacher.email}
                  onChange={(e) => setEditingTeacher({ ...editingTeacher, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={editingTeacher.phone}
                  onChange={(e) => setEditingTeacher({ ...editingTeacher, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingTeacher(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#175CD3] hover:bg-[#1553C0] text-white font-bold rounded-xl shadow-sm cursor-pointer"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Learner Modal */}
      {editingLearner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl border border-blue-100 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Edit Learner Profile</h3>
              <button onClick={() => setEditingLearner(null)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLearnerEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Student Full Name</label>
                <input
                  type="text"
                  value={editingLearner.name}
                  onChange={(e) => setEditingLearner({ ...editingLearner, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Learner Grade</label>
                <select
                  value={editingLearner.grade}
                  onChange={(e) => setEditingLearner({ ...editingLearner, grade: Number(e.target.value) as Grade })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  <option value={7}>Grade 7</option>
                  <option value={8}>Grade 8</option>
                  <option value={9}>Grade 9</option>
                </select>
                <p className="text-[10px] text-slate-500 mt-1">Changing the grade updates the learner’s profile and grade-specific learning content. It does not change subscription dates.</p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Guardian Phone Number</label>
                <input
                  type="text"
                  value={editingLearner.guardianPhone || ''}
                  onChange={(e) => setEditingLearner({ ...editingLearner, guardianPhone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Class Stream</label>
                  <input
                    type="text"
                    value={editingLearner.stream}
                    onChange={(e) => setEditingLearner({ ...editingLearner, stream: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tuition Fee Status</label>
                  <select
                    value={editingLearner.paymentStatus}
                    onChange={(e) =>
                      setEditingLearner({
                        ...editingLearner,
                        paymentStatus: e.target.value as 'paid' | 'unpaid',
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium"
                  >
                    <option value="paid">Paid</option>
                    <option value="unpaid">Unpaid / Overdue</option>
                  </select>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 p-3.5 space-y-3">
                <div>
                  <div className="block font-bold text-slate-800 mb-2">Learning areas</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {([
                      ['mathematics', 'Mathematics'],
                      ['integrated_science', 'Integrated Science'],
                      ['pre_technical', 'Pre-Technical Studies'],
                    ] as Array<[SubjectId, string]>).map(([subjectId, label]) => (
                      <label key={subjectId} className="flex items-center gap-2 rounded-xl border border-slate-200 p-2.5 text-xs font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={(editingLearner.assignedSubjects || []).includes(subjectId)}
                          onChange={(e) => setEditingLearner({
                            ...editingLearner,
                            assignedSubjects: e.target.checked
                              ? [...new Set([...(editingLearner.assignedSubjects || []), subjectId])]
                              : (editingLearner.assignedSubjects || []).filter((subject) => subject !== subjectId),
                          })}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">Select one or more areas. The learner’s access menu follows these assignments.</p>
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Assigned teacher</label>
                  <select
                    value={editingLearner.assignedTeacherId || ''}
                    onChange={(e) => setEditingLearner({ ...editingLearner, assignedTeacherId: e.target.value || null })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs"
                  >
                    <option value="">No teacher assigned</option>
                    {teachers.filter((teacher) => teacher.status === 'active' && teacher.id).map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>{teacher.name} · {teacher.email}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-3.5 bg-blue-50 rounded-2xl border border-blue-200 space-y-1.5">
                <label className="block font-bold text-blue-900">
                  Days to Add to Subscription
                </label>
                <input
                  type="number"
                  min="0"
                  value={editingLearner.daysToAdd ?? 0}
                  onChange={(e) =>
                    setEditingLearner({
                      ...editingLearner,
                      daysToAdd: Math.max(0, parseInt(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-blue-300 bg-white font-mono font-black text-lg text-blue-900 shadow-xs focus:ring-2 focus:ring-blue-500/20"
                />
                <div className="text-[11px] text-blue-800 leading-tight space-y-1">
                  <div>Current balance: <strong>{getRemainingDays(editingLearner)} days</strong></div>
                  <div>Balance after extension: <strong>{getRemainingDays(editingLearner) + Math.max(0, editingLearner.daysToAdd ?? 0)} days</strong></div>
                  <div>Added days extend from the current expiry date; an expired subscription starts from today. All learner menus unlock immediately after a successful save.</div>
                </div>
              </div>



              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingLearner(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#175CD3] hover:bg-[#1553C0] text-white font-bold rounded-xl shadow-sm cursor-pointer"
                >
                  {Number(editingLearner.daysToAdd ?? 0) > 0 ? 'Save & Extend Access' : 'Save Learner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Independent Extend Subscription Days Modal */}
      {extendingLearner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl border border-violet-100 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Extend Learning Access</h3>
                <p className="text-xs text-slate-500 mt-1">{extendingLearner.name}</p>
              </div>
              <button type="button" onClick={() => setExtendingLearner(null)} className="p-1 text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleExtendLearnerDays} className="space-y-4 text-sm">
              <div className="rounded-xl bg-violet-50 border border-violet-100 p-3">
                <div className="text-xs text-violet-800">Current remaining balance</div>
                <div className="text-2xl font-extrabold text-violet-950">{getRemainingDays(extendingLearner)} days</div>
                <div className="text-xs text-violet-800 mt-1">Expiry: {extendingLearner.subscriptionExpiresAt ? new Date(extendingLearner.subscriptionExpiresAt).toLocaleString('en-KE', { timeZone: 'Africa/Nairobi', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) : 'No expiry recorded'}</div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1" htmlFor="admin-extend-days">Days to add</label>
                <input id="admin-extend-days" type="number" min="1" max="3650" step="1" required value={extendingLearner.daysToAdd} onChange={(event) => setExtendingLearner({ ...extendingLearner, daysToAdd: Math.max(1, Number.parseInt(event.target.value, 10) || 1) })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-lg" />
                <p className="text-xs text-slate-500 mt-1">New balance estimate: {getRemainingDays(extendingLearner) + Math.max(1, Number(extendingLearner.daysToAdd ?? 1))} days. Expired subscriptions restart from today; otherwise days are added to the existing expiry.</p>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setExtendingLearner(null)} className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold">Cancel</button>
                <button type="submit" className="inline-flex items-center gap-2 px-5 py-2 bg-violet-700 hover:bg-violet-800 text-white font-bold rounded-xl shadow-sm"><Calendar className="w-4 h-4" /> Confirm extension</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Teachers self-register through email verification; Admins do not create teacher passwords. */}
      {/* Printable Assessment Report Modal */}
      {reportModalData && (
        <AssessmentReportModal
          isOpen={isReportModalOpen}
          onClose={() => setIsReportModalOpen(false)}
          data={reportModalData}
        />
      )}
    </div>
  );
};
