import { MASTERY_THRESHOLDS } from '../../config/mastery';
import React, { useState, useMemo, useEffect } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Calculator,
  FlaskConical,
  Wrench,
  Search,
  Eye,
  Layers,
  ArrowRight,
  Lightbulb,
  Award,
  Loader2,
  RotateCcw,
  Sparkles,
  Trophy,
  AlertCircle,
  Check,
  X,
  HelpCircle,
  Compass,
} from 'lucide-react';

import {
  Question,
  SubjectId,
  Grade,
  Unit,
} from '../../types/waza';
import { getTutorHint } from '../../services/aiService';
import type { TopicItem, EnrichedStrandItem } from '../../data/cbcMathematicsCurriculum';
import { SourceFigure, SourceTables } from './CurriculumSourceVisuals';
import { MathRenderer } from './MathRenderer';
import { CurriculumDiagram } from './CurriculumDiagrams';
import { StrandDropdown } from './StrandDropdown';
import { LessonPreparationChecklist } from './LessonPreparationChecklist';

interface LearnerPracticeProps {
  questions: Question[];
  currentSubject: SubjectId;
  grade: Grade;
  onAnswerLogged: (isCorrect: boolean, questionId: string) => void;
  assignedSubjects?: SubjectId[];
  onSubjectChange?: (sub: SubjectId) => void;
  units?: Unit[];
  onNavigateToLearn?: (subjectId: SubjectId, conceptId?: string) => void;
}

const ALL_SUBJECT_REGISTRY: Record<
  SubjectId,
  { id: SubjectId; name: string; shortName: string; icon: any }
> = {
  mathematics: {
    id: 'mathematics',
    name: 'Mathematics',
    shortName: 'Math',
    icon: Calculator,
  },
  integrated_science: {
    id: 'integrated_science',
    name: 'Integrated Science',
    shortName: 'Science',
    icon: FlaskConical,
  },
  pre_technical: {
    id: 'pre_technical',
    name: 'Pre-Technical Studies',
    shortName: 'Pre-Tech',
    icon: Wrench,
  },
};

// Flexible Math Answer Matcher
function checkMathAnswerMatch(
  userInput: string,
  expectedAnswer: string,
  options?: Array<{ label: string; text: string }>
): boolean {
  if (!userInput) return false;
  const cleanUser = userInput.trim().toLowerCase().replace(/,/g, '').replace(/\s+/g, '');
  const cleanExpected = expectedAnswer.trim().toLowerCase().replace(/,/g, '').replace(/\s+/g, '');

  if (!cleanUser) return false;

  // Direct match
  if (cleanUser === cleanExpected) return true;

  // Option letter match (A, B, C, D)
  if (options && options.length > 0) {
    const matchedOpt = options.find((o) => o.label.toLowerCase() === cleanUser);
    if (matchedOpt) {
      if (cleanExpected.toLowerCase() === matchedOpt.label.toLowerCase()) return true;
      if (cleanExpected.includes(matchedOpt.text.toLowerCase().trim())) return true;
    }

    const textOpt = options.find(
      (o) => o.text.toLowerCase().replace(/\s+/g, '') === cleanUser
    );
    if (textOpt && textOpt.label.toLowerCase() === cleanExpected) return true;
  }

  // Fraction equivalence
  if (cleanUser.includes('/') && cleanExpected.includes('/')) {
    const [uNum, uDen] = cleanUser.split('/').map(Number);
    const [eNum, eDen] = cleanExpected.split('/').map(Number);
    if (!isNaN(uNum) && !isNaN(uDen) && !isNaN(eNum) && !isNaN(eDen) && uDen !== 0 && eDen !== 0) {
      if (Math.abs(uNum / uDen - eNum / eDen) < 0.0001) return true;
    }
  }

  // Numerical equivalence
  const numUser = parseFloat(cleanUser);
  const numExpected = parseFloat(cleanExpected);
  if (!isNaN(numUser) && !isNaN(numExpected)) {
    if (Math.abs(numUser - numExpected) < 0.0001) return true;
  }

  // Substring or includes for text answers
  if (cleanExpected.includes(cleanUser) && cleanUser.length >= 2) return true;
  if (cleanUser.includes(cleanExpected)) return true;

  return false;
}

export const LearnerPractice: React.FC<LearnerPracticeProps> = ({
  questions: _incomingQuestions,
  currentSubject,
  grade: _grade,
  onAnswerLogged,
  assignedSubjects = [],
  onSubjectChange,
  units: _units,
  onNavigateToLearn,
}) => {
  const isAuthorized = assignedSubjects.includes(currentSubject);

  // Practice navigation is built solely from reviewed Supabase curriculum.
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [showPreparationChecklist, setShowPreparationChecklist] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState<string>('');

  const curriculum = useMemo<EnrichedStrandItem[]>(() => {
    const strands = new Map<string, Map<string, TopicItem[]>>();
    const visibleUnits = (_units ?? []).filter((unit) =>
      unit.subjectId === currentSubject && unit.grade === _grade && unit.status === 'published'
    );

    for (const unit of visibleUnits) {
      const strandName = unit.strand || unit.title;
      if (!strands.has(strandName)) strands.set(strandName, new Map());
      const subStrands = strands.get(strandName)!;
      const subStrandName = unit.subStrand || unit.title;
      if (!subStrands.has(subStrandName)) subStrands.set(subStrandName, []);
      const topics = subStrands.get(subStrandName)!;

      for (const concept of unit.concepts) {
        const eligibleQuestions = (_incomingQuestions ?? []).filter((question) => {
          const hasAnswer = Boolean(
            question.acceptedAnswers?.some((answer) => answer.trim()) ||
            question.correctOptionId ||
            (question.parts?.length && question.parts.every((part) => Boolean(part.answer?.trim())))
          );
          return question.subjectId === unit.subjectId &&
            question.grade === unit.grade &&
            question.conceptId === concept.id &&
            (question.sourceBlockType === 'practice' || question.sourceBlockType === 'exercise') &&
            (question.status === 'approved' || question.status === 'published') &&
            hasAnswer;
        });

        const questionItems = eligibleQuestions.map((question, index) => {
          const partAnswers = question.parts?.length && question.parts.every((part) => Boolean(part.answer?.trim()))
            ? question.parts.map((part) => part.answer!.trim()).join(', ')
            : null;
          return {
            id: question.id,
            n: index + 1,
            stem: question.stem,
            answer: question.acceptedAnswers?.[0] ?? question.correctOptionId ?? partAnswers,
            solution: question.explanation ? question.explanation.split(/\r?\n/).map((line) => line.trim()).filter(Boolean) : [],
            type: question.questionType === 'multiple_choice' ? 'mcq' as const : 'open' as const,
            options: question.options?.map((option) => ({ label: option.id, text: option.text })),
            parts: question.parts?.map((part) => ({ label: part.label, text: part.text, answer: part.answer })),
            figureDescriptions: question.figureDescriptions ?? [],
            sourceTables: question.sourceTables ?? [],
            sourceFlags: question.sourceFlags ?? [],
            needsFigure: (question.sourceFlags ?? []).includes('needs_figure'),
            sourceBlockType: question.sourceBlockType,
          };
        });

        const blocks: any[] = [];
        const practiceItems = questionItems.filter((item) => item.sourceBlockType === 'practice');
        const exerciseItems = questionItems.filter((item) => item.sourceBlockType === 'exercise');
        if (practiceItems.length) blocks.push({
          id: concept.id + '-practice',
          type: 'practice',
          label: 'Reviewed practice',
          items: practiceItems,
        });
        if (exerciseItems.length) blocks.push({
          id: concept.id + '-exercise',
          type: 'exercise',
          label: 'Reviewed exercises',
          items: exerciseItems,
        });

        topics.push({
          id: concept.id,
          title: concept.title,
          lessonNo: 'Lesson ' + concept.orderIndex,
          summary: concept.description || '',
          narrative: concept.description || '',
          interactiveType: 'none',
          blocks,
        });
      }
    }

    return Array.from(strands.entries()).map(([strandName, subMap], strandIndex) => ({
      id: 'strand-' + strandIndex,
      name: strandName,
      subStrands: Array.from(subMap.entries()).map(([subName, topics], subIndex) => ({
        id: 'sub-' + strandIndex + '-' + subIndex,
        name: subName,
        topics,
      })),
    }));
  }, [_units, _incomingQuestions, currentSubject, _grade]);

  const emptyTopic: TopicItem = {
    id: '',
    title: 'Practice not available',
    lessonNo: '',
    summary: 'No reviewed, answer-key-complete practice questions have been published for this topic yet.',
    narrative: '',
    interactiveType: 'none',
    blocks: [],
  };

  const activeStrand = useMemo(() => {
    return curriculum.find((strand) =>
      strand.subStrands.some((sub) => sub.topics.some((topic) => topic.id === selectedTopicId))
    ) || curriculum[0] || { id: 'empty', name: 'No published curriculum', subStrands: [] };
  }, [selectedTopicId, curriculum]);

  const activeStrandName = activeStrand.name;

  const [expandedSubStrands, setExpandedSubStrands] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    activeStrand.subStrands.forEach((sub, idx) => {
      initial[sub.name] = idx === 0 || sub.topics.some((topic) => topic.id === selectedTopicId);
    });
    return initial;
  });

  useEffect(() => {
    const hasSelectedTopic = curriculum.some((strand) =>
      strand.subStrands.some((sub) => sub.topics.some((topic) => topic.id === selectedTopicId))
    );
    if (!hasSelectedTopic) {
      const firstTopic = curriculum[0]?.subStrands[0]?.topics[0];
      if (firstTopic?.id) setSelectedTopicId(firstTopic.id);
    }
  }, [curriculum, selectedTopicId]);

  useEffect(() => {
    activeStrand.subStrands.forEach((sub) => {
      if (sub.topics.some((topic) => topic.id === selectedTopicId)) {
        setExpandedSubStrands({ [sub.name]: true });
      }
    });
  }, [selectedTopicId, activeStrand]);

  const handleSelectStrand = (strandId: string) => {
    const targetStrand = curriculum.find((strand) => strand.id === strandId);
    if (!targetStrand) return;
    const firstSubStrand = targetStrand.subStrands[0];
    const firstTopic = firstSubStrand?.topics[0];
    if (firstTopic) {
      setSelectedTopicId(firstTopic.id);
      setExpandedSubStrands({ [firstSubStrand.name]: true });
    }
  };

  const authorizedSubjects = useMemo(() => {
    return assignedSubjects
      .map((subId) => ALL_SUBJECT_REGISTRY[subId])
      .filter(Boolean);
  }, [assignedSubjects]);

  const activeSubjectId = authorizedSubjects.some((subject) => subject.id === currentSubject)
    ? currentSubject
    : authorizedSubjects[0]?.id || 'mathematics';

  const activeTopic: TopicItem = useMemo(() => {
    for (const strand of curriculum) {
      for (const sub of strand.subStrands) {
        const found = sub.topics.find((topic) => topic.id === selectedTopicId);
        if (found) return found;
      }
    }
    return activeStrand.subStrands[0]?.topics[0] || emptyTopic;
  }, [selectedTopicId, activeStrand, curriculum]);

  const activeSubStrandName = useMemo(() => {
    for (const strand of curriculum) {
      for (const sub of strand.subStrands) {
        if (sub.topics.some((topic) => topic.id === selectedTopicId)) return sub.name;
      }
    }
    return activeStrand.subStrands[0]?.name || 'No published topic';
  }, [selectedTopicId, activeStrand, curriculum]);

  // Flatten all curriculum topics in current strand to calculate "Next Subtopic"
  const allCurriculumTopics = useMemo(() => {
    return activeStrand.subStrands.flatMap((sub) =>
      sub.topics.map((t) => ({ ...t, subStrandName: sub.name }))
    );
  }, [activeStrand]);

  const currentTopicIndexInCurriculum = allCurriculumTopics.findIndex((t) => t.id === selectedTopicId);
  const nextTopicInCurriculum =
    currentTopicIndexInCurriculum !== -1 && currentTopicIndexInCurriculum + 1 < allCurriculumTopics.length
      ? allCurriculumTopics[currentTopicIndexInCurriculum + 1]
      : null;

  // Extract exercise blocks for this selected concept
  const exerciseBlocks = useMemo(() => {
    return (activeTopic.blocks?.filter((b) => b.type === 'exercise' || b.type === 'practice') || []) as any[];
  }, [activeTopic]);

  // Flatten questions from exercise blocks for sequential one-by-one presentation
  const allQuestions = useMemo(() => {
    const list: any[] = [];
    exerciseBlocks.forEach((b: any) => {
      (b.items || []).forEach((item: any) => {
        list.push({
          ...item,
          blockLabel: b.label,
          instructions: b.instructions,
        });
      });
    });
    return list;
  }, [exerciseBlocks]);

  // Question navigation and attempt states
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [userInputs, setUserInputs] = useState<Record<string, string>>({});
  const [attemptsMap, setAttemptsMap] = useState<Record<string, number>>({});
  const [questionStatusMap, setQuestionStatusMap] = useState<Record<string, 'correct' | 'failed' | 'attempting'>>({});
  const [revealedSolutionsMap, setRevealedSolutionsMap] = useState<Record<string, boolean>>({});
  const [feedbackMap, setFeedbackMap] = useState<Record<string, { type: 'correct' | 'wrong' | 'failed'; message: string }>>({});
  const [hintsMap, setHintsMap] = useState<Record<string, string>>({});
  const [showHintMap, setShowHintMap] = useState<Record<string, boolean>>({});
  const [loadingHintId, setLoadingHintId] = useState<string | null>(null);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  // Reset question sequence when topic changes
  useEffect(() => {
    setCurrentQuestionIndex(0);
    setUserInputs({});
    setAttemptsMap({});
    setQuestionStatusMap({});
    setRevealedSolutionsMap({});
    setFeedbackMap({});
    setHintsMap({});
    setShowHintMap({});
    setIsCompleted(false);
  }, [selectedTopicId]);

  // Current active question
  const currentQuestion = allQuestions[currentQuestionIndex] || null;
  const currentQId = currentQuestion ? currentQuestion.id : '';
  const currentAttempts = currentQId ? attemptsMap[currentQId] || 0 : 0;
  const currentStatus = currentQId ? questionStatusMap[currentQId] : undefined;
  const isCurrentSolutionRevealed = currentQId ? !!revealedSolutionsMap[currentQId] : false;
  const isCurrentQuestionResolved = currentStatus === 'correct' || currentStatus === 'failed' || isCurrentSolutionRevealed;

  // Filtered topics for sidebar search
  const filteredTopics = useMemo(() => {
    if (!sidebarSearch.trim()) return [];
    const q = sidebarSearch.toLowerCase();
    const results: { topic: any; subName: string }[] = [];
    for (const strand of curriculum) {
      for (const sub of strand.subStrands) {
        for (const t of sub.topics) {
          if (
            t.title.toLowerCase().includes(q) ||
            t.summary.toLowerCase().includes(q) ||
            t.lessonNo.toLowerCase().includes(q)
          ) {
            results.push({ topic: t, subName: sub.name });
          }
        }
      }
    }
    return results;
  }, [sidebarSearch, curriculum]);

  // Handle checking the user's answer
  const handleCheckAnswer = () => {
    if (!currentQuestion) return;
    const rawInput = (userInputs[currentQId] || '').trim();
    if (!rawInput) return;

    const isMatch = checkMathAnswerMatch(rawInput, currentQuestion.answer, currentQuestion.options);
    const newAttemptCount = currentAttempts + 1;
    setAttemptsMap((prev) => ({ ...prev, [currentQId]: newAttemptCount }));

    if (isMatch) {
      // 1. Correct answer on attempt 1, 2, or 3
      setQuestionStatusMap((prev) => ({ ...prev, [currentQId]: 'correct' }));
      // Immediately show step-by-step solution for learner to compare!
      setRevealedSolutionsMap((prev) => ({ ...prev, [currentQId]: true }));
      setFeedbackMap((prev) => ({
        ...prev,
        [currentQId]: {
          type: 'correct',
          message: newAttemptCount === 1
            ? '🎉 Outstanding! Correct on your first attempt! Compare your working with the step-by-step solution below.'
            : `🎉 Great job! Correct on attempt ${newAttemptCount}! Review the step-by-step solution below to solidify your understanding.`,
        },
      }));
      onAnswerLogged(true, currentQId);
    } else {
      // 2. Incorrect answer
      if (newAttemptCount < 3) {
        // Do NOT show step-by-step solution yet!
        const remaining = 3 - newAttemptCount;
        setQuestionStatusMap((prev) => ({ ...prev, [currentQId]: 'attempting' }));
        setFeedbackMap((prev) => ({
          ...prev,
          [currentQId]: {
            type: 'wrong',
            message: `❌ Not quite right. You have ${remaining} ${remaining === 1 ? 'attempt' : 'attempts'} left. Re-check your working or click "💡 Hint"!`,
          },
        }));
      } else {
        // 3. On the third fail: IMMEDIATELY show step-by-step solution!
        setQuestionStatusMap((prev) => ({ ...prev, [currentQId]: 'failed' }));
        setRevealedSolutionsMap((prev) => ({ ...prev, [currentQId]: true }));
        setFeedbackMap((prev) => ({
          ...prev,
          [currentQId]: {
            type: 'failed',
            message: '❌ 3 attempts reached. The complete step-by-step solution is now revealed below for you to analyze and learn.',
          },
        }));
        onAnswerLogged(false, currentQId);
      }
    }
  };

  // Handle requesting a Socratic Hint
  const handleToggleHint = async () => {
    if (!currentQuestion) return;

    // If hint is already loaded, toggle visibility
    if (hintsMap[currentQId]) {
      setShowHintMap((prev) => ({ ...prev, [currentQId]: !prev[currentQId] }));
      return;
    }

    setLoadingHintId(currentQId);
    try {
      const hintMsg = await getTutorHint(currentQuestion.stem, activeSubStrandName, currentQuestion.solution || []);
      setHintsMap((prev) => ({ ...prev, [currentQId]: hintMsg }));
      setShowHintMap((prev) => ({ ...prev, [currentQId]: true }));
    } catch {
      const fallbackHint = `💡 Hint for ${activeTopic.title}: Read the question carefully. Focus on identifying the key terms and apply standard CBC rules (${activeTopic.summary}).`;
      setHintsMap((prev) => ({ ...prev, [currentQId]: fallbackHint }));
      setShowHintMap((prev) => ({ ...prev, [currentQId]: true }));
    } finally {
      setLoadingHintId(null);
    }
  };

  // Handle advancing to the next question
  const handleNextQuestion = () => {
    if (!isCurrentQuestionResolved) return;

    if (currentQuestionIndex + 1 < allQuestions.length) {
      setCurrentQuestionIndex((prev) => prev + 1);
    } else {
      // Finished all questions!
      setIsCompleted(true);
    }
  };

  // Performance calculations for Mystery Performance
  const totalQuestions = allQuestions.length;
  const correctCount = Object.values(questionStatusMap).filter((status) => status === 'correct').length;
  const firstAttemptCount = Object.entries(questionStatusMap).filter(
    ([id, status]) => status === 'correct' && (attemptsMap[id] || 0) === 1
  ).length;
  const accuracyRate = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  // Mystery title generator
  const mysteryPerformance = useMemo(() => {
    if (accuracyRate >= 90) {
      return {
        title: '🏆 Mystery Performance: CBC Mathematical Grandmaster!',
        level: 'Exceeding Expectations (Level 4)',
        starRating: 3,
        description:
          'Incredible mathematical precision! You solved virtually every challenge with analytical clarity and algorithmic excellence.',
        xpBonus: '+150 CBC Mastery XP',
        badgeColor: 'from-amber-400 to-yellow-500 text-slate-950',
      };
    } else if (accuracyRate >= MASTERY_THRESHOLDS.meeting) {
      return {
        title: '⭐ Mystery Performance: Strategic Problem Solver!',
        level: 'Meeting Expectations (Level 3)',
        starRating: 2,
        description:
          'Strong conceptual grasp! You reasoned through the steps effectively and made meaningful progress on core curriculum objectives.',
        xpBonus: '+100 CBC Mastery XP',
        badgeColor: 'from-blue-500 to-indigo-600 text-white',
      };
    } else {
      return {
        title: '⚡ Mystery Performance: Resilient Mathematical Explorer!',
        level: 'Approaching Expectations (Level 2)',
        starRating: 1,
        description:
          'Great determination! Working through full step-by-step solutions builds deep synaptic retention. Review the concept notes and conquer again!',
        xpBonus: '+60 CBC Mastery XP',
        badgeColor: 'from-emerald-500 to-teal-600 text-white',
      };
    }
  }, [accuracyRate]);

  if (!isAuthorized) {
    return (
      <div className="waza-card p-8 sm:p-12 text-center bg-white rounded-3xl border border-rose-200 shadow-sm max-w-xl mx-auto space-y-4 my-8">
        <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto text-xl font-bold">
          🔒
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-slate-900">Practice Restricted</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            You do not have active enrollment access for <strong>{currentSubject}</strong>.
          </p>
        </div>
      </div>
    );
  }

  const anyReviewedQuestions = curriculum.some((strand) =>
    strand.subStrands.some((sub) => sub.topics.some((topic: any) =>
      topic.blocks.some((block: any) => Array.isArray(block.items) && block.items.length > 0)
    ))
  );

  if (curriculum.length === 0 || !anyReviewedQuestions) {
    const hasPublishedTopics = curriculum.some((strand) => strand.subStrands.some((sub) => sub.topics.length > 0));
    return (
      <div className="waza-card max-w-3xl mx-auto my-8 p-8 sm:p-12 bg-white rounded-3xl border border-slate-200 shadow-sm text-center space-y-4">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 text-blue-700 flex items-center justify-center">
          <BookOpen className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-black text-slate-900">Practice is being prepared</h2>
        <p className="text-sm leading-relaxed text-slate-600">
          {hasPublishedTopics
            ? `There are no reviewed practice or exercise questions with complete answer keys published for Grade ${_grade} ${ALL_SUBJECT_REGISTRY[currentSubject].name} yet.`
            : `No published curriculum is available for Grade ${_grade} ${ALL_SUBJECT_REGISTRY[currentSubject].name} yet.`}
          {' '}Questions appear here after their answers, worked steps and any required figures have been reviewed and published.
        </p>
        {onNavigateToLearn && (
          <button type="button" onClick={() => onNavigateToLearn(currentSubject)} className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold">
            Open published lessons
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      <LessonPreparationChecklist
        open={showPreparationChecklist}
        mode="practice"
        subject={currentSubject}
        grade={_grade}
        strand={activeStrand.name}
        subtopic={activeTopic.title}
        onContinue={() => setShowPreparationChecklist(false)}
        onClose={() => setShowPreparationChecklist(false)}
      />
      {/* 1. TOP TRAY STRIP: 3 Assigned Learning Areas Tray + Grade Badge */}
      <div className="waza-card px-4 py-3 sm:px-6 sm:py-3.5 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 text-white rounded-3xl border border-white/10 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Grade badge and Subject Trays */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Grade Tray */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 rounded-xl border border-white/15 text-xs font-black tracking-wide shrink-0">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span className="text-amber-300 font-mono">Grade {_grade}</span>
          </div>

          {/* 3 Learning Areas Tray */}
          <div className="flex items-center gap-1 p-1 bg-white/10 rounded-2xl border border-white/15 overflow-x-auto no-scrollbar">
            {authorizedSubjects.map((sub) => {
              const Icon = sub.icon;
              const isActive = activeSubjectId === sub.id;

              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    if (onSubjectChange) onSubjectChange(sub.id);
                  }}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-amber-400 text-slate-950 shadow-xs ring-1 ring-amber-300'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{sub.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Practice Stats & Jump to Concept Notes Link */}
        <div className="flex items-center gap-3">
          {onNavigateToLearn && (
            <button
              type="button"
              onClick={() => onNavigateToLearn(currentSubject, selectedTopicId)}
              className="text-xs font-black text-slate-900 bg-amber-300 hover:bg-amber-400 px-3.5 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Review Concept Notes</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 2. THE 2-COLUMN LAYOUT
          LEFT (3 COLS): Strand Menu Bar & Accordion Topics
          MAIN/EXPANDED (9 COLS): Focused Question Point & Step-by-Step Flow (NO RIGHT BAR)
      */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: STRAND MENU BAR (3 COLS) */}
        <div className="lg:col-span-3 space-y-4 lg:sticky lg:top-4">
          <div className="waza-card p-4 sm:p-5 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4">
            {/* Header with Strand Dropdown */}
            <div>
              <div className="text-[10px] font-black uppercase text-slate-500 tracking-wider">
                Practice Curriculum
              </div>
              <div className="mt-1">
                <StrandDropdown
                  currentStrandName={activeStrandName}
                  onSelectStrand={handleSelectStrand}
                  variant="heading"
                />
              </div>
            </div>

            {/* Quick Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search sub-strands or topics..."
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            {/* Search Results if typing */}
            {sidebarSearch.trim() && (
              <div className="space-y-1 max-h-48 overflow-y-auto no-scrollbar border-b border-slate-100 pb-2">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Search Results:</div>
                {filteredTopics.length === 0 ? (
                  <div className="text-xs text-slate-400 italic py-1">No matching topics</div>
                ) : (
                  filteredTopics.map(({ topic, subName }) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => {
                        setSelectedTopicId(topic.id);
                        setSidebarSearch('');
                        setShowPreparationChecklist(true);
                      }}
                      className="w-full text-left p-2 rounded-xl text-xs hover:bg-amber-50 transition-colors flex flex-col gap-0.5 cursor-pointer"
                    >
                      <span className="font-bold text-slate-800">{topic.title}</span>
                      <span className="text-[10px] text-slate-400">{subName}</span>
                    </button>
                  ))
                )}
              </div>
            )}

            {/* Sub-strands & Topics Tree (Accordion: exactly 1 open at a time) */}
            <div className="space-y-3 pt-1 border-t border-slate-100 max-h-[640px] overflow-y-auto no-scrollbar">
              {activeStrand.subStrands.map((subStrand, sIdx) => {
                const isExpanded = !!expandedSubStrands[subStrand.name];
                const isSubStrandActive = subStrand.topics.some((t) => t.id === selectedTopicId);

                return (
                  <div
                    key={sIdx}
                    className={`rounded-2xl transition-all border ${
                      isSubStrandActive
                        ? 'border-amber-300 bg-amber-50/30 p-2'
                        : 'border-slate-100 hover:border-slate-200 p-1.5'
                    }`}
                  >
                    {/* Sub-strand header (clickable accordion) */}
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedSubStrands((prev) => {
                          const currentlyOpen = !!prev[subStrand.name];
                          if (currentlyOpen) {
                            return {}; // close all
                          } else {
                            return { [subStrand.name]: true }; // open only this one
                          }
                        });
                      }}
                      className="w-full text-xs font-black text-slate-800 flex items-center justify-between p-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-950" />
                        <span className="truncate">{subStrand.name}</span>
                        <span className="text-[10px] text-slate-400 font-normal">
                          ({subStrand.topics.length})
                        </span>
                      </div>
                      <ChevronRight
                        className={`w-3.5 h-3.5 text-slate-500 transition-transform ${
                          isExpanded ? 'rotate-90 text-amber-600' : ''
                        }`}
                      />
                    </button>

                    {/* Topics list (shown only when expanded) */}
                    {isExpanded && (
                      <div className="pl-3 mt-1.5 border-l-2 border-amber-300 space-y-1 animate-in fade-in duration-150">
                        {subStrand.topics.map((topic) => {
                          const isSelected = topic.id === selectedTopicId;

                          return (
                            <button
                              key={topic.id}
                              type="button"
                              onClick={() => {
                                setSelectedTopicId(topic.id);
                                setShowPreparationChecklist(true);
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs transition-all cursor-pointer flex items-center justify-between ${
                                isSelected
                                  ? 'bg-amber-300 text-slate-950 font-black shadow-xs border border-amber-400'
                                  : 'text-slate-600 hover:text-slate-900 hover:bg-white font-medium'
                              }`}
                            >
                              <span className="truncate">{topic.title}</span>
                              {isSelected && (
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-950 shrink-0 ml-1" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* MAIN EXPANDED COLUMN: QUESTION POINT (9 COLS - NO RIGHT BAR) */}
        <div className="lg:col-span-9 space-y-4 sm:space-y-5">
          <div className="waza-card p-3.5 sm:p-6 md:p-8 bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm space-y-4 sm:space-y-6">
            {/* SUBTOPIC HEADER (No "All Questions Solved Step-by-Step", No "Solved Practice Exercises: ") */}
            <div className="space-y-2 pb-4 border-b border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-3 py-1 bg-slate-950 text-white font-mono font-bold text-[10px] uppercase tracking-wider rounded-lg">
                  {activeSubStrandName} · {activeTopic.lessonNo}
                </span>

                {allQuestions.length > 0 && !isCompleted && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-slate-600">
                      Question {currentQuestionIndex + 1} of {allQuestions.length}
                    </span>
                    <div className="w-24 bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-amber-400 h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${((currentQuestionIndex + 1) / allQuestions.length) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Just show the subtopic title! */}
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {activeTopic.title}
              </h1>

              {activeTopic.summary && (
                <p className="text-xs text-slate-500 font-medium">
                  {activeTopic.summary}
                </p>
              )}
            </div>

            {/* SCREEN 1: NO QUESTIONS AVAILABLE FOR THIS SUBTOPIC */}
            {allQuestions.length === 0 ? (
              <div className="p-10 text-center text-slate-500 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="text-2xl">📚</div>
                <div className="text-sm font-bold text-slate-800">
                  No practice drills available for this subtopic.
                </div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  You can explore the concept notes or choose another subtopic from the menu on the left.
                </p>
                {onNavigateToLearn && (
                  <button
                    type="button"
                    onClick={() => onNavigateToLearn(currentSubject, selectedTopicId)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs rounded-xl shadow-xs cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>View Concept Notes</span>
                  </button>
                )}
              </div>
            ) : isCompleted ? (
              /* SCREEN 2: CELEBRATORY MYSTERY PERFORMANCE DASHBOARD */
              <div className="p-6 sm:p-10 rounded-3xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white space-y-8 animate-in zoom-in-95 duration-200">
                {/* Header Badge */}
                <div className="text-center space-y-3">
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-xs shadow-md uppercase tracking-wider">
                    <Trophy className="w-4 h-4" />
                    <span>Practice Completed</span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-amber-300">
                    {mysteryPerformance.title}
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
                    {mysteryPerformance.description}
                  </p>
                </div>

                {/* Score Stats Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
                  <div className="p-4 bg-white/5 border border-white/10 rounded-2xl text-center space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Total Questions
                    </div>
                    <div className="text-xl sm:text-2xl font-black font-mono text-white">
                      {totalQuestions}
                    </div>
                  </div>

                  <div className="p-4 bg-white/5 border border-white/10 rounded-2xl text-center space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Solved Correctly
                    </div>
                    <div className="text-xl sm:text-2xl font-black font-mono text-emerald-400">
                      {correctCount}
                    </div>
                  </div>

                  <div className="p-4 bg-white/5 border border-white/10 rounded-2xl text-center space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      1st Try Accuracy
                    </div>
                    <div className="text-xl sm:text-2xl font-black font-mono text-amber-300">
                      {firstAttemptCount} / {totalQuestions}
                    </div>
                  </div>

                  <div className="p-4 bg-white/5 border border-white/10 rounded-2xl text-center space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Competency Score
                    </div>
                    <div className="text-xl sm:text-2xl font-black font-mono text-amber-400">
                      {accuracyRate}%
                    </div>
                  </div>
                </div>

                {/* CBC Level Banner */}
                <div className="p-4 bg-white/10 border border-white/15 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 max-w-2xl mx-auto">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black">
                      <Sparkles className="w-5 h-5 fill-current" />
                    </div>
                    <div>
                      <div className="text-xs font-black uppercase text-amber-300">
                        CBC Competency Level
                      </div>
                      <div className="text-sm font-bold text-white">
                        {mysteryPerformance.level}
                      </div>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-amber-400/20 text-amber-300 border border-amber-400/30 font-mono font-bold text-xs rounded-xl">
                    {mysteryPerformance.xpBonus}
                  </span>
                </div>

                {/* Action Suggestions: Learn Again or Continue to Next Subtopic */}
                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-center gap-3">
                  {onNavigateToLearn && (
                    <button
                      type="button"
                      onClick={() => onNavigateToLearn(currentSubject, selectedTopicId)}
                      className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-black text-xs transition-colors flex items-center gap-2 cursor-pointer border border-white/15"
                    >
                      <BookOpen className="w-4 h-4 text-amber-300" />
                      <span>Learn Again (Review Concept Notes)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setCurrentQuestionIndex(0);
                      setUserInputs({});
                      setAttemptsMap({});
                      setQuestionStatusMap({});
                      setRevealedSolutionsMap({});
                      setFeedbackMap({});
                      setHintsMap({});
                      setShowHintMap({});
                      setIsCompleted(false);
                    }}
                    className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-black text-xs transition-colors flex items-center gap-2 cursor-pointer border border-white/15"
                  >
                    <RotateCcw className="w-4 h-4 text-slate-300" />
                    <span>Practice Subtopic Again</span>
                  </button>

                  {nextTopicInCurriculum && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTopicId(nextTopicInCurriculum.id);
                        setExpandedSubStrands({ [nextTopicInCurriculum.subStrandName]: true });
                        setCurrentQuestionIndex(0);
                        setUserInputs({});
                        setAttemptsMap({});
                        setQuestionStatusMap({});
                        setRevealedSolutionsMap({});
                        setFeedbackMap({});
                        setHintsMap({});
                        setShowHintMap({});
                        setIsCompleted(false);
                      }}
                      className="px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition-transform active:scale-95 flex items-center gap-2 cursor-pointer shadow-lg"
                    >
                      <span>Continue to Next Subtopic: {nextTopicInCurriculum.title}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              /* SCREEN 3: ONE QUESTION AT A TIME PRESENTATION */
              <div className="space-y-6">
                {/* Block header if present (e.g., "Practice Drill", instructions) */}
                {currentQuestion.instructions && (
                  <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200 text-xs font-semibold text-amber-900">
                    💡 {currentQuestion.instructions}
                  </div>
                )}

                {/* THE QUESTION CARD */}
                <div className="p-4 sm:p-6 md:p-7 rounded-2xl sm:rounded-3xl bg-white border-2 border-slate-200 hover:border-slate-300 transition-all space-y-4 sm:space-y-6 shadow-sm">
                  {/* Card Top Meta Bar: Question badge on the left, Attempts tracker on the right */}
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-amber-100 text-amber-950 font-black text-xs sm:text-sm flex items-center justify-center shrink-0 shadow-xs">
                        {currentQuestionIndex + 1}
                      </span>
                      <span className="text-xs font-black text-slate-800 uppercase tracking-wide">
                        Question {currentQuestionIndex + 1} of {allQuestions.length}
                      </span>
                    </div>

                    {/* Attempt Tracker Badges (Max 3 attempts) */}
                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                      <span className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Attempts: {currentAttempts}/3
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3].map((dot) => (
                          <span
                            key={dot}
                            className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full transition-all ${
                              currentAttempts >= dot
                                ? currentStatus === 'correct'
                                  ? 'bg-emerald-500 ring-2 ring-emerald-200'
                                  : 'bg-rose-500 ring-2 ring-rose-200'
                                : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Full-Width Justified Question Stem */}
                  <div className="w-full text-justify text-slate-900 font-semibold sm:font-bold text-sm sm:text-base md:text-lg leading-relaxed sm:leading-loose tracking-normal break-words pt-1">
                    <MathRenderer text={currentQuestion.stem} />
                  </div>

                  {/* Preserve source-linked textbook figures and tables in practice. */}
                  {currentQuestion.figureDescriptions?.map((spec: string, figureIndex: number) => (
                    <SourceFigure key={currentQId + '-figure-' + figureIndex} spec={spec} page={currentQuestion.sourcePage} />
                  ))}
                  {currentQuestion.sourceTables?.length ? <SourceTables tables={currentQuestion.sourceTables} /> : null}

                  {/* Embedded diagram if question has one */}
                  {currentQuestion.diagramType && (
                    <div className="py-2">
                      <CurriculumDiagram type={currentQuestion.diagramType} />
                    </div>
                  )}

                  {/* Question Sub-parts (a, b, c...) */}
                  {currentQuestion.parts && currentQuestion.parts.length > 0 && (
                    <div className="pl-3 sm:pl-5 space-y-2.5 border-l-2 border-amber-300 py-1">
                      {currentQuestion.parts.map((p: any, pIdx: number) => (
                        <div key={pIdx} className="text-xs sm:text-sm text-slate-800 space-y-1">
                          <div className="w-full text-justify leading-relaxed">
                            <span className="font-black text-amber-700 mr-2 shrink-0">
                              ({p.label})
                            </span>
                            <MathRenderer text={p.text} />
                          </div>
                          {isCurrentSolutionRevealed && p.answer && (
                            <div className="pl-3 sm:pl-4 text-emerald-800 font-mono font-bold text-xs bg-emerald-50/70 p-2 rounded-xl border border-emerald-200">
                              ➔ Answer: <MathRenderer text={p.answer} />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Multiple choice options (if present) */}
                  {currentQuestion.options && currentQuestion.options.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5 pt-1">
                      {currentQuestion.options.map((opt: any, oIdx: number) => {
                        const isChosen = (userInputs[currentQId] || '').trim().toLowerCase() === opt.label.toLowerCase();
                        const isCorrectOption = isCurrentSolutionRevealed && currentQuestion.answer === opt.label;

                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={isCurrentQuestionResolved}
                            onClick={() => {
                              setUserInputs((prev) => ({
                                ...prev,
                                [currentQId]: opt.label,
                              }));
                            }}
                            className={`p-3 sm:p-3.5 rounded-2xl border text-xs font-semibold text-left transition-all cursor-pointer flex items-center justify-between ${
                              isCorrectOption
                                ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-black ring-2 ring-emerald-300'
                                : isChosen
                                ? 'bg-amber-100/70 border-amber-400 text-slate-950 ring-2 ring-amber-300'
                                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-lg bg-white border border-slate-200 text-slate-900 font-black flex items-center justify-center text-[11px] shrink-0">
                                {opt.label}
                              </span>
                              <MathRenderer text={opt.text} />
                            </div>
                            {isChosen && (
                              <Check className="w-4 h-4 text-amber-700 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Socratic Hint Box (if requested) */}
                  {showHintMap[currentQId] && hintsMap[currentQId] && (
                    <div className="p-3.5 sm:p-4 bg-amber-50 rounded-2xl border border-amber-300 text-xs text-amber-950 space-y-1.5 animate-in fade-in duration-150">
                      <div className="font-bold flex items-center gap-1.5 text-amber-800">
                        <Lightbulb className="w-4 h-4 text-amber-600 fill-current" />
                        <span>Socratic Hint:</span>
                      </div>
                      <p className="leading-relaxed text-slate-700 font-medium pl-5 text-justify">
                        {hintsMap[currentQId]}
                      </p>
                    </div>
                  )}

                  {/* Answer Input Field & Primary Actions */}
                  <div className="pt-2 space-y-3">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5">
                      <input
                        type="text"
                        placeholder="Type your answer (e.g. 24, 3/4, or A)..."
                        disabled={isCurrentQuestionResolved}
                        value={userInputs[currentQId] || ''}
                        onChange={(e) =>
                          setUserInputs((prev) => ({
                            ...prev,
                            [currentQId]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !isCurrentQuestionResolved) {
                            handleCheckAnswer();
                          }
                        }}
                        className={`w-full sm:flex-1 px-4 py-3 bg-slate-50 border rounded-2xl text-sm font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400 transition-all ${
                          isCurrentQuestionResolved
                            ? 'bg-slate-100 text-slate-600 border-slate-200 cursor-not-allowed'
                            : 'border-slate-300'
                        }`}
                      />

                      <div className="flex items-center gap-2 shrink-0">
                        {/* Submit / Check Answer Button */}
                        <button
                          type="button"
                          disabled={isCurrentQuestionResolved || !(userInputs[currentQId] || '').trim()}
                          onClick={handleCheckAnswer}
                          className={`flex-1 sm:flex-initial px-5 sm:px-6 py-3 font-black text-xs rounded-2xl shadow-xs transition-all flex items-center justify-center gap-2 ${
                            isCurrentQuestionResolved || !(userInputs[currentQId] || '').trim()
                              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                              : 'bg-slate-950 hover:bg-slate-800 text-white cursor-pointer active:scale-95'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                          <span>Check Answer</span>
                        </button>

                        {/* Request Hint Button */}
                        <button
                          type="button"
                          disabled={loadingHintId === currentQId}
                          onClick={handleToggleHint}
                          className="px-4 py-3 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold text-xs rounded-2xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        >
                          {loadingHintId === currentQId ? (
                            <Loader2 className="w-4 h-4 animate-spin text-amber-700" />
                          ) : (
                            <Lightbulb className="w-4 h-4 text-amber-600 fill-current" />
                          )}
                          <span>{showHintMap[currentQId] ? 'Hide Hint' : 'Hint'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Feedback Alert Banner */}
                    {feedbackMap[currentQId] && (
                      <div
                        className={`p-4 rounded-2xl text-xs font-bold flex items-start gap-2.5 animate-in fade-in duration-150 ${
                          feedbackMap[currentQId].type === 'correct'
                            ? 'bg-emerald-50 border border-emerald-300 text-emerald-900'
                            : feedbackMap[currentQId].type === 'failed'
                            ? 'bg-rose-50 border border-rose-300 text-rose-900'
                            : 'bg-amber-50 border border-amber-300 text-amber-950'
                        }`}
                      >
                        {feedbackMap[currentQId].type === 'correct' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        )}
                        <span className="leading-relaxed">
                          {feedbackMap[currentQId].message}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* STEP-BY-STEP REVEALED SOLUTION
                      Shown ONLY when:
                      1. Learner gets answer correct on ANY of the 3 attempts, OR
                      2. Learner fails the 3rd attempt!
                  */}
                  {isCurrentSolutionRevealed && (
                    <div className="p-5 sm:p-6 bg-emerald-50/80 rounded-3xl border border-emerald-300 space-y-4 animate-in fade-in duration-200">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white font-black text-xs flex items-center justify-center">
                            ✓
                          </span>
                          <span className="font-black uppercase tracking-wider text-emerald-950 text-xs">
                            Step-by-Step Solution & Official Answer
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-emerald-800">
                            Verified Result:
                          </span>
                          <span className="px-3 py-1 bg-emerald-700 text-white font-mono font-bold text-xs rounded-xl shadow-xs">
                            <MathRenderer text={currentQuestion.answer} />
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-emerald-200 text-xs text-slate-800 font-mono">
                        <div className="font-sans font-black text-xs text-emerald-900">
                          Complete Step-by-Step Mathematical Explanation:
                        </div>
                        {(currentQuestion.solution || []).map((step: string, sIdx: number) => (
                          <div key={sIdx} className="flex items-start gap-2 bg-white/70 p-2.5 rounded-xl border border-emerald-200/60">
                            <span className="text-emerald-700 font-black text-sm">➔</span>
                            <div className="flex-1 leading-relaxed text-slate-900 font-sans text-xs">
                              <MathRenderer text={step} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* NEXT QUESTION NAVIGATION
                      "allow next question only after correct answer or the third attempt and the solution is shown."
                  */}
                  <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="text-xs text-slate-500 font-medium">
                      {!isCurrentQuestionResolved ? (
                        <span className="flex items-center gap-1.5 text-amber-700">
                          <HelpCircle className="w-4 h-4" />
                          <span>Answer correctly or reach 3 attempts to unlock the next question.</span>
                        </span>
                      ) : (
                        <span className="text-emerald-700 font-bold flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Solution reviewed. You can now advance!</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!isCurrentQuestionResolved}
                      onClick={handleNextQuestion}
                      className={`w-full sm:w-auto px-6 py-3 rounded-2xl font-black text-xs transition-all flex items-center justify-center gap-2 shadow-xs ${
                        isCurrentQuestionResolved
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer active:scale-95 shadow-md'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                      }`}
                    >
                      <span>
                        {currentQuestionIndex + 1 < allQuestions.length
                          ? 'Next Question'
                          : 'Complete Practice & View Mystery Performance'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LearnerPractice;
