import { MASTERY_THRESHOLDS, hasMastery } from '../../config/mastery';
import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  Clock,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Award,
  ArrowRight,
  Printer,
  ChevronRight,
  ShieldAlert,
  Calculator,
  Wrench,
  FlaskConical,
  RotateCcw,
  BookOpen,
  FileText,
  TrendingUp,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';
import { Question, SubjectId, Grade, AssessmentResult } from '../../types/waza';
import { MathRenderer } from './MathRenderer';
import { SourceFigure, SourceTables } from './CurriculumSourceVisuals';
import { LessonPreparationChecklist } from './LessonPreparationChecklist';

interface LearnerAssessmentsProps {
  questions: Question[];
  currentSubject: SubjectId;
  grade: Grade;
  onRecordResult: (res: AssessmentResult) => void;
  assignedSubjects?: SubjectId[];
  onSubjectChange?: (sub: SubjectId) => void;
  learnerId?: string;
  learnerName?: string;
}

const SUBJECT_METADATA: Record<
  SubjectId,
  { name: string; icon: any; color: string }
> = {
  mathematics: { name: 'Mathematics', icon: Calculator, color: 'blue' },
  pre_technical: { name: 'Pre-Technical Studies', icon: Wrench, color: 'slate' },
  integrated_science: { name: 'Integrated Science', icon: FlaskConical, color: 'teal' },
};

export const LearnerAssessments: React.FC<LearnerAssessmentsProps> = ({
  questions,
  currentSubject,
  grade,
  onRecordResult,
  assignedSubjects = [],
  onSubjectChange,
  learnerId = '',
  learnerName = '',
}) => {
  const isAuthorized = assignedSubjects.includes(currentSubject);

  const [testState, setTestState] = useState<'idle' | 'taking' | 'completed'>('idle');
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes (600s)
  const [finalScore, setFinalScore] = useState<AssessmentResult | null>(null);
  const [showPreparationChecklist, setShowPreparationChecklist] = useState(false);

  // Formal assessment may use only the authenticated subject/grade's published
  // assessment items whose answer keys are sufficient for safe automatic marking.
  const eligibleAssessmentQuestions = questions
    .filter((q) =>
      q.subjectId === currentSubject &&
      q.grade === grade &&
      q.sourceBlockType === 'assessment' &&
      (q.status === 'approved' || q.status === 'published') &&
      q.questionType !== 'structured' &&
      (
        (q.questionType === 'multiple_choice' && Boolean(q.correctOptionId) && q.options?.some((option) => option.id === q.correctOptionId)) ||
        (q.questionType === 'short_answer' && Boolean(q.acceptedAnswers?.some((answer) => answer.trim())))
      )
    );
  // Keep each formal assessment focused on one published subtopic so its
  // preparation checklist and learner feedback accurately match the questions.
  const assessmentFocusSubtopic = eligibleAssessmentQuestions[0]?.subStrand || '';
  const testQuestions = eligibleAssessmentQuestions
    .filter((question) => question.subStrand === assessmentFocusSubtopic)
    .slice(0, 5);

  const currentMeta = SUBJECT_METADATA[currentSubject] || SUBJECT_METADATA['mathematics'];
  const SubjectIcon = currentMeta.icon;

  useEffect(() => {
    let timer: any;
    if (testQuestions.length === 0) {
      if (testState === 'taking') setTestState('idle');
      return;
    }
    if (testState === 'taking' && timeLeft > 0) {
      timer = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    } else if (testState === 'taking' && timeLeft <= 0) {
      handleFinishAssessment();
    }
    return () => clearInterval(timer);
  }, [testState, timeLeft, testQuestions.length]);

  const beginAssessment = () => {
    setShowPreparationChecklist(false);
    setAnswers({});
    setTimeLeft(600);
    setCurrentQIndex(0);
    setTestState('taking');
  };

  const handleStart = () => {
    setShowPreparationChecklist(true);
  };

  const handleSelectOption = (qId: string, val: string) => {
    setAnswers((prev) => ({ ...prev, [qId]: val }));
  };

  const handleFinishAssessment = () => {
    let score = 0;
    const weak: string[] = [];

    testQuestions.forEach((q) => {
      const ans = answers[q.id]?.trim().toLowerCase().replace(/,/g, '');
      let isCorrect = false;
      if (q.questionType === 'multiple_choice') {
        isCorrect = answers[q.id] === q.correctOptionId;
      } else {
        isCorrect = (q.acceptedAnswers || []).some(
          (a) => a.toLowerCase().replace(/,/g, '') === ans
        );
      }

      if (isCorrect) {
        score += 1;
      } else {
        if (!weak.includes(q.subStrand)) weak.push(q.subStrand);
      }
    });

    const pct = Math.round((score / (testQuestions.length || 1)) * 100);
    const result: AssessmentResult = {
      id: `res-${Date.now()}`,
      assessmentId: 'asm-1',
      assessmentTitle: `Grade ${grade} ${currentSubject.replace('_', ' ')} Milestone Assessment`,
      subjectId: currentSubject,
      learnerId,
      learnerName: learnerName.trim() || 'Learner',
      score,
      totalMarks: testQuestions.length,
      percentage: pct,
      timeSpentSeconds: 600 - timeLeft,
      completedAt: new Date().toISOString(),
      conceptScores: [
        { conceptTitle: `${currentSubject.replace('_', ' ')} Core Competencies`, score, total: testQuestions.length },
      ],
      weakAreas: weak,
      remediationRecommended: !hasMastery(pct),
    };

    setFinalScore(result);
    setTestState('completed');
    onRecordResult(result);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (!isAuthorized) {
    return (
      <div className="waza-card p-8 sm:p-12 text-center bg-white rounded-3xl border border-rose-200 shadow-sm max-w-xl mx-auto space-y-4 my-8">
        <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto text-xl font-bold">🔒</div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-slate-900">Milestone Assessment Restricted</h2>
          <p className="text-xs text-slate-600 leading-relaxed">You do not have active enrollment access for <strong>{currentSubject}</strong> assessments.</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          {assignedSubjects.map((sub) => (
            <button key={sub} onClick={() => onSubjectChange && onSubjectChange(sub)} className="px-3.5 py-1.5 bg-blue-50 text-blue-700 font-bold text-xs rounded-xl border border-blue-200 hover:bg-blue-100 cursor-pointer">
              Take {sub.replace('_', ' ')} Assessment
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (!learnerId.trim()) {
    return <div className="waza-card max-w-2xl mx-auto my-8 p-8 bg-white rounded-3xl border border-slate-200 text-center"><h2 className="text-lg font-bold text-slate-900">Sign in to take an assessment</h2><p className="mt-2 text-sm text-slate-600">Your results are attached to your authenticated learner account.</p></div>;
  }

  if (testQuestions.length === 0) {
    return (
      <div className="waza-card max-w-3xl mx-auto my-8 p-8 sm:p-12 bg-white rounded-3xl border border-slate-200 shadow-sm text-center space-y-4">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 text-blue-700 flex items-center justify-center"><ShieldCheck className="w-7 h-7" /></div>
        <h2 className="text-xl font-black text-slate-900">Assessment is being prepared</h2>
        <p className="text-sm leading-relaxed text-slate-600">There are no approved, published assessment questions with complete answer keys for Grade {grade} {currentMeta.name} yet. Questions are made available only after their answers and any required visuals have been reviewed.</p>
      </div>
    );
  }

  // Taking Test State
  if (testState === 'taking') {
    const q = testQuestions[currentQIndex];
    return (
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        {/* Controlled Assessment Top Bar */}
        <div className="waza-card p-4 sm:p-5 bg-slate-900 text-white rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl border border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold shrink-0">
              <ShieldAlert className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Controlled CBE Assessment Mode</div>
              <div className="text-xs text-slate-300">
                Grade {grade} · {currentMeta.name} Milestone Assessment (AI Hints Restricted)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 self-end sm:self-auto">
            <div className="flex items-center gap-2 font-mono text-base sm:text-lg font-bold text-amber-300 bg-white/10 px-4 py-2 rounded-2xl border border-white/10">
              <Clock className="w-5 h-5" />
              <span>{formatTime(timeLeft)}</span>
            </div>
            <button
              onClick={handleFinishAssessment}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer transition-colors"
            >
              Finish Early
            </button>
          </div>
        </div>

        {/* Question Area */}
        <div className="waza-card p-6 sm:p-8 space-y-6 bg-white rounded-3xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 text-xs">
            <span className="font-bold text-blue-700 font-mono bg-blue-50 px-2.5 py-1 rounded-lg">
              Question {currentQIndex + 1} of {testQuestions.length}
            </span>
            <span className="text-slate-500 font-medium">
              {q?.subStrand || 'Curriculum Item'}
            </span>
          </div>

          <div className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed">
            {q?.stem ? <MathRenderer text={q.stem} /> : null}
          </div>
          {q?.figureDescriptions?.map((spec, index) => <SourceFigure key={q.id + '-figure-' + index} spec={spec} page={q.sourcePage} />)}
          {q?.sourceTables?.length ? <SourceTables tables={q.sourceTables} /> : null}

          {q?.questionType === 'multiple_choice' && q?.options ? (
            <div className="space-y-3">
              {q.options.map((opt, idx) => {
                const isSelected = answers[q.id] === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => handleSelectOption(q.id, opt.id)}
                    className={`w-full text-left p-4 rounded-2xl border text-xs sm:text-sm transition-all flex items-center justify-between gap-3 min-h-[50px] cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold ring-2 ring-blue-500/20'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-xl bg-slate-100 font-mono font-bold flex items-center justify-center text-xs text-slate-700 shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt.text}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">Enter Your Answer:</label>
              <input
                type="text"
                value={answers[q?.id || ''] || ''}
                onChange={(e) => handleSelectOption(q?.id || '', e.target.value)}
                placeholder="Enter exact answer..."
                className="w-full px-4 py-3 text-sm bg-white border border-slate-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          {/* Nav Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              disabled={currentQIndex === 0}
              onClick={() => setCurrentQIndex((i) => i - 1)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>

            {currentQIndex < testQuestions.length - 1 ? (
              <button
                onClick={() => setCurrentQIndex((i) => i + 1)}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Next Item
              </button>
            ) : (
              <button
                onClick={handleFinishAssessment}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer flex items-center gap-2"
              >
                <span>Submit Assessment</span>
                <CheckSquare className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Completed Test State
  if (testState === 'completed' && finalScore) {
    const isMastered = hasMastery(finalScore.percentage);
    return (
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
              <Award className="w-3.5 h-3.5 text-amber-300" />
              Verified Completed
            </span>
            <h1 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
              {finalScore.assessmentTitle}
            </h1>
          </div>

          <button
            onClick={() => setTestState('idle')}
            className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs rounded-xl shadow-xs transition-colors shrink-0 self-end sm:self-auto cursor-pointer"
          >
            Catalog
          </button>
        </div>

        {/* Score Card */}
        <div className="waza-card p-6 sm:p-8 bg-white rounded-3xl border border-blue-100/90 shadow-xs space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="text-[11px] text-slate-500 font-bold uppercase">Raw Score</div>
              <div className="text-3xl font-black font-mono text-slate-900 mt-1">
                {finalScore.score} / {finalScore.totalMarks}
              </div>
            </div>

            <div className="p-4 bg-blue-50 rounded-2xl border border-blue-200">
              <div className="text-[11px] text-blue-700 font-bold uppercase">CBE Percentage</div>
              <div className="text-3xl font-black font-mono text-blue-800 mt-1">
                {finalScore.percentage}%
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="text-[11px] text-slate-500 font-bold uppercase">Time Spent</div>
              <div className="text-3xl font-black font-mono text-slate-900 mt-1">
                {formatTime(finalScore.timeSpentSeconds)}
              </div>
            </div>
          </div>

          {finalScore.weakAreas.length > 0 && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-950 space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-amber-800">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <span>Targeted Revision Recommended</span>
              </div>
              <p>
                Focus adaptive practice on: <strong className="font-semibold">{finalScore.weakAreas.join(', ')}</strong>.
              </p>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={handleStart}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer flex items-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retake Milestone</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Idle State (Catalog & Schedule)
  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      <LessonPreparationChecklist
        open={showPreparationChecklist}
        mode="assessment"
        subject={currentSubject}
        grade={grade}
        strand={testQuestions[0]?.strand || 'Published curriculum'}
        subtopic={testQuestions[0]?.subStrand || 'Published assessment subtopic'}
        onContinue={beginAssessment}
        onClose={() => setShowPreparationChecklist(false)}
      />
      {/* 1. Compact Top Strip with Only Necessities */}
      <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Subject Switcher & Title */}
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1 p-0.5 bg-white/15 rounded-xl border border-white/20 shrink-0">
            {assignedSubjects.map((subId) => {
              const meta = SUBJECT_METADATA[subId];
              if (!meta) return null;
              const Icon = meta.icon;
              const isSelected = currentSubject === subId;

              return (
                <button
                  key={subId}
                  type="button"
                  onClick={() => onSubjectChange && onSubjectChange(subId)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-blue-100 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{meta.name}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 truncate">
            <span className="text-white/40 hidden sm:inline">·</span>
            <h1 className="text-xs sm:text-sm font-bold text-white tracking-tight truncate">
              {currentMeta.name} Formal Assessments
            </h1>
          </div>
        </div>

        {/* Right: Quick Start Action */}
        <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
          <button
            onClick={handleStart}
            className="px-3.5 py-1.5 bg-white text-blue-700 hover:bg-blue-50 text-xs font-bold rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
          >
            <span>Start Test</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 4-Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="waza-card p-3 bg-white rounded-2xl border border-blue-100 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-500">Tests</div>
            <div className="text-lg font-black text-slate-900 font-mono">1 Active</div>
          </div>
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <FileText className="w-4 h-4" />
          </div>
        </div>

        <div className="waza-card p-3 bg-white rounded-2xl border border-cyan-100 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-500">Duration</div>
            <div className="text-lg font-black text-slate-900 font-mono">10 Mins</div>
          </div>
          <div className="w-8 h-8 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        <div className="waza-card p-3 bg-white rounded-2xl border border-amber-100 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-500">Pass Target</div>
            <div className="text-lg font-black text-slate-900 font-mono">&gt;= {MASTERY_THRESHOLDS.exceeding}%</div>
          </div>
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Award className="w-4 h-4" />
          </div>
        </div>

        <div className="waza-card p-3 bg-white rounded-2xl border border-emerald-100 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-500">Integrity</div>
            <div className="text-lg font-black text-slate-900 font-mono">Verified</div>
          </div>
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* 2. REORGANIZED EXPANSIVE 12-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT PRIMARY CATALOG (8 COLS) */}
        <div className="xl:col-span-8 space-y-6">
          <div className="flex items-center justify-between pb-2 border-b border-blue-100">
            <div>
              <h2 className="text-xl font-bold text-slate-900 capitalize">
                Available {currentMeta.name} Examinations
              </h2>
              <p className="text-xs text-slate-500">
                Formal evaluations for Grade {grade} Term 1 CBE
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Active Milestone Card */}
            <div className="waza-card p-6 flex flex-col justify-between space-y-4 border-blue-200 bg-gradient-to-br from-white to-blue-50/40 shadow-xs">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">Milestone 1</span>
                  <span className="text-[11px] bg-blue-100 text-blue-800 font-semibold px-2 py-0.5 rounded-full">
                    Assigned
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Grade {grade} {currentMeta.name} Milestone Assessment
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {testQuestions.length} reviewed questions focused on {testQuestions[0]?.subStrand || 'the available subtopic'}. Timed at 10 minutes. Requires {MASTERY_THRESHOLDS.exceeding}% to achieve Concept Mastery.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <div className="text-xs text-slate-500 font-medium">10 mins · {testQuestions.length} items</div>
                <button
                  onClick={handleStart}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Begin Now</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* End of Term Exam Card (Locked) */}
            <div className="waza-card p-6 flex flex-col justify-between space-y-4 opacity-70 bg-slate-50/80 border-slate-200 shadow-xs">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-mono font-bold">End-of-Term</span>
                  <span className="text-[11px] bg-slate-200 text-slate-600 font-semibold px-2 py-0.5 rounded-full">
                    Unlocks in Term 2
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-800">
                  Comprehensive Strand Examination
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Standardized summative evaluation testing all sub-strands across the term with KNEC formatting.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <div className="text-xs text-slate-400 font-medium">45 mins · 30 items</div>
                <button disabled className="px-4 py-2 bg-slate-200 text-slate-400 text-xs font-bold rounded-xl cursor-not-allowed">
                  Locked
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COMPANION DECK (4 COLS) */}
        <div className="xl:col-span-4 space-y-5">
          {/* Assessment Protocol Card */}
          <div className="waza-card p-5 bg-white rounded-3xl border border-blue-100/90 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              <span>Assessment Rules &amp; Protocols</span>
            </div>
            <ul className="space-y-2 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <span className="text-blue-600 font-bold">•</span>
                <span>Timed session with automatic submission upon clock expiry.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 font-bold">•</span>
                <span>AI Hints and step-by-step solver disabled during testing.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 font-bold">•</span>
                <span>Results immediately archived in KNEC competency log.</span>
              </li>
            </ul>
          </div>

          {/* KNEC Grading Reference */}
          <div className="waza-card p-5 bg-gradient-to-br from-blue-50/70 to-indigo-50/40 rounded-3xl border border-blue-200 shadow-xs space-y-3">
            <div className="text-xs font-bold text-blue-950 flex items-center gap-2">
              <Award className="w-4 h-4 text-blue-600" />
              <span>KNEC CBE Performance Bands</span>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-emerald-800 font-semibold bg-emerald-50 p-2 rounded-xl border border-emerald-200">
                <span>EE · Exceeding Expectation</span>
                <span className="font-mono font-bold">{MASTERY_THRESHOLDS.exceeding}% - 100%</span>
              </div>
              <div className="flex items-center justify-between text-blue-800 font-semibold bg-blue-50 p-2 rounded-xl border border-blue-200">
                <span>ME · Meeting Expectation</span>
                <span className="font-mono font-bold">{MASTERY_THRESHOLDS.meeting}% - {MASTERY_THRESHOLDS.exceeding - 1}%</span>
              </div>
              <div className="flex items-center justify-between text-amber-800 font-semibold bg-amber-50 p-2 rounded-xl border border-amber-200">
                <span>AE · Approaching Expectation</span>
                <span className="font-mono font-bold">40% - {MASTERY_THRESHOLDS.meeting - 1}%</span>
              </div>
              <div className="flex items-center justify-between text-rose-800 font-semibold bg-rose-50 p-2 rounded-xl border border-rose-200">
                <span>BE · Below Expectation</span>
                <span className="font-mono font-bold">0% - 39%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
