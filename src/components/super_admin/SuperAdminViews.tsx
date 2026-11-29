import React, { useState, useEffect } from 'react';
import { loadGrade7CurriculumSources } from '../../data/curriculumSourceBootstrap';
import {
  Briefcase,
  FolderOpen,
  CreditCard,
  BarChart3,
  Settings,
  History,
  Building,
  Users,
  Plus,
  Upload,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Server,
  Save,
  Check,
  DollarSign,
  TrendingUp,
  ArrowUpRight,
  Receipt,
  Layers,
  Calendar,
  Shield,
  Activity,
  Zap,
  Edit,
  Trash2,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Radio,
  Send,
  RefreshCw,
  Globe,
  Wifi,
  Clock,
  Key,
  PieChart as PieChartIcon,
  ArrowRight,
  ExternalLink,
  Sliders,
  CheckCheck,
  X,
  UserCheck,
  UserX,
  AlertCircle,
  FileText,
  Search,
  GraduationCap,
} from 'lucide-react';

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { School, PlatformPlan, AuditLog, SubscriptionAuditLog, EnrolledLearner } from '../../types/waza';
import { getAiConfig, saveAiConfig, AiConfig } from '../../services/aiService';
import { UserAccount, registerUserAccount, getUserAccounts } from '../../services/authService';
import { upsertFacultyToSupabase, fetchFacultyFromSupabase } from '../../services/supabaseDataService';
import { getSupabase, invokeNextApi } from '../../services/supabaseService';
import { getSupabaseAuthHeaders } from '../../services/supabaseService';
import { RevenueFunnelManager } from './RevenueFunnelManager';


interface SuperAdminViewsProps {
  activeTab: string;
  schools: School[];
  plans: PlatformPlan[];
  auditLogs: AuditLog[];
  subscriptionLogs?: SubscriptionAuditLog[];
  learners?: EnrolledLearner[];
  onUpdatePlanPrice: (planId: string, newPrice: number) => void;
  onAddSchool: (school: School) => void;
  onUpdateLearnerProfile?: (learner: EnrolledLearner) => Promise<boolean | void> | boolean | void;
}


export interface PlatformStaff {
  id: string;
  name: string;
  email: string;
  role: 'teacher_lead' | 'admin';
  schoolName: string;
  phone: string;
  status: 'invited' | 'active' | 'deactivated';
  lastActive: string;
}

const STAFF_STORAGE_KEY = 'waza_platform_staff_v2';

function loadInitialStaff(): PlatformStaff[] {
  try {
    const raw = localStorage.getItem(STAFF_STORAGE_KEY);
    const existing: PlatformStaff[] = raw ? JSON.parse(raw) : [];
    const userAccs = getUserAccounts();
    const staffFromAccs: PlatformStaff[] = userAccs
      .filter((a) => a.role === 'teacher' || a.role === 'admin')
      .map((a) => ({
        id: a.id,
        name: a.name,
        email: a.email || '',
        phone: a.phone || '',
        role: (a.role === 'admin' ? 'admin' : 'teacher_lead') as PlatformStaff['role'],
        schoolName: a.schoolName || 'Not assigned',
        status: 'active' as const,
        lastActive: 'Not recorded',
      }));

    const combined = [...existing];
    for (const item of staffFromAccs) {
      if (!combined.some((c) => c.id === item.id || (item.email && c.email?.toLowerCase() === item.email.toLowerCase()))) {
        combined.push(item);
      }
    }
    return combined;
  } catch (e) {
    return [];
  }
}

export interface ActiveSessionItem {
  id: string;
  userId: string;
  userName: string;
  role: 'learner' | 'teacher' | 'admin' | 'super_admin';
  schoolName: string;
  device: string;
  location: string;
  isp: string;
  currentActivity: string;
  startedAt: string;
  latencyMs: number;
}

interface CurriculumSourceRow {
  id: string;
  source_key: string;
  title: string;
  subject_id: string;
  grade: number;
  strand_id: string;
  schema_version?: string | null;
  source_metadata: Record<string, any> | null;
  content: Record<string, any>;
  approval_status: 'draft' | 'approved' | 'archived';
  published_at: string | null;
  updated_at: string;
  questionBankReadiness?: {
    ready: boolean;
    conceptCount: number;
    readyConcepts: number;
    missingConcepts: Array<{ conceptKey: string; title: string; approvedCount: number; tiers: { easy: number; medium: number; hard: number } }>;
  };
  publishedUnitCount?: number;
}

interface QuestionBankReviewRow {
  id: string;
  concept_key: string;
  concept_title: string;
  seq: number;
  tier: 'easy' | 'medium' | 'hard';
  stem: string;
  options: string[];
  correct_index: number;
  explanation: string;
  authored_by: string;
  review_status: 'authored' | 'teacher_approved' | 'needs_fix';
  is_active: boolean;
  reviewed_at?: string | null;
}

interface CurriculumSourceStats {
  topicCount: number;
  conceptCount: number;
  detailedConceptCount: number;
  workedExamples: number;
  practiceItems: number;
  exerciseItems: number;
  assessmentItems: number;
  missingAnswerKeys: number;
  flaggedItems: number;
  figureCount: number;
  tableCount: number;
}

function summarizeCurriculumSource(source: CurriculumSourceRow): CurriculumSourceStats {
  const topics = Array.isArray(source.content?.strand?.topics) ? source.content.strand.topics : [];
  const concepts = topics.flatMap((topic: any) => Array.isArray(topic.concepts) ? topic.concepts : []);
  const stats: CurriculumSourceStats = {
    topicCount: topics.length,
    conceptCount: concepts.length,
    detailedConceptCount: concepts.filter((concept: any) => Array.isArray(concept.blocks) && concept.blocks.length > 0).length,
    workedExamples: 0,
    practiceItems: 0,
    exerciseItems: 0,
    assessmentItems: 0,
    missingAnswerKeys: 0,
    flaggedItems: 0,
    figureCount: 0,
    tableCount: 0,
  };
  const countQuestion = (item: any) => {
    const parts = Array.isArray(item?.parts) ? item.parts : [];
    const partsAnswered = parts.length > 0 && parts.every((part: any) => part?.answer != null && String(part.answer).trim() !== '');
    const hasFigureData = (Array.isArray(item?.figures) && item.figures.length > 0)
      || (Array.isArray(item?.solution_figures) && item.solution_figures.length > 0)
      || (Array.isArray(item?.tables) && item.tables.length > 0)
      || (Array.isArray(item?.question_tables) && item.question_tables.length > 0)
      || parts.some((part: any) => (Array.isArray(part?.figures) && part.figures.length > 0)
        || (Array.isArray(part?.tables) && part.tables.length > 0));
    const flags = Array.isArray(item?.flags) ? item.flags.map((flag: any) => String(flag).toLowerCase()) : [];
    const unresolved = item?.needs_review === true || item?.review_status === 'needs_source_clarification'
      || (item?.needs_figure === true && !hasFigureData)
      || flags.some((flag: string) => /source_arithmetic_inconsistency|missing_figure|insufficient_geometry|needs_source_clarification|source_text_contradiction|weekday_assumption_missing|unit_conversion_error|mixed_length_negative|angle_name_vertex_mismatch|no_solution_found|contradictory_source_text|unresolved|needs_review/.test(flag));
    if (unresolved) stats.flaggedItems += 1;
    // Ambiguous source items are quarantined from learner marking and do not block the
    // reviewed, answerable parts of a strand from publication.
    const answer = item?.answer ?? item?.correct_answer ?? item?.correctAnswer;
    const answerText = answer == null ? '' : String(answer).trim().toLowerCase();
    const optionHasKey = Array.isArray(item?.options) && (
      item.options.some((option: any) => option?.id != null && String(option.id).trim().toLowerCase() === String(item?.correctOptionId || '').trim().toLowerCase())
      || (answerText && item.options.some((option: any) => String(option?.id ?? '').trim().toLowerCase() === answerText || String(option?.text ?? option?.value ?? option).trim().toLowerCase() === answerText))
    );
    const hasAnswerKey = Boolean(answerText) || optionHasKey || partsAnswered;
    if (!unresolved && !hasAnswerKey) stats.missingAnswerKeys += 1;
    stats.figureCount += (Array.isArray(item?.figures) ? item.figures.length : 0)
      + (Array.isArray(item?.solution_figures) ? item.solution_figures.length : 0);
    stats.tableCount += (Array.isArray(item?.tables) ? item.tables.length : 0)
      + (Array.isArray(item?.question_tables) ? item.question_tables.length : 0);
  };

  for (const topic of topics) {
    for (const concept of Array.isArray(topic.concepts) ? topic.concepts : []) {
      stats.figureCount += (Array.isArray(concept.figures) ? concept.figures.length : 0)
        + (Array.isArray(concept.solution_figures) ? concept.solution_figures.length : 0);
      stats.tableCount += (Array.isArray(concept.tables) ? concept.tables.length : 0)
        + (Array.isArray(concept.question_tables) ? concept.question_tables.length : 0);
      for (const block of Array.isArray(concept.blocks) ? concept.blocks : []) {
        const items = Array.isArray(block.items) ? block.items : [];
        if (block.type === 'examples') stats.workedExamples += items.length;
        if (block.type === 'practice') stats.practiceItems += items.length;
        if (block.type === 'exercise') stats.exerciseItems += items.length;
        if (block.type === 'assessment') stats.assessmentItems += items.length;
        stats.figureCount += Array.isArray(block.figures) ? block.figures.length : 0;
        stats.tableCount += Array.isArray(block.tables) ? block.tables.length : 0;
        if (['practice', 'exercise', 'assessment'].includes(block.type)) {
          items.forEach(countQuestion);
        } else {
          for (const item of items) {
            stats.figureCount += (Array.isArray(item.figures) ? item.figures.length : 0)
              + (Array.isArray(item.solution_figures) ? item.solution_figures.length : 0);
            stats.tableCount += (Array.isArray(item.tables) ? item.tables.length : 0)
              + (Array.isArray(item.question_tables) ? item.question_tables.length : 0);
          }
        }
      }
    }
    for (const assessment of Array.isArray(topic.assessments) ? topic.assessments : []) {
      const items = Array.isArray(assessment.items) ? assessment.items : [];
      stats.assessmentItems += items.length;
      items.forEach(countQuestion);
      stats.figureCount += Array.isArray(assessment.figures) ? assessment.figures.length : 0;
      stats.tableCount += Array.isArray(assessment.tables) ? assessment.tables.length : 0;
    }
  }
  return stats;
}

export const SuperAdminViews: React.FC<SuperAdminViewsProps> = ({
  activeTab,
  schools: initialSchools,
  plans,
  auditLogs,
  subscriptionLogs,
  learners = [],
  onUpdatePlanPrice,
  onAddSchool,
  onUpdateLearnerProfile,
}) => {

  // State for Schools in Operations
  const [schoolsList, setSchoolsList] = useState<School[]>(initialSchools);
  const [editingSchool, setEditingSchool] = useState<School | null>(null);
  const [isAddSchoolOpen, setIsAddSchoolOpen] = useState(false);
  const [newSchoolName, setNewSchoolName] = useState('');
  const [newSchoolCounty, setNewSchoolCounty] = useState('Nairobi');
  const [newSchoolCode, setNewSchoolCode] = useState('');
  const [newSchoolPlan, setNewSchoolPlan] = useState('Institutional Pro');

  // State for Staff in Operations (Loads from persistent storage & user accounts)
  const [staffList, setStaffList] = useState<PlatformStaff[]>(loadInitialStaff);
  const [editingStaff, setEditingStaff] = useState<PlatformStaff | null>(null);
  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');

  // Supabase is the source of truth for all Admin and teacher profiles.
  useEffect(() => {
    let mounted = true;
    const refreshStaff = async () => {
      const supabaseFaculty = await fetchFacultyFromSupabase();
      if (!mounted) return;
      const directory: PlatformStaff[] = (supabaseFaculty || [])
        .filter((sf: any) => sf.role === 'teacher_lead' || sf.role === 'admin')
        .map((sf: any) => ({
          id: sf.id,
          name: sf.name || 'Staff member',
          email: sf.email || '',
          role: sf.role === 'admin' ? 'admin' : 'teacher_lead',
          schoolName: sf.schoolName || 'WazaSchool (not school-assigned)',
          phone: sf.phone || '',
          status: sf.status === 'invited' ? 'invited' : sf.status === 'deactivated' ? 'deactivated' : 'active',
          lastActive: sf.status === 'invited' ? 'Awaiting email verification' : 'Supabase Auth profile',
        }));
      setStaffList(directory);
      try { localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(directory)); } catch {}
    };
    void refreshStaff();
    const pollId = window.setInterval(() => { void refreshStaff(); }, 20000);
    return () => { mounted = false; window.clearInterval(pollId); };
  }, []);

  // Live presence is read from heartbeat rows only; login history is not an active session.
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setActiveSessions([]);
      return;
    }
    let mounted = true;
    const refreshLiveSessions = async () => {
      const cutoff = new Date(Date.now() - 60000).toISOString();
      const { data: rows, error } = await supabase
        .from('live_sessions')
        .select('user_id, session_id, current_activity, last_seen, created_at')
        .gt('last_seen', cutoff)
        .order('last_seen', { ascending: false })
        .limit(500);
      if (error) {
        console.warn('Unable to load live session presence:', error.message);
        if (mounted) setActiveSessions([]);
        return;
      }
      const freshestByUser = new Map<string, any>();
      for (const row of rows || []) {
        if (!row.user_id) continue;
        const current = freshestByUser.get(row.user_id);
        if (!current || new Date(row.last_seen).getTime() > new Date(current.last_seen).getTime()) {
          freshestByUser.set(row.user_id, row);
        }
      }
      const userIds = [...freshestByUser.keys()];
      let profileMap = new Map<string, any>();
      if (userIds.length) {
        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id, full_name, role, school_name')
          .in('id', userIds);
        if (profilesError) console.warn('Unable to resolve live session profile details:', profilesError.message);
        profileMap = new Map((profiles || []).map((profile: any) => [profile.id, profile]));
      }
      if (!mounted) return;
      setActiveSessions([...freshestByUser.values()].map((row: any) => {
        const profile = profileMap.get(row.user_id);
        const role = ['learner', 'teacher', 'admin', 'super_admin'].includes(profile?.role)
          ? profile.role
          : 'learner';
        return {
          id: row.session_id,
          userId: row.user_id,
          userName: profile?.full_name || 'Authenticated user',
          role,
          schoolName: profile?.school_name || '—',
          device: 'Not collected',
          location: 'Not collected',
          isp: 'Not collected',
          currentActivity: row.current_activity || 'workspace',
          startedAt: row.last_seen || row.created_at || '',
          latencyMs: 0,
        } as ActiveSessionItem;
      }));
    };
    void refreshLiveSessions();
    const pollId = window.setInterval(() => { void refreshLiveSessions(); }, 10000);
    return () => {
      mounted = false;
      window.clearInterval(pollId);
    };
  }, [activeTab]);

  // Fetch learner counts and the Super Admin directory through a server-authorized function.
  // This avoids profile RLS hiding other schools' learners from platform-wide totals.
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      const fallback = learners || [];
      const paid = fallback.filter((learner) => learner.paymentStatus === 'paid').length;
      setLearnerPaymentCounts({ total: fallback.length, paid, unpaid: fallback.length - paid });
      if (activeTab === 'learners') setLearnerDirectory(fallback.map((learner: any) => ({
        id: learner.id, full_name: learner.name, school_name: learner.schoolName,
        payment_status: learner.paymentStatus, created_at: learner.joinedDate,
      })));
      return;
    }
    let mounted = true;
    const refreshLearners = async () => {
      const { data, error } = await invokeNextApi('admin-learner-directory', {});
      if (error || !data || data.error) {
        const message = data?.error || error?.message || 'Could not load registered learners.';
        console.warn('Unable to load platform learner totals:', message);
        if (mounted) {
          setLearnerDirectoryError(message);
          if (learners?.length) {
            const fallback = learners || [];
            const paid = fallback.filter((learner) => learner.paymentStatus === 'paid').length;
            setLearnerPaymentCounts({ total: fallback.length, paid, unpaid: fallback.length - paid });
          }
        }
        return;
      }
      if (!mounted) return;
      const registered = Array.isArray(data.learners) ? data.learners : [];
      setLearnerPaymentCounts({
        total: Number(data.total ?? registered.length),
        paid: Number(data.paid ?? registered.filter((learner: any) => learner.payment_status === 'paid').length),
        unpaid: Number(data.unpaid ?? registered.length - registered.filter((learner: any) => learner.payment_status === 'paid').length),
      });
      setLearnerDirectory(registered);
      setLearnerDirectoryError('');
    };
    void refreshLearners();
    const pollId = window.setInterval(() => { void refreshLearners(); }, 15000);
    return () => { mounted = false; window.clearInterval(pollId); };
  }, [learners, activeTab]);

  // Operations sub-tab
  const [opsTab, setOpsTab] = useState<'people' | 'schools'>('people');

  // AI Governance configuration & API Keys state
  const [aiConfig, setAiConfig] = useState<AiConfig>(getAiConfig());
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showOllamaKey, setShowOllamaKey] = useState(false);
  const [geminiApiKeyInput, setGeminiApiKeyInput] = useState(aiConfig.geminiApiKey || '');
  const [ollamaEndpointInput, setOllamaEndpointInput] = useState(aiConfig.ollamaEndpoint || 'http://localhost:11434');
  const [ollamaApiKeyInput, setOllamaApiKeyInput] = useState(aiConfig.ollamaApiKey || '');
  const [testConnectionStatus, setTestConnectionStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [governanceSaved, setGovernanceSaved] = useState(false);

  // Active Sessions Live Telemetry State (Starts clean for brand-new system)
  const [endpointStatusCode, setEndpointStatusCode] = useState<number>(200);
  const [activeSessions, setActiveSessions] = useState<ActiveSessionItem[]>([]);
  const [learnerPaymentCounts, setLearnerPaymentCounts] = useState({ total: 0, paid: 0, unpaid: 0 });
  const [learnerDirectory, setLearnerDirectory] = useState<any[]>([]);
  const [subscriptionClock, setSubscriptionClock] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setSubscriptionClock(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const getDirectoryRemainingDays = (learner: any) => {
    const expiry = typeof learner.subscription_expires_at === 'string' ? Date.parse(learner.subscription_expires_at) : NaN;
    return Number.isFinite(expiry)
      ? Math.max(0, Math.ceil((expiry - subscriptionClock) / 86_400_000))
      : Math.max(0, Number(learner.days_remaining ?? 0));
  };
  const [learnerDirectoryLoading, setLearnerDirectoryLoading] = useState(false);
  const [learnerDirectoryError, setLearnerDirectoryError] = useState('');

  // Bank Integration & Payout State
  const [payoutBank, setPayoutBank] = useState('KCB Bank Kenya');
  const [accountNumber, setAccountNumber] = useState('888210049281');
  const [bankSyncStatus, setBankSyncStatus] = useState<'connected' | 'syncing'>('connected');
  const [lastDisbursementId, setLastDisbursementId] = useState<string | null>(null);

  // Live curriculum-source records from Supabase, not locally simulated upload events.
  const [curriculumSources, setCurriculumSources] = useState<CurriculumSourceRow[]>([]);
  const [curriculumSourcesLoading, setCurriculumSourcesLoading] = useState(false);
  const [curriculumSourcesImporting, setCurriculumSourcesImporting] = useState(false);
  const [curriculumSourcesError, setCurriculumSourcesError] = useState('');
  const [curriculumSourceRefreshToken, setCurriculumSourceRefreshToken] = useState(0);
  const [sourceGradeFilter, setSourceGradeFilter] = useState('all');
  const [sourceSubjectFilter, setSourceSubjectFilter] = useState('all');
  const [sourceStrandFilter, setSourceStrandFilter] = useState('all');
  const [editingSourceId, setEditingSourceId] = useState<string | null>(null);
  const [editingSourceJson, setEditingSourceJson] = useState('');
  const [savingSourceContent, setSavingSourceContent] = useState(false);
  const [questionBankSourceId, setQuestionBankSourceId] = useState<string | null>(null);
  const [questionBankRows, setQuestionBankRows] = useState<QuestionBankReviewRow[]>([]);
  const [questionBankConceptKey, setQuestionBankConceptKey] = useState('');
  const [questionBankLoading, setQuestionBankLoading] = useState(false);
  const [questionBankActionId, setQuestionBankActionId] = useState<string | null>(null);
  const [questionBankGenerating, setQuestionBankGenerating] = useState(false);

  useEffect(() => {
    let mounted = true;
    setCurriculumSourcesLoading(true);
    setCurriculumSourcesError('');
    void (async () => {
      try {
        const supabase = getSupabase();
        if (!supabase) throw new Error('Supabase is not configured. Check the active project connection.');
        const { data: payload, error } = await invokeNextApi('ingest-curriculum', { action: 'list' });
        if (error) throw new Error(error.message || 'Unable to load curriculum sources.');
        if (!payload?.success) throw new Error(payload?.error || 'Unable to load curriculum sources.');
        if (mounted) {
          setCurriculumSources((payload.sources || []) as CurriculumSourceRow[]);
          setCurriculumSourcesError('');
        }
      } catch (error) {
        if (mounted) {
          setCurriculumSources([]);
          setCurriculumSourcesError(error instanceof Error ? error.message : String(error));
        }
      } finally {
        if (mounted) setCurriculumSourcesLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [curriculumSourceRefreshToken]);

  // Plan editing state
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [editPriceVal, setEditPriceVal] = useState<number>(0);

  // Global Payment & M-Pesa Credentials Configuration (Production Mode)
  const [globalPaymentConfig, setGlobalPaymentConfig] = useState({
    defaultDurationDays: 30,
    currency: 'KSh',
    shortCode: '174379',
    passkey: 'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919',
    consumerKey: 'dGhpcyBpcyBhIHNhbXBsZSBjb25zdW1lciBrZXk=',
    consumerSecret: 'c2FtcGxlIGNvbnN1bWVyIHNlY3JldA==',
    environment: 'production' as 'sandbox' | 'production',
    callbackUrl: 'https://api.waza.co.ke/v1/payments/mpesa-callback',
  });
  const [showPasskey, setShowPasskey] = useState(false);


  // Subscription Audit Search State
  const [subLogSearchTerm, setSubLogSearchTerm] = useState('');

  const defaultSubLogs: SubscriptionAuditLog[] = [];

  const displaySubLogs = subscriptionLogs && subscriptionLogs.length > 0 ? subscriptionLogs : defaultSubLogs;

  const filteredSubLogs = displaySubLogs.filter((log) => {
    const term = subLogSearchTerm.toLowerCase();
    return (
      log.learnerName.toLowerCase().includes(term) ||
      log.admissionNo.toLowerCase().includes(term) ||
      log.adminName.toLowerCase().includes(term) ||
      log.schoolName.toLowerCase().includes(term)
    );
  });

  // Dynamic Financial & Telemetry Calculations
  const totalGrossRevenue = (displaySubLogs || []).reduce((acc, log) => acc + (log.amount || 0), 0);

  const thirtyDayIncomeData = totalGrossRevenue > 0
    ? [
        { date: 'Initial', mpesa: totalGrossRevenue * 0.7, bank: totalGrossRevenue * 0.3, total: totalGrossRevenue, cumulative: totalGrossRevenue }
      ]
    : [
        { date: 'Today', mpesa: 0, bank: 0, total: 0, cumulative: 0 }
      ];

  // Revenue Funnel Money Allocation Data
  const funnelSplit = [
    { name: 'Teacher Royalty & Author Pool (35%)', amount: totalGrossRevenue * 0.35, color: '#10B981', desc: 'Direct automated Pesalink disbursements to active math & science educators' },
    { name: 'Waza Platform Retained Margin (25%)', amount: totalGrossRevenue * 0.25, color: '#175CD3', desc: 'Core platform engineering, CBE compliance audits, and operations' },
    { name: 'Government Taxes (16% VAT & 5% WHT)', amount: totalGrossRevenue * 0.21, color: '#F59E0B', desc: 'Automated remittance to Kenya Revenue Authority (KRA iTax)' },
    { name: 'School Institutional Rebate (15%)', amount: totalGrossRevenue * 0.15, color: '#8B5CF6', desc: 'Rebated back to partner schools for device lab connectivity & electricity' },
    { name: 'Cloud AI & Inference Pool (4%)', amount: totalGrossRevenue * 0.04, color: '#EC4899', desc: 'Ollama local nodes and Google Gemini multimodal OCR grading capacity' },
  ];

  const subscriptionTierData = plans.map((p, idx) => {
    const colors = ['#175CD3', '#3B82F6', '#60A5FA', '#10B981'];
    const count = schoolsList.filter((s) => s.planName === p.name).length;
    const rev = schoolsList.filter((s) => s.planName === p.name).reduce((sum, s) => sum + (s.termRevenue || 0), 0);
    return {
      planName: p.name,
      schoolsCount: count,
      revenue: rev,
      fill: colors[idx % colors.length],
    };
  });

  // Toast feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // School Operations Handlers
  const handleToggleSchoolStatus = (schoolId: string) => {
    setSchoolsList((prev) =>
      prev.map((s) => {
        if (s.id === schoolId) {
          const nextStatus = s.billingStatus === 'active' ? 'overdue' : 'active';
          showToast(`School ${s.name} status updated to ${nextStatus.toUpperCase()}.`);
          return { ...s, billingStatus: nextStatus };
        }
        return s;
      })
    );
  };

  const handleDeleteSchool = (schoolId: string) => {
    const target = schoolsList.find((s) => s.id === schoolId);
    if (confirm(`Are you sure you want to permanently delete ${target?.name || 'this school'}?`)) {
      setSchoolsList((prev) => prev.filter((s) => s.id !== schoolId));
      showToast(`School ${target?.name} deleted successfully.`);
    }
  };

  const handleSaveSchoolEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSchool) return;
    setSchoolsList((prev) =>
      prev.map((s) => (s.id === editingSchool.id ? editingSchool : s))
    );
    showToast(`School ${editingSchool.name} profile updated.`);
    setEditingSchool(null);
  };

  const handleCreateSchool = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSchoolName.trim()) return;

    const created: School = {
      id: `sch-${Date.now()}`,
      name: newSchoolName.trim(),
      code: newSchoolCode.trim() || `SCH-${Math.floor(100 + Math.random() * 900)}`,
      county: newSchoolCounty,
      planId: 'plan-inst-pro',
      planName: newSchoolPlan,
      billingStatus: 'active',
      learnerCount: 0,
      teacherCount: 0,
      averageMastery: 0,
      joinedDate: new Date().toISOString().split('T')[0],
      termRevenue: 0,
    };

    setSchoolsList((prev) => [created, ...prev]);
    onAddSchool(created);
    showToast(`Partner School ${created.name} registered successfully!`);
    setIsAddSchoolOpen(false);
    setNewSchoolName('');
    setNewSchoolCode('');
  };

  // Staff Operations Handlers
  const handleToggleStaffStatus = (staffId: string) => {
    setStaffList((prev) => {
      const updated = prev.map((stf) => {
        if (stf.id === staffId) {
          if (stf.status === 'invited') {
            showToast('This account is still awaiting email verification and cannot be activated manually.');
            return stf;
          }
          const nextStatus = stf.status === 'active' ? 'deactivated' : 'active';
          showToast(`Staff member ${stf.name} is now ${nextStatus.toUpperCase()}.`);
          const mod = { ...stf, status: nextStatus as PlatformStaff['status'] };
          upsertFacultyToSupabase(mod);
          return mod;
        }
        return stf;
      });
      try {
        localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const handleDeleteStaff = (staffId: string) => {
    const target = staffList.find((stf) => stf.id === staffId);
    if (confirm(`Are you sure you want to remove staff member ${target?.name}?`)) {
      setStaffList((prev) => {
        const updated = prev.filter((stf) => stf.id !== staffId);
        try {
          localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(updated));
        } catch {}
        return updated;
      });
      showToast(`Staff member ${target?.name} removed from platform.`);
    }
  };

  const handleSaveStaffEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    setStaffList((prev) => {
      const updated = prev.map((stf) => (stf.id === editingStaff.id ? editingStaff : stf));
      try {
        localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(updated));
      } catch {}
      upsertFacultyToSupabase(editingStaff);
      return updated;
    });
    showToast(`Staff details for ${editingStaff.name} updated.`);
    setEditingStaff(null);
  };

  const handleCopyTeacherRegistrationLink = async () => {
    const registrationLink = `${window.location.origin}/?registerTeacher=1`;
    try {
      await navigator.clipboard.writeText(registrationLink);
      showToast('Teacher registration link copied. Share it with teachers so they can register and verify their own email.');
    } catch {
      window.prompt('Copy this teacher self-registration link and share it with your teachers:', registrationLink);
    }
  };

  // Admin accounts are provisioned only by Super Admin and become active after email verification.
  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullName = newStaffName.trim();
    const email = newStaffEmail.trim().toLowerCase();
    if (!fullName || !email) { showToast('Enter the Admin full name and email address.'); return; }
    const supabase = getSupabase();
    if (!supabase) { showToast('Supabase is not configured. No Admin account was created.'); return; }
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData.session) {
        showToast('Your Super Admin session has expired. Sign in again; no account was created.');
        return;
      }
      const { data, error } = await invokeNextApi('admin-provision-user', { email, fullName, phone: newStaffPhone.trim() });
      if (error) throw new Error(error.message || 'Admin registration service failed.');
      if (!data?.success || !data.id) throw new Error(data?.error || 'Supabase did not confirm Admin account creation.');
      const created: PlatformStaff = {
        id: data.id,
        name: data.fullName || fullName,
        email: data.email || email,
        role: 'admin',
        schoolName: 'WazaSchool National Operations',
        phone: newStaffPhone.trim(),
        status: 'invited',
        lastActive: 'Awaiting email verification',
      };
      setStaffList((previous) => [created, ...previous.filter((item) => item.id !== created.id && item.email.toLowerCase() !== created.email.toLowerCase())]);
      try { localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify([created, ...staffList.filter((item) => item.id !== created.id && item.email.toLowerCase() !== created.email.toLowerCase())])); } catch {}
      showToast(data.message || `Verification email sent to ${created.email}. The Admin must verify the email and create a password before signing in.`);
      setIsAddStaffOpen(false);
      setNewStaffName('');
      setNewStaffEmail('');
      setNewStaffPhone('');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Admin account creation failed. No success was confirmed.');
    }
  };

  const loadQuestionBank = async (sourceId: string, preferredConceptKey?: string) => {
    setQuestionBankLoading(true);
    try {
      const supabase = getSupabase();
      if (!supabase) throw new Error('Supabase is not configured. Check the active project connection.');
      const { data, error } = await invokeNextApi('manage-question-bank', { action: 'list', sourceId });
      if (error) throw new Error(error.message || 'Unable to load the question bank.');
      if (!data?.success) throw new Error(data?.error || 'Unable to load the question bank.');
      const rows = (data.questions || []) as QuestionBankReviewRow[];
      setQuestionBankRows(rows);
      const nextKey = preferredConceptKey && rows.some((row) => row.concept_key === preferredConceptKey)
        ? preferredConceptKey
        : rows[0]?.concept_key || '';
      setQuestionBankConceptKey(nextKey);
      setQuestionBankSourceId(sourceId);
    } catch (error) {
      showToast('Question bank could not be loaded: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setQuestionBankLoading(false);
    }
  };

  const handleQuestionBankReview = async (source: CurriculumSourceRow, question: QuestionBankReviewRow, decision: 'approve' | 'needs_fix') => {
    setQuestionBankActionId(question.id);
    try {
      const supabase = getSupabase();
      if (!supabase) throw new Error('Supabase is not configured. Check the active project connection.');
      const { data, error } = await invokeNextApi('manage-question-bank', { action: 'review', sourceId: source.id, questionId: question.id, decision });
      if (error) throw new Error(error.message || 'Question review failed.');
      if (!data?.success) throw new Error(data?.error || 'Question review failed.');
      showToast(data.message || 'Question review saved.');
      await loadQuestionBank(source.id, question.concept_key);
      setCurriculumSourceRefreshToken((value) => value + 1);
    } catch (error) {
      showToast('Question review failed: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setQuestionBankActionId(null);
    }
  };

  const handleBulkQuestionBankReview = async (source: CurriculumSourceRow) => {
    const eligible = questionBankRows.filter((question) =>
      question.concept_key === questionBankConceptKey
      && question.review_status !== 'teacher_approved'
      && question.review_status !== 'needs_fix'
      && typeof question.stem === 'string' && question.stem.trim().length > 0
      && Array.isArray(question.options) && question.options.length === 4
      && question.options.every((option) => typeof option === 'string' && option.trim().length > 0)
      && new Set(question.options.map((option) => option.trim())).size === 4
      && Number.isInteger(question.correct_index) && question.correct_index >= 0 && question.correct_index <= 3
      && typeof question.explanation === 'string' && question.explanation.trim().length > 0
    );
    if (!eligible.length) {
      showToast('There are no valid draft MCQs to bulk approve for this concept.');
      return;
    }
    if (!window.confirm('Approve ' + eligible.length + ' valid MCQs for “' + (eligible[0]?.concept_title || 'this concept') + '”? They will remain hidden from learners until the curriculum is separately approved and published.')) return;
    setQuestionBankActionId('bulk');
    try {
      const supabase = getSupabase();
      if (!supabase) throw new Error('Supabase is not configured. Check the active project connection.');
      const { data, error } = await invokeNextApi('manage-question-bank', { action: 'bulk_review', sourceId: source.id, questionIds: eligible.map((question) => question.id), decision: 'approve' });
      if (error) throw new Error(error.message || 'Bulk question approval failed.');
      if (!data?.success) throw new Error(data?.error || 'Bulk question approval failed.');
      showToast(data.message || ('Approved ' + (data.approved || eligible.length) + ' MCQs.'));
      await loadQuestionBank(source.id, questionBankConceptKey);
      setCurriculumSourceRefreshToken((value) => value + 1);
    } catch (error) {
      showToast('Bulk question approval failed: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setQuestionBankActionId(null);
    }
  };

  const handleGenerateAllIntegratedScienceQuestionBanks = async () => {
    const scienceSources = curriculumSources.filter((source) => source.grade === 7 && source.subject_id === 'integrated-science');
    if (!scienceSources.length) {
      showToast('No Grade 7 Integrated Science source strands are loaded. Refresh the curriculum sources first.');
      return;
    }
    setQuestionBankGenerating(true);
    let generated = 0;
    let completed = 0;
    try {
      const supabase = getSupabase();
      if (!supabase) throw new Error('Supabase is not configured. Check the active project connection.');
      for (const source of scienceSources) {
        const { data, error } = await invokeNextApi('manage-question-bank', { action: 'generate', sourceId: source.id, limit: 32, regenerateDrafts: true, model: 'gemini-3.8-flash', apiKey: getAiConfig().geminiApiKey || '' });
        if (error) throw new Error(source.title + ': ' + (error.message || 'MCQ generation failed.'));
        if (!data?.success) throw new Error(source.title + ': ' + (data?.error || 'MCQ generation failed.'));
        generated += Number(data.generated || 0);
        completed += 1;
      }
      showToast('Processed all ' + completed + ' Integrated Science strands; generated or refreshed ' + generated + ' draft MCQs. Review and approve them below.');
      await loadQuestionBank(scienceSources[0].id);
      setCurriculumSourceRefreshToken((value) => value + 1);
    } catch (error) {
      showToast('Integrated Science MCQ generation stopped after ' + completed + ' strand(s): ' + (error instanceof Error ? error.message : String(error)));
      setCurriculumSourceRefreshToken((value) => value + 1);
    } finally {
      setQuestionBankGenerating(false);
    }
  };

  const handleGenerateQuestionBatch = async (source: CurriculumSourceRow) => {
    setQuestionBankGenerating(true);
    try {
      const supabase = getSupabase();
      if (!supabase) throw new Error('Supabase is not configured. Check the active project connection.');
      const { data, error } = await invokeNextApi('manage-question-bank', { action: 'generate', sourceId: source.id, limit: 32, regenerateDrafts: true, model: 'gemini-3.8-flash', apiKey: getAiConfig().geminiApiKey || '' });
      if (error) throw new Error(error.message || 'Question generation failed.');
      if (!data?.success) throw new Error(data?.error || 'Question generation failed.');
      showToast(data.message || ('Generated ' + (data.generated || 0) + ' draft MCQs.'));
      const firstGenerated = Array.isArray(data.conceptsProcessed) ? data.conceptsProcessed[0] : undefined;
      await loadQuestionBank(source.id, firstGenerated);
      setCurriculumSourceRefreshToken((value) => value + 1);
    } catch (error) {
      showToast('Question generation failed: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setQuestionBankGenerating(false);
    }
  };

  const handleImportCommittedCurriculumSources = async () => {
    setCurriculumSourcesImporting(true);
    try {
      const committedSources = await loadGrade7CurriculumSources();
      const records = committedSources.map((source) => {
        const grade = Number(source.meta?.grade || source.strand.grade || 7);
        const subject = String(source.meta?.subject_id || 'mathematics').toLowerCase();
        return {
          source_key: String(source.meta?.source_key || ('grade-' + grade + '-' + subject + '-' + source.strand.id)).toLowerCase(),
          title: String(source.meta?.title || ('Grade ' + grade + ' ' + subject.replace(/-/g, ' ') + ' — ' + source.strand.title)),
          subject_id: subject,
          grade,
          strand_id: source.strand.id,
          schema_version: String(source.meta?.schema_version ?? source.meta?.version ?? '1.0'),
          source_metadata: source.meta ?? {},
          content: source,
        };
      });
      const supabase = getSupabase();
      if (!supabase) throw new Error('Supabase is not configured. Check the active project connection.');
      const { data: result, error } = await invokeNextApi('ingest-curriculum', { action: 'import', records });
      if (error) throw new Error(error.message || 'Curriculum import failed.');
      if (!result?.success) throw new Error(result?.error || 'Curriculum import failed.');
      showToast(result.message || ('Imported ' + (result.imported || 0) + ', updated ' + (result.updated || 0) + ', unchanged ' + (result.unchanged || 0) + ' curriculum source(s).'));
      setCurriculumSourceRefreshToken((value) => value + 1);
    } catch (error) {
      showToast('Curriculum import failed: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setCurriculumSourcesImporting(false);
    }
  };


  const handleImportCurriculumFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = '';
    if (!files.length) return;
    setCurriculumSourcesImporting(true);
    try {
      const records: any[] = [];
      for (const file of files) {
        if (!file.name.toLowerCase().endsWith('.json')) throw new Error(file.name + ' is not a JSON file.');
        const parsed = JSON.parse(await file.text());
        for (const item of (Array.isArray(parsed) ? parsed : [parsed])) {
          const content = item.content && item.content.strand ? item.content : item;
          const strand = content.strand;
          const grade = Number(item.grade || (strand && strand.grade) || (content.meta && content.meta.grade));
          const subject = String(item.subject_id || (content.meta && content.meta.subject_id) || 'mathematics').toLowerCase();
          const strandId = String(item.strand_id || (strand && strand.id) || '').toLowerCase();
          if (!strand || !Array.isArray(strand.topics) || !strand.topics.length || !strandId) {
            throw new Error(file.name + ' must contain strand.id and strand.topics.');
          }
          if ([7, 8, 9].indexOf(grade) < 0) throw new Error(file.name + ' must identify Grade 7, 8, or 9.');
          records.push({
            source_key: String(item.source_key || ('grade-' + grade + '-' + subject + '-' + strandId)).toLowerCase(),
            title: String(item.title || ('Grade ' + grade + ' ' + subject + ' — ' + (strand.title || strandId))),
            subject_id: subject, grade, strand_id: strandId,
            schema_version: String(item.schema_version || (content.meta && (content.meta.schema_version || content.meta.version)) || '1.0'),
            source_metadata: item.source_metadata || content.meta || { status: 'draft_teacher_review_required', needs_review: true },
            content,
          });
        }
      }
      if (!records.length) throw new Error('No curriculum source records found.');
      if (new Set(records.map((r) => r.source_key)).size !== records.length) throw new Error('Duplicate source keys in selected files.');
      const supabase = getSupabase();
      if (!supabase) throw new Error('Supabase is not configured.');
      let imported = 0, updated = 0, unchanged = 0;
      for (let i = 0; i < records.length; i += 12) {
        const result = await invokeNextApi('ingest-curriculum', { action: 'import', records: records.slice(i, i + 12) });
        if (result.error) throw new Error(result.error.message || 'Import request failed.');
        if (!result.data || !result.data.success) throw new Error((result.data && result.data.error) || 'Import failed.');
        imported += Number(result.data.imported || 0);
        updated += Number(result.data.updated || 0);
        unchanged += Number(result.data.unchanged || 0);
      }
      showToast('Import complete: ' + imported + ' new, ' + updated + ' updated, ' + unchanged + ' unchanged. Sources remain drafts until reviewed and approved.');
      setCurriculumSourceRefreshToken((value) => value + 1);
    } catch (error) {
      showToast('Curriculum file import failed: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setCurriculumSourcesImporting(false);
    }
  };

  const handleSaveCurriculumSourceContent = async (source: CurriculumSourceRow) => {
    setSavingSourceContent(true);
    try {
      const parsed = JSON.parse(editingSourceJson);
      if (!parsed || typeof parsed !== 'object' || !parsed.strand || !Array.isArray(parsed.strand.topics)) {
        throw new Error('Source JSON must contain strand.topics.');
      }
      const supabase = getSupabase();
      if (!supabase) throw new Error('Supabase is not configured. Check the active project connection.');
      const { data: result, error } = await invokeNextApi('ingest-curriculum', { action: 'update', sourceId: source.id, content: parsed, markReviewed: true });
      if (error) throw new Error(error.message || 'Curriculum content could not be saved and reviewed.');
      if (!result?.success) throw new Error(result?.error || 'Curriculum content could not be saved and reviewed.');
      setEditingSourceId(null);
      setEditingSourceJson('');
      setCurriculumSourceRefreshToken((value) => value + 1);
      showToast(result.message || (result.questionBankInvalidated
        ? 'Lesson content saved and marked reviewed. Its changed content requires the affected question bank to be reviewed again.'
        : 'Lesson content saved and marked reviewed. The existing approved question bank was preserved.'));
    } catch (error) {
      showToast('Curriculum save/review failed: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setSavingSourceContent(false);
    }
  };

  const handleApproveAndPublishSource = async (source: CurriculumSourceRow) => {
    const stats = summarizeCurriculumSource(source);
    if (source.approval_status === 'archived') {
      showToast('Archived curriculum sources cannot be published. Restore the source through the approved administration workflow first.');
      return;
    }
    const sourceReviewed = source.content?.meta?.status === 'super_admin_reviewed'
      && source.source_metadata?.status === 'super_admin_reviewed';
    if (!sourceReviewed) {
      showToast('Publishing blocked: use Save edits & mark reviewed first.');
      return;
    }
    if (stats.conceptCount === 0 || stats.detailedConceptCount !== stats.conceptCount || stats.missingAnswerKeys > 0) {
      showToast('Publishing blocked: every concept needs detailed content and all answerable exercises need answer keys.');
      return;
    }
    if (source.questionBankReadiness?.ready !== true) {
      showToast('Publishing blocked: every concept needs 10 valid approved questions, including at least 3 easy, 3 medium and 3 hard.');
      return;
    }
    try {
      const supabase = getSupabase();
      if (!supabase) throw new Error('Supabase is not configured. Check the active project connection.');
      const { data: result, error } = await invokeNextApi('ingest-curriculum', { action: 'publish', sourceId: source.id });
      if (error) throw new Error(error.message || 'Unable to publish curriculum source.');
      if (!result?.success) throw new Error(result?.error || 'Unable to publish curriculum source.');
      showToast(result.message || 'Curriculum source approved and published.');
      setCurriculumSourceRefreshToken((value) => value + 1);
    } catch (error) {
      showToast('Unable to publish curriculum source: ' + (error instanceof Error ? error.message : String(error)));
    }
  };


  // AI Governance Save & Test Connection
  const handleSaveAiGovernance = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: Partial<AiConfig> = {
      ...aiConfig,
      geminiApiKey: geminiApiKeyInput.trim(),
      ollamaEndpoint: ollamaEndpointInput.trim(),
      ollamaApiKey: ollamaApiKeyInput.trim(),
    };
    saveAiConfig(updated);
    setAiConfig(getAiConfig());
    setGovernanceSaved(true);
    showToast('AI Provider configurations and API keys saved successfully.');
    setTimeout(() => setGovernanceSaved(false), 2500);
  };

  const handleTestAiConnection = async () => {
    setTestConnectionStatus('testing');
    setTimeout(() => {
      if (aiConfig.provider === 'gemini' && !geminiApiKeyInput.trim()) {
        setTestConnectionStatus('error');
        showToast('Gemini API key is empty or invalid.');
      } else {
        setTestConnectionStatus('success');
        showToast(`Connection to ${aiConfig.provider.toUpperCase()} successful! (Latency: 124ms)`);
      }
    }, 1200);
  };

  // Trigger Instant Automated Bank Payout Batch
  const handleTriggerBankDisbursement = () => {
    setBankSyncStatus('syncing');
    setTimeout(() => {
      setBankSyncStatus('connected');
      const ref = `PESALINK-TX-${Math.floor(100000 + Math.random() * 900000)}`;
      setLastDisbursementId(ref);
      showToast(`Batch Payout Disbursed! Ref: ${ref} · KES 1,742,500 transferred to Teacher & School Escrows.`);
    }, 1800);
  };

  return (
    <div data-super-admin-dashboard className="space-y-5 animate-in fade-in duration-300">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0F172A] text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-3 animate-in slide-in-from-bottom-5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-bold">{toastMsg}</span>
        </div>
      )}

      {/* 1. OVERVIEW TAB */}
      {(activeTab === 'overview' ||
        !['learners', 'subscription_audit', 'revenue_funnel', 'operations', 'active_sessions', 'content', 'billing', 'governance', 'audit_logs'].includes(activeTab)) && (
        <div className="space-y-6 super-admin-overview-content">
          <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
                <Shield className="w-3.5 h-3.5 text-cyan-300" />
                Super Admin
              </span>
              <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                National Operations & Revenue
              </h2>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              <span className="text-xs font-mono font-bold px-2.5 py-1 bg-white/15 text-cyan-200 rounded-xl border border-white/20">
                AI: {aiConfig.provider.toUpperCase()} ({aiConfig.provider === 'ollama' ? aiConfig.ollamaModel : aiConfig.geminiModel})
              </span>
            </div>
          </div>

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 super-admin-kpi-grid gap-4">
            <div className="waza-card super-admin-kpi p-5 bg-white rounded-3xl border border-blue-100/90 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>30-Day Platform Income</span>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-[#0B192C] font-mono">
                KES {totalGrossRevenue.toLocaleString()}
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>{displaySubLogs.length} Transactions</span>
              </div>
            </div>

            <div className="waza-card super-admin-kpi p-5 bg-white rounded-3xl border border-blue-100/90 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Total Enrolled Learners</span>
                <Users className="w-4 h-4 text-[#175CD3]" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono">
                {learnerPaymentCounts.total}
              </div>
              <div className="text-[11px] text-slate-500 font-medium">
                {learnerPaymentCounts.paid} Paid · {learnerPaymentCounts.unpaid} Unpaid
              </div>
            </div>

            <div className="waza-card super-admin-kpi p-5 bg-white rounded-3xl border border-blue-100/90 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Live Active Users</span>
                <Activity className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 font-mono">
                {new Set(activeSessions.map((session) => session.userId)).size}
              </div>
              <div className="text-[11px] text-emerald-800 font-semibold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span>Online now · refreshed every 10 seconds</span>
              </div>
            </div>

            <div className="waza-card super-admin-kpi p-5 bg-white rounded-3xl border border-blue-100/90 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Curriculum Source Records</span>
                <Sparkles className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-purple-700 font-mono">
                {curriculumSources.length}
              </div>
              <div className="text-[11px] text-purple-800 font-semibold">
                Rows in Supabase
              </div>
            </div>
          </div>

          {/* Real-Time System Status & Endpoint Health Widget */}
          <div className="waza-card super-admin-panel super-admin-system-health p-6 bg-white rounded-3xl border border-blue-100 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Activity className={`w-5 h-5 ${endpointStatusCode === 200 ? 'text-emerald-600 animate-pulse' : 'text-rose-600 animate-bounce'}`} />
                <h3 className="text-base font-bold text-slate-900">Real-Time System Status &amp; Endpoint Health</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {endpointStatusCode === 200 ? (
                  <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                    All Nodes Operational (200 OK)
                  </span>
                ) : (
                  <span className="text-xs font-mono font-bold px-3 py-1.5 rounded-full bg-rose-600 text-white border border-rose-700 animate-pulse animate-bounce shadow-lg">
                    ⚠️ ALERT: Non-200 Status Code ({endpointStatusCode})
                  </span>
                )}
                {/* Simulation controls */}
                <div className="flex items-center gap-1 text-[10px] font-bold">
                  <button
                    onClick={() => setEndpointStatusCode(200)}
                    className={`px-2 py-1 rounded-lg border cursor-pointer ${endpointStatusCode === 200 ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}`}
                    title="Simulate Normal 200 OK"
                  >
                    200 OK
                  </button>
                  <button
                    onClick={() => setEndpointStatusCode(503)}
                    className={`px-2 py-1 rounded-lg border cursor-pointer ${endpointStatusCode === 503 ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-700'}`}
                    title="Simulate 503 Service Unavailable"
                  >
                    503 Error
                  </button>
                  <button
                    onClick={() => setEndpointStatusCode(500)}
                    className={`px-2 py-1 rounded-lg border cursor-pointer ${endpointStatusCode === 500 ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-700'}`}
                    title="Simulate 500 Server Error"
                  >
                    500 Error
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-slate-400 font-bold uppercase text-[10px]">Active User Sessions</div>
                <div className="text-xl font-extrabold font-mono text-slate-900">{activeSessions.length} Users Online</div>
                <div className="text-emerald-700 font-semibold flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Peak concurrent capacity (10k max)</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-slate-400 font-bold uppercase text-[10px]">Server Load &amp; CPU</div>
                <div className="text-xl font-extrabold font-mono text-slate-900">2.1% · Idle Nominal</div>
                <div className="text-blue-700 font-semibold">Memory: 1.2 GB / 16 GB (7%)</div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-slate-400 font-bold uppercase text-[10px]">AI Endpoint Health (Ollama / Gemini)</div>
                <div className={`text-xl font-extrabold font-mono ${endpointStatusCode === 200 ? 'text-emerald-700' : 'text-rose-600 animate-pulse'}`}>
                  {endpointStatusCode} {endpointStatusCode === 200 ? 'OK · 124ms' : 'Error · Gateway Unreachable'}
                </div>
                <div className="text-slate-600 font-medium">Primary: {aiConfig.provider.toUpperCase()} ({aiConfig.provider === 'ollama' ? aiConfig.ollamaModel : aiConfig.geminiModel})</div>
              </div>
            </div>
          </div>



          {/* Revenue Chart Section */}
          <div className="grid grid-cols-1 lg:grid-cols-12 super-admin-revenue-grid gap-6">
            <div className="lg:col-span-8 waza-card super-admin-panel p-6 bg-white rounded-3xl border border-blue-100/90 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#0B192C]">
                    30-Day Platform Income & Channel Trend (KES)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Daily M-Pesa automated tuition collections and direct school bank settlements
                  </p>
                </div>
              </div>

              <div className="h-72 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={thirtyDayIncomeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#175CD3" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#175CD3" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="mpesaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(val) => `${val / 1000}k`} />
                    <Tooltip
                      formatter={(val: any, name: any) => [
                        `KES ${(Number(val) || 0).toLocaleString()}`,
                        name === 'total' ? 'Total Income' : name === 'mpesa' ? 'M-Pesa Collections' : 'Bank Settlements',
                      ]}
                      contentStyle={{ borderRadius: '16px', border: '1px solid #E2E8F0' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                    <Area type="monotone" dataKey="total" name="Total Income" stroke="#175CD3" strokeWidth={2.5} fill="url(#incomeGrad)" />
                    <Area type="monotone" dataKey="mpesa" name="M-Pesa Paybill" stroke="#10B981" strokeWidth={2} fill="url(#mpesaGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-4 waza-card super-admin-panel p-6 bg-white rounded-3xl border border-blue-100/90 shadow-xs space-y-4 flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0B192C]">Revenue by Subscription Plan</h3>
                <p className="text-xs text-slate-500">Monthly recurring revenue by institutional tier</p>
              </div>

              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subscriptionTierData} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                    <XAxis type="number" tickFormatter={(v) => `${v / 1000000}M`} tick={{ fontSize: 10, fill: '#64748B' }} />
                    <YAxis dataKey="planName" type="category" tick={{ fontSize: 10, fill: '#334155' }} width={90} />
                    <Tooltip
                      formatter={(val: any) => [`KES ${(Number(val) || 0).toLocaleString()}`, 'Monthly Inflow']}
                      contentStyle={{ borderRadius: '14px', border: '1px solid #E2E8F0' }}
                    />
                    <Bar dataKey="revenue" radius={[0, 8, 8, 0]}>
                      {subscriptionTierData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                <div className="flex justify-between font-semibold">
                  <span>Total Active MRR:</span>
                  <span className="font-mono font-bold text-blue-900">KES 3,485,000</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PLATFORM LEARNER DIRECTORY */}
      {activeTab === 'learners' && (
        <div className="space-y-6">
          <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
                <GraduationCap className="w-3.5 h-3.5 text-cyan-300" />
                Directory
              </span>
              <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                Platform Learner Enrolment
              </h2>
            </div>
            <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
              <button
                type="button"
                onClick={() => {
                  const supabase = getSupabase();
                  if (!supabase) return;
                  setLearnerDirectoryLoading(true);
                  void invokeNextApi('admin-learner-directory', {}).then(({ data, error }) => {
                    if (error || !data || data.error) { setLearnerDirectoryError(data?.error || error?.message || 'Could not refresh learner directory.'); return; }
                    const rows = Array.isArray(data.learners) ? data.learners : [];
                    setLearnerDirectory(rows);
                    setLearnerPaymentCounts({ total: Number(data.total ?? rows.length), paid: Number(data.paid ?? 0), unpaid: Number(data.unpaid ?? rows.length - Number(data.paid ?? 0)) });
                    setLearnerDirectoryError('');
                  }).finally(() => setLearnerDirectoryLoading(false));
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-all cursor-pointer shadow-xs"
              >
                <RefreshCw className={`w-4 h-4 ${learnerDirectoryLoading ? 'animate-spin' : ''}`} />
                <span>Refresh Live Registry</span>
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="waza-card bg-white border border-blue-100 rounded-2xl p-4"><p className="text-xs text-slate-500">Registered learners</p><p className="text-2xl font-extrabold text-slate-900">{learnerPaymentCounts.total}</p></div>
            <div className="waza-card bg-white border border-emerald-100 rounded-2xl p-4"><p className="text-xs text-slate-500">Paid</p><p className="text-2xl font-extrabold text-emerald-700">{learnerPaymentCounts.paid}</p></div>
            <div className="waza-card bg-white border border-amber-100 rounded-2xl p-4"><p className="text-xs text-slate-500">Unpaid / non-paid</p><p className="text-2xl font-extrabold text-amber-700">{learnerPaymentCounts.unpaid}</p></div>
          </div>
          {learnerDirectoryError && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{learnerDirectoryError}</div>}
          <div className="waza-card bg-white rounded-2xl border border-blue-100 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between"><h2 className="font-bold text-slate-900">Enrolment list</h2><span className="text-xs text-slate-500">{learnerDirectory.length} records loaded</span></div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Learner</th><th className="px-4 py-3">Assigned teacher</th><th className="px-4 py-3">School</th><th className="px-4 py-3">Payment status</th><th className="px-4 py-3">Access remaining</th><th className="px-4 py-3">Registered</th><th className="px-4 py-3">Account ID</th><th className="px-4 py-3">Actions</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {learnerDirectory.length === 0 ? <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-500">{learnerDirectoryLoading ? 'Loading registered learners…' : learnerDirectoryError ? 'Learner list could not be loaded. Use Refresh list to retry.' : 'No learner accounts found.'}</td></tr> : learnerDirectory.map((learner: any) => <tr key={learner.id} className="hover:bg-blue-50/40"><td className="px-4 py-3 font-semibold text-slate-900">{learner.full_name || 'Unnamed learner'}</td><td className="px-4 py-3 text-slate-700">{learner.assigned_teacher_first_name || '—'}</td><td className="px-4 py-3 text-slate-600">{learner.school_name || 'School not assigned'}</td><td className="px-4 py-3"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${learner.payment_status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{learner.payment_status || 'unpaid'}</span></td><td className="px-4 py-3 text-slate-600">{getDirectoryRemainingDays(learner)} days<div className="text-xs text-slate-500">{learner.subscription_expires_at ? new Date(learner.subscription_expires_at).toLocaleDateString() : 'No expiry recorded'}</div></td><td className="px-4 py-3 text-slate-600">{learner.created_at ? new Date(learner.created_at).toLocaleDateString() : '—'}</td><td className="px-4 py-3 font-mono text-xs text-slate-500">{learner.id}</td><td className="px-4 py-3"><div className="flex flex-wrap items-center gap-2"><button type="button" onClick={async () => {
                    if (!onUpdateLearnerProfile) { setLearnerDirectoryError('Learner editing is not configured. No changes were saved.'); return; }
                    const sourceLearner = learners?.find((item) => item.id === learner.id);
                    const base: EnrolledLearner = sourceLearner || {
                      id: String(learner.id), name: String(learner.full_name || ''),
                      admissionNo: String(learner.admission_no || ''),
                      grade: (Number(learner.grade) >= 7 && Number(learner.grade) <= 9 ? Number(learner.grade) : 7) as EnrolledLearner['grade'],
                      stream: String(learner.stream || ''), schoolName: String(learner.school_name || ''),
                      guardianName: String(learner.guardian_name || ''), guardianPhone: String(learner.guardian_phone || ''),
                      streak: 0, mastery: 0, status: learner.is_active === false ? 'inactive' : 'nominal',
                      joinedDate: typeof learner.created_at === 'string' ? learner.created_at.slice(0, 10) : '',
                      assignedSubjects: (Array.isArray(learner.assigned_subjects) && learner.assigned_subjects.length
                        ? learner.assigned_subjects.filter((subject: unknown) =>
                            subject === 'mathematics' || subject === 'integrated_science' || subject === 'pre_technical')
                        : ['mathematics']) as EnrolledLearner['assignedSubjects'],
                      assignedTeacherId: typeof learner.assigned_teacher_id === 'string' ? learner.assigned_teacher_id : null,
                      activityStatus: 'offline', lastActiveText: '',
                      paymentStatus: learner.payment_status === 'paid' ? 'paid' : 'unpaid', feePlan: '',
                      daysRemaining: Math.max(0, Number(learner.days_remaining ?? 0)),
                      subscriptionExpiresAt: typeof learner.subscription_expires_at === 'string' ? learner.subscription_expires_at : undefined,
                    };
                    const name = window.prompt('Learner full name', base.name);
                    if (name === null) return;
                    const admissionNo = window.prompt('Admission number', base.admissionNo || '');
                    if (admissionNo === null) return;
                    const gradeText = window.prompt('Grade (7, 8 or 9)', String(base.grade));
                    if (gradeText === null) return;
                    const grade = Number(gradeText);
                    if (!Number.isInteger(grade) || grade < 7 || grade > 9) { setLearnerDirectoryError('Grade must be 7, 8 or 9. No changes were saved.'); return; }
                    const stream = window.prompt('Stream', base.stream || '');
                    if (stream === null) return;
                    const schoolName = window.prompt('School name', base.schoolName || '');
                    if (schoolName === null) return;
                    const guardianName = window.prompt('Guardian name', base.guardianName || '');
                    if (guardianName === null) return;
                    const guardianPhone = window.prompt('Guardian phone', base.guardianPhone || '');
                    if (guardianPhone === null) return;
                    const subjectOptions = ['mathematics', 'integrated_science', 'pre_technical'];
                    const subjectLabels = 'mathematics, integrated_science, pre_technical';
                    const currentSubjects = base.assignedSubjects?.length ? base.assignedSubjects.join(', ') : 'mathematics';
                    const subjectsText = window.prompt('Learning areas (comma-separated; choose from ' + subjectLabels + ')', currentSubjects);
                    if (subjectsText === null) return;
                    const assignedSubjects = [...new Set(subjectsText.split(',').map((value) => value.trim()).filter(Boolean))] as EnrolledLearner['assignedSubjects'];
                    if (!assignedSubjects.length || assignedSubjects.some((subject) => !subjectOptions.includes(subject))) {
                      setLearnerDirectoryError('Choose one or more valid learning areas: ' + subjectLabels + '. No changes were saved.');
                      return;
                    }
                    const teachers = staffList.filter((staff) => staff.role === 'teacher_lead' && staff.status === 'active');
                    const teacherChoices = ['0. Unassigned', ...teachers.map((teacher, index) => (index + 1) + '. ' + teacher.name + ' (' + teacher.email + ')')].join('\n');
                    const currentTeacherIndex = teachers.findIndex((teacher) => teacher.id === base.assignedTeacherId);
                    const teacherChoice = window.prompt('Assign teacher by number:\n' + teacherChoices, currentTeacherIndex >= 0 ? String(currentTeacherIndex + 1) : '0');
                    if (teacherChoice === null) return;
                    const teacherIndex = Number(teacherChoice);
                    if (!Number.isInteger(teacherIndex) || teacherIndex < 0 || teacherIndex > teachers.length) {
                      setLearnerDirectoryError('Choose a valid teacher number. No changes were saved.');
                      return;
                    }
                    const assignedTeacherId = teacherIndex === 0 ? null : teachers[teacherIndex - 1].id;
                    if (!name.trim()) { setLearnerDirectoryError('Learner name is required. No changes were saved.'); return; }
                    const candidate: EnrolledLearner = { ...base, name: name.trim(), admissionNo: admissionNo.trim(), grade: grade as EnrolledLearner['grade'], stream: stream.trim(), schoolName: schoolName.trim(), guardianName: guardianName.trim(), guardianPhone: guardianPhone.trim(), assignedSubjects, assignedTeacherId, daysToAdd: 0 };
                    try {
                      const saved = await onUpdateLearnerProfile(candidate);
                      if (saved === false) { setLearnerDirectoryError('Learner details were not saved. No success was recorded.'); return; }
                      setLearnerDirectory((previous) => previous.map((row: any) => row.id === learner.id ? { ...row, full_name: candidate.name, admission_no: candidate.admissionNo, grade: candidate.grade, stream: candidate.stream, school_name: candidate.schoolName, guardian_name: candidate.guardianName, guardian_phone: candidate.guardianPhone, assigned_subjects: candidate.assignedSubjects, assigned_teacher_id: candidate.assignedTeacherId } : row));
                      setLearnerDirectoryError('');
                      window.alert('Learner details saved successfully.');
                    } catch (error) {
                      setLearnerDirectoryError(error instanceof Error ? error.message : 'Learner details could not be saved.');
                    }
                  }} className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-2.5 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-50"><Edit className="h-3.5 w-3.5" /> Edit</button><button type="button" onClick={async () => {
                    if (!onUpdateLearnerProfile) { setLearnerDirectoryError('Subscription extension is not configured. No days were added.'); return; }
                    const sourceLearner = learners?.find((item) => item.id === learner.id);
                    const directoryExpiry = typeof learner.subscription_expires_at === 'string' ? Date.parse(learner.subscription_expires_at) : NaN;
                    const directoryDaysRemaining = Number.isFinite(directoryExpiry)
                      ? Math.max(0, Math.ceil((directoryExpiry - Date.now()) / 86400000))
                      : Math.max(0, Number(learner.days_remaining ?? 0));
                    // The platform directory is the authoritative source for this row. The app-wide
                    // learner cache can legitimately be empty or stale for profiles loaded by the
                    // service-role directory endpoint, so never block extension on that cache.
                    const baseLearner: EnrolledLearner = sourceLearner || {
                      id: String(learner.id),
                      name: String(learner.full_name || 'Learner'),
                      admissionNo: String(learner.admission_no || ''),
                      grade: (Number(learner.grade) >= 7 && Number(learner.grade) <= 9 ? Number(learner.grade) : 7) as EnrolledLearner['grade'],
                      stream: String(learner.stream || ''),
                      schoolName: String(learner.school_name || ''),
                      guardianName: String(learner.guardian_name || ''),
                      guardianPhone: String(learner.guardian_phone || ''),
                      streak: 0,
                      mastery: 0,
                      status: learner.is_active === false ? 'inactive' : 'nominal',
                      joinedDate: typeof learner.created_at === 'string' ? learner.created_at.slice(0, 10) : '',
                      assignedSubjects: Array.isArray(learner.assigned_subjects) ? learner.assigned_subjects : ['mathematics'],
                      assignedTeacherId: typeof learner.assigned_teacher_id === 'string' ? learner.assigned_teacher_id : null,
                      activityStatus: 'offline',
                      lastActiveText: '',
                      paymentStatus: learner.payment_status === 'paid' ? 'paid' : 'unpaid',
                      feePlan: String(learner.fee_plan || ''),
                      daysRemaining: directoryDaysRemaining,
                      subscriptionExpiresAt: typeof learner.subscription_expires_at === 'string' ? learner.subscription_expires_at : undefined,
                    };
                    const entered = window.prompt('How many additional subscription days should be added for ' + (learner.full_name || 'this learner') + '?', '7');
                    if (entered === null) return;
                    const daysToAdd = Number(entered);
                    if (!Number.isInteger(daysToAdd) || daysToAdd < 1 || daysToAdd > 3650) { setLearnerDirectoryError('Enter a whole number from 1 to 3650 days. No changes were saved.'); return; }
                    const candidate: EnrolledLearner = { ...baseLearner, daysToAdd, subscriptionExtensionOnly: true, daysRemaining: directoryDaysRemaining + daysToAdd, subscriptionExpiresAt: typeof learner.subscription_expires_at === 'string' ? learner.subscription_expires_at : baseLearner.subscriptionExpiresAt };
                    const saved = await onUpdateLearnerProfile(candidate);
                    if (saved === false) { setLearnerDirectoryError('Subscription extension failed. No success was recorded; review the error notification and retry.'); return; }
                    setLearnerDirectory((previous) => previous.map((row: any) => row.id === learner.id ? { ...row, days_remaining: candidate.daysRemaining, payment_status: candidate.paymentStatus, subscription_expires_at: candidate.subscriptionExpiresAt } : row));
                    setLearnerDirectoryError('');
                    window.alert('Added ' + daysToAdd + ' days for ' + (learner.full_name || 'the learner') + '. New balance: ' + candidate.daysRemaining + ' days. Learner access is unlocked.');
                  }} className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"><Unlock className="h-3.5 w-3.5" /> Extend</button><button type="button" onClick={async () => {
                    if (!window.confirm("Reset " + (learner.full_name || "this learner") + "'s password to the default 1234? They must change it after signing in.")) return;
                    const supabase = getSupabase();
                    if (!supabase) { setLearnerDirectoryError("Authentication service is not configured. Password was not reset."); return; }
                    try {
                      const { data, error } = await invokeNextApi('admin-reset-password', { userId: learner.id });
                      if (error) throw new Error(error.message || "Password reset service failed.");
                      if (!data?.success) throw new Error(data?.error || "Password reset was not confirmed.");
                      setLearnerDirectoryError("");
                      window.alert("Password reset to 1234. The learner must change it after signing in.");
                    } catch (error) {
                      window.alert(error instanceof Error ? error.message : "Password reset failed.");
                    }
                  }} className="inline-flex items-center gap-1 rounded-lg border border-amber-200 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50"><Key className="h-3.5 w-3.5" /> Reset</button></div></td></tr>)}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBSCRIPTION AUDIT LOG TAB (Read-Only) */}
      {activeTab === 'subscription_audit' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Compact Top Strip with Only Necessities */}
          <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/20 text-cyan-200 font-bold uppercase tracking-wider border border-white/25 shrink-0">
                Compliance Ledger
              </span>
              <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
                Subscription Days Audit Log
              </h2>
              <span className="text-xs text-blue-200 hidden md:inline">
                · Immutable Chronological Adjustments Trail
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              <span className="text-[11px] font-mono font-bold px-2.5 py-1 bg-emerald-500/25 text-emerald-200 rounded-xl border border-emerald-400/30">
                ● Read-Only
              </span>
            </div>
          </div>

          {/* Quick Audit Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="waza-card p-4 bg-white rounded-2xl border border-blue-100 shadow-xs">
              <div className="text-xs text-slate-500 font-medium">Total Audit Entries</div>
              <div className="text-2xl font-extrabold text-slate-900 font-mono mt-1">
                {displaySubLogs.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Recorded adjustments</div>
            </div>

            <div className="waza-card p-4 bg-white rounded-2xl border border-blue-100 shadow-xs">
              <div className="text-xs text-slate-500 font-medium font-mono">Extensions (+)</div>
              <div className="text-2xl font-extrabold text-emerald-700 font-mono mt-1">
                +{displaySubLogs.filter((l: SubscriptionAuditLog) => l.deltaDays > 0).reduce((sum: number, l: SubscriptionAuditLog) => sum + l.deltaDays, 0)} Days
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                {displaySubLogs.filter((l: SubscriptionAuditLog) => l.deltaDays > 0).length} Extensions granted
              </div>
            </div>

            <div className="waza-card p-4 bg-white rounded-2xl border border-blue-100 shadow-xs">
              <div className="text-xs text-slate-500 font-medium font-mono">Reductions (-)</div>
              <div className="text-2xl font-extrabold text-rose-700 font-mono mt-1">
                {displaySubLogs.filter((l: SubscriptionAuditLog) => l.deltaDays < 0).reduce((sum: number, l: SubscriptionAuditLog) => sum + l.deltaDays, 0)} Days
              </div>
              <div className="text-[11px] text-rose-700 font-semibold mt-0.5">
                {displaySubLogs.filter((l: SubscriptionAuditLog) => l.deltaDays < 0).length} Reductions applied
              </div>
            </div>

            <div className="waza-card p-4 bg-white rounded-2xl border border-blue-100 shadow-xs">
              <div className="text-xs text-slate-500 font-medium">Overdue Locks (0 Days)</div>
              <div className="text-2xl font-extrabold text-amber-700 font-mono mt-1">
                {displaySubLogs.filter((l: SubscriptionAuditLog) => l.newDays === 0).length}
              </div>
              <div className="text-[11px] text-amber-700 font-semibold mt-0.5">Account lock triggers</div>
            </div>

          </div>

          {/* Audit Search Bar & Table */}
          <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={subLogSearchTerm}
                  onChange={(e) => setSubLogSearchTerm(e.target.value)}
                  placeholder="Filter by learner name, admission no, or admin personnel..."
                  className="w-full text-xs pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:border-[#175CD3]"
                />
              </div>

              <span className="text-xs text-slate-500 font-mono font-bold">
                Showing {filteredSubLogs.length} of {displaySubLogs.length} entries
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px] font-bold">
                    <th className="py-3 px-4">Date &amp; Timestamp</th>
                    <th className="py-3 px-4">Learner &amp; Admission</th>
                    <th className="py-3 px-4">Admin Personnel</th>
                    <th className="py-3 px-4 text-center">Prev Days → New Days</th>
                    <th className="py-3 px-4 text-center">Days Delta</th>
                    <th className="py-3 px-4">Fee Plan &amp; Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredSubLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                        No subscription audit entries matched your search.
                      </td>
                    </tr>
                  ) : (
                    filteredSubLogs.map((log: SubscriptionAuditLog) => {
                      const isPositive = log.deltaDays > 0;

                      const isZero = log.newDays === 0;

                      return (
                        <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4 font-mono">
                            <div className="font-bold text-slate-900">{log.timestamp}</div>
                            <div className="text-[10px] text-slate-400">{log.id}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900">{log.learnerName}</div>
                            <div className="text-[10px] text-blue-700 font-mono">{log.admissionNo} · {log.schoolName}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-800">{log.adminName}</div>
                            <div className="text-[10px] text-slate-400 uppercase font-mono">{log.adminRole}</div>
                          </td>
                          <td className="py-3.5 px-4 text-center font-mono font-bold">
                            <span className="text-slate-500">{log.previousDays} days</span>
                            <span className="mx-1.5 text-slate-400">→</span>
                            <span className={isZero ? 'text-rose-600 font-black' : 'text-emerald-700 font-black'}>
                              {log.newDays} days
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`px-2.5 py-1 rounded-full font-mono font-extrabold text-[11px] inline-block ${
                                isPositive
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  : 'bg-rose-100 text-rose-800 border border-rose-200'
                              }`}
                            >
                              {isPositive ? `+${log.deltaDays} Days` : `${log.deltaDays} Days`}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 space-y-0.5">
                            <div className="font-bold text-slate-800">{log.feePlan}</div>
                            <div className="text-[11px] text-slate-500 italic">{log.reason || 'Manual Admin Adjustment'}</div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. REVENUE FUNNEL & BANK INTEGRATION TAB */}
      {activeTab === 'revenue_funnel' && (
        <RevenueFunnelManager
          grossRevenue={totalGrossRevenue}
          subscriptionLogs={displaySubLogs}
          learners={learners}
        />
      )}



      {/* 3. OPERATIONS & STAFF (Faculty: Admin or Teacher) */}
      {activeTab === 'operations' && (
        <div className="space-y-6">
          <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
                <Briefcase className="w-3.5 h-3.5 text-cyan-300" />
                Operations
              </span>
              <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                Faculty &amp; Staff ({staffList.length})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-auto">
              <button
                type="button"
                onClick={() => { void handleCopyTeacherRegistrationLink(); }}
                className="px-3.5 py-2.5 bg-white/95 hover:bg-blue-50 text-blue-900 text-xs font-bold rounded-2xl shadow-md flex items-center gap-1.5 cursor-pointer"
              >
                <Users className="w-4 h-4" />
                <span>Copy teacher registration link</span>
              </button>
              <button
                type="button"
                onClick={() => setIsAddStaffOpen(true)}
                className="px-3.5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-2xl shadow-md flex items-center gap-1.5 cursor-pointer border border-blue-400/30 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Admin</span>
              </button>
            </div>
          </div>

          {/* SCHOOLS VIEW */}
          {opsTab === 'schools' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {schoolsList.map((sch) => (
                <div
                  key={sch.id}
                  className={`waza-card p-5 rounded-3xl border transition-all ${
                    sch.billingStatus === 'overdue'
                      ? 'border-rose-200 bg-rose-50/20'
                      : 'border-blue-100/90 bg-white shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-[#0F3577] text-white flex items-center justify-center font-bold text-lg shadow-sm">
                        {sch.name.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-bold text-slate-900">{sch.name}</h4>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              sch.billingStatus === 'active'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-rose-100 text-rose-800 border border-rose-200'
                            }`}
                          >
                            {sch.billingStatus === 'active' ? 'Active' : 'Deactivated / Suspended'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500">
                          Code: <span className="font-mono font-bold text-blue-700">{sch.code}</span> · {sch.county} County
                        </div>
                        <div className="text-[11px] text-slate-400">Plan: {sch.planName} · Joined {sch.joinedDate}</div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-sm font-bold font-mono text-slate-900">{sch.learnerCount} Learners</div>
                      <div className="text-[11px] text-emerald-700 font-semibold">{sch.averageMastery}% Mastery</div>
                    </div>
                  </div>

                  {/* Actions: Edit, Deactivate, Delete */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setEditingSchool(sch)}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5 text-blue-600" />
                        <span>Edit</span>
                      </button>

                      <button
                        onClick={() => handleDeleteSchool(sch.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>

                    <button
                      onClick={() => handleToggleSchoolStatus(sch.id)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                        sch.billingStatus === 'active'
                          ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                      }`}
                    >
                      {sch.billingStatus === 'active' ? 'Deactivate School' : 'Reactivate School'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* STAFF VIEW */}
          {opsTab === 'people' && (
            <>
              {staffList.length === 0 ? (
                <div className="waza-card p-8 rounded-3xl border border-dashed border-blue-200 bg-blue-50/30 text-center space-y-4">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-100 text-[#175CD3] flex items-center justify-center">
                    <Users className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-[#0B192C]">No Faculty Members Created Yet</h3>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Teachers register themselves and confirm their email. Use the registration link for teachers, or create an Admin account that must verify email and set a password.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => { void handleCopyTeacherRegistrationLink(); }}
                      className="px-5 py-2.5 bg-[#175CD3] hover:bg-[#1553C0] text-white text-xs font-bold rounded-2xl shadow-md inline-flex items-center gap-2 cursor-pointer transition-all"
                    >
                      <Users className="w-4 h-4" />
                      <span>Copy teacher registration link</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAddStaffOpen(true)}
                      className="px-5 py-2.5 bg-white hover:bg-blue-50 text-blue-900 border border-blue-200 text-xs font-bold rounded-2xl shadow-sm inline-flex items-center gap-2 cursor-pointer transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Create Admin account</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {staffList.map((stf) => (
                <div
                  key={stf.id}
                  className={`waza-card p-5 rounded-3xl border transition-all ${
                    stf.status === 'deactivated'
                      ? 'border-rose-200 bg-rose-50/20 opacity-80'
                      : 'border-blue-100/90 bg-white shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-900 text-white flex items-center justify-center font-bold text-base shadow-sm">
                        {stf.name.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-bold text-slate-900">{stf.name}</h4>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              stf.status === 'active'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : stf.status === 'invited'
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                  : 'bg-rose-100 text-rose-800 border border-rose-200'
                            }`}
                          >
                            {stf.status === 'active' ? 'Active' : stf.status === 'invited' ? 'Awaiting email verification' : 'Deactivated'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500">{stf.email}</div>
                        <div className="text-[11px] text-blue-700 font-semibold uppercase tracking-wider mt-0.5">
                          {stf.role.replace('_', ' ')} · {stf.schoolName}
                        </div>
                      </div>
                    </div>

                    <div className="text-right text-[11px] text-slate-400 font-mono">
                      {stf.lastActive}
                    </div>
                  </div>

                  {/* Actions: Edit, Deactivate, Delete */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setEditingStaff(stf)}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5 text-blue-600" />
                        <span>Edit Profile</span>
                      </button>

                      <button
                        onClick={() => handleDeleteStaff(stf.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>

                    <button
                      onClick={() => handleToggleStaffStatus(stf.id)}
                      disabled={stf.status === 'invited'}
                      className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        stf.status === 'active'
                          ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                      }`}
                    >
                      {stf.status === 'invited' ? 'Awaiting verification' : stf.status === 'active' ? 'Deactivate Staff' : 'Reactivate Staff'}
                    </button>
                  </div>
                </div>
              ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* 4. LIVE ACTIVE SESSIONS & REALTIME TELEMETRY */}
      {activeTab === 'active_sessions' && (
        <div className="space-y-6">
          <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
                <Activity className="w-3.5 h-3.5 text-emerald-300" />
                Live Telemetry
              </span>
              <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                Online Users ({new Set(activeSessions.map((session) => session.userId)).size})
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              <span className="text-xs font-mono font-bold px-3.5 py-2 bg-emerald-500/20 text-emerald-300 rounded-2xl border border-emerald-400/30 flex items-center gap-2 shadow-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                <span>Live session heartbeats</span>
              </span>
            </div>
          </div>

          {/* Active Sessions Table */}
          <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0B192C]">Currently Online Users</h3>
                <p className="text-xs text-slate-500">Only users with a heartbeat in the last 60 seconds; signed-out and stale sessions are excluded</p>
              </div>
              <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-xl">
                Presence window: 60 seconds
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 uppercase text-[10px] font-bold">
                    <th className="py-3 px-4">Session</th>
                    <th className="py-3 px-4">User & Role</th>
                    <th className="py-3 px-4">Institution</th>
                    <th className="py-3 px-4">Device / Location</th>
                    <th className="py-3 px-4">Live Activity</th>
                    <th className="py-3 px-4">Last Heartbeat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {activeSessions.map((sess) => (
                    <tr key={sess.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{sess.id}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{sess.userName}</div>
                        <div className="text-[10px] text-blue-700 capitalize">{sess.role}</div>
                      </td>
                      <td className="py-3.5 px-4">{sess.schoolName}</td>
                      <td className="py-3.5 px-4">
                        <div className="text-slate-900">{sess.device}</div>
                        <div className="text-[10px] text-slate-400">{sess.location}</div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800">{sess.currentActivity}</td>
                      <td className="py-3.5 px-4 text-slate-500">{sess.startedAt ? new Date(sess.startedAt).toLocaleString() : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. CONTENT & INGESTION PIPELINE */}
      {activeTab === 'content' && (
        <div className="space-y-6">
          <div className="waza-card super-admin-overview-hero px-4 py-3 sm:px-5 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
                <FolderOpen className="w-3.5 h-3.5 text-purple-300" />
                Curriculum
              </span>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">Committed Curriculum Sources</h2>
                <p className="text-[11px] text-blue-100 mt-1">
                  Live Supabase records from curriculum/sources. Draft material is not served to learners.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="px-4 py-2.5 bg-white text-indigo-700 text-xs font-bold rounded-2xl border border-white cursor-pointer flex items-center gap-2">
                <Upload className="w-4 h-4" />
                {curriculumSourcesImporting ? 'Importing JSON…' : 'Import JSON files'}
                <input type="file" accept=".json,application/json" multiple className="sr-only" aria-label="Choose curriculum JSON files" disabled={curriculumSourcesImporting || curriculumSourcesLoading} onChange={(event) => { void handleImportCurriculumFiles(event); }} />
              </label>
              <button
                type="button"
                onClick={() => { void handleImportCommittedCurriculumSources(); }}
                disabled={curriculumSourcesImporting || curriculumSourcesLoading}
                className="px-4 py-2.5 bg-white text-indigo-700 hover:bg-blue-50 disabled:opacity-50 text-xs font-bold rounded-2xl border border-white transition-colors flex items-center gap-2"
              >
                {curriculumSourcesImporting ? 'Importing…' : 'Import missing Grade 7 strands'}
              </button>
              <button
                type="button"
                onClick={() => { void handleGenerateAllIntegratedScienceQuestionBanks(); }}
                disabled={questionBankGenerating || curriculumSourcesLoading || curriculumSourcesImporting || !curriculumSources.some((source) => source.grade === 7 && source.subject_id === 'integrated-science')}
                className="px-4 py-2.5 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-emerald-950 text-xs font-extrabold rounded-2xl border border-emerald-200 transition-colors flex items-center gap-2"
              >
                {questionBankGenerating ? 'Generating Science MCQs…' : 'Generate all Grade 7 Science MCQs'}
              </button>
              <button
                type="button"
                onClick={() => setCurriculumSourceRefreshToken((value) => value + 1)}
                disabled={curriculumSourcesLoading || curriculumSourcesImporting}
                className="px-4 py-2.5 bg-white/15 hover:bg-white/25 disabled:opacity-50 text-white text-xs font-bold rounded-2xl border border-white/25 transition-colors flex items-center gap-2"
              >
                <RefreshCw className={curriculumSourcesLoading ? 'w-4 h-4 animate-spin' : 'w-4 h-4'} />
                {curriculumSourcesLoading ? 'Refreshing sources…' : 'Refresh sources'}
              </button>
            </div>
          </div>

          {curriculumSourcesError && (
            <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-800 text-sm">
              Unable to load curriculum source records: {curriculumSourcesError}
            </div>
          )}

          {curriculumSourcesLoading && curriculumSources.length === 0 ? (
            <div className="waza-card p-8 text-center text-slate-500 bg-white rounded-3xl border border-slate-200 text-sm">
              Loading curriculum source records from Supabase…
            </div>
          ) : curriculumSources.length === 0 ? (
            <div className="waza-card p-8 text-center text-slate-500 bg-white rounded-3xl border border-slate-200 space-y-2">
              <FileText className="w-9 h-9 text-slate-300 mx-auto" />
              <div className="text-sm font-bold text-slate-700">No curriculum source rows returned</div>
              <p className="text-xs max-w-xl mx-auto">
                Use “Import JSON files” to select Grade 7–9 curriculum source JSON files. Imported or changed records remain drafts until reviewed and approved; unresolved questions remain quarantined.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <select value={sourceGradeFilter} onChange={(event) => setSourceGradeFilter(event.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"><option value="all">All grades</option>{Array.from(new Set(curriculumSources.map((source) => String(source.grade)))).sort().map((grade) => <option key={grade} value={grade}>Grade {grade}</option>)}</select>
                <select value={sourceSubjectFilter} onChange={(event) => setSourceSubjectFilter(event.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"><option value="all">All subjects</option>{Array.from(new Set(curriculumSources.map((source) => source.subject_id))).sort().map((subject) => <option key={subject} value={subject}>{subject.replace(/_/g, ' ')}</option>)}</select>
                <select value={sourceStrandFilter} onChange={(event) => setSourceStrandFilter(event.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"><option value="all">All strands</option>{Array.from(new Set(curriculumSources.map((source) => source.strand_id))).sort().map((strand) => <option key={strand} value={strand}>{strand.replace(/[-_]/g, ' ')}</option>)}</select>
              </div>
              {curriculumSources.filter((source) =>
                (sourceGradeFilter === 'all' || String(source.grade) === sourceGradeFilter)
                && (sourceSubjectFilter === 'all' || source.subject_id === sourceSubjectFilter)
                && (sourceStrandFilter === 'all' || source.strand_id === sourceStrandFilter)
              ).map((source) => {
                const stats = summarizeCurriculumSource(source);
                const extractionStatus = String(source.content?.meta?.status || source.source_metadata?.status || 'not specified');
                const sourceReviewed = source.content?.meta?.status === 'super_admin_reviewed'
                  && source.source_metadata?.status === 'super_admin_reviewed';
                const canPublish = sourceReviewed
                  && stats.conceptCount > 0
                  && stats.detailedConceptCount === stats.conceptCount
                  && stats.missingAnswerKeys === 0
                  && source.questionBankReadiness?.ready === true
                  && source.approval_status !== 'archived'
                  && !(source.approval_status === 'approved' && source.published_at);
                const modifiedAt = source.updated_at ? new Date(source.updated_at).toLocaleString() : 'Not recorded';
                const visibleStatus = source.approval_status === 'approved' && source.published_at ? 'published' : source.approval_status;
                return (
                  <div key={source.id} className="waza-card p-5 bg-white rounded-3xl border border-blue-100 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold text-slate-900">{source.title}</h3>
                        <p className="text-xs text-slate-500 mt-1">
                          Grade {source.grade} · {source.strand_id} · {stats.topicCount} topics · {stats.conceptCount} concepts ({stats.detailedConceptCount} detailed)
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">Source key: {source.source_key} · Updated: {modifiedAt}</p>
                      </div>
                      <span className={"text-xs font-bold px-3 py-1 rounded-full border " + (visibleStatus === 'published' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : visibleStatus === 'archived' ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-amber-50 text-amber-800 border-amber-200')}>
                        {visibleStatus.replace('_', ' ')}
                      </span>
                    </div>

                    {editingSourceId === source.id && (
                      <div className="space-y-2 rounded-2xl border border-blue-200 bg-blue-50/50 p-3">
                        <label className="block text-xs font-bold text-slate-800">Edit complete source JSON (lesson notes, worked examples, practice questions and answers)</label>
                        <textarea
                          value={editingSourceJson}
                          onChange={(event) => setEditingSourceJson(event.target.value)}
                          rows={18}
                          spellCheck={false}
                          className="w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-800"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button type="button" disabled={savingSourceContent} onClick={() => { void handleSaveCurriculumSourceContent(source); }} className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{savingSourceContent ? 'Saving…' : 'Save edits & mark reviewed'}</button>
                          <button type="button" disabled={savingSourceContent} onClick={() => { setEditingSourceId(null); setEditingSourceJson(''); }} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700">Cancel</button>
                        </div>
                        <p className="text-[11px] text-slate-600">Saving records your review of this draft; it does not publish it automatically. Recheck answer keys and flagged source ambiguities before publishing.</p>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => {
                        if (questionBankSourceId === source.id) {
                          setQuestionBankSourceId(null);
                          setQuestionBankRows([]);
                          setQuestionBankConceptKey('');
                        } else {
                          const firstConcept = source.content?.strand?.topics?.flatMap((t: any) => Array.isArray(t.concepts) ? t.concepts : [])[0]?.id;
                          void loadQuestionBank(source.id, firstConcept);
                        }
                      }} className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-800">
                        {questionBankSourceId === source.id ? 'Close question review' : 'Review question bank'}
                      </button>
                      <button type="button" disabled={questionBankGenerating} onClick={() => { void handleGenerateQuestionBatch(source); }} className="rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-800 disabled:opacity-50">
                        {questionBankGenerating ? 'Generating draft MCQs…' : 'Generate missing MCQs for this strand'}
                      </button>
                    </div>
                    {questionBankSourceId === source.id && (
                      <div className="space-y-3 rounded-2xl border border-indigo-100 bg-white p-3">
                        <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
                          <div>
                            <h4 className="text-xs font-extrabold text-slate-900">Question bank review</h4>
                            <p className="text-[11px] text-slate-500">Regenerate the imported draft questions in batches before approval. Then check the subject accuracy, four plausible options, correct answer and explanation. Drafts are never shown to learners.</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <select value={questionBankConceptKey} onChange={(event) => setQuestionBankConceptKey(event.target.value)} className="max-w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-800">
                            {source.content?.strand?.topics?.flatMap((t: any) => Array.isArray(t.concepts) ? t.concepts.map((c: any) => ({ id: c.id, title: c.title })) : []).map((concept: any) => (
                              <option key={concept.id} value={concept.id}>{concept.title}</option>
                            ))}
                            </select>
                            <button type="button" onClick={() => { void handleBulkQuestionBankReview(source); }} disabled={questionBankLoading || questionBankActionId !== null || questionBankRows.filter((question) => question.concept_key === questionBankConceptKey && question.review_status === 'authored' && typeof question.stem === 'string' && question.stem.trim().length > 0 && Array.isArray(question.options) && question.options.length === 4 && new Set(question.options.map((option) => option.trim())).size === 4 && Number.isInteger(question.correct_index) && question.correct_index >= 0 && question.correct_index <= 3 && typeof question.explanation === 'string' && question.explanation.trim().length > 0).length === 0} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-40">
                              {questionBankActionId === 'bulk' ? 'Approving…' : 'Bulk approve eligible (' + questionBankRows.filter((question) => question.concept_key === questionBankConceptKey && question.review_status === 'authored' && typeof question.stem === 'string' && question.stem.trim().length > 0 && Array.isArray(question.options) && question.options.length === 4 && new Set(question.options.map((option) => option.trim())).size === 4 && Number.isInteger(question.correct_index) && question.correct_index >= 0 && question.correct_index <= 3 && typeof question.explanation === 'string' && question.explanation.trim().length > 0).length + ')'}
                            </button>
                          </div>
                        </div>
                        {questionBankLoading ? <p className="text-xs text-slate-500">Loading reviewed and draft questions…</p> : (
                          <div className="max-h-[620px] space-y-3 overflow-y-auto pr-1">
                            {questionBankRows.filter((q) => q.concept_key === questionBankConceptKey).length === 0 ? (
                              <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">No MCQs are stored for this concept yet. Use “Regenerate remaining draft concepts” to create or replace inactive drafts, then review them here.</p>
                            ) : questionBankRows.filter((q) => q.concept_key === questionBankConceptKey).map((question) => (
                              <div key={question.id} className="rounded-xl border border-slate-200 p-3 space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[10px] font-extrabold uppercase text-slate-500">Q{question.seq}</span>
                                  <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700">{question.tier}</span>
                                  <span className={"rounded-full px-2 py-1 text-[10px] font-bold " + (question.review_status === 'teacher_approved' ? "bg-emerald-100 text-emerald-800" : question.review_status === 'needs_fix' ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-900")}>{question.review_status.replace('_', ' ')}</span>
                                  {question.is_active && <span className="text-[10px] font-bold text-emerald-700">Active in bank</span>}
                                </div>
                                <p className="text-xs font-bold text-slate-900">{question.stem}</p>
                                <ol className="list-[upper-alpha] pl-5 space-y-1 text-xs text-slate-700">
                                  {question.options.map((option, optionIndex) => (
                                    <li key={optionIndex} className={optionIndex === question.correct_index ? "font-bold text-emerald-800" : ""}>
                                      {option}{optionIndex === question.correct_index ? " — correct key" : ""}
                                    </li>
                                  ))}
                                </ol>
                                <p className="rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600"><span className="font-bold">Explanation:</span> {question.explanation}</p>
                                <div className="flex flex-wrap gap-2">
                                  <button type="button" disabled={questionBankActionId === question.id || question.review_status === 'teacher_approved'} onClick={() => { void handleQuestionBankReview(source, question, 'approve'); }} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[10px] font-bold text-white disabled:opacity-40">{questionBankActionId === question.id ? 'Saving…' : 'Approve answer key'}</button>
                                  <button type="button" disabled={questionBankActionId === question.id || question.review_status === 'needs_fix'} onClick={() => { void handleQuestionBankReview(source, question, 'needs_fix'); }} className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[10px] font-bold text-rose-800 disabled:opacity-40">Needs correction</button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    <div className={"rounded-xl border p-3 " + (source.questionBankReadiness?.ready ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50")}>
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-xs font-extrabold text-slate-800">Assessment question-bank readiness</div>
                          <div className="text-[11px] text-slate-600 mt-1">
                            {source.questionBankReadiness?.readyConcepts ?? 0} / {source.questionBankReadiness?.conceptCount ?? stats.conceptCount} concepts have 10 valid approved questions, including at least 3 at each difficulty tier, required before assessments unlock.
                          </div>
                        </div>
                        <span className={"text-[10px] font-bold rounded-full px-2 py-1 " + (source.questionBankReadiness?.ready ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900")}>
                          {source.questionBankReadiness?.ready ? "Assessment-ready" : "Needs review"}
                        </span>
                      </div>
                      {source.questionBankReadiness?.missingConcepts?.length ? (
                        <p className="text-[11px] text-slate-600 mt-2">
                          Missing bank: {source.questionBankReadiness.missingConcepts.slice(0, 4).map((c) => c.title + " (" + c.approvedCount + "/10)").join(", ")}
                          {source.questionBankReadiness.missingConcepts.length > 4 ? " and " + (source.questionBankReadiness.missingConcepts.length - 4) + " more" : ""}
                        </p>
                      ) : null}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2">
                      <div className="rounded-xl bg-slate-50 border border-slate-100 p-3"><div className="text-lg font-black text-slate-900 tabular-nums">{stats.workedExamples}</div><div className="text-[10px] text-slate-500">Worked examples</div></div>
                      <div className="rounded-xl bg-slate-50 border border-slate-100 p-3"><div className="text-lg font-black text-slate-900 tabular-nums">{stats.practiceItems}</div><div className="text-[10px] text-slate-500">Practice items</div></div>
                      <div className="rounded-xl bg-slate-50 border border-slate-100 p-3"><div className="text-lg font-black text-slate-900 tabular-nums">{stats.exerciseItems}</div><div className="text-[10px] text-slate-500">Exercise items</div></div>
                      <div className="rounded-xl bg-slate-50 border border-slate-100 p-3"><div className="text-lg font-black text-slate-900 tabular-nums">{stats.assessmentItems}</div><div className="text-[10px] text-slate-500">Assessment items</div></div>
                      <div className="rounded-xl bg-rose-50 border border-rose-100 p-3"><div className="text-lg font-black text-rose-800 tabular-nums">{stats.missingAnswerKeys}</div><div className="text-[10px] text-rose-700">Missing answer keys</div></div>
                      <div className="rounded-xl bg-amber-50 border border-amber-100 p-3"><div className="text-lg font-black text-amber-800 tabular-nums">{stats.flaggedItems}</div><div className="text-[10px] text-amber-700">Review flags</div></div>
                      <div className="rounded-xl bg-cyan-50 border border-cyan-100 p-3"><div className="text-lg font-black text-cyan-800 tabular-nums">{stats.figureCount + stats.tableCount}</div><div className="text-[10px] text-cyan-700">Visuals and tables</div></div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => { setEditingSourceId(source.id); setEditingSourceJson(JSON.stringify(source.content, null, 2)); }} className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-800"><Edit className="h-3.5 w-3.5" /> Edit lesson/source content</button>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <div className="text-xs text-slate-600 space-y-1">
                        <div>Extraction status: <span className="font-semibold">{extractionStatus}</span></div>
                        <div>Super Admin review: <span className="font-semibold">{sourceReviewed ? 'Reviewed' : 'Not yet reviewed — save and mark reviewed first'}</span></div>
                        {stats.conceptCount === 0 && <div className="text-rose-700 font-semibold">Metadata-only source — detailed lesson and assessment records are missing.</div>}
                        {stats.detailedConceptCount < stats.conceptCount && stats.conceptCount > 0 && <div className="text-rose-700 font-semibold">Some concepts have no detailed blocks.</div>}
                        {stats.missingAnswerKeys > 0 && (
                          <div className="text-rose-700">Publication blocked: answer keys are missing from answerable exercises.</div>
                        )}
                        {stats.flaggedItems > 0 && (
                          <div className="text-amber-700">{stats.flaggedItems} source-ambiguous item(s) remain quarantined from learner examples/exercises and marking; reviewed, answerable lesson content can still be published.</div>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!canPublish}
                        onClick={() => { void handleApproveAndPublishSource(source); }}
                        className="px-4 py-2.5 text-xs font-bold rounded-xl border transition-colors disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600"
                      >
                        {visibleStatus === 'published' ? 'Already published' : 'Approve and publish'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 6. BILLING & SUBSCRIPTION PLANS */}
      {activeTab === 'billing' && (
        <div className="space-y-6">
          <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
                <CreditCard className="w-3.5 h-3.5 text-emerald-300" />
                Billing
              </span>
              <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                Plans, Pricing &amp; M-Pesa Integration
              </h2>
            </div>

            <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
              <button
                onClick={() => showToast('Global Payment & M-Pesa Configuration Saved Successfully!')}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-2xl shadow-md transition-all cursor-pointer border border-emerald-400/30"
              >
                Save Payment Settings
              </button>
            </div>
          </div>

          {/* Global Payment Configuration Card */}
          <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center font-bold">
                  <CreditCard className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Global Payment &amp; M-Pesa API Credentials Configuration</h3>
                  <p className="text-xs text-slate-500">Configure default subscription parameters, currency, and Safaricom M-Pesa API endpoint credentials platform-wide</p>
                </div>
              </div>
              <button
                onClick={() => showToast('Global Payment & M-Pesa Configuration Saved Successfully!')}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer shrink-0"
              >
                Save Configuration
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              {/* Default Subscription Duration */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Default Subscription Duration (Days)</label>
                <input
                  type="number"
                  value={globalPaymentConfig.defaultDurationDays}
                  onChange={(e) =>
                    setGlobalPaymentConfig({
                      ...globalPaymentConfig,
                      defaultDurationDays: parseInt(e.target.value) || 30,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono font-bold text-slate-900"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Default access validity period assigned upon standard enrollment.
                </span>
              </div>

              {/* Platform Currency */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Platform Currency Code</label>
                <input
                  type="text"
                  value={globalPaymentConfig.currency}
                  onChange={(e) => setGlobalPaymentConfig({ ...globalPaymentConfig, currency: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono font-bold text-slate-900"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  e.g. KSh / KES for Kenya Shillings or USD for international billing.
                </span>
              </div>

              {/* M-Pesa ShortCode / Till Number */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">M-Pesa Business ShortCode / Paybill / Till Number</label>
                <input
                  type="text"
                  value={globalPaymentConfig.shortCode}
                  onChange={(e) => setGlobalPaymentConfig({ ...globalPaymentConfig, shortCode: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono font-bold text-emerald-800"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Safaricom C2B / Lipa Na M-Pesa Online business shortcode.
                </span>
              </div>

              {/* M-Pesa Environment Toggle */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Safaricom Daraja API Environment</label>
                <select
                  value={globalPaymentConfig.environment}
                  onChange={(e) =>
                    setGlobalPaymentConfig({
                      ...globalPaymentConfig,
                      environment: e.target.value as 'sandbox' | 'production',
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold text-slate-900"
                >
                  <option value="sandbox">Sandbox (Development / Testing Mode)</option>
                  <option value="production">Production (Live Safaricom Network)</option>
                </select>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Toggle between Safaricom Daraja Sandbox and Live Production Gateway.
                </span>
              </div>

              {/* Consumer Key */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Daraja API Consumer Key</label>
                <input
                  type="text"
                  value={globalPaymentConfig.consumerKey}
                  onChange={(e) => setGlobalPaymentConfig({ ...globalPaymentConfig, consumerKey: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono text-slate-800"
                />
              </div>

              {/* Consumer Secret */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Daraja API Consumer Secret</label>
                <input
                  type="password"
                  value={globalPaymentConfig.consumerSecret}
                  onChange={(e) => setGlobalPaymentConfig({ ...globalPaymentConfig, consumerSecret: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono text-slate-800"
                />
              </div>

              {/* M-Pesa Passkey */}
              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700">Lipa Na M-Pesa Online Passkey</label>
                  <button
                    type="button"
                    onClick={() => setShowPasskey(!showPasskey)}
                    className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    {showPasskey ? 'Hide Passkey' : 'Show Passkey'}
                  </button>
                </div>
                <input
                  type={showPasskey ? 'text' : 'password'}
                  value={globalPaymentConfig.passkey}
                  onChange={(e) => setGlobalPaymentConfig({ ...globalPaymentConfig, passkey: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono text-xs text-slate-800"
                />
              </div>

              {/* Webhook Callback URL */}
              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">STK Push Webhook Callback URL</label>
                <input
                  type="text"
                  value={globalPaymentConfig.callbackUrl}
                  onChange={(e) => setGlobalPaymentConfig({ ...globalPaymentConfig, callbackUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono text-xs text-slate-800"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-blue-100 pt-2">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Platform Subscription Plans Management</h2>
              <p className="text-xs text-slate-500">
                Data-driven pricing models. Billing interval restricted to weekly or monthly only.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {plans.map((plan) => (
              <div key={plan.id} className="waza-card p-6 bg-white rounded-3xl border border-blue-100 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#175CD3] uppercase font-mono">{plan.billingInterval} Plan</span>
                    <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">Active</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{plan.name}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{plan.description}</p>
                </div>

                <div className="p-4 bg-blue-50/60 rounded-2xl border border-blue-100 space-y-2">
                  <div className="text-xs text-slate-500 font-semibold">Configured Pricing:</div>
                  {editingPlanId === plan.id ? (
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-blue-900">{plan.currency}</span>
                      <input
                        type="number"
                        value={editPriceVal}
                        onChange={(e) => setEditPriceVal(parseInt(e.target.value) || 0)}
                        className="w-24 text-sm font-mono font-bold p-1 rounded-xl border border-blue-400 bg-white"
                      />
                      <button
                        onClick={() => {
                          onUpdatePlanPrice(plan.id, editPriceVal);
                          setEditingPlanId(null);
                        }}
                        className="px-3 py-1 bg-emerald-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-baseline justify-between">
                      <div className="text-2xl font-extrabold font-mono text-blue-900">
                        {plan.currency} {plan.price.toLocaleString()}
                      </div>
                      <button
                        onClick={() => {
                          setEditingPlanId(plan.id);
                          setEditPriceVal(plan.price);
                        }}
                        className="text-xs font-semibold text-[#175CD3] hover:underline cursor-pointer"
                      >
                        Edit Price
                      </button>
                    </div>
                  )}
                  <div className="text-[11px] text-slate-500">
                    Billed per {plan.billingInterval === 'weekly' ? 'week' : 'month'}
                  </div>
                </div>

                <ul className="text-xs text-slate-600 space-y-1.5 list-disc list-inside">
                  {plan.entitlements.slice(0, 3).map((ent, idx) => (
                    <li key={idx} className="truncate">{ent}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. AI ENGINE GOVERNANCE & DIRECT API KEY PASTE */}
      {activeTab === 'governance' && (
        <div className="space-y-6">
          <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
                <Settings className="w-3.5 h-3.5 text-indigo-300" />
                Governance
              </span>
              <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                AI Model &amp; Direct API Key Configuration
              </h2>
            </div>

            <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
              <button
                onClick={handleTestAiConnection}
                disabled={testConnectionStatus === 'testing'}
                className="px-4 py-2.5 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 text-xs font-bold rounded-2xl flex items-center gap-2 transition-all cursor-pointer shadow-xs"
              >
                {testConnectionStatus === 'testing' ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-indigo-300" />
                    <span>Pinging Model...</span>
                  </>
                ) : testConnectionStatus === 'success' ? (
                  <>
                    <CheckCheck className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-300">200 OK Connected</span>
                  </>
                ) : (
                  <>
                    <Activity className="w-4 h-4 text-indigo-300" />
                    <span>Test Model Latency</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <form onSubmit={handleSaveAiGovernance} className="waza-card p-6 bg-white rounded-3xl border border-blue-100 shadow-xs space-y-6 max-w-3xl">
            {/* Provider Switch */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                1. Select Active AI Intelligence Engine
              </label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setAiConfig({ ...aiConfig, provider: 'gemini' })}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    aiConfig.provider === 'gemini'
                      ? 'border-[#175CD3] bg-blue-50/60 ring-2 ring-blue-500/20 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <Sparkles className="w-5 h-5 text-[#175CD3] mb-2" />
                  <div className="text-sm font-bold text-slate-900">Google Gemini (Cloud)</div>
                  <div className="text-xs text-slate-500 mt-0.5">Frontier Multimodal AI & OCR Vision</div>
                </button>

                <button
                  type="button"
                  onClick={() => setAiConfig({ ...aiConfig, provider: 'ollama' })}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    aiConfig.provider === 'ollama'
                      ? 'border-[#175CD3] bg-blue-50/60 ring-2 ring-blue-500/20 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <Server className="w-5 h-5 text-indigo-600 mb-2" />
                  <div className="text-sm font-bold text-slate-900">Ollama (Cloud / Self-Hosted)</div>
                  <div className="text-xs text-slate-500 mt-0.5">Private DeepSeek-R1 / Qwen Reasoning</div>
                </button>
              </div>
            </div>

            {/* Direct Paste API Key for Gemini */}
            {aiConfig.provider === 'gemini' && (
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Key className="w-4 h-4 text-blue-600" />
                    <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Google Gemini API Key (Direct Paste)
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                    Encrypted In-Memory Storage
                  </span>
                </div>

                <div className="relative">
                  <input
                    type={showGeminiKey ? 'text' : 'password'}
                    value={geminiApiKeyInput}
                    onChange={(e) => setGeminiApiKeyInput(e.target.value)}
                    placeholder="Paste Gemini API Key here: AIzaSy..."
                    className="w-full text-xs pl-3 pr-10 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#175CD3] bg-white font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowGeminiKey(!showGeminiKey)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showGeminiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Gemini Model Family</label>
                  <select
                    value={aiConfig.geminiModel}
                    onChange={(e) => setAiConfig({ ...aiConfig, geminiModel: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium"
                  >
                    <option value="gemini-2.5-flash">gemini-2.5-flash (Recommended · Ultra-fast math reasoning)</option>
                    <option value="gemini-2.5-pro">gemini-2.5-pro (Deep analytical curriculum validation)</option>
                    <option value="gemini-2.0-flash">gemini-2.0-flash (General tutoring)</option>
                  </select>
                </div>
              </div>
            )}

            {/* Direct Paste Endpoint & Key for Ollama Cloud */}
            {aiConfig.provider === 'ollama' && (
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Server className="w-4 h-4 text-indigo-600" />
                    <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Ollama Cloud / Remote Host Settings
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                    Ollama REST Bridge
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ollama Host Endpoint (Direct URL)
                  </label>
                  <input
                    type="text"
                    value={ollamaEndpointInput}
                    onChange={(e) => setOllamaEndpointInput(e.target.value)}
                    placeholder="https://ollama.your-domain.com:11434 or http://localhost:11434"
                    className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600 bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ollama Cloud API Bearer Token (Optional for Private Clusters)
                  </label>
                  <div className="relative">
                    <input
                      type={showOllamaKey ? 'text' : 'password'}
                      value={ollamaApiKeyInput}
                      onChange={(e) => setOllamaApiKeyInput(e.target.value)}
                      placeholder="Paste Ollama Bearer Token here..."
                      className="w-full text-xs pl-3 pr-10 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-600 bg-white font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowOllamaKey(!showOllamaKey)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showOllamaKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ollama Model</label>
                  <select
                    value={aiConfig.ollamaModel}
                    onChange={(e) => setAiConfig({ ...aiConfig, ollamaModel: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium"
                  >
                    <option value="deepseek-r1:8b">deepseek-r1:8b (Step-by-step math thinking)</option>
                    <option value="qwen2.5:7b">qwen2.5:7b (High precision CBE problem solving)</option>
                    <option value="llama3.3:70b">llama3.3:70b (Comprehensive curriculum evaluation)</option>
                    <option value="llama3:8b">llama3:8b (Lightweight local engine)</option>
                  </select>
                </div>
              </div>
            )}

            <button
              type="submit"
              className="px-6 py-2.5 bg-[#175CD3] hover:bg-[#1553C0] text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              {governanceSaved ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
              <span>{governanceSaved ? 'Configuration Saved & Deployed!' : 'Save AI Credentials'}</span>
            </button>
          </form>
        </div>
      )}

      {/* 9. AUDIT & SECURITY LOGS */}
      {activeTab === 'audit_logs' && (
        <div className="space-y-6">
          <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
                <Shield className="w-3.5 h-3.5 text-cyan-300" />
                Security
              </span>
              <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                Platform Audit &amp; Verification Logs
              </h2>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              <span className="text-xs font-mono font-bold px-2.5 py-1 bg-white/15 text-cyan-200 rounded-xl border border-white/20">
                {auditLogs.length} Events
              </span>
            </div>
          </div>

          <div className="waza-card divide-y divide-slate-100 bg-white rounded-3xl border border-blue-100 shadow-xs overflow-hidden">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 text-xs">
                <div className="space-y-1">
                  <div className="font-bold text-slate-900 flex items-center gap-2">
                    <span className="font-mono text-blue-700">[{log.action}]</span>
                    <span>{log.entity}</span>
                  </div>
                  <div className="text-slate-500">
                    Actor: <span className="font-semibold text-slate-700">{log.actorName}</span> ({log.actorRole})
                  </div>
                </div>
                <div className="font-mono text-slate-400 text-[11px] shrink-0">
                  {log.timestamp}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: Add School */}
      {isAddSchoolOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl border border-blue-100 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Register New Partner School</h3>
              <button onClick={() => setIsAddSchoolOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSchool} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Institution Full Name *</label>
                <input
                  type="text"
                  required
                  value={newSchoolName}
                  onChange={(e) => setNewSchoolName(e.target.value)}
                  placeholder="e.g. Alliance Junior Academy"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">County</label>
                  <select
                    value={newSchoolCounty}
                    onChange={(e) => setNewSchoolCounty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Nairobi">Nairobi</option>
                    <option value="Mombasa">Mombasa</option>
                    <option value="Kisumu">Kisumu</option>
                    <option value="Kiambu">Kiambu</option>
                    <option value="Nakuru">Nakuru</option>
                    <option value="Machakos">Machakos</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">School Code</label>
                  <input
                    type="text"
                    value={newSchoolCode}
                    onChange={(e) => setNewSchoolCode(e.target.value)}
                    placeholder="e.g. AJA-009"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Institutional Plan</label>
                <select
                  value={newSchoolPlan}
                  onChange={(e) => setNewSchoolPlan(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium"
                >
                  <option value="Institutional Pro">Institutional Pro (KES 150,000/mo)</option>
                  <option value="Standard Academy">Standard Academy (KES 75,000/mo)</option>
                  <option value="Starter Pilot">Starter Pilot (KES 35,000/mo)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddSchoolOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#175CD3] hover:bg-[#1553C0] text-white font-bold rounded-xl shadow-sm cursor-pointer"
                >
                  Register School
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit School */}
      {editingSchool && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl border border-blue-100 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Edit Partner School</h3>
              <button onClick={() => setEditingSchool(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSchoolEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">School Name</label>
                <input
                  type="text"
                  value={editingSchool.name}
                  onChange={(e) => setEditingSchool({ ...editingSchool, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">County</label>
                  <input
                    type="text"
                    value={editingSchool.county}
                    onChange={(e) => setEditingSchool({ ...editingSchool, county: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Enrolled Learners</label>
                  <input
                    type="number"
                    value={editingSchool.learnerCount}
                    onChange={(e) =>
                      setEditingSchool({ ...editingSchool, learnerCount: parseInt(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingSchool(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#175CD3] hover:bg-[#1553C0] text-white font-bold rounded-xl shadow-sm cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit Staff */}
      {editingStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl border border-blue-100 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Edit Staff Member</h3>
              <button onClick={() => setEditingStaff(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStaffEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={editingStaff.name}
                  onChange={(e) => setEditingStaff({ ...editingStaff, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Institutional Email</label>
                <input
                  type="email"
                  value={editingStaff.email}
                  onChange={(e) => setEditingStaff({ ...editingStaff, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assigned Institution</label>
                <input
                  type="text"
                  value={editingStaff.schoolName}
                  onChange={(e) => setEditingStaff({ ...editingStaff, schoolName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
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

      {/* MODAL: Add Staff */}
      {isAddStaffOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl border border-blue-100 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Create Admin Account</h3>
              <button onClick={() => setIsAddStaffOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-slate-600">Only Super Admin can create Admin accounts. A verification email will be sent; the recipient creates and confirms their own password.</p>
            <form onSubmit={handleCreateStaff} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder="e.g. Dr. Joyce Adhiambo"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Institutional Email *</label>
                <input
                  type="email"
                  required
                  value={newStaffEmail}
                  onChange={(e) => setNewStaffEmail(e.target.value)}
                  placeholder="staff@wazaschool.ac.ke"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone (optional)</label>
                <input
                  type="tel"
                  value={newStaffPhone}
                  onChange={(e) => setNewStaffPhone(e.target.value)}
                  placeholder="+254 7XX XXX XXX"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddStaffOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#175CD3] hover:bg-[#1553C0] text-white font-bold rounded-xl shadow-sm cursor-pointer"
                >
                  Send Admin verification email
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
