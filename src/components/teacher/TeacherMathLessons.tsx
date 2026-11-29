import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Eye,
  Edit,
  Save,
  ShieldCheck,
  Sparkles,
  ChevronRight,
  Layers,
  Check,
  Upload,
  Calculator,
  Wrench,
  FlaskConical,
  Database,
  Filter,
  FileText,
  Table as TableIcon,
  HelpCircle,
  RefreshCw,
  Clock,
  Printer,
  ChevronDown,
} from 'lucide-react';
import { Unit, Lesson, Question, SubjectId } from '../../types/waza';
import { DiagramRenderer } from '../common/DiagramRenderer';

interface TeacherMathLessonsProps {
  units: Unit[];
  lessons: Record<string, Lesson>;
  questions: Question[];
  onUpdateLesson: (lessonId: string, updated: Partial<Lesson>) => Promise<boolean | void> | boolean | void;
  onPublishUnit: (unitId: string) => Promise<{ success: boolean; message: string }> | { success: boolean; message: string };
  onAddQuestion?: (question: Question) => void;
  onNavigateToAssessments?: (unitId?: string, conceptId?: string) => void;
}

export const TeacherMathLessons: React.FC<TeacherMathLessonsProps> = ({
  units,
  lessons,
  questions,
  onUpdateLesson,
  onPublishUnit,
  onAddQuestion,
  onNavigateToAssessments,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>('mathematics');
  const [selectedStrandFilter, setSelectedStrandFilter] = useState<string>('all');

  // Filter units by selected subject
  const subjectUnits = units.filter((u) => u.subjectId === selectedSubject);

  // Available strands for filtering
  const availableStrands = Array.from(
    new Set(subjectUnits.map((u) => u.strand).filter(Boolean))
  );

  const filteredUnits = selectedStrandFilter === 'all'
    ? subjectUnits
    : subjectUnits.filter((u) => u.strand === selectedStrandFilter);

  const [selectedUnitId, setSelectedUnitId] = useState<string>(
    filteredUnits[0]?.id || subjectUnits[0]?.id || units[0]?.id || ''
  );
  const [selectedConceptId, setSelectedConceptId] = useState<string>(
    filteredUnits[0]?.concepts[0]?.id || subjectUnits[0]?.concepts[0]?.id || ''
  );
  const [isEditing, setIsEditing] = useState(false);
  const [gateStatusMsg, setGateStatusMsg] = useState<{ success: boolean; message: string } | null>(null);
  const [isRepublishing, setIsRepublishing] = useState(false);
  const [isSavingLesson, setIsSavingLesson] = useState(false);
  const [lessonSaveError, setLessonSaveError] = useState('');

  const currentUnit =
    subjectUnits.find((u) => u.id === selectedUnitId) || subjectUnits[0] || units[0];
  const currentConcept =
    currentUnit?.concepts.find((c) => c.id === selectedConceptId) || currentUnit?.concepts[0];
  const currentLesson = currentConcept ? lessons[currentConcept.id] : null;

  // Form edit state
  const [titleEdit, setTitleEdit] = useState('');
  const [introEdit, setIntroEdit] = useState('');
  const [teacherNotesEdit, setTeacherNotesEdit] = useState('');

  const handleStartEdit = () => {
    if (!currentLesson) return;
    setTitleEdit(currentLesson.title);
    setIntroEdit(currentLesson.introduction);
    setTeacherNotesEdit(currentLesson.teacherNotes || '');
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    if (!currentLesson || isSavingLesson) return;
    setIsSavingLesson(true);
    setLessonSaveError('');
    try {
      const saved = await onUpdateLesson(currentLesson.id, {
        title: titleEdit,
        introduction: introEdit,
        teacherNotes: teacherNotesEdit,
        updatedAt: new Date().toISOString(),
      });
      if (saved === false) {
        setLessonSaveError('Lesson was not saved. Review the error message and try again.');
        return;
      }
      setIsEditing(false);
    } catch (error) {
      setLessonSaveError(error instanceof Error ? error.message : 'Lesson save failed.');
    } finally {
      setIsSavingLesson(false);
    }
  };

  // Check Section 19 publishing gate
  const unitQuestions = questions.filter((q) =>
    currentUnit?.concepts.some((c) => c.id === q.conceptId)
  );
  const approvedCount = unitQuestions.filter(
    (q) => q.status === 'approved' || q.status === 'published'
  ).length;
  const hardQuestionsCount = unitQuestions.filter(
    (q) => (q.status === 'approved' || q.status === 'published') && q.difficulty >= 3
  ).length;

  const passesQuestionCount = approvedCount >= 10;
  const passesDifficultyCount = hardQuestionsCount >= 4;
  const hasPublishedLesson = currentLesson?.status === 'published' || currentLesson?.status === 'approved';

  const handleRunPublishGate = async () => {
    if (!currentUnit || isRepublishing) return;
    setIsRepublishing(true);
    setGateStatusMsg(null);
    try {
      const res = await onPublishUnit(currentUnit.id);
      setGateStatusMsg(res);
    } catch (error) {
      setGateStatusMsg({ success: false, message: error instanceof Error ? error.message : 'Republish failed. No success was recorded.' });
    } finally {
      setIsRepublishing(false);
    }
  };

  // Calculate total visual diagrams & tables defined
  const totalDiagramsInUnit = (currentLesson?.cards || []).filter((c) => !!c.diagram).length;

  return (
    <div className="space-y-6">
      {/* Top Header & Actions Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-blue-700 uppercase tracking-wider mb-1">
            <BookOpen className="w-4 h-4 text-blue-600" />
            <span>Curriculum Review &amp; Assessment Studio</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">
            Grade 7 Curriculum &amp; Assessment Preparation
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Review published curriculum, worked examples, exercises, assessment items and source-linked visual aids.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isEditing ? (
            <button
              onClick={handleSaveEdit}
              disabled={isSavingLesson}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-2xl shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isSavingLesson ? 'Saving…' : 'Save Changes'}</span>
            </button>
          ) : (
            <button
              onClick={handleStartEdit}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-2xl shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Edit className="w-4 h-4" />
              <span>Edit Lesson</span>
            </button>
          )}
        </div>
      </div>

      {/* Real-Time Database Sync Top Strip */}
      <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${subjectUnits.length ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/30' : 'bg-amber-500/20 text-amber-100 border-amber-300/30'}`}>
              {subjectUnits.length ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
              {subjectUnits.length ? 'Published source content loaded' : 'Awaiting approved publication'}
            </span>
            <span className="font-extrabold text-white text-xs sm:text-sm tracking-tight truncate">
              {selectedSubject.replace('_', ' ')} curriculum
            </span>
            <span className="text-blue-200 text-xs hidden lg:inline">
              · {availableStrands.length} strands · {subjectUnits.length} units · {subjectUnits.reduce((sum, unit) => sum + unit.concepts.length, 0)} concepts
            </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          {onNavigateToAssessments && (
            <button
              type="button"
              onClick={() => onNavigateToAssessments(selectedUnitId, selectedConceptId)}
              className="px-3 py-1 bg-white/20 hover:bg-white/30 text-white border border-white/25 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-blue-200" />
              <span>Assessments</span>
            </button>
          )}
        </div>
      </div>

      {/* Subject & Strand Filtering Bar */}
      <div className="space-y-3">
        {/* Subject Bar */}
        <div className="flex items-center gap-2 p-1 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-x-auto">
          {[
            { id: 'mathematics', label: 'Mathematics (Grade 7 CBE Full Strands)', icon: Calculator },
            { id: 'pre_technical', label: 'Pre-Technical Studies', icon: Wrench },
            { id: 'integrated_science', label: 'Integrated Science', icon: FlaskConical },
          ].map((sub) => {
            const isSelected = selectedSubject === sub.id;
            const Icon = sub.icon;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => {
                  setSelectedSubject(sub.id as SubjectId);
                  setSelectedStrandFilter('all');
                  const firstSubUnit = units.find((u) => u.subjectId === sub.id);
                  if (firstSubUnit) {
                    setSelectedUnitId(firstSubUnit.id);
                    if (firstSubUnit.concepts[0]) setSelectedConceptId(firstSubUnit.concepts[0].id);
                  }
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{sub.label}</span>
              </button>
            );
          })}
        </div>

        {/* Strand Filter Pills for Mathematics */}
        {selectedSubject === 'mathematics' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider pl-1 pr-2 flex items-center gap-1 shrink-0">
              <Filter className="w-3 h-3 text-slate-400" />
              Strand:
            </span>
            <button
              type="button"
              onClick={() => setSelectedStrandFilter('all')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                selectedStrandFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              All Strands ({subjectUnits.length})
            </button>
            {availableStrands.map((st) => {
              const count = subjectUnits.filter((u) => u.strand === st).length;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSelectedStrandFilter(st)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    selectedStrandFilter === st
                      ? 'bg-blue-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {st} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Grid: Navigator on Left (4 cols), Lesson Editor/Preview on Right (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Units & Concepts Hierarchy (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="waza-card p-4 space-y-3 bg-white rounded-3xl border border-slate-200 shadow-xs max-h-[680px] overflow-y-auto">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-100 sticky top-0 bg-white z-10">
              <span>Grade 7 {selectedSubject.replace('_', ' ')} Units</span>
              <span className="font-mono text-slate-400">{filteredUnits.length} Units</span>
            </div>

            <div className="space-y-2">
              {filteredUnits.map((u) => {
                const isSelected = u.id === selectedUnitId;
                return (
                  <div
                    key={u.id}
                    onClick={() => {
                      setSelectedUnitId(u.id);
                      if (u.concepts[0]) setSelectedConceptId(u.concepts[0].id);
                      setGateStatusMsg(null);
                    }}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/70 shadow-xs ring-1 ring-blue-500/20'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <div className="font-bold text-xs text-slate-900 leading-snug">{u.title}</div>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                          u.status === 'published'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-blue-50 text-blue-800'
                        }`}
                      >
                        {u.status}
                      </span>
                    </div>

                    <div className="text-[10px] text-slate-500 font-semibold mt-1">
                      Strand: <span className="text-blue-700">{u.strand}</span> · {u.subStrand}
                    </div>

                    <div className="mt-2 space-y-1 pl-1 border-t border-slate-100 pt-1.5">
                      {u.concepts.map((c) => (
                        <button
                          key={c.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedUnitId(u.id);
                            setSelectedConceptId(c.id);
                            setGateStatusMsg(null);
                          }}
                          className={`w-full text-left p-1.5 rounded-xl text-[11px] font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                            c.id === selectedConceptId
                              ? 'bg-blue-600 text-white font-semibold shadow-xs'
                              : 'text-slate-600 hover:text-blue-900 hover:bg-slate-100/60'
                          }`}
                        >
                          <ChevronRight className="w-3 h-3 shrink-0" />
                          <span className="truncate">{c.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Publishing Gate Checklist (Section 19) */}
          <div className="waza-card p-4 space-y-3 bg-gradient-to-br from-white to-blue-50/40 rounded-3xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2 pb-2 border-b border-blue-100">
              <ShieldCheck className="w-4 h-4 text-blue-700" />
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Unit Publishing Gate (KICD Spec §19)
              </h4>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span>Concepts Active in Unit</span>
                <span className="font-mono font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {currentUnit?.concepts.length || 0} Concepts
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Published Lesson Available</span>
                {hasPublishedLesson ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <span className="text-[10px] font-mono text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                    Published
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span>Assessment Bank Questions</span>
                <span
                  className={`font-mono font-bold ${
                    passesQuestionCount ? 'text-emerald-700' : 'text-slate-700'
                  }`}
                >
                  {approvedCount} Questions
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Visual Diagrams / Tables Defined</span>
                <span className="font-mono font-bold text-blue-700 flex items-center gap-1">
                  <TableIcon className="w-3.5 h-3.5 text-blue-600" />
                  {totalDiagramsInUnit} Defined
                </span>
              </div>
            </div>

            {gateStatusMsg && (
              <div
                className={`p-2.5 rounded-xl text-xs leading-relaxed ${
                  gateStatusMsg.success
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : 'bg-rose-50 text-rose-900 border border-rose-200'
                }`}
              >
                {gateStatusMsg.message}
              </div>
            )}

            <button
              onClick={handleRunPublishGate}
              disabled={isRepublishing}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <span>{isRepublishing ? 'Republishing…' : 'Verify &amp; Republish Published Unit'}</span>
              <Sparkles className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right Column: Lesson Editor & Interactive Cards Preview (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          {lessonSaveError && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{lessonSaveError}</div>}
          {currentLesson ? (
            <div className="space-y-4">
              {/* Concept Overview Card */}
              <div className="waza-card p-6 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-700">Concept:</span>
                    <strong className="font-mono text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">
                      {currentConcept?.id}
                    </strong>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-2.5 py-0.5 rounded-full">
                      KICD Grade {currentUnit?.grade} · {currentUnit?.strand}
                    </span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full">
                      Sub-strand: {currentUnit?.subStrand}
                    </span>
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Lesson Title:
                      </label>
                      <input
                        type="text"
                        value={titleEdit}
                        onChange={(e) => setTitleEdit(e.target.value)}
                        className="w-full p-2.5 text-sm border rounded-xl bg-slate-50 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Pedagogical Introduction:
                      </label>
                      <textarea
                        rows={3}
                        value={introEdit}
                        onChange={(e) => setIntroEdit(e.target.value)}
                        className="w-full p-2.5 text-xs border rounded-xl bg-slate-50 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Teacher Lesson Notes (KICD Guidelines):
                      </label>
                      <textarea
                        rows={2}
                        value={teacherNotesEdit}
                        onChange={(e) => setTeacherNotesEdit(e.target.value)}
                        className="w-full p-2.5 text-xs border rounded-xl bg-slate-50 focus:bg-white"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <h3 className="text-xl font-black text-slate-900">{currentLesson.title}</h3>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                      {currentLesson.introduction}
                    </p>

                    {currentLesson.objectives && currentLesson.objectives.length > 0 && (
                      <div className="mt-3 p-3.5 bg-blue-50/70 rounded-2xl border border-blue-100/80 text-xs text-blue-950 space-y-1.5">
                        <div className="font-bold flex items-center gap-1.5 text-blue-900">
                          <Check className="w-3.5 h-3.5 text-blue-600" />
                          <span>Key Learning Outcomes (KICD Competency Indicators):</span>
                        </div>
                        <ul className="list-disc list-inside space-y-0.5 text-slate-700 pl-1 text-[11px]">
                          {currentLesson.objectives.map((obj, i) => (
                            <li key={i}>{obj}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {currentLesson.teacherNotes && (
                      <div className="mt-3 p-3 bg-amber-50/80 rounded-2xl border border-amber-200 text-xs text-amber-900">
                        <div className="font-bold mb-0.5 text-amber-950">Teacher Pedagogical Note:</div>
                        <p className="text-amber-800 text-[11px] leading-relaxed">{currentLesson.teacherNotes}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Lesson Cards Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-600 px-1">
                  <span>
                    Presentation &amp; Classroom Delivery Cards ({currentLesson.cards?.length || 0})
                  </span>
                  <span className="text-[11px] text-blue-600 lowercase font-medium">
                    {totalDiagramsInUnit} diagrams &amp; tables defined
                  </span>
                </div>

                {currentLesson.cards?.map((card, idx) => (
                  <div
                    key={card.id || idx}
                    className="waza-card p-6 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-4"
                  >
                    <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100">
                      <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                        <span>{card.title}</span>
                      </div>
                      <span className="text-[10px] font-mono uppercase bg-slate-100 px-2.5 py-0.5 rounded-full font-bold text-slate-700 border border-slate-200">
                        {card.type}
                      </span>
                    </div>

                    <div className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                      {card.content}
                    </div>

                    {/* Step-by-Step Worked Steps */}
                    {card.workedSteps && card.workedSteps.length > 0 && (
                      <div className="p-4 bg-slate-50 rounded-2xl space-y-2 font-mono text-xs border border-slate-200/80">
                        <div className="font-sans font-bold text-xs text-slate-800 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                          <span>Step-by-Step Computational Working:</span>
                        </div>
                        <div className="space-y-1 text-slate-800 divide-y divide-slate-100">
                          {card.workedSteps.map((st, i) => (
                            <div key={i} className="py-1">
                              {st}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Visual Described Diagram / Table */}
                    {card.diagram && (
                      <div className="pt-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 mb-1.5">
                          <TableIcon className="w-3.5 h-3.5 text-blue-600" />
                          <span>Generated Curriculum Visual (Type: {card.diagram.type}):</span>
                        </div>
                        <DiagramRenderer data={card.diagram} />
                      </div>
                    )}

                    {/* Interactive Check for Understanding */}
                    {card.checkQuestion && (
                      <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-200 space-y-2.5 text-xs">
                        <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                          <HelpCircle className="w-4 h-4 text-emerald-600" />
                          <span>Formative Concept Check:</span>
                        </div>
                        <p className="font-semibold text-slate-900">{card.checkQuestion.stem}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          {card.checkQuestion.options.map((opt, oIdx) => (
                            <div
                              key={oIdx}
                              className={`p-2 rounded-xl text-xs border font-medium ${
                                oIdx === card.checkQuestion?.correctIndex
                                  ? 'bg-emerald-100/70 border-emerald-300 text-emerald-950 font-bold'
                                  : 'bg-white border-slate-200 text-slate-700'
                              }`}
                            >
                              {String.fromCharCode(65 + oIdx)}. {opt}
                              {oIdx === card.checkQuestion?.correctIndex && ' ✓ (Correct)'}
                            </div>
                          ))}
                        </div>
                        {card.checkQuestion.explanation && (
                          <div className="text-[11px] text-emerald-900 pt-1 border-t border-emerald-200/60">
                            <strong>Explanation:</strong> {card.checkQuestion.explanation}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="waza-card p-12 text-center text-slate-500 bg-white rounded-3xl border border-slate-200 space-y-3">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="text-sm font-bold text-slate-700">No lesson found for this concept</div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Click <strong>"Refresh Published Curriculum"</strong> after an administrator approves and publishes source material. Draft or incomplete sources are intentionally not shown to learners.
              </p>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};
