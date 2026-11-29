import { MASTERY_THRESHOLDS } from '../../config/mastery';
import React, { useState } from 'react';
import {
  TrendingUp,
  Award,
  Flame,
  CheckCircle2,
  Lock,
  Star,
  Calendar,
  Sparkles,
  Calculator,
  Wrench,
  FlaskConical,
  User,
  Building,
  ShieldCheck,
  Printer,
  ChevronRight,
  Shield,
  Layers,
  BookOpen,
} from 'lucide-react';
import { LearnerMasteryRecord, Unit, JuniorEliteStats, Grade, Badge, SubjectId, AssessmentResult, HandwrittenSubmission } from '../../types/waza';
import { AssessmentReportModal, AssessmentReportData } from '../common/AssessmentReportModal';
import { PrintReport } from '../common/PrintReport';

interface LearnerProgressProps {
  units: Unit[];
  masteryList: LearnerMasteryRecord[];
  jeafStats: JuniorEliteStats;
  points: number;
  grade: Grade;
  badges: Badge[];
  onSelectBadge: (b: Badge) => void;
  onSimulateMilestone?: (type: 'concept' | 'streak' | 'fractions' | 'mistake') => void;
  assignedSubjects?: SubjectId[];
  learnerId?: string;
  learnerName?: string;
  admissionNo?: string;
  schoolName?: string;
  assessmentResults?: AssessmentResult[];
  submissions?: HandwrittenSubmission[];
}

export const LearnerProgress: React.FC<LearnerProgressProps> = ({
  units,
  masteryList,
  jeafStats,
  points,
  grade,
  badges,
  onSelectBadge,
  assignedSubjects = ['mathematics'],
  learnerId = '',
  learnerName = '',
  admissionNo = '',
  schoolName = '',
  assessmentResults = [],
  submissions = [],
}) => {
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const learnerRecords = learnerId ? masteryList.filter((record) => record.learnerId === learnerId) : [];
  const recordedScores = learnerRecords.map((record) => Math.max(0, Math.min(100, Number(record.score) || 0)));
  const overallMastery = recordedScores.length ? Math.round(recordedScores.reduce((sum, score) => sum + score, 0) / recordedScores.length) : 0;
  const levelFor = (score: number): 'EE (Exceeding Expectation)' | 'ME (Meeting Expectation)' | 'AE (Approaching Expectation)' | 'BE (Below Expectation)' =>
    score >= MASTERY_THRESHOLDS.exceeding ? 'EE (Exceeding Expectation)' : score >= MASTERY_THRESHOLDS.meeting ? 'ME (Meeting Expectation)' : score >= 40 ? 'AE (Approaching Expectation)' : 'BE (Below Expectation)';
  const learnerProfile = {
    fullName: learnerName || 'Learner',
    admissionNo: admissionNo || 'Not recorded',
    assignedClass: `Grade ${grade}`,
    schoolName: schoolName || 'School not recorded',
    academicYear: 'Current academic year',
    overallMastery,
    competencyLevel: recordedScores.length ? levelFor(overallMastery).replace(/ \(.*\)/, '') : 'No saved mastery data yet',
  };
  const subjectNames: Record<SubjectId, string> = {
    mathematics: 'Mathematics',
    pre_technical: 'Pre-Technical Studies',
    integrated_science: 'Integrated Science',
  };
  const subjectIcons: Record<SubjectId, typeof Calculator> = {
    mathematics: Calculator,
    pre_technical: Wrench,
    integrated_science: FlaskConical,
  };
  const reportSubjects = assignedSubjects.map((subjectId) => {
    const subjectUnits = units.filter((unit) => unit.subjectId === subjectId && unit.grade === grade);
    const concepts = subjectUnits.flatMap((unit) => unit.concepts.map((concept) => ({ concept, unit })));
    const conceptScores = concepts.map(({ concept }) => learnerRecords.find((record) => record.conceptId === concept.id))
      .filter((record): record is LearnerMasteryRecord => Boolean(record));
    const score = conceptScores.length
      ? Math.round(conceptScores.reduce((sum, record) => sum + Math.max(0, Math.min(100, Number(record.score) || 0)), 0) / conceptScores.length)
      : 0;
    return {
      subjectId,
      name: subjectNames[subjectId],
      teacher: 'Not recorded',
      icon: subjectIcons[subjectId],
      score,
      hasData: conceptScores.length > 0,
      evaluation: conceptScores.length ? `${conceptScores.length} curriculum concepts have saved mastery records.` : 'No saved mastery records are available for this subject yet.',
      color: subjectId === 'mathematics' ? 'blue' : subjectId === 'pre_technical' ? 'slate' : 'teal',
      strandsEvaluated: concepts.filter(({ concept }) => learnerRecords.some((record) => record.conceptId === concept.id)).map(({ concept, unit }) => {
        const record = learnerRecords.find((item) => item.conceptId === concept.id)!;
        const conceptScore = Math.max(0, Math.min(100, Number(record.score) || 0));
        return { strand: `${unit.strand}: ${concept.title}`, score: conceptScore, level: levelFor(conceptScore).split(' ')[0], comment: `Based on ${record.attemptsCount} saved attempt(s).` };
      }),
    };
  });
  const reportData: AssessmentReportData = {
    studentName: learnerProfile.fullName,
    admissionNo: learnerProfile.admissionNo,
    grade,
    stream: '',
    schoolName: learnerProfile.schoolName,
    academicTerm: 'Current academic year',
    reportDate: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    overallMastery,
    overallLevel: levelFor(overallMastery),
    subjects: reportSubjects.map((subject) => ({
      name: subject.name,
      score: subject.score,
      level: levelFor(subject.score).split(' ')[0],
      strandsEvaluated: subject.strandsEvaluated,
      teacherName: 'Not recorded',
      teacherRemark: subject.hasData ? 'Generated from saved learner mastery records.' : 'No saved assessment data is available yet.',
    })),
    coreValues: [],
    generalTeacherRemarks: recordedScores.length ? 'This report reflects saved learner mastery records.' : 'No saved learner mastery records were available when this report was generated.',
    headteacherSignature: '',
  };
  const assignedSubjectsReport = reportSubjects;

  const SUBJECT_NAME_MAP: Record<string, SubjectId> = {
    'Mathematics': 'mathematics',
    'Pre-Technical Studies': 'pre_technical',
    'Integrated Science': 'integrated_science',
  };

  const filteredSubjectsReport = assignedSubjectsReport.filter((s) =>
    assignedSubjects.includes(SUBJECT_NAME_MAP[s.name])
  );

  const unlockedBadges = badges.filter((b) => b.unlocked);

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-300">
      {/* 1. Compact Top Strip with Only Necessities */}
      <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-pulse" />
            {learnerProfile.assignedClass} · {learnerProfile.schoolName}
          </span>
          <h1 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
            {learnerProfile.fullName}
          </h1>
          <span className="text-xs text-blue-200 hidden md:inline font-mono">
            · Adm: {learnerProfile.admissionNo}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-auto">
          <span className="text-xs font-mono font-bold px-2.5 py-1 bg-white/15 text-emerald-300 rounded-xl border border-white/20">
            ● {learnerProfile.competencyLevel}
          </span>
          <PrintReport
            onClick={() => setIsReportModalOpen(true)}
            variant="primary"
            label="Print Report"
            size="sm"
          />
        </div>
      </div>

      {/* 4-Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="waza-card p-3 bg-white rounded-2xl border border-blue-100 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-500">Overall Mastery</div>
            <div className="text-lg font-black text-slate-900 font-mono">{recordedScores.length ? `${learnerProfile.overallMastery}%` : '—'}</div>
          </div>
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>

        <div className="waza-card p-3 bg-white rounded-2xl border border-orange-100 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-500">Consistency</div>
            <div className="text-lg font-black text-slate-900 font-mono">{jeafStats.currentStreak} Days</div>
          </div>
          <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
            <Flame className="w-4 h-4 fill-orange-500" />
          </div>
        </div>

        <div className="waza-card p-3 bg-white rounded-2xl border border-purple-100 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-500">JEAF 500</div>
            <div className="text-lg font-black text-slate-900 font-mono">{jeafStats.daysAttended} / 96</div>
          </div>
          <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Award className="w-4 h-4" />
          </div>
        </div>

        <div className="waza-card p-3 bg-white rounded-2xl border border-amber-100 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-500">Points</div>
            <div className="text-lg font-black text-slate-900 font-mono">{points} pts</div>
          </div>
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Star className="w-4 h-4 fill-amber-500" />
          </div>
        </div>
      </div>

      {/* Subject-wise revision priorities and mistakes are consolidated here in Progress. */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="waza-card rounded-2xl border border-amber-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800"><TrendingUp className="h-5 w-5" /></div>
            <div><h2 className="font-bold text-slate-900">Revision priorities by subject</h2><p className="text-xs text-slate-500">Concepts that need another look</p></div>
          </div>
          <div className="space-y-3">
            {assignedSubjects.map((subjectId) => {
              const name = subjectNames[subjectId];
              const records = learnerRecords.filter((record) => (record.subjectId || units.find((unit) => unit.concepts.some((concept) => concept.id === record.conceptId))?.subjectId) === subjectId);
              const weak = records.filter((record) => record.status === 'requires_revision' || record.status === 'repeating' || (record.attemptsCount > 0 && record.score < 70));
              const unitFor = (conceptId: string) => units.find((unit) => unit.concepts.some((concept) => concept.id === conceptId));
              return <div key={subjectId} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <div className="mb-2 flex items-center justify-between gap-2"><span className="text-sm font-semibold text-slate-800">{name}</span><span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">{weak.length} to review</span></div>
                {weak.length ? <ul className="space-y-1.5">{weak.slice(0,4).map((record) => <li key={record.conceptId} className="flex items-start justify-between gap-2 text-xs text-slate-600"><span>{unitFor(record.conceptId)?.concepts.find((concept) => concept.id === record.conceptId)?.title || record.conceptId}{record.weakPoints?.length ? <span className="block text-slate-500">{record.weakPoints.join(' · ')}</span> : null}</span><span className="shrink-0 font-semibold">{record.score}%</span></li>)}</ul> : <p className="text-xs text-slate-500">No saved revision flags for this subject yet.</p>}
              </div>;
            })}
          </div>
        </div>
        <div className="waza-card rounded-2xl border border-rose-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-700"><CheckCircle2 className="h-5 w-5" /></div>
            <div><h2 className="font-bold text-slate-900">Mistakes to learn from</h2><p className="text-xs text-slate-500">Recent incorrect work and assessment weak areas</p></div>
          </div>
          {(() => {
            const incorrectSubmissions = submissions.filter((item) => item.learnerId === learnerId && !item.isCorrect).slice(0,5);
            const weakResults = assessmentResults.filter((result) => result.learnerId === learnerId && (result.weakAreas.length > 0 || result.remediationRecommended)).slice(0,5);
            if (!incorrectSubmissions.length && !weakResults.length) return <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">No saved mistakes or assessment weak areas found yet. Incorrect answers will appear here when recorded.</p>;
            return <div className="space-y-2">{incorrectSubmissions.map((item) => <div key={item.id} className="rounded-xl border border-rose-100 bg-rose-50/70 p-3"><div className="text-xs font-bold text-slate-800">{item.questionStem}</div><div className="mt-1 text-xs text-rose-800">{item.aiFeedback || item.errorClassification.replace(/_/g,' ')}</div><div className="mt-1 text-[10px] text-slate-500">{new Date(item.createdAt).toLocaleDateString()} · Written work</div></div>)}{weakResults.map((result) => <div key={result.id} className="rounded-xl border border-rose-100 bg-rose-50/70 p-3"><div className="text-xs font-bold text-slate-800">{result.assessmentTitle}</div><div className="mt-1 text-xs text-rose-800">{result.weakAreas.join(' · ') || 'Review recommended based on this assessment.'}</div><div className="mt-1 text-[10px] text-slate-500">{result.percentage}% · {new Date(result.completedAt).toLocaleDateString()}</div></div>)}</div>;
          })()}
        </div>
      </section>

      {/* 2. REORGANIZED EXPANSIVE WIDESCREEN WORKSPACE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT / CENTER EVALUATIONS (8 COLS) */}
        <div className="xl:col-span-8 space-y-6">
          <div className="flex items-center justify-between pb-2 border-b border-blue-100">
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Subject Evaluations &amp; Teacher Leads
              </h2>
              <p className="text-xs text-slate-500">
                Official competency evaluations for {learnerProfile.assignedClass}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredSubjectsReport.map((subject) => {
              const Icon = subject.icon;

              return (
                <div
                  key={subject.name}
                  className="waza-card p-5 sm:p-6 bg-white rounded-3xl border border-blue-100/90 shadow-xs flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-blue-600" />
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-800">
                        {subject.hasData ? `${subject.score}% Mastery` : 'No saved data'}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-slate-900">{subject.name}</h3>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Teacher Lead: <span className="text-slate-600 font-medium">{subject.teacher}</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed bg-slate-50/80 p-3 rounded-2xl border border-slate-100">
                      "{subject.evaluation}"
                    </p>
                  </div>

                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-blue-600 h-full rounded-full" style={{ width: `${subject.hasData ? subject.score : 0}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Core Values & Non-Academic Competencies Matrix */}
          <div className="waza-card p-5 sm:p-6 bg-white rounded-3xl border border-blue-100/90 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              CBC Core Competencies &amp; Values Standing
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {reportData.coreValues.map((val) => (
                <div
                  key={val.name}
                  className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-medium text-slate-700">{val.name}</span>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      val.rating === 'Exemplary'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {val.rating}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COMPANION DECK (4 COLS) */}
        <div className="xl:col-span-4 space-y-5">
          {/* Earned Badges Portfolio */}
          <div className="waza-card p-5 bg-white rounded-3xl border border-blue-100/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Competency Badges
              </span>
              <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
                {unlockedBadges.length} Unlocked
              </span>
            </div>

            <div className="space-y-2.5 max-h-[420px] overflow-y-auto no-scrollbar pr-1">
              {unlockedBadges.map((badge) => (
                <div
                  key={badge.id}
                  onClick={() => onSelectBadge(badge)}
                  className="p-3.5 bg-slate-50 hover:bg-blue-50/60 rounded-2xl border border-slate-200/80 transition-colors cursor-pointer flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200/80">
                    <Award className="w-5 h-5 text-amber-500 fill-amber-100" />
                  </div>
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-900 truncate">{badge.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{badge.description}</div>
                    <div className="text-[10px] text-emerald-600 font-medium">✓ Verified Competency</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Printable Assessment Report Modal */}
      <AssessmentReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        data={reportData}
      />
    </div>
  );
};
