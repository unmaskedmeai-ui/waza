import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, ChevronRight, FlaskConical, Search, Wrench } from 'lucide-react';
import { MathRenderer } from '../components/learner/MathRenderer';
import { SourceFigure, SourceTables } from '../components/learner/CurriculumSourceVisuals';

type Subtopic = { concept_key: string; title: string; unlocked: boolean; passed: boolean; best_percent: number };
type Topic = { topic_key: string; title: string; unlocked: boolean; subtopics: Subtopic[] };
type Strand = { strand_id: string; strand_title: string; topics: Topic[] };
type LessonStageProps = {
  lesson: any;
  grade?: 7 | 8 | 9;
  strands: Strand[];
  activeStrandId: string;
  assignedSubjects: string[];
  currentSubject: string;
  onSubjectChange?: (subject: string) => void;
  onSelectStrand: (strandId: string) => void;
  busy: boolean;
  onBack: () => void;
  onOpenLesson: (key: string) => void;
  onPractice: () => void;
  onAssessment: () => void;
  showBackButton?: boolean;
};

const panel = 'rounded-2xl border border-slate-200 bg-white shadow-sm';
const secondary = 'rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50';

export function CbeLearnStage({ lesson, grade = 7, strands, activeStrandId, assignedSubjects, currentSubject, onSubjectChange, onSelectStrand, busy, onBack, onOpenLesson, onPractice, onAssessment, showBackButton = false }: LessonStageProps) {
  const [tab, setTab] = useState<'notes' | 'examples' | 'visual'>('notes');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const strand = strands.find((item) => item.strand_id === activeStrandId) || strands[0];
  const examples = Array.isArray(lesson?.worked_examples) ? lesson.worked_examples : [];
  const diagrams = Array.isArray(lesson?.whiteboard_diagrams) ? lesson.whiteboard_diagrams : [];
  const notes = lesson?.concept_notes ?? lesson?.content ?? lesson?.introduction ?? lesson?.summary ?? '';
  const context = lesson?.context ?? lesson?.introduction ?? lesson?.summary ?? 'Study the notes and examples supplied for this published subtopic.';
  const hasDistinctNotes = Boolean(String(notes).trim()) && String(notes).trim() !== String(context).trim();
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const source = q
      ? strands.flatMap((parent) => parent.topics.map((topic) => ({ ...topic, strandTitle: parent.strand_title })))
      : (strand?.topics || []).map((topic) => ({ ...topic, strandTitle: '' }));
    return source.map((topic) => ({
      ...topic,
      subtopics: topic.subtopics.filter((sub) => !q || sub.title.toLowerCase().includes(q) || topic.title.toLowerCase().includes(q) || topic.strandTitle.toLowerCase().includes(q)),
    })).filter((topic) => topic.subtopics.length > 0);
  }, [strands, strand, search]);

  return <div className="mx-auto w-full min-w-0 max-w-[1600px] space-y-4 text-slate-900">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-3 py-2 text-xs font-black text-white"><BookOpen className="h-4 w-4 text-amber-300" /> Grade {grade} · CBE</span>
        {([{id:'mathematics',label:'Mathematics',icon:BookOpen},{id:'integrated_science',label:'Integrated Science',icon:FlaskConical},{id:'pre_technical',label:'Pre-Technical',icon:Wrench}] as const).filter((subject) => assignedSubjects.includes(subject.id)).map((subject) => { const Icon = subject.icon; return <button key={subject.id} type="button" onClick={() => onSubjectChange?.(subject.id)} className={'inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-black transition ' + (subject.id === currentSubject ? 'border-2 border-slate-950 bg-amber-300 text-slate-950' : 'bg-slate-100 text-slate-700 hover:bg-slate-200')}><Icon className="h-4 w-4" /> {subject.label}{subject.id === currentSubject && <Check className="h-4 w-4" />}</button>; })}
      </div>
      {showBackButton && <button className={secondary} onClick={onBack}><ArrowLeft className="mr-1 inline h-3.5 w-3.5" /> All topics</button>}
    </div>

    <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-12">
      <aside className="curriculum-navigator space-y-3 lg:col-span-3 lg:sticky lg:top-24">
        <div className={panel + ' p-4'}>
          <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-500">Curriculum navigator</p>
          <label className="mb-3 block text-[10px] font-bold uppercase tracking-wide text-slate-500">Strand
            <select value={activeStrandId} onChange={(event) => onSelectStrand(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold normal-case text-slate-800 outline-none focus:ring-2 focus:ring-amber-300">{strands.map((item) => <option key={item.strand_id} value={item.strand_id}>{item.strand_title}</option>)}</select>
          </label>
          <label className="relative block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search strands or lessons…" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-amber-300" />
          </label>
          <div className="mt-4 space-y-2">
            {filtered.map((topic) => {
              const isOpen = Object.prototype.hasOwnProperty.call(expanded, topic.topic_key)
                ? expanded[topic.topic_key]
                : (!search && topic.subtopics.some((sub) => sub.concept_key === lesson?.concept_key));
              return <section className="rounded-xl border border-slate-100 p-2" key={topic.topic_key}>
                {search && topic.strandTitle && <p className="px-2 pt-1 text-[10px] font-bold uppercase tracking-wide text-amber-700">{topic.strandTitle}</p>}
                <button className="flex w-full items-center justify-between gap-2 rounded-lg p-2 text-left text-xs font-extrabold text-black hover:bg-slate-50" onClick={() => setExpanded((old) => ({ ...old, [topic.topic_key]: !isOpen }))}>
                  <span>{topic.title} <span className="ml-1 font-medium text-slate-400">({topic.subtopics.length})</span></span>
                  {isOpen ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
                </button>
                {isOpen && <div className="space-y-1 border-l-2 border-amber-300 py-1 pl-2">
                  {topic.subtopics.map((sub) => <button key={sub.concept_key} disabled={!sub.unlocked || busy} onClick={() => onOpenLesson(sub.concept_key)} className={'w-full rounded-lg px-2.5 py-2 text-left text-xs transition ' + (sub.concept_key === lesson?.concept_key ? 'border border-amber-400 bg-amber-300 font-black text-slate-950' : sub.unlocked ? 'text-black hover:bg-slate-100' : 'cursor-not-allowed text-black')} title={!sub.unlocked ? 'Pass the previous subtopic assessment with more than 70% to unlock' : undefined}>
                    <span className="flex items-start justify-between gap-2"><span>{sub.title}</span>{sub.passed ? <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" /> : !sub.unlocked ? <span aria-label="Locked">🔒</span> : null}</span>
                  </button>)}
                </div>}
              </section>;
            })}
            {!filtered.length && <p className="py-4 text-center text-xs text-slate-500">No matching published lessons.</p>}
          </div>
        </div>
      </aside>

      <main className="min-w-0 space-y-4 lg:col-span-9">
        <article className={panel + ' p-5 sm:p-6'}>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-slate-950 px-3 py-1.5 text-[11px] font-bold text-white">{lesson?.sub_strand || lesson?.topic_title || strand?.strand_title || 'Mathematics'} · Lesson {lesson?.order_index || ''}</span>
              <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-700">Grade {grade} Mathematics</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{lesson?.title || 'Lesson notes'}</h1>
          </div>
          <div className="mt-5 flex flex-wrap gap-2 border-b border-slate-100 pb-3" role="tablist" aria-label="Lesson stages">
            {([{id:'notes',label:'📖 Concept Notes'},{id:'examples',label:'💡 Worked Examples (' + examples.length + ')'},{id:'visual',label:'🔬 Visual Model'}] as const).map((item) => <button key={item.id} role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)} className={'rounded-xl px-3 py-2 text-xs font-black transition ' + (tab === item.id ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200')}>{item.label}</button>)}
          </div>

          {tab === 'notes' && <div className="space-y-4 pt-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4"><p className="mb-2 text-[10px] font-black uppercase tracking-wider text-amber-900">Context & everyday application</p><div className="whitespace-pre-wrap text-sm leading-7 text-slate-700"><MathRenderer text={String(context)} /></div></div>
            {hasDistinctNotes ? <div className="whitespace-pre-wrap text-sm leading-7 text-slate-700"><MathRenderer text={String(notes)} /></div> : null}
            {Array.isArray(lesson?.source_tables) && <SourceTables tables={lesson.source_tables} />}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900 p-4 text-white">
              <div><p className="text-xs font-black uppercase tracking-wider text-amber-300">Ready to apply what you learned?</p><p className="mt-1 text-xs text-slate-300">Practise the source exercises or check your understanding with the subtopic assessment.</p></div>
              <div className="flex flex-wrap gap-2"><button className="rounded-xl bg-slate-700 px-3 py-2 text-xs font-bold text-white hover:bg-slate-600" onClick={() => setTab('examples')}>Worked examples</button><button className="rounded-xl bg-amber-300 px-3 py-2 text-xs font-black text-slate-950 hover:bg-amber-200" onClick={onPractice}>Go to Practice <ArrowRight className="ml-1 inline h-3.5 w-3.5" /></button><button className="rounded-xl border border-slate-500 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800" onClick={onAssessment}>Assessment</button></div>
            </div>
          </div>}

          {tab === 'examples' && <div className="space-y-4 pt-4">
            {examples.length ? examples.map((example: any, index: number) => <section key={example.id || index} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <span className="inline-flex rounded-lg bg-amber-300 px-2.5 py-1 text-[10px] font-black text-slate-950">Example {index + 1}</span>
              <h3 className="font-bold leading-6"><MathRenderer text={String(example.title || example.question || 'Worked example')} /></h3>
              {example.content && <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700"><MathRenderer text={String(example.content)} /></p>}
              {Array.isArray(example.workedSteps) && <div className="space-y-2 rounded-xl border border-emerald-100 bg-white p-3"><p className="text-[10px] font-black uppercase tracking-wider text-emerald-700">Working & explanation</p>{example.workedSteps.map((step: string, index: number) => <p key={index} className="flex gap-2 text-sm leading-6 text-slate-700"><span className="font-black text-emerald-600">✓</span><span><MathRenderer text={step} /></span></p>)}</div>}
              {example.figureDescriptions && <SourceTables tables={example.sourceTables || []} />}
            </section>) : <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">No approved worked examples are attached to this lesson yet.</p>}
          </div>}

          {tab === 'visual' && <div className="space-y-4 pt-4">
            {diagrams.length ? diagrams.map((diagram: any, index: number) => {
              const item = typeof diagram === 'string' ? { title: diagram, type: 'source' } : diagram;
              if (item.type === 'table' && Array.isArray(item.tableRows)) return <div key={index} className="overflow-x-auto rounded-xl border border-slate-200 p-3"><h3 className="mb-2 font-bold">{item.title || 'Reference table'}</h3><table className="min-w-full border-collapse text-xs"><tbody>{item.tableRows.map((row: any[], ri: number) => <tr key={ri}>{row.map((cell: any, ci: number) => <td key={ci} className="border border-slate-200 p-2">{String(cell)}</td>)}</tr>)}</tbody></table></div>;
              const spec = [item.title, item.description, String(item.type || '').replace(/_/g, ' ')].filter(Boolean).join('\n');
              return <div key={index} className="rounded-xl border border-slate-200 p-3"><SourceFigure spec={spec} page={item.page} /></div>;
            }) : <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">No reviewed diagram is attached to this concept. Abstract arithmetic does not always require a visual model.</div>}
          </div>}
        </article>
      </main>

    </div>
  </div>;
}
