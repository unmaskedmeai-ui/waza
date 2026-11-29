import React from 'react';
import { ChevronRight, Home } from 'lucide-react';
import { Role } from '../../types/waza';

interface BreadcrumbProps {
  role: Role;
  activeTab: string;
  onNavigateHome?: () => void;
  onSelectTab: (tabId: string) => void;
  subLabel?: string;
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({
  role,
  activeTab,
  onNavigateHome,
  onSelectTab,
  subLabel,
}) => {
  const roleNames: Record<Role, string> = {
    learner: 'Learner Portal',
    teacher: 'Teacher Studio',
    admin: 'Administration',
    super_admin: 'Super Admin Command',
  };

  const tabLabels: Record<string, string> = {
    overview: 'Dashboard Overview',
    learn: 'Interactive Learn',
    practice: 'Curriculum Practice',
    assessments: 'Assessments & Exams',
    live_classes: 'Google Meet Live Classes',
    online_classes: 'Google Meet Online Classroom',
    progress: 'Mastery Progress',
    results: 'Results & Submissions',
    ask_waza_ai: 'Waza AI Assistant',
    billing: 'Tuition & Billing',
    help: 'Help & Support',
    question_bank: 'Question Bank',
    interventions: 'Remedial Interventions',
    learners: 'Learners Directory',
    analytics: 'Analytics & Reports',
    content: 'Curriculum & Ingestion',
    math_lessons: 'Mathematics Lessons',
    handwritten_marking: 'AI Marked Work',
    revenue: 'Tuition & Revenue',
    active_sessions: 'Live Active Sessions',
    operations: 'Operations & Staff',
    governance: 'AI Engine Governance',
    subscription_audit: 'Subscription Audit Log',
    revenue_funnel: 'Revenue & Bank Funnel',
    teachers_staff: 'Teachers & Faculty',
    diagnostics: 'RLS & Diagnostics',
  };

  const currentTabLabel = tabLabels[activeTab] || activeTab.replace(/_/g, ' ');

  return (
    <nav
      aria-label="Breadcrumb"
      className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-4 px-1 overflow-x-hidden whitespace-nowrap"
      style={{ fontFamily: "'Manrope', system-ui, sans-serif" }}
    >
      <button
        type="button"
        onClick={onNavigateHome}
        className="flex items-center gap-1 hover:text-blue-600 transition-colors cursor-pointer shrink-0"
      >
        <Home className="w-3.5 h-3.5" />
        <span>WazaSchool</span>
      </button>

      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

      <span className="text-slate-700 font-bold shrink-0">{roleNames[role]}</span>

      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

      {activeTab === 'overview' ? (
        <span className="text-blue-600 font-bold shrink-0">Overview</span>
      ) : (
        <button
          type="button"
          onClick={() => onSelectTab('overview')}
          className="hover:text-blue-600 transition-colors cursor-pointer shrink-0"
        >
          Overview
        </button>
      )}

      {activeTab !== 'overview' && (
        <>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-blue-600 font-bold capitalize shrink-0">{currentTabLabel}</span>
        </>
      )}

      {subLabel && (
        <>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-slate-800 font-extrabold truncate max-w-[200px] shrink-0">{subLabel}</span>
        </>
      )}
    </nav>
  );
};
