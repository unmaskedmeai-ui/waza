'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { getSupabase } from '../services/supabaseService';
import { SourceFigure } from '../components/learner/CurriculumSourceVisuals';
import { CbeLearnStage } from './CbeLearnStage';
import { LessonPreparationChecklist } from '../components/learner/LessonPreparationChecklist';
import { SubjectId } from '../types/waza';
import { practiceAnswerMatches } from './practiceAnswer';

type Tier = 'easy' | 'medium' | 'hard';
type Choice = { k: number; text: string };
type Topic = { topic_key: string; title: string; unlocked: boolean; levels: Record<Tier, { status: string; best_percent: number }>; subtopics: { concept_key: string; title: string; unlocked: boolean; passed: boolean; best_percent: number }[] };
type Strand = { strand_id: string; strand_title: string; topics: Topic[] };
const labels: Record<Tier, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const card = 'rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm';
const primary = 'rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50';
const secondary = 'rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50';

export function CurriculumWorkspace({ isAdmin = false, mode = 'learn', onNavigateToPractice, assignedSubjects = ['mathematics'], onSubjectChange, subjectId = 'mathematics', grade = 7 }: { isAdmin?: boolean; mode?: 'learn' | 'practice' | 'assessments'; onNavigateToPractice?: () => void; assignedSubjects?: string[]; onSubjectChange?: (subject: string) => void; subjectId?: SubjectId; grade?: 7 | 8 | 9 }) {
  const dbSubjectId = subjectId === 'integrated_science' ? 'integrated-science'
    : subjectId === 'pre_technical' ? 'pretechnical' : 'mathematics';
  const subjectLabel = subjectId === 'integrated_science' ? 'Integrated Science'
    : subjectId === 'pre_technical' ? 'Pre-Technical Studies' : 'Mathematics';
  const supabase = getSupabase();
  const [strands, setStrands] = useState<Strand[]>([]);
  const [busy, setBusy] = useState(true);
  const [preparation, setPreparation] = useState<{ key: string; mode: 'lesson' | 'practice' | 'assessment'; strand: string; subtopic: string } | null>(null);
  const [error, setError] = useState('');
  const [strandId, setStrandId] = useState('');
  const [view, setView] = useState<'map' | 'lesson' | 'practice' | 'assessment' | 'assessmentHome' | 'practiceHome' | 'preparing'>('lesson');
  const [lesson, setLesson] = useState<any>(null);
  const [showSourceAnswers, setShowSourceAnswers] = useState<Record<string, boolean>>({});
  const [sourceExerciseIndex, setSourceExerciseIndex] = useState(0);
  const [sourceInputs, setSourceInputs] = useState<Record<string, string>>({});
  const [sourceAttempts, setSourceAttempts] = useState<Record<string, number>>({});
  const [sourceFeedback, setSourceFeedback] = useState<Record<string, { correct: boolean; attempts: number; revealed: boolean }>>({});
  const [assessmentIndex, setAssessmentIndex] = useState(0);
  const [attempt, setAttempt] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<any>(null);
  const [bankPracticeQuestions, setBankPracticeQuestions] = useState<any[]>([]);
  const [bankPracticeAnswers, setBankPracticeAnswers] = useState<Record<string, number>>({});
  const [bankPracticeChecked, setBankPracticeChecked] = useState<Record<string, boolean>>({});
  const [bankPracticeAttempts, setBankPracticeAttempts] = useState<Record<string, number>>({});
  const [bankPracticeRevealed, setBankPracticeRevealed] = useState<Record<string, boolean>>({});
  const [bankPracticeLoading, setBankPracticeLoading] = useState(false);

  const loadMap = useCallback(async (preserveWorkspace = false) => {
    if (!supabase) { setError('Supabase is not configured.'); setBusy(false); return; }
    setBusy(true); setError('');
    const mathStrandOrder = grade === 7
      ? ['numbers', 'algebra', 'measurement', 'geometry']
      : ['numbers', 'algebra', 'measurements', 'geometry', 'data-handling-and-probability'];
    const configuredGradeSevenOrder: Record<string, string[]> = {
      mathematics: mathStrandOrder,
      integrated_science: ['scientific-investigation', 'living-things-and-the-environment', 'mixtures-elements-and-compounds', 'force-and-energy'],
      pre_technical: ['foundations-of-pretechnical-studies', 'communication-in-pre-technical-studies', 'materials-for-production', 'tools-and-production', 'entrepreneurship'],
    };
    let expectedStrands = subjectId === 'mathematics' ? mathStrandOrder : [];
    const useMathMap = subjectId === 'mathematics' && grade === 7;
    const { data, error: rpcError } = useMathMap
      ? await supabase.rpc('get_curriculum_map')
      : { data: null, error: { message: 'Load the selected subject from its published curriculum records.' } };
    let rows: Strand[] = (Array.isArray(data) ? data : []).filter((s: Strand) => expectedStrands.includes(s.strand_id));

    const hasUsableStrand = (row: Strand | undefined) => Boolean(
      row && Array.isArray(row.topics) && row.topics.some((topic) =>
        Array.isArray(topic.subtopics) && topic.subtopics.length > 0,
      ),
    );
    const rpcProgressByConcept = new Map(rows.flatMap((row) =>
      (Array.isArray(row.topics) ? row.topics : []).flatMap((topic) =>
        (Array.isArray(topic.subtopics) ? topic.subtopics : []).map((sub) => [sub.concept_key, sub] as const),
      ),
    ));
    if (!useMathMap || rpcError || expectedStrands.some((id) => !hasUsableStrand(rows.find((s: Strand) => s.strand_id === id)))) {
      const [unitsResult, sourcesResult, lessonsResult, userResult] = await Promise.all([
        supabase.from('curriculum_units')
          .select('id,strand_id,strand_title,strand_order,topic_key,topic_order,sub_strand_title,grade,subject_id,is_published,source_key')
          .eq('grade', grade).eq('subject_id', dbSubjectId).eq('is_published', true)
          .not('topic_key', 'is', null).order('strand_order').order('topic_order'),
        supabase.from('curriculum_sources').select('source_key,approval_status,published_at')
          .eq('approval_status', 'approved').not('published_at', 'is', null),
        supabase.from('lessons').select('id,unit_id,concept_key,title,subtopic_order,grade,subject_id')
          .eq('grade', grade).eq('subject_id', dbSubjectId).not('concept_key', 'is', null)
          .order('subtopic_order'),
        supabase.auth.getUser(),
      ]);
      const sourceKeys = new Set((sourcesResult.data || []).map((source: any) => source.source_key));
      const availableUnits = (unitsResult.data || []).filter((unit: any) =>
        unit.strand_id && unit.source_key && sourceKeys.has(unit.source_key),
      );
      const configuredOrder = grade === 7 ? (configuredGradeSevenOrder[subjectId] || []) : [];
      const availableStrandIds = [...new Set(availableUnits.map((unit: any) => String(unit.strand_id)))];
      expectedStrands = [
        ...configuredOrder.filter((id) => availableStrandIds.includes(id)),
        ...availableStrandIds.filter((id) => !configuredOrder.includes(id)).sort((a, b) => {
          const aOrder = Math.min(...availableUnits.filter((u: any) => u.strand_id === a).map((u: any) => Number(u.strand_order ?? 999999)));
          const bOrder = Math.min(...availableUnits.filter((u: any) => u.strand_id === b).map((u: any) => Number(u.strand_order ?? 999999)));
          return aOrder - bOrder || a.localeCompare(b);
        }),
      ];
      const canonicalUnits = availableUnits.filter((unit: any) => expectedStrands.includes(unit.strand_id));
      if (unitsResult.error || sourcesResult.error || lessonsResult.error || canonicalUnits.length === 0) {
        setError(rpcError?.message || unitsResult.error?.message || sourcesResult.error?.message || lessonsResult.error?.message || 'Unable to restore all published strands.');
        setBusy(false);
        return;
      }

      const learnerId = userResult.data.user?.id;
      const progressResult = learnerId
        ? await supabase.from('subtopic_progress').select('concept_key,passed,best_percent').eq('learner_id', learnerId)
        : { data: [], error: null };
      if (progressResult.error) {
        setError('Saved learner progress could not be verified. Refresh and try again; existing progress has not been reset.');
        setBusy(false);
        return;
      }
      const progressByConcept = new Map((progressResult.data || []).map((p: any) => [p.concept_key, p]));
      const recovered: Strand[] = [];
      for (const strandId of expectedStrands) {
        const strandUnits = canonicalUnits.filter((unit: any) => unit.strand_id === strandId)
          .sort((a: any, b: any) => Number(a.topic_order || 0) - Number(b.topic_order || 0));
        if (!strandUnits.length) continue;
        const topics: Topic[] = strandUnits.map((unit: any, topicIndex: number) => {
          const subtopics = (lessonsResult.data || [])
            .filter((lesson: any) => lesson.unit_id === unit.id && lesson.concept_key)
            .sort((a: any, b: any) => Number(a.subtopic_order || 0) - Number(b.subtopic_order || 0))
            .map((lesson: any, subIndex: number) => {
              const saved = (progressByConcept.get(lesson.concept_key) || rpcProgressByConcept.get(lesson.concept_key)) as any;
              return {
                concept_key: lesson.concept_key,
                title: lesson.title,
                unlocked: topicIndex === 0 && subIndex === 0,
                passed: Boolean(saved?.passed),
                best_percent: Number(saved?.best_percent || 0),
              };
            });
          return {
            topic_key: unit.topic_key,
            title: unit.sub_strand_title || unit.strand_title || unit.topic_key,
            unlocked: topicIndex === 0,
            levels: { easy: { status: 'not_started', best_percent: 0 }, medium: { status: 'not_started', best_percent: 0 }, hard: { status: 'not_started', best_percent: 0 } },
            subtopics,
          };
        }).filter((topic: Topic) => topic.subtopics.length > 0);
        recovered.push({
          strand_id: strandId,
          strand_title: strandUnits[0].strand_title || strandId,
          topics,
        });
      }
      rows = recovered;
    }

    // Preserve the curriculum's configured global progression: Numbers first,
    // then Algebra, Measurement and Geometry. A learner cannot jump to another
    // strand until the previous subtopic assessment has been passed.
    const orderedRows = expectedStrands
      .map((id) => rows.find((row: Strand) => row.strand_id === id))
      .filter((row): row is Strand => Boolean(row));
    let previousPassed = true;
    const progressionRows: Strand[] = orderedRows.map((parent) => ({
      ...parent,
      topics: parent.topics.map((topic) => ({
        ...topic,
        subtopics: topic.subtopics.map((sub) => {
          const unlocked = previousPassed;
          previousPassed = Boolean(sub.passed);
          return { ...sub, unlocked };
        }),
      })),
    }));
    // Derive topic availability from the first subtopic in each topic.
    const finalRows = progressionRows.map((parent) => ({
      ...parent,
      topics: parent.topics.map((topic) => ({
        ...topic,
        unlocked: Boolean(topic.subtopics[0]?.unlocked),
      })),
    }));
    rows = finalRows;

    setStrands(rows);
    const firstAvailable = rows.flatMap((parent) =>
      parent.topics.flatMap((topic) =>
        topic.subtopics.map((sub) => ({ ...sub, parentStrandId: parent.strand_id })),
      ),
    ).find((sub) => sub.unlocked && !sub.passed)
      || rows.flatMap((parent) => parent.topics.flatMap((topic) =>
        topic.subtopics.map((sub) => ({ ...sub, parentStrandId: parent.strand_id })),
      )).find((sub) => sub.unlocked);
    const selectedStrandId = firstAvailable?.parentStrandId || 'numbers';
    setStrandId(selectedStrandId);

    // Learn opens the first available subtopic in configured strand order.
    // Practice and Assessments use the same progression and expose the unlocked
    // Numbers questions instead of landing on a locked Algebra subtopic.
    if (firstAvailable) {
      const { data: lessonData, error: lessonError } = await supabase.rpc('get_subtopic_lesson', {
        p_concept_key: firstAvailable.concept_key,
      });
      if (lessonError) {
        setError(lessonError.message);
        setView('map');
      } else if (lessonData) {
        setLesson(lessonData);
        setShowSourceAnswers({});
        setSourceExerciseIndex(0);
        setSourceInputs({});
        setSourceAttempts({});
        setSourceFeedback({});
        setAssessmentIndex(0);
        if (!preserveWorkspace) {
          if (mode === 'practice') {
            setView('practiceHome');
          } else if (mode === 'assessments') {
            setView('assessmentHome');
          } else {
            setView('lesson');
          }
        }
      }
    }
    setBusy(false);
  }, [supabase, mode, grade, subjectId]);
  useEffect(() => { void loadMap(); }, [loadMap]);

  async function loadPracticeQuestions(conceptKey: string) {
    if (!supabase) return;
    setBankPracticeLoading(true);
    setBankPracticeQuestions([]);
    setBankPracticeAnswers({});
    setBankPracticeChecked({});
    setBankPracticeAttempts({});
    setBankPracticeRevealed({});
    const { data, error: practiceError } = await supabase.rpc('get_subtopic_practice_questions', {
      p_concept_key: conceptKey,
    });
    if (practiceError) {
      setError('Reviewed practice questions could not be loaded: ' + practiceError.message);
    } else {
      setBankPracticeQuestions(Array.isArray(data) ? data : []);
    }
    setBankPracticeLoading(false);
  }

  async function openLesson(key: string) {
    if (!supabase) return;
    setBusy(true); setError('');
    const { data, error: e } = await supabase.rpc('get_subtopic_lesson', { p_concept_key: key });
    if (e) setError(e.message);
    else {
      setLesson(data); setShowSourceAnswers({});
      setSourceExerciseIndex(0); setSourceInputs({}); setSourceAttempts({}); setSourceFeedback({}); setAssessmentIndex(0);
      if (mode === 'practice') {
        await loadPracticeQuestions(key);
        setView('practice');
      }
      else setView('lesson');
    }
    setBusy(false);
  }


  function requestPreparation(conceptKey: string, preparationMode: 'lesson' | 'practice' | 'assessment') {
    const parent = strands.find((item) => item.topics.some((topic) => topic.subtopics.some((sub) => sub.concept_key === conceptKey)));
    const topic = parent?.topics.find((item) => item.subtopics.some((sub) => sub.concept_key === conceptKey));
    const subtopic = topic?.subtopics.find((sub) => sub.concept_key === conceptKey);
    if (!subtopic) return;
    if (preparationMode === 'lesson') {
      setPreparation(null);
      if (parent) setStrandId(parent.strand_id);
      void openLesson(conceptKey);
      return;
    }
    setView('preparing');
    setPreparation({ key: conceptKey, mode: preparationMode, strand: parent?.strand_title || subjectLabel, subtopic: subtopic.title });
  }

  async function continueAfterPreparation() {
    const target = preparation;
    if (!target) return;
    setPreparation(null);
    if (target.mode === 'assessment') {
      await startSubtopicAssessment(target.key);
      return;
    }
    await openLesson(target.key);
    if (target.mode === 'practice') {
      setSourceExerciseIndex(0); setSourceInputs({}); setSourceAttempts({}); setSourceFeedback({}); setShowSourceAnswers({});
      await loadPracticeQuestions(target.key);
      setView('practice');
    }
  }

  async function startSubtopicAssessment(conceptKey: string) {
    if (!supabase) return;
    setBusy(true); setError(''); setResult(null); setAnswers({}); setAssessmentIndex(0);
    const { data, error: e } = await supabase.rpc('start_subtopic_assessment', { p_concept_key: conceptKey });
    if (e) setError(e.message); else { setAttempt(data); setView('assessment'); }
    setBusy(false);
  }

  async function submitAssessment() {
    if (!supabase || !attempt) return;
    setBusy(true); setError('');
    const { data, error: e } = await supabase.rpc('submit_subtopic_assessment', { p_attempt_id: attempt.attempt_id, p_answers: answers });
    if (e) setError(e.message); else { setResult(data); setAttempt(null); await loadMap(true); }
    setBusy(false);
  }

  if (isAdmin) return <AdminQuestionReview supabase={supabase} grade={grade} />;
  const strand = strands.find((s) => s.strand_id === strandId) || strands[0];
  if (busy && !strands.length) return <section className={card}><h2 className="text-xl font-black">Grade {grade} {subjectLabel}</h2><p className="mt-2 text-sm text-slate-500">Loading published lessons…</p></section>;
  if (busy && !lesson && mode !== 'learn') return <section className={card}><h2 className="text-xl font-black">Grade {grade} {subjectLabel}</h2><p className="mt-2 text-sm text-slate-500">Opening your next available subtopic…</p></section>;
  if (mode === 'learn' && busy && !lesson) return <section className={card}><h2 className="text-xl font-black">Grade {grade} {subjectLabel}</h2><p className="mt-2 text-sm text-slate-500">Opening your next available lesson…</p></section>;

  return <section className="space-y-4 text-slate-900" aria-label={`Grade ${grade} ${subjectLabel} curriculum`}>
    <LessonPreparationChecklist open={Boolean(preparation)} mode={preparation?.mode || 'lesson'} subject={subjectId} grade={grade} strand={preparation?.strand || strand?.strand_title || subjectLabel} subtopic={preparation?.subtopic || lesson?.title || 'Selected subtopic'} onContinue={() => { void continueAfterPreparation(); }} onClose={() => { setPreparation(null); setView(mode === 'assessments' ? 'assessmentHome' : 'practiceHome'); }} />
    <header className={card}><p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">WazaSchool · {mode === 'practice' ? 'Practise' : mode === 'assessments' ? 'Assessments' : 'Learn'}</p><h2 className="mt-1 text-2xl font-black">Grade {grade} {subjectLabel}</h2><p className="mt-1 text-sm text-slate-500">{mode === 'practice' ? 'Choose a subtopic to practise source exercises and reviewed questions.' : mode === 'assessments' ? 'Take level assessments or practise reviewed questions before you begin.' : 'Learn a subtopic, then use the separate Practise and Assessments menus.'}</p>{mode === 'assessments' && onNavigateToPractice && <button className={secondary + ' mt-3'} onClick={onNavigateToPractice}>Practise reviewed questions</button>}</header>
    {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</div>}
    {view === 'map' && <>
      {!strands.length && <div className={card}>No published Grade {grade} {subjectLabel} topics are available.</div>}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label={`${subjectLabel} strands`}>{strands.map((s) => { const available = s.topics.some((topic) => topic.subtopics.some((sub) => sub.unlocked)); return <button key={s.strand_id} role="tab" aria-selected={s.strand_id === strand?.strand_id} aria-disabled={!available} disabled={!available || busy} title={!available ? 'Complete the preceding subtopic assessments in sequence to unlock this strand.' : undefined} className={s.strand_id === strand?.strand_id ? primary : secondary} onClick={() => setStrandId(s.strand_id)}>{s.strand_title}{!available ? ' · Locked' : ''}</button>; })}</div>
      {strand?.topics.map((t) => <article className={card} key={t.topic_key}><div><h3 className="text-lg font-extrabold">{t.title}</h3><p className="mt-1 text-xs text-slate-500">Each subtopic unlocks after the previous subtopic assessment is passed with more than 70%.</p></div><div className="mt-4 space-y-2">{t.subtopics.map((s) => <div key={s.concept_key} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"><div><p className="font-semibold">{s.title}</p><p className="mt-1 text-xs text-slate-500">{s.passed ? `Passed · best score ${Math.round(s.best_percent)}%` : s.unlocked ? 'Ready to learn and assess' : 'Locked · pass the previous subtopic assessment'}</p></div><button className={s.unlocked ? primary : secondary} disabled={busy || !s.unlocked} onClick={() => requestPreparation(s.concept_key, mode === 'assessments' ? 'assessment' : mode === 'practice' ? 'practice' : 'lesson')}>{!s.unlocked ? 'Locked' : mode === 'practice' ? 'Practise' : mode === 'assessments' ? 'Take assessment' : s.passed ? 'Review lesson' : 'Learn lesson'}</button></div>)}</div></article>)}
    </>}
    {view === 'lesson' && lesson && <CbeLearnStage
      grade={grade}
      lesson={lesson}
      strands={strands}
      activeStrandId={strand?.strand_id || strandId}
      assignedSubjects={assignedSubjects}
      currentSubject={subjectId}
      onSubjectChange={onSubjectChange}
      onSelectStrand={(nextStrandId) => {
        const target = strands.find((item) => item.strand_id === nextStrandId);
        const firstUnlocked = target?.topics.flatMap((topic) => topic.subtopics).find((sub) => sub.unlocked);
        setStrandId(nextStrandId);
        if (firstUnlocked) requestPreparation(firstUnlocked.concept_key, mode === 'assessments' ? 'assessment' : mode === 'practice' ? 'practice' : 'lesson');
      }}
      busy={busy}
      onBack={() => { setError(''); }}
      onOpenLesson={(key) => {
        const parent = strands.find((item) => item.topics.some((topic) => topic.subtopics.some((sub) => sub.concept_key === key)));
        if (parent) setStrandId(parent.strand_id);
        requestPreparation(key, mode === 'assessments' ? 'assessment' : mode === 'practice' ? 'practice' : 'lesson');
      }}
      onPractice={() => requestPreparation(lesson.concept_key, 'practice')}
      onAssessment={() => requestPreparation(lesson.concept_key, 'assessment')}
    />}
    {(view === 'practice' || view === 'practiceHome' || view === 'assessmentHome' || view === 'assessment') && <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-12">
      <aside className="curriculum-navigator space-y-3 lg:col-span-3 lg:sticky lg:top-24">
        <div className={card}>
          <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-500">Curriculum navigator</p>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">Strands · locked strands remain viewable</p>
          <div className="mb-4 flex flex-wrap gap-2">
            {strands.map((item) => <button key={item.strand_id} type="button" aria-pressed={item.strand_id === (strand?.strand_id || strandId)} onClick={() => {
              setStrandId(item.strand_id);
              const firstUnlocked = item.topics.flatMap((topic) => topic.subtopics).find((sub) => sub.unlocked);
              if (firstUnlocked) {
                requestPreparation(firstUnlocked.concept_key, mode === 'assessments' ? 'assessment' : 'practice');
              }
            }} className={(item.strand_id === (strand?.strand_id || strandId) ? primary : secondary) + " text-left"}>{item.strand_title}{!item.topics.some((topic) => topic.subtopics.some((sub) => sub.unlocked)) ? " · Locked" : ""}</button>)}
          </div>
          <div className="space-y-2">
            {(strand?.topics || []).map((topic) => <details key={topic.topic_key} className="rounded-xl border border-slate-100 p-2" open={topic.subtopics.some((sub) => sub.concept_key === lesson?.concept_key)}>
              <summary className="cursor-pointer rounded-lg p-2 text-xs font-extrabold text-black">{topic.title} <span className="font-medium text-slate-400">({topic.subtopics.length})</span></summary>
              <div className="mt-1 space-y-1 border-l-2 border-amber-300 py-1 pl-2">
                {topic.subtopics.map((sub) => <button key={sub.concept_key} type="button" disabled={!sub.unlocked || busy} onClick={() => {
                  requestPreparation(sub.concept_key, mode === 'assessments' ? 'assessment' : 'practice');
                }} className={"w-full rounded-lg px-2.5 py-2 text-left text-xs " + (sub.unlocked ? "text-black hover:bg-slate-100" : "cursor-not-allowed text-black opacity-70")} title={!sub.unlocked ? "Pass the preceding subtopic assessment with more than 70% to unlock" : undefined}>
                  <span className="flex items-start justify-between gap-2"><span>{sub.title}</span><span>{sub.passed ? "✓" : !sub.unlocked ? "🔒" : ""}</span></span>
                  {!sub.unlocked && <span className="mt-1 block text-[10px] text-slate-500">Locked · continue in sequence</span>}
                </button>)}
              </div>
            </details>)}
            {!strand?.topics.length && <p className="py-3 text-xs text-slate-500">No published topics are available in this strand yet.</p>}
          </div>
        </div>
      </aside>
      <main className="min-w-0 space-y-4 lg:col-span-9">
    {view === 'practice' && <article className={card}><h3 className="text-xl font-black">Practice · {lesson?.title}</h3>
      <div className="mt-5"><h4 className="text-lg font-extrabold">Source exercises</h4><p className="mt-1 text-sm text-slate-500">Enter your answer to check it. The worked answer and steps appear automatically when you answer correctly or after three failed attempts.</p>
        {Array.isArray(lesson?.practice_problems) && lesson.practice_problems.length > 0 ? <div className="mt-3 space-y-3">{lesson.practice_problems.filter((_: any, i: number) => i === sourceExerciseIndex).map((p: any, i: number) => {
          const k = String(p.source_id || sourceExerciseIndex);
          const shown = !!showSourceAnswers[k] || !!sourceFeedback[k]?.revealed || !!sourceFeedback[k]?.correct;
          const attempts = sourceAttempts[k] || 0;
          const feedbackForSource = sourceFeedback[k];
          return <div key={k} className="rounded-xl border border-slate-200 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-blue-600">Exercise {sourceExerciseIndex + 1} of {lesson.practice_problems.length}</p><p className="mt-2 font-semibold">{p.question}</p>
            <label className="mt-3 block text-sm font-semibold" htmlFor={`source-answer-${k}`}>Your answer</label>
            <input id={`source-answer-${k}`} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" value={sourceInputs[k] || ''} onChange={(e) => setSourceInputs((old) => ({ ...old, [k]: e.target.value }))} placeholder="Write your answer here" disabled={shown || feedbackForSource?.correct} />
            <div className="mt-3 flex flex-wrap gap-2"><button className={primary} disabled={!String(sourceInputs[k] || '').trim() || shown || feedbackForSource?.correct} onClick={() => {
              const expected = String(p.answer ?? '');
              const submitted = String(sourceInputs[k] || '');
              const correct = practiceAnswerMatches(expected, submitted);
              const nextAttempts = attempts + 1;
              setSourceAttempts((old) => ({ ...old, [k]: nextAttempts }));
              setSourceFeedback((old) => ({ ...old, [k]: { correct, attempts: nextAttempts, revealed: !correct && nextAttempts >= 3 } }));
              if (!correct && nextAttempts >= 3) setShowSourceAnswers((old) => ({ ...old, [k]: true }));
            }}>Check answer ({Math.max(0, 3 - attempts)} {Math.max(0, 3 - attempts) === 1 ? 'trial' : 'trials'} left)</button></div>
            {feedbackForSource && <p className={feedbackForSource.correct ? 'mt-3 text-sm font-semibold text-emerald-700' : 'mt-3 text-sm font-semibold text-rose-700'}>{feedbackForSource.correct ? 'Correct — well done!' : feedbackForSource.revealed ? 'That was the third failed attempt. Review the worked answer below.' : `Not quite. Attempt ${feedbackForSource.attempts} of 3; try again.`}</p>}
            {shown && <div className="mt-3 rounded-lg bg-blue-50 p-3 text-sm"><p><strong>Answer:</strong> {p.answer || 'No approved answer is available for this source exercise yet.'}</p>{Array.isArray(p.steps) && p.steps.length > 0 ? <><p className="mt-2 font-semibold">Step-by-step working</p><ol className="mt-2 list-decimal space-y-1 pl-5">{p.steps.map((step: string, j: number) => <li key={j}>{step}</li>)}</ol></> : <p className="mt-2 text-amber-800">Step-by-step working has not yet been supplied for this exercise.</p>}</div>}
          </div>;
        })}
        <div className="flex flex-wrap gap-2 pt-1">
          <button className={secondary} disabled={sourceExerciseIndex === 0} onClick={() => setSourceExerciseIndex((i) => Math.max(0, i - 1))}>Previous exercise</button>
          <button className={primary} disabled={sourceExerciseIndex >= lesson.practice_problems.length - 1} onClick={() => setSourceExerciseIndex((i) => Math.min(lesson.practice_problems.length - 1, i + 1))}>Next exercise</button>
        </div>
      </div> : bankPracticeLoading ? (
        <p className="mt-3 text-sm text-slate-500">Loading approved practice questions…</p>
      ) : bankPracticeQuestions.length > 0 ? (
        <div className="mt-4 space-y-3">
          <h4 className="text-lg font-extrabold">Reviewed practice questions</h4>
          <p className="text-sm text-slate-500">Choose an answer and check it. The correct answer and explanation appear when you answer correctly or after three failed attempts.</p>
          {bankPracticeQuestions.map((q: any, questionIndex: number) => {
            const selected = bankPracticeAnswers[q.id];
            const checked = !!bankPracticeChecked[q.id];
            const attempts = bankPracticeAttempts[q.id] || 0;
            const revealed = !!bankPracticeRevealed[q.id];
            const correct = selected === Number(q.correct_index);
            return (
              <div key={q.id} className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-blue-600">Question {questionIndex + 1} of {bankPracticeQuestions.length}</p>
                <p className="mt-2 font-semibold">{q.stem}</p>
                <div className="mt-3 grid gap-2">
                  {(Array.isArray(q.options) ? q.options : []).map((option: string, optionIndex: number) => (
                    <button key={optionIndex} type="button" disabled={checked || revealed} onClick={() => setBankPracticeAnswers((old) => ({ ...old, [q.id]: optionIndex }))} className={(selected === optionIndex ? primary : secondary) + " w-full text-left"}>
                      {String.fromCharCode(65 + optionIndex)}. {option}
                    </button>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className={primary} disabled={selected == null || checked || revealed} onClick={() => {
                    const nextAttempts = attempts + 1;
                    setBankPracticeAttempts((old) => ({ ...old, [q.id]: nextAttempts }));
                    if (correct || nextAttempts >= 3) {
                      setBankPracticeChecked((old) => ({ ...old, [q.id]: true }));
                      setBankPracticeRevealed((old) => ({ ...old, [q.id]: true }));
                    } else {
                      setBankPracticeChecked((old) => ({ ...old, [q.id]: false }));
                    }
                  }}>Check answer ({Math.max(0, 3 - attempts)} {Math.max(0, 3 - attempts) === 1 ? 'attempt' : 'attempts'} left)</button>
                </div>
                {attempts > 0 && <p className={correct ? "mt-3 text-sm font-semibold text-emerald-700" : "mt-3 text-sm font-semibold text-rose-700"}>{correct ? "Correct — well done!" : revealed ? "That was the third failed attempt. Review the answer and explanation below." : `Not quite. Attempt ${attempts} of 3; try again.`}</p>}
                {revealed && <div className="mt-3 rounded-lg bg-blue-50 p-3 text-sm"><p><strong>Correct answer:</strong> {q.options?.[q.correct_index]}</p><p className="mt-2">{q.explanation}</p></div>}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="mt-3 text-sm text-amber-800">No approved source exercises or reviewed practice questions are available for this subtopic yet. Please notify the curriculum administrator.</p>
      )}
      </div>
    </article>}
    {view === 'assessmentHome' && <article className={card}><h3 className="text-xl font-black">Choose an assessment subtopic</h3><p className="mt-2 text-sm leading-6 text-slate-600">Use the Curriculum Navigator to browse all four strands. Locked subtopics are visible for planning, but you can start an assessment only when that subtopic is unlocked by your learning progress.</p><p className="mt-3 rounded-xl bg-blue-50 p-3 text-sm text-blue-900">Choose an unlocked subtopic on the left to begin its assessment.</p></article>}
    {view === 'practiceHome' && <article className={card}><h3 className="text-xl font-black">Choose a practice subtopic</h3><p className="mt-2 text-sm leading-6 text-slate-600">Use the Curriculum Navigator to browse the {subjectLabel} strands and topics. Locked subtopics are visible for planning, but you can practise only an unlocked subtopic.</p><p className="mt-3 rounded-xl bg-blue-50 p-3 text-sm text-blue-900">Choose an unlocked subtopic on the left to review its preparation checklist and then begin practice.</p></article>}
    {view === 'assessment' && (result ? <article className={card}><h3 className="text-xl font-black">Assessment result</h3><p className="mt-3 text-3xl font-black">{result.score}/{result.total} · {result.percent}%</p><p className={result.passed ? 'mt-2 text-emerald-700' : 'mt-2 text-rose-700'}>{result.passed ? 'Subtopic passed — the next lesson is now unlocked.' : 'Not passed yet. You need more than 70% to unlock the next lesson. Review and try again.'}</p><div className="mt-4 space-y-3">{(result.results || []).map((r: any) => <div className="rounded-xl border border-slate-200 p-3" key={r.id}><p className="font-semibold">{r.number}. {r.stem}</p><p className="mt-1 text-sm">Your answer: {r.your_text || 'Not answered'} · Correct: {r.correct_text}</p><p className="mt-1 text-sm text-slate-600">{r.explanation}</p></div>)}</div><button className={primary + ' mt-4'} onClick={() => { setResult(null); setView('assessmentHome'); void loadMap(true); }}>Back to assessment topics</button></article> : attempt && <article className={card}><div className="flex items-center justify-between"><h3 className="text-xl font-black">Subtopic assessment</h3><span className="text-sm text-slate-500">{Object.keys(answers).length}/{attempt.total} answered</span></div><p className="mt-1 text-sm text-slate-500">Answers are marked securely when submitted.</p>{(() => { const q = attempt.questions[Math.min(assessmentIndex, attempt.questions.length - 1)]; if (!q) return <p className="mt-4 text-sm text-amber-800">No assessment questions were returned. Please try again later.</p>; return <div className="mt-4"><p className="text-xs font-bold uppercase tracking-wide text-blue-600">Question {assessmentIndex + 1} of {attempt.total}</p><div className="mt-3 rounded-xl border border-slate-200 p-4"><p className="font-semibold">{q.stem}</p><div className="mt-3 grid gap-2">{q.options.map((o: Choice) => <button key={o.k} aria-pressed={answers[q.id] === o.k} className={answers[q.id] === o.k ? primary : secondary} onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.k }))}>{o.text}</button>)}</div></div><div className="mt-4 flex flex-wrap gap-2">{assessmentIndex > 0 && <button className={secondary} onClick={() => setAssessmentIndex((i) => Math.max(0, i - 1))}>Previous question</button>}{assessmentIndex < attempt.questions.length - 1 ? <button className={primary} disabled={answers[q.id] == null} onClick={() => setAssessmentIndex((i) => Math.min(attempt.questions.length - 1, i + 1))}>Next question</button> : <button className={primary} disabled={busy || Object.keys(answers).length < attempt.total} onClick={() => void submitAssessment()}>{busy ? 'Submitting…' : 'Submit assessment'}</button>}</div></div>; })()}</article>)}
      </main>
    </div>}
  </section>;
}


function FractionBarDiagram({ data }: { data: any }) {
  const denominator = Math.max(1, Math.min(16, Number(data.denominator) || 1));
  const numerator = Math.max(0, Math.min(denominator, Number(data.numerator) || 0));
  const compareDenominator = Math.max(1, Math.min(16, Number(data.comparisonDenominator) || 1));
  const compareNumerator = Math.max(0, Math.min(compareDenominator, Number(data.comparisonNumerator) || 0));
  const renderBar = (num: number, den: number, y: number, label: string) => (
    <g key={label}>
      <text x="8" y={y + 14} fontSize="10" fill="#334155">{label}</text>
      {Array.from({ length: den }, (_, i) => <rect key={i} x={112 + i * (190 / den)} y={y} width={190 / den - 1.5} height="20" rx="1.5" fill={i < num ? "#60a5fa" : "#ffffff"} stroke="#2563eb" strokeWidth="0.8" />)}
    </g>  );
  return <figure className="mt-3 rounded-xl border border-blue-200 bg-blue-50/70 p-3"><figcaption className="mb-2 text-xs font-bold text-blue-900">{data.title || 'Fraction bar'}</figcaption><svg viewBox="0 0 310 62" role="img" aria-label={String(data.title || 'Fraction bar comparison')} className="w-full max-w-xl">{renderBar(numerator, denominator, 4, numerator + '/' + denominator)}{data.comparisonDenominator != null && renderBar(compareNumerator, compareDenominator, 34, compareNumerator + '/' + compareDenominator)}</svg><p className="mt-2 text-[10px] text-slate-600">Shaded sections show the numerator; each bar is divided into equal denominator parts.</p></figure>;
}

function AdminQuestionReview({ supabase, grade = 7 }: { supabase: ReturnType<typeof getSupabase>; grade?: 7 | 8 | 9 }) {
  const [rows, setRows] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [busy, setBusy] = useState(true);
  const [pendingOnly, setPendingOnly] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const refresh = useCallback(async () => {
    if (!supabase) { setError('Supabase is not configured.'); setBusy(false); return; }
    setBusy(true); setError('');
    const { data: lessons, error: le } = await supabase.from('lessons').select('concept_key,title,subtopic_order,curriculum_units!inner(strand_id,strand_title,grade,subject_id,sub_strand_title,strand_order,topic_order)').eq('curriculum_units.grade', grade).eq('curriculum_units.subject_id', 'mathematics').not('concept_key', 'is', null);
    if (le) { setError(le.message); setBusy(false); return; }
    const keys = (lessons || []).map((x: any) => x.concept_key).filter(Boolean);
    const { data: qs, error: qe } = keys.length ? await supabase.from('question_bank').select('concept_key,review_status').in('concept_key', keys).range(0, 4999) : { data: [], error: null };
    if (qe) { setError(qe.message); setBusy(false); return; }
    const counts = new Map<string, any>();
    for (const q of qs || []) { const c = counts.get(q.concept_key) || { total: 0, approved: 0, flagged: 0 }; c.total++; if (q.review_status === 'teacher_approved') c.approved++; if (q.review_status === 'needs_fix') c.flagged++; counts.set(q.concept_key, c); }
    setRows((lessons || []).map((l: any) => { const u = Array.isArray(l.curriculum_units) ? l.curriculum_units[0] : l.curriculum_units; return { ...l, ...u, counts: counts.get(l.concept_key) || { total: 0, approved: 0, flagged: 0 } }; }).sort((a: any,b: any) => a.strand_order-b.strand_order || a.topic_order-b.topic_order || a.subtopic_order-b.subtopic_order));
    setBusy(false);
  }, [supabase, grade]);
  useEffect(() => { void refresh(); }, [refresh]);
  async function open(row: any) { if (!supabase) return; setSelected(row); setMessage(''); setSelectedQuestionIds([]); const { data, error: e } = await supabase.from('question_bank').select('id,seq,tier,stem,options,correct_index,explanation,review_status,is_active').eq('concept_key', row.concept_key).order('seq'); if (e) setError(e.message); else setQuestions(data || []); }
  const isApprovable = (q: any) => Boolean(q.is_active !== false && q.stem?.trim() && q.explanation?.trim() && Array.isArray(q.options) && q.options.length === 4 && new Set(q.options.map((o: any) => String(o).trim())).size === 4 && Number.isInteger(q.correct_index) && q.correct_index >= 0 && q.correct_index <= 3 && String(q.options[q.correct_index] || '').trim());
  async function bulkApproveSelected() {
    if (!supabase || !selectedQuestionIds.length || bulkBusy) return;
    const chosen = questions.filter((q) => selectedQuestionIds.includes(q.id));
    const invalid = chosen.filter((q) => !isApprovable(q));
    if (invalid.length) { setError(`${invalid.length} selected question(s) cannot be approved: each must be active and have a prompt, four distinct options, a valid answer key, and an explanation. Remove them from selection or fix them first.`); return; }
    if (!window.confirm(`You selected ${chosen.length} question(s). Have you personally verified every selected answer and explanation against the source? This will approve only the selected questions.`)) return;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) { setError('Session expired. Sign in again.'); return; }
    setBulkBusy(true); setError(''); setMessage('');
    const { data, error: updateError } = await supabase.from('question_bank').update({ review_status: 'teacher_approved', reviewed_at: new Date().toISOString(), reviewed_by: userData.user.id }).in('id', selectedQuestionIds).select('id');
    if (updateError) { setError(updateError.message); setBulkBusy(false); return; }
    const updated = data?.length || 0;
    setMessage(`Bulk review complete: ${updated} question(s) approved.`);
    setSelectedQuestionIds([]);
    await open(selected);
    await refresh();
    setBulkBusy(false);
  }
  async function decide(q: any, status: 'teacher_approved' | 'needs_fix' | 'authored') {
    if (!supabase) return;
    if (status === 'teacher_approved') {
      if (!isApprovable(q)) { setError('Cannot approve: require an active question, prompt, four options, valid answer key and explanation. Check mathematical correctness against the source manually.'); return; }
      if (!window.confirm('Have you verified this question and its answer against the source?')) return;
    }
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) { setError('Session expired. Sign in again.'); return; }
    const { error: e } = await supabase.from('question_bank').update({ review_status: status, reviewed_at: status === 'authored' ? null : new Date().toISOString(), reviewed_by: status === 'authored' ? null : userData.user.id }).eq('id', q.id).select('id').single();
    if (e) { setError(e.message); return; }
    setError(''); setMessage(status === 'teacher_approved' ? 'Question approved individually.' : status === 'needs_fix' ? 'Question flagged.' : 'Review reset.');
    await open(selected); await refresh();
  }
  if (!supabase) return <div className={card}>Supabase is not configured.</div>;
  const shown = rows.filter((r) => !pendingOnly || r.counts.total === 0 || r.counts.approved !== r.counts.total);
  return <section className="space-y-4 text-slate-900"><header className={card}><p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">Super Admin · Curriculum QA</p><h2 className="mt-1 text-2xl font-black">Question review</h2><p className="mt-1 text-sm text-slate-500">Review each question individually. No bulk-approval action is available. Publishing a strand does not approve its questions.</p><div className="mt-3 flex flex-wrap items-center gap-3"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={pendingOnly} onChange={(e) => setPendingOnly(e.target.checked)} /> Only subtopics needing review</label><button className={secondary} onClick={() => void refresh()}>Refresh</button><span className="text-sm font-bold">{rows.filter((r) => r.counts.total > 0 && r.counts.approved === r.counts.total).length}/{rows.length} subtopics approved</span></div></header>
    {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</div>}{message && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</div>}
    {selected ? <div className={card}><div className="flex items-start justify-between gap-3"><div><h3 className="text-lg font-extrabold">{selected.title}</h3><p className="text-xs text-slate-500">{selected.strand_title} · {selected.sub_strand_title}</p></div><button className={secondary} onClick={() => setSelected(null)}>Back</button></div><p className="mt-3 text-sm text-slate-600">Check the prompt, options, keyed answer and explanation against the source. Select only questions you have verified; bulk review never bypasses the question-quality checks.</p><div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3"><button className={secondary} disabled={bulkBusy || !questions.some((q) => q.review_status !== 'teacher_approved' && isApprovable(q))} onClick={() => setSelectedQuestionIds(questions.filter((q) => q.review_status !== 'teacher_approved' && isApprovable(q)).map((q) => q.id))}>Select all eligible pending</button><button className={secondary} disabled={bulkBusy || !selectedQuestionIds.length} onClick={() => setSelectedQuestionIds([])}>Clear selection</button><button className={primary} disabled={bulkBusy || !selectedQuestionIds.length} onClick={() => void bulkApproveSelected()}>{bulkBusy ? 'Reviewing…' : `Bulk approve selected (${selectedQuestionIds.length})`}</button><span className="text-xs text-slate-600">Only selected questions will be updated.</span></div><div className="mt-3 space-y-3">{questions.map((q) => <article className="rounded-xl border border-slate-200 p-4" key={q.id}><div className="flex items-center justify-between gap-3"><label className="flex items-center gap-2"><input type="checkbox" checked={selectedQuestionIds.includes(q.id)} disabled={bulkBusy || q.review_status === 'teacher_approved' || !isApprovable(q)} onChange={(e) => setSelectedQuestionIds((old) => e.target.checked ? [...old, q.id] : old.filter((id) => id !== q.id))} aria-label={`Select question ${q.seq} for bulk review`} /><strong>{q.seq}. {labels[q.tier as Tier]}</strong></label><span className="text-xs font-bold">{q.review_status}{!isApprovable(q) && q.review_status !== 'teacher_approved' ? ' · not eligible for bulk approval' : ''}</span></div><p className="mt-3 font-semibold">{q.stem}</p><ol className="mt-2 list-[upper-alpha] space-y-1 pl-6 text-sm">{(q.options || []).map((o: string, i: number) => <li key={i} className={i === q.correct_index ? 'font-bold text-emerald-700' : ''}>{o}{i === q.correct_index ? ' · keyed answer' : ''}</li>)}</ol><p className="mt-2 text-sm text-slate-600">{q.explanation}</p><div className="mt-3 flex flex-wrap gap-2"><button className={primary} onClick={() => void decide(q, 'teacher_approved')}>Approve this question</button><button className={secondary} onClick={() => void decide(q, 'needs_fix')}>Flag as wrong</button>{q.review_status !== 'authored' && <button className={secondary} onClick={() => void decide(q, 'authored')}>Reset review</button>}</div></article>)}</div>{!questions.length && <p className="mt-3 text-sm text-amber-800">No questions exist for this subtopic yet.</p>}</div> : busy ? <div className={card}>Loading question-bank review status…</div> : shown.map((r) => <article className={card} key={r.concept_key}><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-extrabold">{r.title}</h3><p className="mt-1 text-xs text-slate-500">{r.strand_title} · {r.sub_strand_title}</p></div><div className="text-right text-sm"><p className="font-bold">{r.counts.approved}/{r.counts.total} approved</p>{r.counts.flagged > 0 && <p className="text-rose-700">{r.counts.flagged} flagged</p>}</div></div><button className={secondary + ' mt-3'} onClick={() => void open(r)}>Review questions</button></article>)}
  </section>;
}