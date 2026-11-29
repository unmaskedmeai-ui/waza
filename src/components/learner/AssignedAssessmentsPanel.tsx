import React, { useEffect, useState } from 'react';
import { CheckSquare, Clock, Loader2, Send } from 'lucide-react';
import { getSupabase } from '../../services/supabaseService';
import { Grade, SubjectId } from '../../types/waza';

type SavedQuestion = {
  id: string;
  stem: string;
  options: { id: string; text: string }[];
  correctOptionId?: string;
  acceptedAnswers: string[];
  explanation?: string;
  questionType: string;
};

type SavedAssessment = {
  id: string;
  title: string;
  subjectId: SubjectId;
  grade: number;
  timeLimitMinutes: number;
  assignedAt: string;
  questions: SavedQuestion[];
  needsTeacherMarking: boolean;
};

interface Props {
  learnerId: string;
  grade: Grade;
  subjectId: SubjectId;
}

export const AssignedAssessmentsPanel: React.FC<Props> = ({ learnerId, grade, subjectId }) => {
  const [items, setItems] = useState<SavedAssessment[]>([]);
  const [selected, setSelected] = useState<SavedAssessment | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [startedAt, setStartedAt] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ title: string; score: number; total: number; percent: number } | null>(null);

  useEffect(() => {
    const client = getSupabase();
    if (!client || !learnerId) { setItems([]); return; }
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      const { data: assignments, error: assignmentError } = await client
        .from('assessment_assignments')
        .select('assessment_id,assigned_at,status')
        .eq('learner_id', learnerId)
        .order('assigned_at', { ascending: false });
      if (assignmentError) {
        if (!cancelled) { setError('Could not load assigned assessments: ' + assignmentError.message); setLoading(false); }
        return;
      }
      const ids = Array.from(new Set((assignments || []).map((row: any) => row.assessment_id).filter(Boolean)));
      if (!ids.length) {
        if (!cancelled) { setItems([]); setLoading(false); }
        return;
      }
      const { data: rows, error: assessmentError } = await client
        .from('assessments')
        .select('id,title,subject_id,grade,time_limit_minutes,questions,created_at')
        .in('id', ids)
        .eq('is_active', true);
      if (assessmentError) {
        if (!cancelled) { setError('Could not load assessment details: ' + assessmentError.message); setLoading(false); }
        return;
      }
      const assignmentMap = new Map((assignments || []).map((row: any) => [row.assessment_id, row]));
      const mapped: SavedAssessment[] = (rows || []).map((row: any) => {
        const questions: SavedQuestion[] = (Array.isArray(row.questions) ? row.questions : []).map((q: any, index: number) => {
          const options = Array.isArray(q.options) ? q.options.map((option: any, optionIndex: number) => ({
            id: String(option.id ?? option.label ?? optionIndex + 1),
            text: String(option.text ?? option.value ?? option),
          })) : [];
          return {
            id: String(q.id ?? row.id + '-q-' + (index + 1)),
            stem: String(q.stem ?? q.question ?? q.prompt ?? ''),
            options,
            correctOptionId: q.correctOptionId ?? q.correct_option_id ?? undefined,
            acceptedAnswers: Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers.map(String) : Array.isArray(q.accepted_answers) ? q.accepted_answers.map(String) : [],
            explanation: String(q.explanation ?? ''),
            questionType: String(q.questionType ?? q.question_type ?? (options.length ? 'multiple_choice' : 'short_answer')),
          };
        });
        const needsTeacherMarking = questions.some((q) =>
          q.questionType === 'structured' ||
          (q.questionType === 'multiple_choice' && (!q.correctOptionId || !q.options.some((option) => option.id === q.correctOptionId))) ||
          (q.questionType !== 'multiple_choice' && !q.acceptedAnswers.some((answer) => answer.trim()))
        );
        const assignment = assignmentMap.get(row.id) as any;
        return {
          id: row.id, title: String(row.title || 'Assigned assessment'), subjectId: row.subject_id,
          grade: Number(row.grade) || 7, timeLimitMinutes: Number(row.time_limit_minutes) || 30,
          assignedAt: assignment?.assigned_at || row.created_at || '', questions, needsTeacherMarking,
        };
      }).filter((item) => item.subjectId === subjectId && item.grade === grade);
      if (!cancelled) { setItems(mapped); setError(''); setLoading(false); }
    };
    void load();
    return () => { cancelled = true; };
  }, [learnerId, grade, subjectId]);

  const start = (item: SavedAssessment) => {
    setSelected(item);
    setAnswers({});
    setStartedAt(new Date().toISOString());
    setResult(null);
    setError('');
  };

  const submit = async () => {
    if (!selected || saving || selected.needsTeacherMarking) return;
    const client = getSupabase();
    if (!client) { setError('Assessment storage is not configured. Your answers were not saved.'); return; }
    setSaving(true);
    setError('');
    let score = 0;
    for (const question of selected.questions) {
      const answer = String(answers[question.id] || '').trim();
      if (question.questionType === 'multiple_choice') {
        if (answer === question.correctOptionId) score += 1;
      } else if (question.acceptedAnswers.some((expected) => expected.trim().toLowerCase().replace(/,/g, '') === answer.toLowerCase().replace(/,/g, ''))) {
        score += 1;
      }
    }
    const total = selected.questions.length;
    if (!total) { setError('This assessment has no questions. No result was saved.'); setSaving(false); return; }
    const percent = Math.round((score / total) * 100);
    const submittedAt = new Date().toISOString();
    const { error: saveError } = await client.from('assessment_attempts').insert({
      assessment_id: selected.id, learner_id: learnerId, answers, score, total_questions: total,
      percentage: percent, started_at: startedAt || submittedAt, submitted_at: submittedAt,
    });
    if (saveError) {
      setError('Your result could not be saved: ' + saveError.message + '. No completion was recorded.');
      setSaving(false);
      return;
    }
    setResult({ title: selected.title, score, total, percent });
    setSelected(null);
    setAnswers({});
    setSaving(false);
  };

  return (
    <section className="waza-card mb-5 rounded-2xl border border-blue-100 bg-white p-4 sm:p-6 space-y-4">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-blue-50 p-2 text-blue-700"><CheckSquare className="h-5 w-5" /></div>
        <div><h2 className="text-base font-black text-slate-900">Assessments assigned to you</h2><p className="mt-1 text-xs text-slate-500">Saved assessments assigned by your teacher or school Admin.</p></div>
      </div>
      {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {result && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4"><p className="font-bold text-emerald-900">Result saved: {result.title}</p><p className="mt-1 text-sm text-emerald-800">{result.score}/{result.total} correct · {result.percent}%</p></div>}
      {loading && <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading assignments…</p>}
      {!loading && !selected && items.length === 0 && <p className="text-sm text-slate-600">No saved assessments have been assigned for this subject and grade yet.</p>}
      {!selected && items.map((item) => (
        <div key={item.id} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
          <div><h3 className="font-bold text-slate-900">{item.title}</h3><p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><Clock className="h-3.5 w-3.5" /> Grade {item.grade} · {item.questions.length} questions · {item.timeLimitMinutes} min</p>{item.needsTeacherMarking && <p className="mt-1 text-xs text-amber-700">Contains items that require teacher marking or an answer-key correction.</p>}</div>
          <button disabled={item.needsTeacherMarking || item.questions.length === 0} onClick={() => start(item)} className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{item.needsTeacherMarking ? 'Await teacher review' : 'Start assessment'}</button>
        </div>
      ))}
      {selected && (
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3"><div><h3 className="text-lg font-black text-slate-900">{selected.title}</h3><p className="text-xs text-slate-500">{selected.questions.length} questions</p></div><button onClick={() => { setSelected(null); setError(''); }} className="text-xs font-bold text-blue-700">Cancel</button></div>
          {selected.questions.map((question, index) => (
            <div key={question.id} className="rounded-xl border border-slate-200 p-4 space-y-3">
              <p className="text-sm font-semibold text-slate-900">{index + 1}. {question.stem}</p>
              {question.questionType === 'multiple_choice' ? (
                <div className="grid gap-2 sm:grid-cols-2">{question.options.map((option) => <label key={option.id} className="flex cursor-pointer gap-2 rounded-lg border border-slate-200 p-3 text-sm"><input type="radio" name={question.id} checked={answers[question.id] === option.id} onChange={() => setAnswers((previous) => ({ ...previous, [question.id]: option.id }))} /><span>{option.id}. {option.text}</span></label>)}</div>
              ) : <input value={answers[question.id] || ''} onChange={(event) => setAnswers((previous) => ({ ...previous, [question.id]: event.target.value }))} placeholder="Type your answer" className="w-full rounded-lg border border-slate-200 p-3 text-sm" />}
            </div>
          ))}
          <button disabled={saving} onClick={() => void submit()} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"><Send className="h-4 w-4" />{saving ? 'Saving result…' : 'Submit assessment'}</button>
        </div>
      )}
    </section>
  );
};
