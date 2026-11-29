import { MASTERY_THRESHOLDS, hasMastery } from '../../config/mastery';
import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Calendar,
  ArrowRight,
  FileText,
  ChevronRight,
  Layers,
  Calculator,
  Wrench,
  FlaskConical,
  TrendingUp,
  AlertCircle,
  ShieldCheck,
  BookOpen,
  Sparkles,
  Dumbbell,
  CheckSquare,
  FileDown,
  Loader2,
} from 'lucide-react';
import { AssessmentResult, HandwrittenSubmission, SubjectId } from '../../types/waza';
import { generateKnecLearnerResultsPdf } from '../../utils/knecPdfGenerator';

interface UnifiedAssessmentResultsSummaryProps {
  results: AssessmentResult[];
  submissions: HandwrittenSubmission[];
  assignedSubjects: SubjectId[];
  onNavigateToAssessments?: (subjectId: SubjectId) => void;
  onNavigateToPractice?: (subjectId: SubjectId) => void;
  onNavigateToLearn?: (subjectId: SubjectId) => void;
}

const SUBJECT_CONFIG: Record<
  SubjectId,
  {
    name: string;
    icon: any;
    color: string;
    badgeColor: string;
    teacher: string;
    leadStrand: string;
  }
> = {
  mathematics: {
    name: 'Mathematics',
    icon: Calculator,
    color: 'blue',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    teacher: 'Mr. Emmanuel Voyo',
    leadStrand: 'Numbers, Algebra & Angles',
  },
  pre_technical: {
    name: 'Pre-Technical Studies',
    icon: Wrench,
    color: 'slate',
    badgeColor: 'bg-slate-100 text-slate-800 border-slate-200',
    teacher: 'Ms. Faith Wanjiku',
    leadStrand: 'Technical Drawing & Workshop Safety',
  },
  integrated_science: {
    name: 'Integrated Science',
    icon: FlaskConical,
    color: 'teal',
    badgeColor: 'bg-teal-50 text-teal-800 border-teal-200',
    teacher: 'Mr. Brian Omondi',
    leadStrand: 'Living Things, Cells & Chemical Mixtures',
  },
};

export const UnifiedAssessmentResultsSummary: React.FC<UnifiedAssessmentResultsSummaryProps> = ({
  results,
  submissions,
  assignedSubjects = ['mathematics'],
  onNavigateToAssessments,
  onNavigateToPractice,
  onNavigateToLearn,
}) => {
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<'all' | SubjectId>('all');
  const [activeViewTab, setActiveViewTab] = useState<'overview' | 'assessments' | 'handwritten'>('overview');

  // 1. Strict Access Control Filter: ONLY subjects in assignedSubjects are allowed
  const authorizedResults = results.filter((res) => {
    const sub = res.subjectId || 'mathematics';
    return assignedSubjects.includes(sub as SubjectId);
  });

  const authorizedSubmissions = submissions.filter((sub) => {
    const title = (sub.questionStem || '').toLowerCase();
    let inferredSubject: SubjectId = 'mathematics';
    if (title.includes('safety') || title.includes('hazard') || title.includes('cell') || title.includes('science') || title.includes('chemical')) {
      inferredSubject = 'integrated_science';
    } else if (title.includes('technical') || title.includes('workshop') || title.includes('drawing') || title.includes('tool') || title.includes('brass') || title.includes('pencil')) {
      inferredSubject = 'pre_technical';
    }
    return assignedSubjects.includes(inferredSubject);
  });

  // Calculate Aggregated Metrics across ONLY authorized subjects
  const totalAssessments = authorizedResults.length;
  const avgPercentage =
    totalAssessments > 0
      ? Math.round(authorizedResults.reduce((acc, r) => acc + r.percentage, 0) / totalAssessments)
      : 0;

  const getCbeLevel = (score: number) => {
    if (score >= MASTERY_THRESHOLDS.exceeding) return { label: 'Exceeding Expectations (EE)', badge: 'bg-emerald-50 text-emerald-800 border-emerald-300' };
    if (score >= MASTERY_THRESHOLDS.meeting) return { label: 'Meeting Expectations (ME)', badge: 'bg-blue-50 text-blue-800 border-blue-300' };
    if (score >= 40) return { label: 'Approaching Expectations (AE)', badge: 'bg-amber-50 text-amber-800 border-amber-300' };
    return { label: 'Below Expectations (BE)', badge: 'bg-rose-50 text-rose-800 border-rose-300' };
  };

  const overallLevel = getCbeLevel(avgPercentage);

  // Filtered lists for the sub-tabs
  const filteredResults = authorizedResults.filter((res) => {
    if (selectedSubjectFilter === 'all') return true;
    return (res.subjectId || 'mathematics') === selectedSubjectFilter;
  });

  const filteredSubmissions = authorizedSubmissions.filter((sub) => {
    if (selectedSubjectFilter === 'all') return true;
    const title = (sub.questionStem || '').toLowerCase();
    if (selectedSubjectFilter === 'integrated_science') {
      return title.includes('safety') || title.includes('hazard') || title.includes('cell') || title.includes('science');
    }
    if (selectedSubjectFilter === 'pre_technical') {
      return title.includes('technical') || title.includes('workshop') || title.includes('drawing') || title.includes('tool') || title.includes('brass');
    }
    return !title.includes('safety') && !title.includes('workshop') && !title.includes('technical') && !title.includes('science');
  });

  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const handleDownloadPdf = () => {
    try {
      setIsExportingPdf(true);
      const doc = generateKnecLearnerResultsPdf({
        studentName: 'Amani Mwangi',
        admissionNo: 'JSS-2026-084',
        grade: 7,
        schoolName: 'NAIROBI ELITE JUNIOR ACADEMY',
        term: 'TERM 1',
        year: '2026',
        results: authorizedResults,
        assignedSubjects,
        overallMastery: avgPercentage,
      });
      doc.save(`KNEC_Learner_Results_Amani_Mwangi.pdf`);
    } catch (err) {
      console.error('Failed to generate KNEC learner results PDF:', err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      {/* 1. Compact Top Strip with Only Necessities */}
      <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
            <Award className="w-3.5 h-3.5 text-amber-300" />
            CBE Portfolio
          </span>
          <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
            Aggregated Assessment Summary
          </h1>
          <span className="text-xs text-blue-200 hidden md:inline font-mono">
            · {avgPercentage}% Aggregate ({overallLevel.label.split(' ')[0]})
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExportingPdf}
            className="px-3.5 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-95 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer transition-all border border-emerald-400/30 disabled:opacity-50"
            title="Download KNEC printable learner results sheet"
          >
            {isExportingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
            ) : (
              <FileDown className="w-3.5 h-3.5 text-emerald-200" />
            )}
            <span>PDF (KNEC)</span>
          </button>
        </div>
      </div>

      {/* Aggregate Stats 4-Metric Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="waza-card p-3 bg-white rounded-2xl border border-blue-100 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-500 font-bold block uppercase">Tracks</span>
            <span className="text-base font-black text-slate-900 mt-0.5 block">{assignedSubjects.length} Areas</span>
          </div>
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs">
            {assignedSubjects.length}
          </div>
        </div>

        <div className="waza-card p-3 bg-white rounded-2xl border border-indigo-100 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-500 font-bold block uppercase">Timed Tests</span>
            <span className="text-base font-black text-slate-900 mt-0.5 block">{authorizedResults.length} Completed</span>
          </div>
          <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs">
            {authorizedResults.length}
          </div>
        </div>

        <div className="waza-card p-3 bg-white rounded-2xl border border-cyan-100 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-500 font-bold block uppercase">Scans</span>
            <span className="text-base font-black text-slate-900 mt-0.5 block">{authorizedSubmissions.length} Verified</span>
          </div>
          <div className="w-8 h-8 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center font-bold text-xs">
            {authorizedSubmissions.length}
          </div>
        </div>

        <div className="waza-card p-3 bg-white rounded-2xl border border-emerald-100 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-500 font-bold block uppercase">Mastery</span>
            <span className="text-base font-black text-emerald-700 mt-0.5 block">
              {authorizedResults.filter((r) => hasMastery(r.percentage)).length} Gates
            </span>
          </div>
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">
            ✓
          </div>
        </div>
      </div>

      {/* 2. Top-Level Tab Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <button
            type="button"
            onClick={() => setActiveViewTab('overview')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeViewTab === 'overview'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Subject Competency Cards
          </button>
          <button
            type="button"
            onClick={() => setActiveViewTab('assessments')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeViewTab === 'assessments'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Standardized Tests ({authorizedResults.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveViewTab('handwritten')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeViewTab === 'handwritten'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Handwritten Portfolio ({authorizedSubmissions.length})
          </button>
        </div>

        {/* Dynamic Subject Filter (strictly restricted to assignedSubjects) */}
        {assignedSubjects.length > 1 && (
          <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-2xl shadow-xs">
            <button
              type="button"
              onClick={() => setSelectedSubjectFilter('all')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                selectedSubjectFilter === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Enrolled ({assignedSubjects.length})
            </button>
            {assignedSubjects.map((subId) => {
              const cfg = SUBJECT_CONFIG[subId];
              return (
                <button
                  key={subId}
                  type="button"
                  onClick={() => setSelectedSubjectFilter(subId)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                    selectedSubjectFilter === subId
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-blue-700'
                  }`}
                >
                  {cfg?.name || subId}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. VIEW 1: Subject Competency Matrix Overview Cards */}
      {activeViewTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {assignedSubjects.map((subId) => {
              const cfg = SUBJECT_CONFIG[subId];
              if (!cfg) return null;
              const Icon = cfg.icon;

              // Compute subject-specific stats
              const subResults = authorizedResults.filter((r) => (r.subjectId || 'mathematics') === subId);
              const subAvg =
                subResults.length > 0
                  ? Math.round(subResults.reduce((acc, r) => acc + r.percentage, 0) / subResults.length)
                  : 80;
              const subLevel = getCbeLevel(subAvg);

              return (
                <div
                  key={subId}
                  className="waza-card p-6 bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3.5">
                    {/* Header with Icon and Mastery */}
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-blue-700" />
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-mono font-black text-slate-900">{subAvg}%</span>
                        <span className="block text-[10px] text-slate-400 font-bold uppercase">Mastery</span>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-base font-black text-slate-900">{cfg.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{cfg.leadStrand}</p>
                    </div>

                    <div className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-100 flex items-center justify-between">
                      <span>Faculty Lead:</span>
                      <span className="font-semibold text-slate-800">{cfg.teacher}</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                        <span>CBE Level</span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${subLevel.badge}`}>
                          {subLevel.label.split(' ')[0]}
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500 bg-blue-600"
                          style={{ width: `${subAvg}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Actions for this subject */}
                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigateToPractice && onNavigateToPractice(subId)}
                      className="flex-1 py-2 px-2.5 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Dumbbell className="w-3.5 h-3.5" />
                      <span>Practice</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateToAssessments && onNavigateToAssessments(subId)}
                      className="flex-1 py-2 px-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      <span>Assess</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. VIEW 2: Standardized Assessment Attempts Table */}
      {activeViewTab === 'assessments' && (
        <div className="waza-card p-6 bg-white rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              Authorized Standardized Assessment Records
            </h3>
            <span className="text-xs text-slate-500 font-medium font-mono">
              {filteredResults.length} test records
            </span>
          </div>

          {filteredResults.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {filteredResults.map((res) => {
                const subId = (res.subjectId || 'mathematics') as SubjectId;
                const cfg = SUBJECT_CONFIG[subId] || SUBJECT_CONFIG['mathematics'];
                const isMastered = hasMastery(res.percentage);

                return (
                  <div
                    key={res.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{res.assessmentTitle}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${cfg.badgeColor}`}>
                          {cfg.name}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isMastered
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {isMastered ? `Mastered (≥${MASTERY_THRESHOLDS.exceeding}%)` : `Needs Revision (<${MASTERY_THRESHOLDS.exceeding}%)`}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-3">
                        <span>Completed: {new Date(res.completedAt).toLocaleDateString()}</span>
                        <span>·</span>
                        <span>Duration: {Math.round(res.timeSpentSeconds / 60) || 1} mins</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-xl font-mono font-black text-blue-700">{res.percentage}%</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {res.score} / {res.totalMarks} marks
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigateToLearn && onNavigateToLearn(subId)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                      >
                        Review
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-500">
              No completed assessments found for this filter.
            </div>
          )}
        </div>
      )}

      {/* 5. VIEW 3: Handwritten Paper Submissions & Computer Vision Feedback */}
      {activeViewTab === 'handwritten' && (
        <div className="waza-card p-6 bg-white rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Authorized Handwritten Portfolio &amp; Vision Audits
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Physical exercise book workings scanned and validated by AI and teachers.
              </p>
            </div>
            <span className="text-xs font-bold text-blue-700">
              {filteredSubmissions.length} Submissions
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSubmissions.map((sub) => (
              <div
                key={sub.id}
                className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 truncate max-w-[200px]">
                    {sub.questionStem}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      sub.isCorrect
                        ? 'bg-emerald-50 text-emerald-700'
                        : sub.errorClassification === 'arithmetic_slip'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {sub.isCorrect ? 'Full Marks' : sub.errorClassification?.replace('_', ' ') || 'Reviewed'}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 font-mono">
                  <div className="text-[10px] font-sans font-bold text-slate-500 uppercase">
                    Extracted Steps:
                  </div>
                  {sub.extractedWorking?.slice(0, 3).map((st, idx) => (
                    <div key={idx} className="text-slate-600 text-[11px] truncate">
                      {idx + 1}. {st}
                    </div>
                  )) || <div className="text-slate-400">Pencil steps analyzed</div>}
                </div>

                <div className="text-xs text-slate-600 italic bg-blue-50/60 p-2.5 rounded-xl border border-blue-100">
                  "{sub.aiFeedback}"
                </div>

                {sub.teacherComment && (
                  <div className="text-[11px] text-blue-900 font-medium">
                    Teacher remark: <span className="font-semibold">{sub.teacherComment}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
