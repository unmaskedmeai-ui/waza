import React, { useState } from 'react';
import { Database, Search, Filter, CheckCircle2, AlertCircle, Edit } from 'lucide-react';
import { Question, SubjectId, Grade, Unit } from '../../types/waza';

interface TeacherQuestionBankProps {
  questions: Question[];
  units?: Unit[];
  currentSubject: SubjectId;
  grade: Grade;
  onUpdateQuestion?: (q: Question) => Promise<boolean | void> | boolean | void;
}

export const TeacherQuestionBank: React.FC<TeacherQuestionBankProps> = ({
  questions,
  units = [],
  currentSubject,
  grade,
  onUpdateQuestion,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<SubjectId>(currentSubject);
  const [gradeFilter, setGradeFilter] = useState<Grade>(grade);
  const [searchQuery, setSearchQuery] = useState('');
  const [strandFilter, setStrandFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [subtopicFilter, setSubtopicFilter] = useState('all');
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [editStem, setEditStem] = useState('');
  const [editExplanation, setEditExplanation] = useState('');
  const [editOptions, setEditOptions] = useState('');
  const [editCorrectOptionId, setEditCorrectOptionId] = useState('');
  const [editAcceptedAnswers, setEditAcceptedAnswers] = useState('');
  const [isSavingQuestion, setIsSavingQuestion] = useState(false);
  const [questionSaveError, setQuestionSaveError] = useState('');

  const baseQuestions = questions.filter((q) => q.subjectId === subjectFilter && q.grade === gradeFilter);
  const conceptTitles = new Map(units.flatMap((unit) => unit.concepts.map((concept) => [concept.id, concept.title] as const)));
  const formatHierarchyLabel = (value: string) => value.split(/[._-]+/).filter(Boolean).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  const subtopicLabel = (question: Question) => conceptTitles.get(question.conceptId)
    || (question.conceptId.includes('.') ? formatHierarchyLabel(question.conceptId.split('.').pop() || question.conceptId) : question.conceptId);
  const uniqueValues = (values: string[]) => Array.from(new Set(values.map((value) => value.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b));
  const strandOptions = uniqueValues(baseQuestions.map((q) => q.strand));
  const topicOptions = uniqueValues(baseQuestions.filter((q) => strandFilter === 'all' || q.strand === strandFilter).map((q) => q.subStrand));
  const subtopicOptions = uniqueValues(baseQuestions.filter((q) => (strandFilter === 'all' || q.strand === strandFilter) && (topicFilter === 'all' || q.subStrand === topicFilter)).map(subtopicLabel));
  const filteredQuestions = baseQuestions.filter((q) => {
    const matchStrand = strandFilter === 'all' || q.strand === strandFilter;
    const matchTopic = topicFilter === 'all' || q.subStrand === topicFilter;
    const matchSubtopic = subtopicFilter === 'all' || subtopicLabel(q) === subtopicFilter;
    const term = searchQuery.trim().toLowerCase();
    const matchSearch = !term || q.stem.toLowerCase().includes(term) || q.subStrand.toLowerCase().includes(term) || subtopicLabel(q).toLowerCase().includes(term);
    return matchStrand && matchTopic && matchSubtopic && matchSearch;
  });



  return (
    <div className="space-y-6">
      {/* 1. Compact Top Strip with Only Necessities */}
      <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
            <Database className="w-3.5 h-3.5 text-cyan-200" />
            Item Bank
          </span>
          <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
            CBC Question Bank &amp; Calibration
          </h2>
          <span className="text-xs text-blue-200 hidden md:inline">
            · Standardized KICD Assessment Items
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="waza-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Subject Pills */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs">
            {[
              { id: 'mathematics', label: 'Mathematics' },
              { id: 'pre_technical', label: 'Pre-Technical' },
              { id: 'integrated_science', label: 'Integrated Science' },
            ].map((s) => (
              <button
                key={s.id}
                onClick={() => setSubjectFilter(s.id as SubjectId)}
                className={`px-3 py-1 rounded-md font-semibold transition-colors ${
                  subjectFilter === s.id ? 'bg-white text-blue-800 shadow-xs' : 'text-slate-600'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Grade Selector */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs font-mono font-bold">
            {([7, 8, 9] as Grade[]).map((g) => (
              <button
                key={g}
                onClick={() => setGradeFilter(g)}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  gradeFilter === g ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                G{g}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full">
          <label className="text-[11px] font-semibold text-slate-600">Strand
            <select value={strandFilter} onChange={(e) => { setStrandFilter(e.target.value); setTopicFilter('all'); setSubtopicFilter('all'); }} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"><option value="all">All strands</option>{strandOptions.map((value) => <option key={value} value={value}>{formatHierarchyLabel(value)}</option>)}</select>
          </label>
          <label className="text-[11px] font-semibold text-slate-600">Topic
            <select value={topicFilter} onChange={(e) => { setTopicFilter(e.target.value); setSubtopicFilter('all'); }} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"><option value="all">All topics</option>{topicOptions.map((value) => <option key={value} value={value}>{formatHierarchyLabel(value)}</option>)}</select>
          </label>
          <label className="text-[11px] font-semibold text-slate-600">Subtopic
            <select value={subtopicFilter} onChange={(e) => setSubtopicFilter(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"><option value="all">All subtopics</option>{subtopicOptions.map((value) => <option key={value} value={value}>{formatHierarchyLabel(value)}</option>)}</select>
          </label>
        </div>

        {/* Search */}
        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search stems or sub-strands..."
            className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-white"
          />
        </div>
      </div>

      {/* Question Cards List */}
      <div className="space-y-3">
        <div className="text-xs text-slate-500 font-semibold px-1">
          Showing {filteredQuestions.length} questions for{' '}
          <span className="capitalize">{subjectFilter.replace('_', ' ')}</span> (Grade {gradeFilter})
        </div>

        {filteredQuestions.map((q, idx) => (
          <div key={q.id} className="waza-card p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-blue-700 font-mono">Item #{idx + 1}</span>
                <span className="text-slate-400">·</span>
                <span className="font-semibold text-slate-700">{formatHierarchyLabel(q.strand)} · {formatHierarchyLabel(q.subStrand)} · {subtopicLabel(q)}</span>
                {q.sourcePage && (
                  <span className="text-[11px] text-slate-400 font-mono">
                    (Page {q.sourcePage})
                  </span>
                )}
                <span className="text-[10px] text-slate-500">· {q.sourceBlockType || 'curriculum item'} · {q.conceptId}</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800">
                  Diff {q.difficulty}/5
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {q.status}
                </span>
              </div>
            </div>

            {editingQuestionId === q.id ? (
              <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/40 p-3">
                <label className="block text-xs font-bold text-slate-700">Question / sub-question</label>
                <textarea value={editStem} onChange={(e) => setEditStem(e.target.value)} rows={3} className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm" />
                {q.questionType === 'multiple_choice' && (
                  <>
                    <label className="block text-xs font-bold text-slate-700">Answer options (one per line)</label>
                    <textarea value={editOptions} onChange={(e) => setEditOptions(e.target.value)} rows={4} className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm" />
                    <label className="block text-xs font-bold text-slate-700">Correct option</label>
                    <select value={editCorrectOptionId} onChange={(e) => setEditCorrectOptionId(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm">
                      {editOptions.split(/\r?\n/).map((value) => value.trim()).filter(Boolean).map((value, index) => {
                        const optionId = q.options?.[index]?.id || String.fromCharCode(65 + index);
                        return <option key={optionId} value={optionId}>{optionId}. {value}</option>;
                      })}
                    </select>
                  </>
                )}
                <label className="block text-xs font-bold text-slate-700">Worked answer / explanation</label>
                <textarea value={editExplanation} onChange={(e) => setEditExplanation(e.target.value)} rows={3} className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs" />
                {q.questionType === 'short_answer' && (
                  <>
                    <label className="block text-xs font-bold text-slate-700">Accepted answers (one per line)</label>
                    <textarea value={editAcceptedAnswers} onChange={(e) => setEditAcceptedAnswers(e.target.value)} rows={2} className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs" />
                  </>
                )}
                {questionSaveError && <p role="alert" className="text-xs text-rose-700">{questionSaveError}</p>}
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setEditingQuestionId(null)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold">Cancel</button>
                  <button type="button" disabled={!editStem.trim() || !onUpdateQuestion || isSavingQuestion} onClick={async () => {
                    if (!onUpdateQuestion) return;
                    setIsSavingQuestion(true);
                    setQuestionSaveError('');
                    try {
                      const result = await onUpdateQuestion({
                        ...q,
                        stem: editStem.trim(),
                        explanation: editExplanation.trim(),
                        options: q.questionType === 'multiple_choice'
                          ? editOptions.split(/\r?\n/).map((value) => value.trim()).filter(Boolean).map((value, index) => ({ id: q.options?.[index]?.id || String.fromCharCode(65 + index), text: value }))
                          : q.options,
                        correctOptionId: q.questionType === 'multiple_choice' ? editCorrectOptionId : q.correctOptionId,
                        acceptedAnswers: q.questionType === 'short_answer' ? editAcceptedAnswers.split(/\r?\n/).map((v) => v.trim()).filter(Boolean) : q.acceptedAnswers,
                        status: 'published',
                      });
                      if (result === false) return;
                      setEditingQuestionId(null);
                    } catch (error) {
                      setQuestionSaveError(error instanceof Error ? error.message : 'Question was not saved.');
                    } finally {
                      setIsSavingQuestion(false);
                    }
                  }} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">{isSavingQuestion ? 'Saving…' : 'Save & Republish'}</button>
                </div>
                {!onUpdateQuestion && <p className="text-xs text-rose-700">Saving is not configured for this view.</p>}
              </div>
            ) : (
              <div className="text-sm font-semibold text-slate-900">{q.stem}</div>
            )}

            {q.questionType === 'multiple_choice' && q.options && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {q.options.map((opt, oIdx) => (
                  <div
                    key={opt.id}
                    className={`p-2 rounded-lg border flex items-center gap-2 ${
                      opt.id === q.correctOptionId
                        ? 'border-emerald-300 bg-emerald-50/70 font-semibold text-emerald-950'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <span className="font-mono font-bold text-slate-500">
                      {String.fromCharCode(65 + oIdx)}.
                    </span>
                    <span>{opt.text}</span>
                    {opt.id === q.correctOptionId && (
                      <span className="ml-auto text-[10px] text-emerald-700 font-bold">✓ Key</span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {q.questionType === 'short_answer' && q.acceptedAnswers && (
              <div className="text-xs bg-slate-50 p-2.5 rounded-lg text-slate-700 font-mono">
                Accepted answers: <span className="font-bold text-blue-800">{q.acceptedAnswers.join(', ')}</span>
              </div>
            )}

            <div className="text-xs text-slate-500 bg-blue-50/40 p-2.5 rounded-lg border border-blue-50">
              <span className="font-bold text-blue-900">Explanation:</span> {q.explanation}
            </div>
            {editingQuestionId !== q.id && (
              <div className="flex justify-end">
                <button type="button" onClick={() => {
                  setEditingQuestionId(q.id);
                  setEditStem(q.stem);
                  setEditExplanation(q.explanation || '');
                  setEditOptions((q.options || []).map((option) => option.text).join('\n'));
                  setEditCorrectOptionId(q.correctOptionId || q.options?.[0]?.id || '');
                  setEditAcceptedAnswers((q.acceptedAnswers || []).join('\n'));
                }} className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-50">
                  <Edit className="h-3.5 w-3.5" /> Edit &amp; republish
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

    </div>
  );
};
