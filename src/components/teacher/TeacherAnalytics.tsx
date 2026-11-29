import { MASTERY_THRESHOLDS } from '../../config/mastery';
import React, { useMemo } from 'react';
import { BarChart3, AlertTriangle, CheckCircle2, Users } from 'lucide-react';
import { Unit, LearnerMasteryRecord, HandwrittenSubmission } from '../../types/waza';

interface TeacherAnalyticsProps {
  units: Unit[];
  masteryList?: LearnerMasteryRecord[];
  submissions?: HandwrittenSubmission[];
  assessmentAttempts?: Array<{ id: string; score: number; total_questions: number; percentage: number; submitted_at: string }>;
}

export const TeacherAnalytics: React.FC<TeacherAnalyticsProps> = ({
  units,
  masteryList = [],
  submissions = [],
  assessmentAttempts = [],
}) => {
  const conceptRows = useMemo(() => {
    const byConcept = new Map<string, { title: string; total: number; count: number; attempts: number }>();
    for (const record of masteryList) {
      const unitConcept = units.flatMap((unit) => unit.concepts).find((concept) => concept.id === record.conceptId);
      const title = unitConcept?.title || record.conceptId;
      const row = byConcept.get(record.conceptId) || { title, total: 0, count: 0, attempts: 0 };
      row.total += Math.max(0, Math.min(100, Number(record.score) || 0));
      row.count += 1;
      row.attempts += Math.max(0, Number(record.attemptsCount) || 0);
      byConcept.set(record.conceptId, row);
    }
    return Array.from(byConcept.entries()).map(([id, row]) => ({
      id,
      title: row.title,
      mastery: row.count ? Math.round(row.total / row.count) : 0,
      learners: row.count,
      attempts: row.attempts,
    })).sort((a, b) => a.mastery - b.mastery);
  }, [masteryList, units]);

  const evaluatedLearners = new Set(masteryList.map((item) => item.learnerId)).size;
  const recordedAttempts = masteryList.reduce((sum, item) => sum + Math.max(0, Number(item.attemptsCount) || 0), 0);
  const reviewedWork = submissions.length;
  const correctWork = submissions.filter((item) => item.isCorrect).length;
  const workAccuracy = reviewedWork ? Math.round((correctWork / reviewedWork) * 100) : null;
  const assignedAssessmentCount = assessmentAttempts.length;
  const assignedAssessmentAverage = assignedAssessmentCount
    ? Math.round(assessmentAttempts.reduce((sum, attempt) => sum + Math.max(0, Math.min(100, Number(attempt.percentage) || 0)), 0) / assignedAssessmentCount)
    : null;

  return (
    <div className="space-y-6">
      <div className="waza-card super-admin-overview-hero px-4 py-3 sm:px-5 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BarChart3 className="w-5 h-5 text-cyan-200" />
          <div>
            <h2 className="text-base font-extrabold">Learner Progress & Reports</h2>
            <p className="text-xs text-blue-100">Calculated from saved learner mastery and submitted work</p>
          </div>
        </div>
        <span className="text-xs rounded-lg border border-white/25 bg-white/15 px-3 py-1">Live records</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-3">
        {[
          { label: 'Learners evaluated', value: evaluatedLearners },
          { label: 'Recorded practice attempts', value: recordedAttempts },
          { label: 'Submitted work records', value: reviewedWork },
          { label: 'Submissions scoring above zero', value: workAccuracy === null ? 'No data recorded' : workAccuracy + '%' },
          { label: 'Assigned assessments completed', value: assignedAssessmentCount },
          { label: 'Average assigned assessment score', value: assignedAssessmentAverage === null ? 'No data recorded' : assignedAssessmentAverage + '%' },
        ].map((metric) => (
          <div key={metric.label} className="waza-card p-4 bg-white rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500">{metric.label}</p>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">{metric.value}</p>
          </div>
        ))}
      </div>

      <div className="waza-card p-5 space-y-4 bg-white rounded-2xl border border-slate-200">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-blue-700" />
          <h3 className="text-sm font-bold text-slate-900">Mastery by subtopic</h3>
        </div>
        {conceptRows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center">
            <p className="font-semibold text-slate-700">No learner mastery data recorded yet</p>
            <p className="mt-1 text-xs text-slate-500">Results will appear here after learners complete practice or assessments and mastery is saved.</p>
          </div>
        ) : conceptRows.map((item) => (
          <div key={item.id} className="rounded-xl border border-slate-200 p-3 space-y-2">
            <div className="flex items-start justify-between gap-3 text-xs">
              <span className="font-bold text-slate-900">{item.title}</span>
              <span className="font-mono font-bold text-blue-800 whitespace-nowrap">{item.mastery}% average</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full ${item.mastery >= MASTERY_THRESHOLDS.exceeding ? 'bg-emerald-600' : item.mastery >= MASTERY_THRESHOLDS.meeting ? 'bg-amber-500' : 'bg-rose-600'}`} style={{ width: `${item.mastery}%` }} />
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-500">
              <span>{item.learners} learner record{item.learners === 1 ? '' : 's'}</span>
              <span>{item.attempts} recorded attempts</span>
            </div>
          </div>
        ))}
      </div>

      <div className="waza-card p-5 bg-white rounded-2xl border border-slate-200 space-y-2">
        <div className="flex items-center gap-2">
          {workAccuracy !== null && workAccuracy >= MASTERY_THRESHOLDS.meeting ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-amber-600" />}
          <h3 className="text-sm font-bold text-slate-900">Data coverage</h3>
        </div>
        <p className="text-xs text-slate-600">
          {masteryList.length === 0 && submissions.length === 0 && assessmentAttempts.length === 0
            ? 'No mastery or submitted-work records are available for this view. No sample scores or synthetic failure rates are displayed.'
            : 'Metrics above use saved mastery, subtopic progress, submitted-work, and assigned-assessment attempt records only. Missing metrics are not estimated or filled with test values.'}
        </p>
      </div>
    </div>
  );
};
