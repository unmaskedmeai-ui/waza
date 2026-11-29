import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Calculator,
  FlaskConical,
  Wrench,
  FileText,
  Search,
  Check,
  Compass,
  ArrowRight,
  Eye,
  EyeOff,
  Flame,
  Layers,
} from 'lucide-react';

import {
  Unit,
  Concept,
  Lesson,
  Question,
  LearnerMasteryRecord,
  HandwrittenSubmission,
  SubjectId,
  Grade,
  PlatformPlan,
} from '../../types/waza';
import { speakTeacherVoice, stopTeacherVoice } from '../../services/aiService';
import { TopicItem, EnrichedStrandItem, ExampleItem } from '../../data/cbcMathematicsCurriculum';
import { MathRenderer } from './MathRenderer';
import { SourceFigure, SourceTables } from './CurriculumSourceVisuals';
import { StrandDropdown } from './StrandDropdown';
import { LessonPreparationChecklist } from './LessonPreparationChecklist';

export interface LearnerLearnProps {
  units: Unit[];
  lessons: Record<string, Lesson>;
  questions: Question[];
  masteryList: LearnerMasteryRecord[];
  activeConceptId: string;
  onSelectConcept: (conceptId: string) => void;
  onCompleteLesson: (conceptId: string) => void;
  onAddSubmission: (sub: HandwrittenSubmission) => void;
  currentSubject?: SubjectId;
  grade?: Grade;
  onSubjectChange?: (sub: SubjectId) => void;
  assignedSubjects?: SubjectId[];
  learnerSubscription?: {
    status: 'paid' | 'unpaid' | 'overdue';
    daysRemaining: number;
    guardianPhone: string;
    planName: string;
    expiresAt: string;
  };
  plans?: PlatformPlan[];
  onNavigateToBilling?: () => void;
  onNavigateToPractice?: () => void;
  onOpenAskAi?: () => void;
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

export const LearnerLearn: React.FC<LearnerLearnProps> = ({
  units,
  lessons,
  questions,
  masteryList,
  activeConceptId,
  onSelectConcept,
  onCompleteLesson,
  onAddSubmission,
  currentSubject = 'mathematics',
  grade = 7,
  onSubjectChange,
  assignedSubjects = ['mathematics', 'integrated_science', 'pre_technical'],
  learnerSubscription,
  plans = [],
  onNavigateToBilling,
  onNavigateToPractice,
  onOpenAskAi,
}) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showPreparationChecklist, setShowPreparationChecklist] = useState(false);

  // Grade, Strand, Topic and Search selectors
  const selectedGrade = `Grade ${grade}`;
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [sidebarSearch, setSidebarSearch] = useState<string>('');

  // Active view tab for center stage
  const [activeTab, setActiveTab] = useState<'learn' | 'examples' | 'lab'>('learn');

  // Track which step-by-step solutions are toggled open
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});

  // Interactive self-test answers
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [checkFeedback, setCheckFeedback] = useState<Record<string, { status: 'correct' | 'attempted'; msg: string }>>({});

  // Interactive AI Ask input

  // Build the learner navigation from approved curriculum records loaded from Supabase.
  const curriculum = useMemo<EnrichedStrandItem[]>(() => {
    const byStrand = new Map<string, Map<string, any[]>>();
    for (const unit of units) {
      if (unit.status !== 'published' || unit.subjectId !== currentSubject || unit.grade !== grade) continue;
      const strandName = unit.strand || unit.title;
      if (!byStrand.has(strandName)) byStrand.set(strandName, new Map());
      const subMap = byStrand.get(strandName)!;
      const subName = unit.subStrand || unit.title;
      if (!subMap.has(subName)) subMap.set(subName, []);
      const topics = subMap.get(subName)!;

      for (const concept of unit.concepts) {
        const lesson = lessons[concept.id];
        // Only reviewed/published cards reach a learner. Flagged or incomplete
        // source material remains in the curriculum review pipeline.
        const cards = (lesson?.cards || []).filter((card) => card.status === 'approved' || card.status === 'published');
        const blocks: any[] = [];
        const explanations = cards.filter((card) => card.type === 'explanation');
        for (const card of explanations) {
          blocks.push({
            id: card.id,
            type: 'explanation',
            content: card.content,
            paragraphs: card.content.split(/\r?\n/).map((p) => p.trim()).filter(Boolean),
            figureDescriptions: card.figureDescriptions || [],
            sourceTables: card.sourceTables || [],
          });
        }

        const examples = cards.filter((card) => card.type === 'worked_example');
        if (examples.length) blocks.push({
          id: concept.id + '-examples',
          type: 'examples',
          items: examples.map((card, index) => ({
            id: card.id,
            n: index + 1,
            question: card.content,
            solution: card.workedSteps || [],
            figureDescriptions: card.figureDescriptions || [],
            sourceTables: card.sourceTables || [],
            sourceFlags: card.sourceFlags || [],
          })),
        });

        const conceptQuestions = questions.filter((question) =>
          question.conceptId === concept.id &&
          (question.sourceBlockType === 'practice' || question.sourceBlockType === 'exercise') &&
          (question.status === 'approved' || question.status === 'published'),
        );
        if (conceptQuestions.length) blocks.push({
          id: concept.id + '-questions',
          type: 'exercise',
          label: 'Reviewed practice',
          items: conceptQuestions.map((question, index) => ({
            id: question.id,
            n: index + 1,
            stem: question.stem,
            question: question.stem,
            parts: question.parts,
            options: question.options?.map((option) => ({ label: option.id, text: option.text })),
            answer: question.acceptedAnswers?.[0] || question.correctOptionId || null,
            solution: question.explanation ? question.explanation.split(/\\r?\\n/) : [],
            figureDescriptions: question.figureDescriptions || [],
            sourceTables: question.sourceTables || [],
          })),
        });

        topics.push({
          id: concept.id,
          title: concept.title,
          lessonNo: 'Lesson ' + concept.orderIndex,
          summary: concept.description || lesson?.introduction || '',
          narrative: lesson?.introduction || concept.description || '',
          interactiveType: 'none',
          blocks,
        });
      }
    }
    return Array.from(byStrand.entries()).map(([strandName, subMap], strandIndex) => ({
      id: 'strand-' + strandIndex,
      name: strandName,
      subStrands: Array.from(subMap.entries()).map(([subName, topics], subIndex) => ({
        id: 'sub-' + strandIndex + '-' + subIndex,
        name: subName,
        topics,
      })),
    }));
  }, [units, lessons, questions, currentSubject, grade]);

  useEffect(() => {
    const allTopics = curriculum.flatMap((strand) => strand.subStrands.flatMap((sub) => sub.topics));
    if (allTopics.some((topic) => topic.id === selectedTopicId)) return;
    const firstTopic = allTopics[0];
    setSelectedTopicId(firstTopic?.id || '');
    if (firstTopic) onSelectConcept(firstTopic.id);
  }, [curriculum, selectedTopicId, onSelectConcept]);

  const emptyTopic: TopicItem = {
    id: '', title: 'Curriculum not available', lessonNo: '', summary: 'No reviewed and published lesson content is currently available for this subject.',
    narrative: '', interactiveType: 'none', blocks: [],
  };

  // Find active strand for active topic
  const activeStrand = useMemo(() => {
    for (const strand of curriculum) {
      if (strand.subStrands.some((sub) => sub.topics.some((t) => t.id === selectedTopicId))) {
        return strand;
      }
    }
    return curriculum[0] || { id: 'empty', name: 'Curriculum', subStrands: [] };
  }, [selectedTopicId, curriculum]);

  const activeStrandName = activeStrand.name;

  // Expanded state for sub-strands (accordion behavior: only one open at a time)
  const [expandedSubStrands, setExpandedSubStrands] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    activeStrand.subStrands.forEach((sub, idx) => {
      initial[sub.name] = idx === 0 || sub.topics.some((t) => t.id === selectedTopicId);
    });
    return initial;
  });

  useEffect(() => {
    activeStrand.subStrands.forEach((sub) => {
      if (sub.topics.some((t) => t.id === selectedTopicId)) {
        setExpandedSubStrands({ [sub.name]: true });
      }
    });
  }, [selectedTopicId, activeStrand]);

  // Handle switching curriculum strand from dropdown
  const handleSelectStrand = (strandId: string) => {
    const targetStrand = curriculum.find((s) => s.id === strandId);
    if (!targetStrand) return;
    const firstSubStrand = targetStrand.subStrands[0];
    const firstTopic = firstSubStrand?.topics[0];
    if (firstTopic) {
      setSelectedTopicId(firstTopic.id);
      setExpandedSubStrands({ [firstSubStrand.name]: true });
      showToast(`Switched to ${targetStrand.name}`);
    }
  };

  // Authorized subjects
  const authorizedSubjects = useMemo(() => {
    return assignedSubjects
      .map((subId) => ALL_SUBJECT_REGISTRY[subId])
      .filter(Boolean);
  }, [assignedSubjects]);

  const activeSubjectId = authorizedSubjects.some((s) => s.id === currentSubject)
    ? currentSubject
    : authorizedSubjects[0]?.id || 'mathematics';

  // Find active topic from curriculum
  const activeTopic: TopicItem = useMemo(() => {
    for (const strand of curriculum) {
      for (const sub of strand.subStrands) {
        const found = sub.topics.find((t) => t.id === selectedTopicId);
        if (found) return found;
      }
    }
    return activeStrand.subStrands[0]?.topics[0] || emptyTopic;
  }, [selectedTopicId, activeStrand, curriculum]);

  // Find parent sub-strand and strand for active topic
  const activeSubStrandName = useMemo(() => {
    for (const strand of curriculum) {
      for (const sub of strand.subStrands) {
        if (sub.topics.some((t) => t.id === selectedTopicId)) {
          return sub.name;
        }
      }
    }
    return activeStrand.subStrands[0]?.name || 'No published topic';
  }, [selectedTopicId, activeStrand]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Filtered topics based on search
  const filteredTopics = useMemo(() => {
    if (!sidebarSearch.trim()) return [];
    const q = sidebarSearch.toLowerCase();
    const results: { topic: TopicItem; subName: string }[] = [];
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

  const toggleSolution = (qId: string) => {
    setRevealedSolutions((prev) => ({
      ...prev,
      [qId]: !prev[qId],
    }));
  };

  const handleCheckAnswer = (qId: string, expectedAnswer: string) => {
    const rawUser = (userAnswers[qId] || '').trim().toLowerCase();
    if (!rawUser) {
      showToast('Please type your answer before checking.');
      return;
    }
    const cleanExpected = expectedAnswer.toLowerCase().replace(/,/g, '');
    const cleanInput = rawUser.replace(/,/g, '');

    const isMatch = cleanExpected.includes(cleanInput) || cleanInput.includes(cleanExpected);

    setCheckFeedback((prev) => ({
      ...prev,
      [qId]: {
        status: isMatch ? 'correct' : 'attempted',
        msg: isMatch
          ? '🎉 Excellent! Your answer matches the curriculum solution.'
          : 'Great try! Compare your steps with the detailed working below.',
      },
    }));
    // Auto-reveal working to give step-by-step insight
    setRevealedSolutions((prev) => ({ ...prev, [qId]: true }));
  };

  // Group blocks by type
  const explanationBlocks = useMemo(
    () => activeTopic.blocks?.filter((b) => b.type === 'explanation') || [],
    [activeTopic]
  );
  const exampleBlocks = useMemo(
    () => activeTopic.blocks?.filter((b) => b.type === 'examples') || [],
    [activeTopic]
  );
  const exerciseBlocks = useMemo(
    () => activeTopic.blocks?.filter((b) => b.type === 'exercise' || b.type === 'practice') || [],
    [activeTopic]
  );

  const sourceFigures = useMemo(() => {
    const specs = (activeTopic.blocks || []).flatMap((block: any) => [
      ...(Array.isArray(block.figureDescriptions) ? block.figureDescriptions : []),
      ...((Array.isArray(block.items) ? block.items : []).flatMap((item: any) =>
        Array.isArray(item.figureDescriptions) ? item.figureDescriptions : [])),
    ]);
    return [...new Set(specs.filter((spec: unknown): spec is string => typeof spec === 'string' && spec.trim().length > 0))];
  }, [activeTopic]);

  const sourceTables = useMemo(() => {
    const values = (activeTopic.blocks || []).flatMap((block: any) => [
      ...(Array.isArray(block.sourceTables) ? block.sourceTables : []),
      ...((Array.isArray(block.items) ? block.items : []).flatMap((item: any) =>
        Array.isArray(item.sourceTables) ? item.sourceTables : [])),
    ]);
    return [...new Set(values.filter((value: unknown): value is string => typeof value === 'string' && value.trim().length > 0))];
  }, [activeTopic]);

  const totalExercisesCount = useMemo(() => {
    let count = 0;
    exerciseBlocks.forEach((eb: any) => {
      count += eb.items?.length || 0;
    });
    return count;
  }, [exerciseBlocks]);

  const totalExamplesCount = useMemo(() => {
    let count = 0;
    exampleBlocks.forEach((eb: any) => {
      count += eb.items?.length || 0;
    });
    return count;
  }, [exampleBlocks]);


  return (
    <div className="w-full max-w-7xl mx-auto pb-12 font-sans">
      <LessonPreparationChecklist
        open={showPreparationChecklist}
        mode="lesson"
        subject={currentSubject}
        grade={grade}
        strand={activeStrandName}
        subtopic={activeTopic.title}
        onContinue={() => setShowPreparationChecklist(false)}
        onClose={() => setShowPreparationChecklist(false)}
      />
      {/* TOAST FEEDBACK */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-slate-900 text-amber-300 font-bold px-4 py-2.5 rounded-2xl shadow-xl border border-amber-400 text-xs flex items-center gap-2 animate-in fade-in">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 3-COLUMN LAYOUT WORKSPACE */}
      <div className="flex flex-col lg:flex-row gap-6 max-w-7xl mx-auto items-start">
        {/* LEFT COLUMN: STRAND, SUB-STRANDS & TOPICS NAVIGATOR (3 COLS) */}
        <div className="w-full lg:w-80 xl:w-[340px] shrink-0 space-y-4 lg:sticky lg:top-4">
                {/* TOP BAR TRAYS: GRADE & LEARNING AREAS */}
                <div className="flex flex-wrap items-center gap-3 bg-white p-3.5 rounded-3xl border border-slate-200 shadow-sm">
                  {/* TRAY 1: ASSIGNED GRADE */}
                  <div className="flex items-center gap-2 bg-slate-950 text-white px-4 py-2.5 rounded-2xl font-black text-xs shadow-xs">
                    <BookOpen className="w-4 h-4 text-amber-400" />
                    <span className="tracking-wide uppercase font-mono">{selectedGrade}</span>
                    <span className="text-[10px] bg-slate-800 text-amber-300 px-2 py-0.5 rounded-full font-bold">
                      CBC Alpha
                    </span>
                  </div>
          
                  <div className="h-6 w-[1px] bg-slate-200 hidden sm:block" />
          
                  {/* TRAY 2, 3, etc: ASSIGNED LEARNING AREAS */}
                  <div className="flex flex-wrap items-center gap-2">
                    {authorizedSubjects.map((sub) => {
                      const Icon = sub.icon;
                      const isActive = sub.id === activeSubjectId;
          
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            if (onSubjectChange) onSubjectChange(sub.id);
                            showToast(`Selected Learning Area: ${sub.name}`);
                          }}
                          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl font-black text-xs transition-all cursor-pointer shadow-xs ${
                            isActive
                              ? 'bg-amber-300 text-slate-950 border-2 border-slate-950 scale-102 ring-2 ring-amber-400/40'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                          }`}
                        >
                          <Icon className={`w-4 h-4 ${isActive ? 'text-slate-950' : 'text-slate-500'}`} />
                          <span className="tracking-wide uppercase">{sub.name}</span>
                          {isActive && <Check className="w-3.5 h-3.5 text-slate-950" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
          <div className="waza-card p-4 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4">
            {/* Strand Header Pill with Dropdown */}
            <div className="flex items-center justify-between">
              <StrandDropdown
                currentStrandName={activeStrandName}
                onSelectStrand={handleSelectStrand}
                variant="pill"
              />
              <span className="text-[10px] font-bold text-slate-500 uppercase font-mono">
                Grade {grade} CBC
              </span>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search concepts or lessons..."
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            {/* Search Results Dropdown if searching */}
            {sidebarSearch.trim() && (
              <div className="space-y-1.5 pt-2 border-t border-slate-100 max-h-48 overflow-y-auto no-scrollbar">
                <div className="text-[10px] font-bold uppercase text-slate-400">Search Matches:</div>
                {filteredTopics.length === 0 ? (
                  <div className="text-xs text-slate-500 py-1">No concepts found.</div>
                ) : (
                  filteredTopics.map((res, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSelectedTopicId(res.topic.id);
                        setShowPreparationChecklist(true);
                        setSidebarSearch('');
                        setActiveTab('learn');
                      }}
                      className="w-full text-left p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-slate-900 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <div>{res.topic.title}</div>
                      <div className="text-[9px] font-normal text-slate-500">{res.subName}</div>
                    </button>
                  ))
                )}
              </div>
            )}

            {/* Sub-strands & Topics Tree (Accordion Behavior) */}
            <div className="space-y-3 pt-2 border-t border-slate-100 max-h-[640px] overflow-y-auto no-scrollbar">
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
                    {/* Sub-strand header (clickable to toggle accordion) */}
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
                                setActiveTab('learn');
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

        {/* CENTER COLUMN: MAIN LESSON STAGE (6 COLS) */}
        <div className="min-w-0 flex-1 w-full space-y-5">
          <div className="waza-card p-5 sm:p-7 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-6">
            {/* Lesson Metadata Header */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 bg-slate-950 text-white font-mono font-bold text-[10px] uppercase tracking-wider rounded-lg">
                  {activeSubStrandName} · {activeTopic.lessonNo}
                </span>
                <span className="px-2.5 py-1 bg-slate-100 text-slate-700 font-bold text-[10px] rounded-lg">
                  Grade {grade} {ALL_SUBJECT_REGISTRY[activeSubjectId]?.name || 'Mathematics'}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {activeTopic.title}
              </h1>

              <div className="inline-block px-3.5 py-1.5 bg-amber-300 text-slate-950 font-bold text-xs rounded-xl shadow-xs border border-amber-400">
                {activeTopic.summary}
              </div>
            </div>

            {/* TAB NAVIGATION: Learn, Worked Examples, Practice & Exercises, Lab */}
            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveTab('learn')}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  activeTab === 'learn'
                    ? 'bg-slate-950 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                📖 Concept Notes
              </button>

              {totalExamplesCount > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('examples')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'examples'
                      ? 'bg-slate-950 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <span>💡 Worked Examples</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-mono">
                    {totalExamplesCount}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('lab')}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  activeTab === 'lab'
                    ? 'bg-slate-950 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                🔬 Visual Model
              </button>
            </div>

            {/* TAB CONTENT 1: CONCEPT NOTES & NARRATIVE */}
            {activeTab === 'learn' && (
              <div className="space-y-5 animate-in fade-in duration-150">
                {/* Real-world narrative */}
                <div className="p-4 bg-amber-50/60 rounded-2xl border border-amber-200 text-sm text-slate-800 leading-relaxed space-y-1">
                  <div className="text-[10px] font-black uppercase text-amber-900 tracking-wider">
                    Context & Everyday Application
                  </div>
                  <p>{activeTopic.narrative}</p>
                </div>

                {/* Explanation Blocks */}
                <div className="space-y-4">
                  {explanationBlocks.map((blk: any, bIdx: number) => (
                    <div key={bIdx} className="space-y-3">
                      {blk.heading && (
                        <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-amber-500" />
                          <span>{blk.heading}</span>
                        </h3>
                      )}
                      <div className="space-y-2 text-sm text-slate-700 leading-relaxed">
                        {blk.paragraphs.map((p: string, pIdx: number) => (
                          <p key={pIdx}>
                            <MathRenderer text={p} />
                          </p>
                        ))}
                      </div>

                      {(blk.figureDescriptions || []).map((spec: string, figureIndex: number) => (
                        <SourceFigure key={blk.id + '-figure-' + figureIndex} spec={spec} />
                      ))}
                      <SourceTables tables={blk.sourceTables || []} />
                    </div>
                  ))}
                </div>

                {/* Render only visual material attached to this published source concept. */}
                {(sourceFigures.length > 0 || sourceTables.length > 0) && (
                  <div className="pt-2 space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">Textbook visual aids</h3>
                    {sourceFigures.map((spec, index) => <SourceFigure key={activeTopic.id + '-figure-' + index} spec={spec} />)}
                    <SourceTables tables={sourceTables} />
                  </div>
                )}

                {/* Quick Action to Jump to Solved Exercises & Practice */}
                <div className="p-4 bg-slate-900 text-white rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm border border-slate-800">
                  <div className="space-y-0.5">
                    <div className="text-xs font-black text-amber-300 uppercase tracking-wider">
                      Ready for Hands-On Application?
                    </div>
                    <div className="text-xs text-slate-300">
                      View all curriculum exercises solved step-by-step with hints in Practice mode.
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('examples')}
                      className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors"
                    >
                      Worked Examples
                    </button>
                      <button
                        type="button"
                        onClick={() => onNavigateToPractice ? onNavigateToPractice() : setActiveTab('examples')}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-xl shadow-xs cursor-pointer transition-transform active:scale-95"
                      >
                        <span>Go to Practice</span>
                        <ArrowRight className="w-4 h-4 text-slate-950" />
                      </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT 2: WORKED EXAMPLES WITH STEP-BY-STEP SOLUTION */}
            {activeTab === 'examples' && (
              <div className="space-y-5 animate-in fade-in duration-150">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Teacher Worked Examples (Step-by-Step Breakdown)
                </div>

                {exampleBlocks.map((blk: any, bIdx: number) => (
                  <div key={bIdx} className="space-y-4">
                    {blk.items.map((ex: ExampleItem) => (
                      <div
                        key={ex.id}
                        className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="px-2.5 py-1 bg-amber-400 text-slate-950 font-black text-[10px] rounded-lg">
                            Example {ex.n}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">Curriculum Model</span>
                        </div>

                        <div className="text-sm font-bold text-slate-900 leading-snug">
                          <MathRenderer text={ex.question} />
                        </div>

                        {(ex.figureDescriptions || []).map((spec: string, figureIndex: number) => (
                          <SourceFigure key={ex.id + '-figure-' + figureIndex} spec={spec} />
                        ))}
                        <SourceTables tables={ex.sourceTables || []} />

                        {/* Working */}
                        <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-1.5 text-xs text-slate-700 font-mono">
                          <div className="text-[10px] font-sans font-black uppercase text-emerald-700 tracking-wider mb-1">
                            Working & Explanation:
                          </div>
                          {ex.solution.map((solLine, sIdx) => (
                            <div key={sIdx} className="flex items-start gap-2">
                              <span className="text-emerald-500 font-bold">✓</span>
                              <div className="flex-1">
                                <MathRenderer text={solLine} />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {/* TAB CONTENT 3: INTERACTIVE VISUAL MODEL */}
            {activeTab === 'lab' && (
              <div className="space-y-5 animate-in fade-in duration-150">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Source-linked visual aids</div>
                {sourceFigures.length === 0 && sourceTables.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
                    No reviewed textbook figure or table is attached to this published concept yet. A generic demo diagram is intentionally not substituted.
                  </div>
                ) : (
                  <>
                    {sourceFigures.map((spec, index) => <SourceFigure key={activeTopic.id + '-lab-figure-' + index} spec={spec} />)}
                    <SourceTables tables={sourceTables} />
                  </>
                )}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
