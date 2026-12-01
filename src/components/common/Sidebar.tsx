import React, { useEffect } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Wrench,
  CheckSquare,
  TrendingUp,
  Award,
  Sparkles,
  Users,
  Database,
  AlertCircle,
  BarChart3,
  Building,
  GraduationCap,
  CreditCard,
  History,
  LogOut,
  FolderOpen,
  Briefcase,
  HelpCircle,
  DollarSign,
  FileCheck,
  Activity,
  Shield,
  X,
  Folder,
  Sliders,
  Video,
  House,
  PencilLine,
  RefreshCw,
  CircleX,
  Bot,
} from 'lucide-react';
import { Role } from '../../types/waza';

interface SidebarProps {
  role: Role;
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  onLogout: () => void;
  onNavigateHome?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  isSubscriptionOverdue?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  role,
  activeTab,
  onSelectTab,
  onLogout,
  onNavigateHome,
  isMobileOpen = false,
  onCloseMobile,
  isSubscriptionOverdue = false,
}) => {
  // Prevent body scroll when mobile drawer is open
  useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileOpen]);

  // Handle escape key to close mobile drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileOpen && onCloseMobile) {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const navGroupsByRole: Record<
    Role,
    { title: string; items: { id: string; label: string; icon: any; description: string; badge?: string; tileBg?: string }[] }[]
  > = {
    learner: [
      {
        title: 'LEARNING',
        items: [
          { id: 'overview', label: 'Home', icon: House, description: 'Your learning dashboard', tileBg: '#f59e0b' },
          { id: 'learn', label: 'My Learning', icon: BookOpen, description: 'Lessons & content', tileBg: '#ffffff' },
          { id: 'practice', label: 'Practice', icon: PencilLine, description: 'Questions & exercises', tileBg: '#ffffff' },
          { id: 'live_classes', label: 'Live Classes', icon: Video, description: 'Join your classes', tileBg: '#ffffff' },
          { id: 'assessments', label: 'Assessments', icon: CheckSquare, description: 'Test your progress', tileBg: '#ffffff' },
          { id: 'progress', label: 'Progress', icon: BarChart3, description: 'See your growth', tileBg: '#ffffff' },
          { id: 'jeaf', label: 'JEAF 500', icon: Award, description: 'Academic Festival', tileBg: '#ffffff' },
          { id: 'ask_waza_ai', label: 'Ask Waza AI Teacher', icon: Bot, description: 'Your AI learning assistant', tileBg: '#ffffff' },
        ],
      },
    ],
    teacher: [
      {
        title: 'INSTRUCTION',
        items: [
          { id: 'overview', label: 'Overview', icon: LayoutDashboard, description: 'Class summary & tasks', tileBg: '#8b6cf6' },
          { id: 'ask_waza_ai', label: 'Waza AI Studio', icon: Sparkles, description: 'Generate lessons & exams', badge: 'AI', tileBg: '#7a8bff' },
          { id: 'math_lessons', label: 'Mathematics Lessons', icon: BookOpen, description: 'Lesson studio & scheme uploads', tileBg: '#17b0d8' },
        ],
      },
      {
        title: 'ASSESSMENT & REMEDIAL',
        items: [
          { id: 'question_bank', label: 'Question Bank', icon: Database, description: 'Verified question repository', tileBg: '#f0a020' },
          { id: 'assessments', label: 'Assessments', icon: CheckSquare, description: 'CBE test administration', tileBg: '#ec5b9a' },
          { id: 'live_classes', label: 'Live Classes (Meet)', icon: Video, description: 'Launch & schedule Google Meet classes', tileBg: '#059669' },
          { id: 'interventions', label: 'Interventions', icon: AlertCircle, description: 'Remedial coaching alerts', tileBg: '#ef4444' },
        ],
      },
      {
        title: 'STUDENTS & ANALYTICS',
        items: [
          { id: 'learners', label: 'Learners', icon: Users, description: 'Multi-school student coaching', tileBg: '#1fbf86' },
          { id: 'analytics', label: 'Analytics', icon: BarChart3, description: 'Cohort mastery reports', tileBg: '#8b6cf6' },
        ],
      },
    ],
    admin: [
      {
        title: 'INSTITUTION',
        items: [
          { id: 'overview', label: 'Admin Overview', icon: LayoutDashboard, description: 'Institutional health & KPIs', tileBg: '#8b6cf6' },
          { id: 'learners', label: 'All Learners', icon: GraduationCap, description: 'Student directory & status', tileBg: '#1fbf86' },
          { id: 'teachers_staff', label: 'Teachers & Faculty', icon: Users, description: 'Educator roster & allocations', tileBg: '#17b0d8' },
        ],
      },
      {
        title: 'ACADEMICS',
        items: [
          { id: 'math_lessons', label: 'Lesson Studio', icon: BookOpen, description: 'Edit published lessons', tileBg: '#17b0d8' },
          { id: 'assessments', label: 'Assessments & Assignments', icon: CheckSquare, description: 'Saved assessments created with Waza AI', tileBg: '#ec5b9a' },
          { id: 'live_classes', label: 'Live Classes (Meet)', icon: Video, description: 'Google Meet live classes & calendar', tileBg: '#059669' },
          { id: 'question_bank', label: 'Question Bank', icon: Database, description: 'Edit published questions', tileBg: '#8b6cf6' },
          { id: 'handwritten_marking', label: 'AI Marked Work', icon: FileCheck, description: 'OCR & step verification', tileBg: '#1fbf86' },
        ],
      },
      {
        title: 'INTELLIGENCE & FINANCE',
        items: [
          { id: 'ask_waza_ai', label: 'Waza AI Studio', icon: Sparkles, description: 'Generate lessons & exams', badge: 'AI', tileBg: '#7a8bff' },
          { id: 'revenue', label: 'Tuition & Revenue', icon: DollarSign, description: 'Daraja M-Pesa collections', tileBg: '#10b981' },
          { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3, description: 'Term summaries & exports', tileBg: '#8b6cf6' },
        ],
      },
    ],
    super_admin: [
      {
        title: 'COMMAND',
        items: [
          { id: 'overview', label: 'Executive Overview', icon: LayoutDashboard, description: 'Platform vital signs', tileBg: '#8b6cf6' },
          { id: 'active_sessions', label: 'Live Active Sessions', icon: Activity, description: 'Real-time telemetry', tileBg: '#10b981' },
          { id: 'operations', label: 'Operations & Staff', icon: Briefcase, description: 'System administrators', tileBg: '#17b0d8' },
        ],
      },
      {
        title: 'LEARNING',
        items: [
          { id: 'learners', label: 'Learner Enrolment', icon: GraduationCap, description: 'All registered learners', tileBg: '#1fbf86' },
          { id: 'content', label: 'Curriculum Ingestion', icon: Folder, description: 'KICD syllabus management', tileBg: '#f0a020' },
          { id: 'ask_waza_ai', label: 'Waza AI Engine', icon: Sparkles, description: 'Generate lessons & exams', badge: 'AI', tileBg: '#7a8bff' },
          { id: 'governance', label: 'AI Engine Governance', icon: Sliders, description: 'Model prompts & safety', tileBg: '#ec5b9a' },
        ],
      },
      {
        title: 'FINANCE',
        items: [
          { id: 'subscription_audit', label: 'Subscription Audit Log', icon: History, description: 'Daraja M-Pesa ledger', tileBg: '#f59e0b' },
          { id: 'revenue_funnel', label: 'Revenue & Bank Funnel', icon: DollarSign, description: 'Financial analytics', tileBg: '#10b981' },
          { id: 'billing', label: 'Plans & Subscriptions', icon: CreditCard, description: 'Pricing tiers & packages', tileBg: '#6366f1' },
        ],
      },
    ],
  };

  const navGroups = navGroupsByRole[role];

  const handleItemClick = (id: string) => {
    if (role === 'learner' && isSubscriptionOverdue && id !== 'billing' && id !== 'help') {
      onSelectTab('billing');
      if (onCloseMobile) onCloseMobile();
      return;
    }
    const destination = id;
    onSelectTab(destination);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop with smooth transition */}
      <div
        className={`fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs lg:hidden transition-opacity duration-300 ease-in-out ${
          isMobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onCloseMobile}
        aria-hidden={!isMobileOpen}
      />

      {/* Sidebar Navigation Shell - Strictly docked, locked non-scrollable, 268px width, with smooth CSS transform transition */}
      <nav
        aria-label="Main"
        className={`fixed left-0 top-0 bottom-0 z-40 lg:z-30 w-[268px] max-w-[268px] h-screen h-[100dvh] flex flex-col justify-between transition-transform duration-300 ease-out transform lg:translate-x-0 overflow-hidden shrink-0 select-none ${
          isMobileOpen ? 'translate-x-0 z-[60]' : '-translate-x-full'
        }`}
        style={{
          background: role === 'super_admin' ? '#ffffff' : 'linear-gradient(180deg, #071321 0%, #0b192c 70%, #102746 100%)',
          boxShadow: role === 'super_admin' ? '8px 0 28px rgba(16,42,86,.06)' : '6px 0 28px rgba(7,19,33,.22)',
          borderRight: role === 'super_admin' ? '1px solid #dce7f5' : undefined,
          padding: '14px 12px 14px',
          gap: '4px',
          fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
          color: role === 'super_admin' ? '#102a56' : '#ffffff',
        }}
      >
        <div className="flex-1 flex flex-col min-h-0 justify-between">
          {/* Drawer brand header */}
          <div className="flex shrink-0 items-center gap-3 border-b border-[#d9b76b]/30 px-2 pb-3 pt-1" style={{ minHeight: '62px', backgroundColor: role === 'super_admin' ? '#ffffff' : '#071321', borderBottom: role === 'super_admin' ? '1px solid #e5edf7' : undefined }}>
            <div aria-label="WazaSchool logo" role="img" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#d9b76b] bg-[#102746] text-xl font-black text-[#f2d28a] shadow-md" style={role === 'super_admin' ? { borderColor: '#c9daf0', backgroundColor: '#102a56', color: '#ffffff' } : { borderColor: '#d9b76b', backgroundColor: '#102746', color: '#f2d28a' }}>W</div>
            <div className="min-w-0">
              <div className="truncate font-serif text-base font-extrabold tracking-[0.06em] text-white" style={{ color: role === 'super_admin' ? '#102a56' : '#ffffff' }}>WazaSchool</div>
              <div className="text-[10px] tracking-wide text-[#f2d28a]" style={{ color: role === 'super_admin' ? '#60758f' : '#f2d28a' }}>Think. Understand. Excel.</div>
            </div>
          </div>
          {/* Navigation Groups by Role - Well distributed without overlap */}
          <div className="flex flex-col justify-start flex-1 min-h-0 overflow-y-auto no-scrollbar mt-1 mb-2" style={{ gap: '10px' }}>
            {navGroups.map((group) => (
              <div key={group.title} className="space-y-1.5">
                <div
                  className="text-[9px] font-bold uppercase tracking-[1.1px]"
                  style={{ color: '#d9b76b', padding: '0 8px 2px' }}
                >
                  {group.title}
                </div>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    const isLocked = role === 'learner' && isSubscriptionOverdue && item.id !== 'billing' && item.id !== 'help';
                    const tileBg = item.tileBg || '#3b82f6';

                    return (
                      <a
                        key={item.id}
                        href={`#${item.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          handleItemClick(item.id);
                        }}
                        aria-current={isActive ? 'page' : undefined}
                        className={`w-full flex items-center justify-between rounded-[12px] transition-all cursor-pointer group focus:outline-none focus:ring-2 focus:ring-[#1558d6] focus:ring-offset-2 ${
                          isActive
                            ? 'bg-[#f59e0b] border border-[#f7c66b] text-[#071321] shadow-sm'
                            : 'hover:bg-white/10 border border-transparent'
                        }`}
                        style={{
                          padding: '6px 9px',
                          minHeight: '39px',
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className="w-[27px] h-[27px] rounded-[8px] flex items-center justify-center shrink-0 transition-transform group-active:scale-95"
                            style={{
                              background: isActive ? '#f59e0b' : (tileBg === '#ffffff' ? 'transparent' : tileBg),
                              color: isActive ? '#071321' : '#ffffff',
                              boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
                            }}
                          >
                            <Icon className="w-[15px] h-[15px]" style={{ strokeWidth: 2 }} />
                          </div>
                          <div className="flex flex-col text-left truncate">
                            <span className={`text-[11px] font-bold truncate leading-tight ${isActive ? 'text-[#071321]' : 'text-white'}`}>
                              {item.label}
                            </span>
                            <span
                              className="text-[10.5px] font-medium truncate mt-0.5 leading-none"
                              style={{ color: isActive ? '#513907' : '#cfd6ff' }}
                            >
                              {item.description}
                            </span>
                          </div>
                        </div>

                        {isLocked ? (
                          <span className="text-[9px] font-bold text-rose-200 bg-rose-500/30 px-2 py-0.5 rounded-full border border-rose-400/40 shrink-0">
                            🔒
                          </span>
                        ) : item.badge ? (
                          <span
                            className="text-[9.5px] font-bold rounded-[999px] shrink-0"
                            style={{
                              background: '#ffffff',
                              color: '#4a2fb0',
                              padding: '2px 7px',
                            }}
                          >
                            {item.badge}
                          </span>
                        ) : null}
                      </a>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* 6. FOOTER */}
          <div
            className="shrink-0"
            style={{
              borderTop: '1px solid rgba(217,183,107,.35)',
              padding: '10px 8px 4px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            {role === 'learner' && (
              <div className="px-2 pb-2 pt-1 text-[10px] font-bold uppercase leading-relaxed tracking-[0.22em] text-[#f2ce79]">BETTER LEARNERS<br />A BRIGHTER FUTURE</div>
            )}

            {role === 'learner' && (
              <a
                href="#billing"
                onClick={(e) => {
                  e.preventDefault();
                  handleItemClick('billing');
                }}
                aria-current={activeTab === 'billing' ? 'page' : undefined}
                className={`w-full flex items-center justify-between text-[12px] font-bold rounded-[10px] transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1558d6] focus:ring-offset-2 ${
                  activeTab === 'billing' ? 'bg-white/20 text-white' : 'text-white hover:bg-white/10'
                }`}
                style={{ padding: '6px 8px', minHeight: '36px' }}
              >
                <div className="flex items-center gap-2.5">
                  <CreditCard className="w-[17px] h-[17px]" style={{ color: '#7ff0c4', strokeWidth: 2 }} />
                  <span>Tuition &amp; Billing</span>
                </div>
                <span
                  className="text-[9.5px] font-bold"
                  style={{
                    background: 'rgba(52,230,160,.22)',
                    color: '#b6f5dc',
                    border: '1px solid rgba(52,230,160,.5)',
                    borderRadius: '5px',
                    padding: '2px 6px',
                  }}
                >
                  Active
                </span>
              </a>
            )}

            <a
              href="#help"
              onClick={(e) => {
                e.preventDefault();
                handleItemClick('help');
              }}
              aria-current={activeTab === 'help' ? 'page' : undefined}
              className={`w-full flex items-center justify-between text-[12px] font-bold rounded-[10px] transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1558d6] focus:ring-offset-2 ${
                activeTab === 'help' ? 'bg-white/20 text-white' : 'text-white hover:bg-white/10'
              }`}
              style={{ padding: '6px 8px', minHeight: '36px' }}
            >
              <div className="flex items-center gap-2.5">
                <HelpCircle className="w-[17px] h-[17px]" style={{ color: '#d6dcff', strokeWidth: 2 }} />
                <span>Help &amp; Support</span>
              </div>
              <span className="text-[10px] font-bold" style={{ color: '#cfd6ff' }}>
                24/7
              </span>
            </a>

            <button
              type="button"
              onClick={() => {
                if (onCloseMobile) onCloseMobile();
                onLogout();
              }}
              className="w-full flex items-center gap-2.5 text-[12px] font-bold rounded-[10px] transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1558d6] focus:ring-offset-2 hover:bg-rose-500/15"
              style={{ padding: '6px 8px', color: '#ffc2cf', minHeight: '36px' }}
            >
              <LogOut className="w-[17px] h-[17px] shrink-0" style={{ strokeWidth: 2 }} />
              <span>Log out session</span>
            </button>
          </div>

        </div>
      </nav>
    </>
  );
};
