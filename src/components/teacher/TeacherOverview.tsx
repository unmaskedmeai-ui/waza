import { MASTERY_THRESHOLDS } from '../../config/mastery';
import React, { useState } from 'react';
import {
  Users,
  CheckSquare,
  AlertCircle,
  TrendingUp,
  BookOpen,
  ArrowRight,
  Sparkles,
  Calendar,
  Clock,
  ChevronRight,
  ShieldCheck,
  UserPlus,
  Building,
  CheckCircle2,
  FileCheck,
} from 'lucide-react';
import { Intervention, HandwrittenSubmission, Unit, EnrolledLearner } from '../../types/waza';
import { EnrollStudentModal } from './EnrollStudentModal';
import { useSupabaseAuth } from '../../context/SupabaseAuthContext';

interface TeacherOverviewProps {
  interventions: Intervention[];
  submissions: HandwrittenSubmission[];
  units: Unit[];
  learners?: EnrolledLearner[];
  onNavigate: (tab: string) => void;
  onEnrollStudent?: (learner: EnrolledLearner) => void;
}

export const TeacherOverview: React.FC<TeacherOverviewProps> = ({
  interventions,
  submissions,
  units,
  learners = [],
  onNavigate,
  onEnrollStudent,
}) => {
  const { currentUserAccount } = useSupabaseAuth();
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);

  const teacherDisplayName = currentUserAccount?.name || 'Faculty Educator';

  const pendingSubmissions = submissions.filter((s) => s.status === 'ai_marked');
  const activeInterventions = interventions.filter(
    (i) => i.status === 'raised' || i.status === 'in_progress'
  );

  const activeLearnersList = learners.filter((l) => l.status !== 'inactive' && !l.isDeactivated);
  const totalLearnersCount = activeLearnersList.length;

  // Extract distinct schools from active learners
  const schoolCounts = activeLearnersList.reduce((acc, l) => {
    if (l.schoolName) {
      acc[l.schoolName] = (acc[l.schoolName] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  const schoolList = Object.entries(schoolCounts);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* 1. Compact Top Strip with Only Necessities */}
      <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-pulse" />
            CBC Educator · Mathematics Lead
          </span>
          <h1 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
            Welcome, {teacherDisplayName}
          </h1>
          <span className="text-xs text-blue-200 hidden md:inline">
            · {totalLearnersCount} Learners · {schoolList.length} Schools · <strong className="text-amber-300 font-semibold">{activeInterventions.length} Interventions</strong>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <button
            onClick={() => setIsEnrollModalOpen(true)}
            className="px-3 py-1.5 bg-white text-blue-700 hover:bg-blue-50 text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Enroll Student</span>
          </button>
          <button
            onClick={() => onNavigate('math_lessons')}
            className="px-3 py-1.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <BookOpen className="w-3.5 h-3.5 text-blue-200" />
            <span>Units</span>
          </button>
          <button
            onClick={() => onNavigate('assessments')}
            className="px-3 py-1.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Assign Test
          </button>
        </div>
      </div>

      {/* 2. Top 6 Vibrant Smaller Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Metric 1: Total Enrolled Learners */}
        <div className="waza-card super-admin-kpi p-3.5 sm:p-4 bg-white rounded-2xl border border-blue-100 shadow-xs flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span>Students</span>
            <div className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono leading-none">
              {totalLearnersCount}
            </div>
            <div className="text-[10px] text-blue-700 font-bold mt-1 truncate">
              {schoolList.length} Partner Schools
            </div>
          </div>
          <button
            onClick={() => onNavigate('learners')}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-0.5 cursor-pointer pt-0.5"
          >
            <span>Roster</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>

        {/* Metric 2: Class Average Mastery */}
        <div className="waza-card super-admin-kpi p-3.5 sm:p-4 bg-white rounded-2xl border border-emerald-100 shadow-xs flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span>Mastery</span>
            <div className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono leading-none">
              76.4%
            </div>
            <div className="text-[10px] text-emerald-700 font-bold mt-1 truncate">
              Target {MASTERY_THRESHOLDS.exceeding}% · 49 Proficient
            </div>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div className="bg-emerald-600 h-full rounded-full" style={{ width: '76.4%' }} />
          </div>
        </div>

        {/* Metric 3: Active Interventions */}
        <div className="waza-card super-admin-kpi p-3.5 sm:p-4 bg-white rounded-2xl border border-amber-100 shadow-xs flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span>Interventions</span>
            <div className="w-6 h-6 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertCircle className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black text-amber-800 font-mono leading-none">
              {activeInterventions.length}
            </div>
            <div className="text-[10px] text-amber-700 font-bold mt-1 truncate">
              Needs feedback
            </div>
          </div>
          <button
            onClick={() => onNavigate('interventions')}
            className="text-[11px] font-bold text-amber-700 hover:text-amber-900 flex items-center gap-0.5 cursor-pointer pt-0.5"
          >
            <span>Review</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>

        {/* Metric 4: Pending Exercise Sign-offs */}
        <div className="waza-card super-admin-kpi p-3.5 sm:p-4 bg-white rounded-2xl border border-purple-100 shadow-xs flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span>Exercises</span>
            <div className="w-6 h-6 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <FileCheck className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black text-purple-900 font-mono leading-none">
              {pendingSubmissions.length}
            </div>
            <div className="text-[10px] text-purple-700 font-bold mt-1 truncate">
              Pending sign-off
            </div>
          </div>
          <button
            onClick={() => onNavigate('math_lessons')}
            className="text-[11px] font-bold text-purple-700 hover:text-purple-900 flex items-center gap-0.5 cursor-pointer pt-0.5"
          >
            <span>Sign Off</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>

        {/* Metric 5: Overdue Accounts */}
        <div className="waza-card super-admin-kpi p-3.5 sm:p-4 bg-white rounded-2xl border border-rose-100 shadow-xs flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span>Overdue</span>
            <div className="w-6 h-6 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black text-rose-800 font-mono leading-none">
              {learners.filter((l) => l.paymentStatus === 'unpaid' || l.daysRemaining === 0).length}
            </div>
            <div className="text-[10px] text-rose-700 font-bold mt-1 truncate">
              Tuition renewal
            </div>
          </div>
          <button
            onClick={() => onNavigate('learners')}
            className="text-[11px] font-bold text-rose-700 hover:text-rose-900 flex items-center gap-0.5 cursor-pointer pt-0.5"
          >
            <span>Monitor</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>

        {/* Metric 6: Institutions */}
        <div className="waza-card super-admin-kpi p-3.5 sm:p-4 bg-white rounded-2xl border border-indigo-100 shadow-xs flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span>Schools</span>
            <div className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Building className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono leading-none">
              {schoolList.length || 3}
            </div>
            <div className="text-[10px] text-indigo-700 font-bold mt-1 truncate">
              Active cohorts
            </div>
          </div>
          <button
            onClick={() => onNavigate('curriculum')}
            className="text-[11px] font-bold text-indigo-700 hover:text-indigo-900 flex items-center gap-0.5 cursor-pointer pt-0.5"
          >
            <span>Curriculum</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* 2.5 Unpaid & Overdue Learner Accounts Monitor Section */}
      {(() => {
        const unpaidLearners = learners.filter(
          (l) => l.paymentStatus === 'unpaid' || l.daysRemaining === 0
        );
        const expiringLearners = learners.filter(
          (l) => l.paymentStatus === 'paid' && l.daysRemaining !== undefined && l.daysRemaining <= 2 && l.daysRemaining > 0
        );

        return (
          <div className="waza-card p-6 bg-white rounded-3xl border border-rose-100 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center font-bold text-sm">
                  ⚠️
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Unpaid &amp; Overdue Learner Accounts Monitor</h2>
                  <p className="text-xs text-slate-500">Track tuition subscription compliance, overdue accounts, and expiring plans</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-200">
                  {unpaidLearners.length} Overdue Account{unpaidLearners.length === 1 ? '' : 's'}
                </span>
                {expiringLearners.length > 0 && (
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                    {expiringLearners.length} Expiring Soon
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Overdue Accounts List */}
              <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-100 space-y-3">
                <div className="flex items-center justify-between font-bold text-rose-900">
                  <span>Overdue / Unpaid Accounts ({unpaidLearners.length})</span>
                  <span className="text-[10px] text-rose-600 uppercase font-mono">Action Needed</span>
                </div>
                {unpaidLearners.length === 0 ? (
                  <div className="text-slate-500 text-xs py-2">All learners have active paid tuition plans!</div>
                ) : (
                  <div className="space-y-2">
                    {unpaidLearners.map((learner) => (
                      <div key={learner.id} className="p-3 bg-white rounded-xl border border-rose-200 flex items-center justify-between gap-2 shadow-xs">
                        <div>
                          <div className="font-bold text-slate-900">{learner.name}</div>
                          <div className="text-[10px] text-slate-500">{learner.schoolName} · {learner.feePlan}</div>
                          {learner.guardianPhone && (
                            <div className="text-[10px] font-mono text-slate-400">Guardian: {learner.guardianPhone}</div>
                          )}
                        </div>
                        <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-rose-100 text-rose-800 shrink-0">
                          Overdue / Unpaid
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Expiring Soon Subscriptions List */}
              <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100 space-y-3">
                <div className="flex items-center justify-between font-bold text-amber-900">
                  <span>Subscriptions Expiring Soon (≤ 2 Days Left)</span>
                  <span className="text-[10px] text-amber-700 uppercase font-mono">{expiringLearners.length} Accounts</span>
                </div>
                {expiringLearners.length === 0 ? (
                  <div className="text-slate-500 text-xs py-2">No active subscriptions expiring within 2 days.</div>
                ) : (
                  <div className="space-y-2">
                    {expiringLearners.map((learner) => (
                      <div key={learner.id} className="p-3 bg-white rounded-xl border border-amber-200 flex items-center justify-between gap-2 shadow-xs">
                        <div>
                          <div className="font-bold text-slate-900">{learner.name}</div>
                          <div className="text-[10px] text-slate-500">{learner.schoolName} · {learner.feePlan}</div>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-amber-100 text-amber-900 shrink-0">
                          ⚠️ {learner.daysRemaining} Days Left
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => onNavigate('learners')}
                className="text-xs font-bold text-[#175CD3] hover:text-blue-900 flex items-center gap-1 cursor-pointer"
              >
                <span>View All Learners in Roster</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })()}


      {/* 3. Main Dashboard Sections: Submissions Review & Multi-School Cohorts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Pending Handwritten Exercise Sign-Offs (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#0B192C] tracking-tight">
                Handwritten Exercise Reviews
              </h2>
              <p className="text-xs text-slate-500">
                Pencil & paper solutions pre-marked by AI awaiting teacher endorsement
              </p>
            </div>
            <span className="text-xs font-bold text-[#175CD3] bg-blue-50 px-3 py-1 rounded-xl">
              {pendingSubmissions.length} Pending Sign-Off
            </span>
          </div>

          <div className="space-y-3">
            {pendingSubmissions.slice(0, 3).map((sub) => (
              <div
                key={sub.id}
                className="waza-card p-5 bg-white rounded-3xl border border-blue-100/90 shadow-xs hover:border-blue-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#0B192C]">{sub.learnerName}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      Exercise #{sub.id.slice(-4)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 font-medium">
                    {sub.questionStem}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    AI Pre-Mark: <span className="font-bold text-emerald-700">{sub.isCorrect ? 'Accurate (100%)' : 'Step Review Required'}</span> · {sub.createdAt.split('T')[0]}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onNavigate('learners')}
                    className="px-4 py-2 bg-[#175CD3] hover:bg-[#1553C0] text-white text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    Review & Sign Off
                  </button>
                </div>
              </div>
            ))}

          </div>
        </div>

        {/* Right: Multi-School Enrolled Cohorts Summary (1 col) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#0B192C] tracking-tight">
                School Cohorts
              </h2>
              <p className="text-xs text-slate-500">Learner distribution across schools</p>
            </div>
          </div>

          <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100/90 shadow-xs space-y-4">
            <div className="space-y-3">
              {schoolList.map(([schoolName, count]) => (
                <div
                  key={schoolName}
                  className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-150 flex items-center justify-between"
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-[#0B192C]">{schoolName}</div>
                    <div className="text-[10px] text-slate-400">CBE Junior Secondary</div>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-blue-50 text-blue-800 font-mono">
                    {count} Students
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => setIsEnrollModalOpen(true)}
              className="w-full py-3 bg-blue-50 hover:bg-blue-100/80 text-[#175CD3] text-xs font-bold rounded-2xl border border-blue-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>+ Enroll Student into Any School</span>
            </button>
          </div>
        </div>
      </div>

      {/* Enroll Student Modal */}
      <EnrollStudentModal
        isOpen={isEnrollModalOpen}
        onClose={() => setIsEnrollModalOpen(false)}
        onEnroll={(newLearner) => {
          if (onEnrollStudent) {
            onEnrollStudent(newLearner);
          }
        }}
      />
    </div>
  );
};
