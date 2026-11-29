import React, { useEffect, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import {
  CheckSquare,
  Plus,
  Printer,
  Calendar,
  Clock,
  Sparkles,
  Users,
  FileText,
  ChevronRight,
  Eye,
  Check,
  Calculator,
  Download,
  Filter,
  FileDown,
  Loader2,
} from 'lucide-react';
import { Question, SubjectId, Grade, Assessment, EnrolledLearner } from '../../types/waza';
import { getSupabase } from '../../services/supabaseService';
import { generateKnecExamPdf } from '../../utils/knecPdfGenerator';

interface TeacherAssessmentsProps {
  questions: Question[];
  currentSubject: SubjectId;
  grade: Grade;
  learners?: EnrolledLearner[];
  schoolId?: string;
  schoolName?: string;
}

export const TeacherAssessments: React.FC<TeacherAssessmentsProps> = ({
  questions,
  currentSubject,
  grade,
  learners = [],
  schoolId,
  schoolName,
}) => {
  const { notifyAssessmentPublished } = useToast();
  const [printMode, setPrintMode] = useState(false);
  const [activeTab, setActiveTab] = useState<'tests' | 'create'>('tests');

  // Assessment question selection comes only from the shared published curriculum question bank.
  const allAvailableQuestions = questions.filter((question) =>
    question.subjectId === currentSubject && question.grade === grade &&
    (question.status === 'published' || question.status === 'approved')
  );
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string>('');
  const [assessmentsList, setAssessmentsList] = useState<any[]>([]);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const learnerRosterKey = learners.map((learner) => learner.id).join('|');

  useEffect(() => {
    let mounted = true;
    const loadAssessments = async () => {
      const client = getSupabase();
      if (!client) {
        if (mounted) setLoadError('Assessment storage is not configured. No local test assessments are shown.');
        return;
      }
      const { data, error } = await client
        .from('assessments')
        .select('id,title,subject_id,grade,total_marks,time_limit_minutes,questions,created_at,is_active,school_id')
        .eq('subject_id', currentSubject)
        .eq('grade', grade)
        .order('created_at', { ascending: false });
      if (error) {
        if (mounted) setLoadError('Could not load saved assessments: ' + error.message);
        return;
      }
      const savedRows = data || [];
      const assignmentNames = new Map<string, string[]>();
      if (savedRows.length) {
        const { data: assignments, error: assignmentLoadError } = await client
          .from('assessment_assignments')
          .select('assessment_id,learner_id')
          .in('assessment_id', savedRows.map((row: any) => row.id));
        if (!assignmentLoadError) {
          for (const assignment of assignments || []) {
            const learner = learners.find((item) => item.id === assignment.learner_id);
            const names = assignmentNames.get(assignment.assessment_id) || [];
            if (learner) names.push(learner.name);
            assignmentNames.set(assignment.assessment_id, names);
          }
        } else {
          console.warn('Unable to load assessment assignments:', assignmentLoadError.message);
        }
      }
      if (mounted) {
        setAssessmentsList(savedRows.map((row: any) => ({
          id: row.id,
          title: row.title,
          duration: row.time_limit_minutes,
          assignedTo: (assignmentNames.get(row.id) || []).join(', ') || 'No learner assignments recorded',
          questionsCount: Array.isArray(row.questions) ? row.questions.length : 0,
          status: row.is_active ? 'active' : 'draft',
          date: row.created_at ? new Date(row.created_at).toLocaleDateString() : '—',
          strand: currentSubject,
          questions: Array.isArray(row.questions) ? row.questions : [],
        })));
      }
    };
    void loadAssessments();
    return () => { mounted = false; };
  }, [currentSubject, grade, learnerRosterKey]);

  // New assessment draft state
  const [newTitle, setNewTitle] = useState('');
  const [newDuration, setNewDuration] = useState(45);
  const [selectedClass, setSelectedClass] = useState('Grade 7 Alpha');
  const [strandFilter, setStrandFilter] = useState('all');
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [selectedLearnerIds, setSelectedLearnerIds] = useState<string[]>([]);

  const activeAssessmentToPrint =
    assessmentsList.find((a) => a.id === selectedAssessmentId) || assessmentsList[0];

  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async (assessmentItem?: Assessment) => {
    const target = assessmentItem || activeAssessmentToPrint;
    if (!target) return;
    try {
      setIsExportingPdf(true);
      const doc = generateKnecExamPdf({
        assessment: target,
        schoolName: 'NAIROBI ELITE JUNIOR ACADEMY',
        term: 'TERM 1',
        year: '2026',
      });
      const safeTitle = target.title.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 35);
      doc.save(`KNEC_Assessment_${safeTitle}.pdf`);
    } catch (err) {
      console.error('Failed to generate KNEC Assessment PDF:', err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleCreateAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');
    if (!newTitle.trim() || selectedQuestionIds.length === 0) {
      setSaveError('Enter an assessment title and select at least one approved question from the published Question Bank.');
      return;
    }
    if (selectedLearnerIds.length === 0) {
      setSaveError('Select at least one specific learner to assign this assessment to.');
      return;
    }
    const client = getSupabase();
    if (!client) {
      setSaveError('Assessment storage is not configured. Nothing was saved.');
      return;
    }
    setIsSaving(true);
    try {
      const { data: authData, error: authError } = await client.auth.getUser();
      if (authError || !authData.user) throw new Error('Your session could not be verified. Sign in again.');
      const { data: profile, error: profileError } = await client
        .from('profiles').select('school_id,role,is_active').eq('id', authData.user.id).maybeSingle();
      if (profileError) throw new Error(profileError.message);
      const targetSchoolId = schoolId || profile?.school_id;
      if (!targetSchoolId) throw new Error('This account has no school assigned, so the assessment cannot be saved.');
      if (!profile?.is_active || !['admin','school_admin','teacher','super_admin'].includes(profile.role)) {
        throw new Error('This account is not permitted to create assessments.');
      }
      const chosenQuestions = allAvailableQuestions.filter((q) => selectedQuestionIds.includes(q.id));
      const dbQuestions = chosenQuestions.map((q) => ({
        id: q.id, stem: q.stem, questionType: q.questionType, options: q.options || [],
        correctOptionId: q.correctOptionId || null, acceptedAnswers: q.acceptedAnswers || [],
        explanation: q.explanation, difficulty: q.difficulty, conceptId: q.conceptId,
        strand: q.strand, subStrand: q.subStrand, sourceBlockType: q.sourceBlockType || 'practice',
      }));
      const { data: created, error: createError } = await client.from('assessments').insert({
        title: newTitle.trim(),
        subject_id: currentSubject,
        grade,
        total_marks: chosenQuestions.reduce((sum, q) => sum + Math.max(1, q.difficulty), 0),
        time_limit_minutes: newDuration,
        questions: dbQuestions,
        created_by: authData.user.id,
        school_id: targetSchoolId,
        is_active: true,
      }).select('id,title,subject_id,grade,total_marks,time_limit_minutes,questions,created_at,is_active,school_id').single();
      if (createError || !created) throw new Error(createError?.message || 'The assessment record was not returned after saving.');
      const assignments = selectedLearnerIds.map((learnerId) => ({
        assessment_id: created.id, learner_id: learnerId, assigned_by: authData.user.id, status: 'assigned',
      }));
      const { error: assignmentError } = await client.from('assessment_assignments').insert(assignments);
      if (assignmentError) {
        setAssessmentsList((prev) => [{
          id: created.id, title: created.title, duration: created.time_limit_minutes,
          assignedTo: 'Saved, but learner assignment failed', questionsCount: dbQuestions.length,
          status: 'active', date: new Date(created.created_at).toLocaleDateString(), strand: currentSubject,
          questions: dbQuestions,
        }, ...prev]);
        throw new Error('Assessment saved, but learner assignments failed: ' + assignmentError.message);
      }
      const saved = {
        id: created.id, title: created.title, duration: created.time_limit_minutes,
        assignedTo: selectedLearnerIds.map((id) => learners.find((l) => l.id === id)?.name).filter(Boolean).join(', '),
        questionsCount: dbQuestions.length, status: 'active',
        date: new Date(created.created_at).toLocaleDateString(), strand: currentSubject, questions: dbQuestions,
      };
      setAssessmentsList((prev) => [saved, ...prev]);
      setSelectedAssessmentId(saved.id);
      setActiveTab('tests');
      setNewTitle('');
      setSelectedQuestionIds([]);
      setSelectedLearnerIds([]);
      notifyAssessmentPublished(saved.title);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Assessment save failed. No success was recorded.');
    } finally {
      setIsSaving(false);
    }
  };

  const filteredPoolQuestions = strandFilter === 'all'
    ? allAvailableQuestions
    : allAvailableQuestions.filter((q) => q.strand === strandFilter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-blue-100 no-print">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
            <CheckSquare className="w-4 h-4 text-blue-600" />
            <span>Assessment Studio &amp; KNEC Exam Engine</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">
            Mathematics Assessments &amp; Printable Exam Sheets
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Prepare, schedule, and print Ministry of Education / KNEC CBE-standard examination papers for Grade 7.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setPrintMode(!printMode)}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              printMode
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Printer className="w-4 h-4" />
            <span>{printMode ? 'Close Exam Paper View' : 'KNEC Printable View'}</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('create');
              setPrintMode(false);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Assessment</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 no-print">
        <button
          onClick={() => {
            setActiveTab('tests');
            setPrintMode(false);
          }}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'tests' && !printMode
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Scheduled &amp; Active Tests ({assessmentsList.length})
        </button>
        <button
          onClick={() => {
            setActiveTab('create');
            setPrintMode(false);
          }}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'create'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Create Assessment from Material
        </button>
      </div>

      {printMode ? (
        /* PRINTABLE KNEC EXAM PAPER VIEW */
        <div className="bg-white p-8 max-w-4xl mx-auto border border-slate-300 rounded-2xl shadow-lg space-y-6 print:m-0 print:p-0 print:border-none print:shadow-none">
          <div className="flex justify-between items-center no-print pb-4 border-b">
            <div className="text-xs font-mono text-slate-500">
              Exam Preview: <strong>{activeAssessmentToPrint.title}</strong>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleDownloadPdf()}
                disabled={isExportingPdf}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
              >
                {isExportingPdf ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileDown className="w-4 h-4 text-blue-100" />
                )}
                <span>Download as PDF (KNEC Format)</span>
              </button>

              <button
                onClick={handlePrint}
                className="px-4 py-2 bg-slate-900 hover:bg-black text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <Printer className="w-4 h-4" />
                <span>Print Exam Sheet</span>
              </button>
            </div>
          </div>

          {/* Standard KNEC Header */}
          <div className="border-b-2 border-black pb-4 text-center space-y-1">
            <div className="text-xs uppercase font-mono tracking-widest font-bold text-slate-700">
              Republic of Kenya · Ministry of Education
            </div>
            <div className="text-xl font-serif font-black tracking-tight uppercase text-slate-900">
              NAIROBI ELITE JUNIOR ACADEMY
            </div>
            <div className="text-sm font-bold uppercase tracking-wider text-slate-800">
              KENYA JUNIOR SECONDARY SCHOOL ASSESSMENT (KJSE)
            </div>
            <div className="text-xs font-mono font-bold text-slate-700">
              GRADE 7 · MATHEMATICS · TIME: {activeAssessmentToPrint.duration} MINUTES
            </div>
          </div>

          {/* Student Marksheet Metadata Box */}
          <div className="grid grid-cols-2 gap-4 border border-black p-3.5 text-xs font-mono bg-slate-50/50">
            <div>
              <span className="font-bold">STUDENT NAME:</span> ____________________________________
            </div>
            <div>
              <span className="font-bold">ASSESSMENT NO:</span> __________________
            </div>
            <div>
              <span className="font-bold">STREAM:</span> {activeAssessmentToPrint.assignedTo}
            </div>
            <div>
              <span className="font-bold">DATE:</span> {activeAssessmentToPrint.date}
            </div>
          </div>

          <div className="text-xs italic font-serif text-slate-700 border-l-2 border-slate-400 pl-3 leading-relaxed">
            INSTRUCTIONS TO CANDIDATES: Write your name and assessment number in the spaces provided above. Answer ALL questions clearly. Show all working in the spaces provided. Give all fractions in simplest form.
          </div>

          {/* Questions Section */}
          <div className="space-y-6 pt-2">
            {(activeAssessmentToPrint.questions || allAvailableQuestions.slice(0, 8)).map(
              (q: Question, idx: number) => (
                <div key={q.id || idx} className="text-sm space-y-2 border-b border-slate-100 pb-4">
                  <div className="font-bold flex items-start gap-2">
                    <span className="font-mono text-slate-900">{idx + 1}.</span>
                    <span className="text-slate-900">{q.stem}</span>
                    <span className="ml-auto font-mono text-xs font-bold text-slate-700 shrink-0">
                      [{q.difficulty + 1} Marks]
                    </span>
                  </div>

                  {q.questionType === 'multiple_choice' && q.options ? (
                    <div className="grid grid-cols-2 gap-2 pl-6 text-xs font-serif text-slate-800">
                      {q.options.map((opt, oIdx) => (
                        <div key={opt.id}>
                          <span className="font-bold font-mono mr-1.5 text-slate-900">
                            {String.fromCharCode(65 + oIdx)}.
                          </span>
                          {opt.text}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="h-20 border-b border-dotted border-slate-400 mt-2 pl-6 flex items-end">
                      <span className="text-[10px] text-slate-400 font-mono">Working space:</span>
                    </div>
                  )}
                </div>
              )
            )}
          </div>

          <div className="pt-6 border-t border-black text-center text-xs font-mono text-slate-600">
            --- END OF EXAMINATION PAPER · WAZASCHOOL CBE ENGINE ---
          </div>
        </div>
      ) : activeTab === 'create' ? (
        /* CREATE ASSESSMENT FORM */
        <form onSubmit={handleCreateAssessment} className="waza-card p-6 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-5 max-w-3xl">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">Prepare New Mathematics Assessment</h3>
            <p className="text-xs text-slate-500">
              Select questions from the Grade 7 mathematics material and schedule for your class streams.
            </p>
          </div>

          {saveError && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">{saveError}</div>}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Assessment Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Grade 7 Mathematics Milestone: Fractions, Decimals & Linear Equations"
                className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Time Allowed (Minutes)
                </label>
                <input
                  type="number"
                  min={10}
                  max={180}
                  value={newDuration}
                  onChange={(e) => setNewDuration(parseInt(e.target.value) || 45)}
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 font-mono bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Assign to specific learners *</label>
                <p className="mb-2 text-[11px] text-slate-500">Only real learners from the loaded roster are listed. Choose one or more learners.</p>
                <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 p-2 space-y-1 bg-slate-50">
                  {learners.filter((learner) => learner.grade === grade && !learner.isDeactivated && (!schoolName || learner.schoolName === schoolName)).map((learner) => (
                    <label key={learner.id} className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs border border-slate-100">
                      <input type="checkbox" checked={selectedLearnerIds.includes(learner.id)} onChange={() => setSelectedLearnerIds((prev) => prev.includes(learner.id) ? prev.filter((id) => id !== learner.id) : [...prev, learner.id])} />
                      <span className="font-semibold text-slate-800">{learner.name}</span>
                      <span className="ml-auto text-slate-500">Grade {learner.grade} · {learner.stream}</span>
                    </label>
                  ))}
                  {learners.filter((learner) => learner.grade === grade && !learner.isDeactivated).length === 0 && (
                    <p className="p-3 text-xs text-slate-500">No eligible learners are present in the roster.</p>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-500">{selectedLearnerIds.length} learner(s) selected</p>
              </div>
            </div>

            {/* Filter Question Pool by Strand */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Select Questions ({selectedQuestionIds.length} Selected):
                </label>
                <div className="flex items-center gap-1">
                  <span className="text-[11px] text-slate-500">Filter Strand:</span>
                  <select
                    value={strandFilter}
                    onChange={(e) => setStrandFilter(e.target.value)}
                    className="text-[11px] py-1 px-2 border rounded-lg bg-slate-50 font-medium"
                  >
                    <option value="all">All Strands</option>
                    <option value="Numbers">Numbers</option>
                    <option value="Algebra">Algebra</option>
                    <option value="Measurements">Measurements</option>
                    <option value="Geometry">Geometry</option>
                    <option value="Data Handling and Probability">Data Handling &amp; Probability</option>
                  </select>
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-2 border border-slate-200 rounded-2xl p-3 bg-slate-50">
                {filteredPoolQuestions.map((q) => {
                  const isChecked = selectedQuestionIds.includes(q.id);
                  return (
                    <label
                      key={q.id}
                      className={`flex items-start gap-3 p-3 bg-white rounded-xl border text-xs cursor-pointer transition-colors ${
                        isChecked
                          ? 'border-blue-500 bg-blue-50/50'
                          : 'border-slate-200 hover:bg-slate-100/60'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          if (isChecked) {
                            setSelectedQuestionIds(selectedQuestionIds.filter((id) => id !== q.id));
                          } else {
                            setSelectedQuestionIds([...selectedQuestionIds, q.id]);
                          }
                        }}
                        className="mt-0.5 rounded text-blue-600"
                      />
                      <div className="space-y-1">
                        <span className="font-semibold text-slate-900">{q.stem}</span>
                        <div className="text-[10px] text-slate-500 flex items-center gap-2 font-mono">
                          <span className="bg-slate-100 px-1.5 py-0.5 rounded text-blue-700 font-bold">
                            {q.strand}
                          </span>
                          <span>Difficulty: Level {q.difficulty}</span>
                          <span>Type: {q.questionType}</span>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveTab('tests')}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || !newTitle.trim() || selectedQuestionIds.length === 0 || selectedLearnerIds.length === 0}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isSaving ? 'Saving assessment…' : 'Publish & Assign Assessment'}
            </button>
          </div>
        </form>
      ) : (
        /* LIST OF SCHEDULED & ACTIVE ASSESSMENTS */
        <div>
          {loadError && <div role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">{loadError}</div>}
          {assessmentsList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <FileText className="mx-auto h-8 w-8 text-slate-400" />
              <h3 className="mt-3 text-sm font-bold text-slate-800">No saved assessments found</h3>
              <p className="mt-1 text-xs text-slate-500">Assessments created with Waza AI or from this page will appear here after they are saved. Practice and assessment questions come from the published Question Bank.</p>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {assessmentsList.map((item) => (
            <div
              key={item.id}
              className="waza-card p-6 bg-white rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span className="font-mono text-blue-700 font-bold">{item.date}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      item.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-blue-50 text-blue-700'
                    }`}
                  >
                    {item.status.toUpperCase()}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 leading-snug">{item.title}</h3>
                <div className="mt-2.5 text-xs text-slate-500 space-y-1">
                  <div>
                    Assigned: <span className="font-semibold text-slate-700">{item.assignedTo}</span>
                  </div>
                  <div>
                    Length: <span className="font-semibold text-slate-700">{item.duration} minutes</span> · {item.questionsCount} items
                  </div>
                  {item.strand && (
                    <div>
                      Strand: <span className="font-semibold text-blue-700">{item.strand}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => {
                    setSelectedAssessmentId(item.id);
                    setPrintMode(true);
                  }}
                  className="text-xs text-blue-600 font-bold hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownloadPdf(item)}
                    className="text-xs text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    title="Download KNEC printable exam PDF"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </button>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-lg text-[10px] font-mono font-semibold">
                    KNEC
                  </span>
                </div>
              </div>
            </div>
          ))}
          </div>
          )}
        </div>
      )}
    </div>
  );
};
