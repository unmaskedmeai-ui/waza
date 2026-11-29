import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  BookOpen,
  CheckSquare,
  MessageSquare,
  Wrench,
  FlaskConical,
  Calculator,
  Plus,
  Check,
  Send,
  Loader2,
  FileDown,
  Layers,
  Award,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  Database,
  Printer,
  ChevronRight,
  CheckCircle2,
  Compass,
  FileText,
  Lightbulb,
  ShieldCheck,
} from 'lucide-react';
import {
  SubjectId,
  Grade,
  Unit,
  Lesson,
  Question,
  Assessment,
  LessonCard,
  EnrolledLearner,
} from '../../types/waza';
import { askWazaAi, generateKicdQuiz, KicdGeneratedQuizItem } from '../../services/aiService';
import { getSupabaseAuthHeaders } from '../../services/supabaseService';
import { generateKnecExamPdf } from '../../utils/knecPdfGenerator';
import { getSupabase } from '../../services/supabaseService';
import jsPDF from 'jspdf';

interface TeacherAdminWazaAIProps {
  role: 'teacher' | 'admin' | 'school_admin' | 'super_admin';
  units: Unit[];
  lessons: Record<string, Lesson>;
  questions: Question[];
  learners?: EnrolledLearner[];
  schoolId?: string;
  schoolName?: string;
  onAddLesson?: (newLesson: Lesson, targetUnitId: string) => void;
  onAddQuestions?: (newQuestions: Question[]) => void;
  onAddAssessment?: (newAssessment: Assessment) => void;
  onIngestComplete?: () => void;
}

// Preset CBE topics for rapid one-click generation
const PRESET_TOPICS: Record<SubjectId, { strand: string; subStrand: string; topic: string }[]> = {
  pre_technical: [
    {
      strand: 'Foundations of Pre-Technical',
      subStrand: 'Safety in Immediate Environment',
      topic: 'Workshop Safety Regulations, Fire Classes (A, B, C, Electrical) & PPE',
    },
    {
      strand: 'Foundations of Pre-Technical',
      subStrand: 'Technical Drawing',
      topic: 'Drawing Instruments, T-Squares & Pencil Lead Grading (9H to 9B)',
    },
    {
      strand: 'Materials for Production',
      subStrand: 'Metallic Materials',
      topic: 'Ferrous and Non-Ferrous Metals: Iron, Mild Steel, Copper, Brass & Aluminium',
    },
    {
      strand: 'Materials for Production',
      subStrand: 'Non-Metallic Materials',
      topic: 'Timber Classification (Hardwood vs Softwood), Plastics and Composites',
    },
    {
      strand: 'Tools and Production',
      subStrand: 'Hand Tools Maintenance',
      topic: 'Rust Prevention, Sharpening Cutting Edges, Oiling and Tool Shadow Boards',
    },
    {
      strand: 'Energy and Power',
      subStrand: 'Simple Machines',
      topic: 'Levers, Pulleys, Mechanical Advantage and Velocity Ratio',
    },
  ],
  integrated_science: [
    {
      strand: 'Scientific Inquiry',
      subStrand: 'Laboratory Practice',
      topic: 'Laboratory Safety Protocols & International Hazard Warning Pictograms',
    },
    {
      strand: 'Scientific Inquiry',
      subStrand: 'Apparatus & Measurement',
      topic: 'Bunsen Burner Flame Zones (Luminous vs Non-Luminous) & Meniscus Readings',
    },
    {
      strand: 'Mixtures, Elements and Compounds',
      subStrand: 'Separation of Mixtures',
      topic: 'Separation of Homogeneous & Heterogeneous Mixtures (Filtration, Distillation, Chromatography, Sublimation)',
    },
    {
      strand: 'Living Things and Their Environment',
      subStrand: 'The Cell and Microscopy',
      topic: 'Light Microscope Magnification & Plant Cell vs Animal Cell Structural Differences',
    },
    {
      strand: 'Force and Energy',
      subStrand: 'Pressure in Solids and Fluids',
      topic: 'Pressure Formula (P = Force / Area), Hydraulic Transmission and Atmospheric Barometers',
    },
    {
      strand: 'Human Body Systems',
      subStrand: 'Excretion and Homeostasis',
      topic: 'The Human Urinary System, Kidney Nephron Filtration and Skin Thermoregulation',
    },
  ],
  mathematics: [
    {
      strand: 'Numbers',
      subStrand: 'Whole Numbers',
      topic: 'Place Value, Total Value up to Millions, BODMAS & Arithmetic Sequences',
    },
    {
      strand: 'Numbers',
      subStrand: 'Fractions and Decimals',
      topic: 'Operations on Fractions, Recurring Decimals and Real-World Kenyan Word Problems',
    },
    {
      strand: 'Algebra',
      subStrand: 'Linear Equations',
      topic: 'Forming and Solving Linear Equations in One Unknown with Brackets',
    },
    {
      strand: 'Measurements',
      subStrand: 'Perimeter, Area & Volume',
      topic: 'Area of Triangles and Parallelograms, Surface Area and Volume of Cuboids',
    },
    {
      strand: 'Measurements',
      subStrand: 'Money & Financial Literacy',
      topic: 'Profit, Loss, Percentage Discounts, Kenyan M-Pesa Charges and Simple Interest',
    },
    {
      strand: 'Geometry',
      subStrand: 'Angles & Geometrical Constructions',
      topic: 'Angles on Straight Lines, Parallel Lines, Transversals and Bisecting Angles with Compass',
    },
    {
      strand: 'Data Handling and Probability',
      subStrand: 'Central Tendency & Simple Probability',
      topic: 'Mean, Median, Mode, Frequency Tables and Theoretical Probability P(E)',
    },
  ],
};

export const TeacherAdminWazaAI: React.FC<TeacherAdminWazaAIProps> = ({
  role,
  units,
  lessons,
  questions,
  learners = [],
  schoolId,
  schoolName,
  onAddLesson,
  onAddQuestions,
  onAddAssessment,
  onIngestComplete,
}) => {
  const [activeTab, setActiveTab] = useState<'lessons' | 'assessments' | 'chat'>('lessons');
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>('pre_technical');
  const [selectedGrade, setSelectedGrade] = useState<Grade>(7);

  // Lesson Generator State
  const [selectedStrand, setSelectedStrand] = useState<string>('');
  const [customTopic, setCustomTopic] = useState<string>('');
  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [generationError, setGenerationError] = useState<string>('');
  const [generatedSourceQuestions, setGeneratedSourceQuestions] = useState<any[]>([]);
  const [generatedSourceMeta, setGeneratedSourceMeta] = useState<{url:string;title:string}|null>(null);
  const [isGeneratingLesson, setIsGeneratingLesson] = useState(false);
  const [generatedLesson, setGeneratedLesson] = useState<Lesson | null>(null);
  const [saveLessonSuccess, setSaveLessonSuccess] = useState(false);

  // Assessment Generator State
  const [assessmentTitle, setAssessmentTitle] = useState('');
  const [questionsCount, setQuestionsCount] = useState<number>(5);
  const [assessmentDuration, setAssessmentDuration] = useState<number>(45);
  const [isGeneratingAssessment, setIsGeneratingAssessment] = useState(false);
  const [generatedAssessment, setGeneratedAssessment] = useState<Assessment | null>(null);
  const [saveAssessmentSuccess, setSaveAssessmentSuccess] = useState(false);
  const [selectedLearnerIds, setSelectedLearnerIds] = useState<string[]>([]);
  const [assessmentSaveError, setAssessmentSaveError] = useState('');

  // Pedagogical Chat State
  const [chatMessages, setChatMessages] = useState<
    { id: string; role: 'user' | 'assistant'; text: string; timestamp: string }[]
  >([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Jambo! I am your **Waza AI CBE Curriculum & Assessment Specialist** for teachers and administrators.\n\nI can help you:\n• Generate accredited KICD lesson plans with diagrams and worked steps\n• Create KNEC-standard printable exam papers for **Pre-Technical Studies**, **Integrated Science**, and **Mathematics**\n• Design rubric criteria, remedial interventions, and practical laboratory/workshop instructions.\n\nWhat would you like to build today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [isChatThinking, setIsChatThinking] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages, isChatThinking]);

  // Set default strand when subject changes
  useEffect(() => {
    const presets = PRESET_TOPICS[selectedSubject];
    if (presets && presets.length > 0) {
      setSelectedStrand(presets[0].topic);
    }
  }, [selectedSubject]);

  // 1. GENERATE LESSON PLAN HANDLER
  const handleGenerateLesson = async () => {
    const topicToUse = customTopic.trim() || selectedStrand;
    if (!topicToUse) return;
    if (!sourceUrl.trim()) {
      setGenerationError('Enter the public HTTPS URL of the source material to crawl. Waza AI will not fabricate a claim that it fetched internet content.');
      return;
    }
    setIsGeneratingLesson(true);
    setSaveLessonSuccess(false);
    setGenerationError('');
    setGeneratedLesson(null);
    setGeneratedSourceQuestions([]);
    setGeneratedSourceMeta(null);
    try {
      const authHeaders = await getSupabaseAuthHeaders();
      const res = await fetch('/api/crawler/fetch-materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          subject: selectedSubject,
          grade: selectedGrade,
          conceptTitle: topicToUse,
          conceptId: 'ai-' + selectedSubject + '-' + Date.now(),
          sourceUrl: sourceUrl.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Lesson generation failed. Check authentication and the source URL.');
      if (!json.lesson || !Array.isArray(json.lesson.cards) || json.lesson.cards.length === 0) {
        throw new Error('The AI response did not contain a complete lesson. Nothing was saved.');
      }
      setGeneratedLesson({ ...json.lesson, status: 'draft' } as Lesson);
      setGeneratedSourceQuestions(Array.isArray(json.questions) ? json.questions : []);
      setGeneratedSourceMeta(json.source ? { url: json.source.url, title: json.source.title } : null);
    } catch (err: any) {
      console.error('Waza AI source-based lesson generation failed:', err);
      setGenerationError(err?.message || 'Unable to crawl this source and generate a lesson. Please retry.');
    } finally {
      setIsGeneratingLesson(false);
    }
  };

  // 2. SAVE GENERATED LESSON TO CURRICULUM
  const handleSaveLessonToCurriculum = async () => {
    if (!generatedLesson || !generatedSourceMeta) return;
    setGenerationError('');
    try {
      const authHeaders = await getSupabaseAuthHeaders();
      const response = await fetch('/api/curriculum/generated-drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          lesson: generatedLesson,
          questions: generatedSourceQuestions,
          subject: selectedSubject,
          grade: selectedGrade,
          strand: customTopic.trim() || selectedStrand,
          sourceUrl: generatedSourceMeta.url,
          sourceTitle: generatedSourceMeta.title,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not save the curriculum draft.');
      if (onAddQuestions && generatedSourceQuestions.length) {
        const strandName = customTopic.trim() || selectedStrand;
        const mapped = generatedSourceQuestions.map((item: any, idx: number) => ({
          id: 'q-ai-' + Date.now() + '-' + idx,
          subjectId: selectedSubject,
          grade: selectedGrade,
          strand: strandName,
          subStrand: strandName.slice(0, 80),
          conceptId: generatedLesson.conceptId,
          stem: item.stem,
          questionType: 'multiple_choice',
          options: item.options,
          correctOptionId: item.correctOptionId,
          difficulty: Math.min(5, Math.max(1, Number(item.difficulty) || 2)),
          explanation: item.explanation || '',
          status: 'draft',
        })) as Question[];
        onAddQuestions(mapped);
      }
      setSaveLessonSuccess(true);
    } catch (err: any) {
      console.error('Failed to save curriculum draft:', err);
      setGenerationError(err?.message || 'The generated draft could not be saved.');
    }
  };

  // 3. DOWNLOAD LESSON PLAN AS PDF
  const handleDownloadLessonPdf = () => {
    if (!generatedLesson) return;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    let y = margin;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('REPUBLIC OF KENYA · MINISTRY OF EDUCATION', pageWidth / 2, y, { align: 'center' });
    y += 6;

    doc.setFontSize(11);
    doc.text('KICD COMPETENCY-BASED EDUCATION (CBE) LESSON PLAN', pageWidth / 2, y, { align: 'center' });
    y += 5;

    const subjName =
      selectedSubject === 'pre_technical'
        ? 'PRE-TECHNICAL STUDIES'
        : selectedSubject === 'integrated_science'
        ? 'INTEGRATED SCIENCE'
        : 'MATHEMATICS';

    doc.setFontSize(10);
    doc.text(`LEARNING AREA: ${subjName} | GRADE: ${selectedGrade} | DURATION: 40 MINS`, pageWidth / 2, y, { align: 'center' });
    y += 4;
    doc.line(margin, y, pageWidth - margin, y);
    y += 6;

    doc.setFontSize(11);
    doc.text(`LESSON TOPIC: ${generatedLesson.title.toUpperCase()}`, margin, y);
    y += 6;

    // Objectives Box
    doc.setFillColor(245, 247, 250);
    doc.rect(margin, y, pageWidth - margin * 2, 22, 'F');
    doc.rect(margin, y, pageWidth - margin * 2, 22);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('SPECIFIC LEARNING OUTCOMES (By the end of the lesson, the learner should be able to):', margin + 3, y + 4.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    (generatedLesson.objectives || []).slice(0, 3).forEach((obj, idx) => {
      doc.text(`${idx + 1}. ${obj}`, margin + 3, y + 9 + idx * 4);
    });
    y += 26;

    // Steps
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('LESSON STEPS & TEACHING METHODOLOGY:', margin, y);
    y += 5;

    (generatedLesson.cards || []).forEach((card, idx) => {
      if (y > 260) {
        doc.addPage();
        y = margin;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text(`${card.title}`, margin, y);
      y += 4.5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      const lines = doc.splitTextToSize(card.content, pageWidth - margin * 2);
      doc.text(lines, margin, y);
      y += lines.length * 3.8 + 3;

      if (card.workedSteps) {
        card.workedSteps.forEach((st) => {
          if (y > 265) {
            doc.addPage();
            y = margin;
          }
          const stepLines = doc.splitTextToSize(`• ${st}`, pageWidth - margin * 2 - 4);
          doc.text(stepLines, margin + 4, y);
          y += stepLines.length * 3.5 + 1.5;
        });
        y += 2;
      }
    });

    const safeTitle = generatedLesson.title.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 30);
    doc.save(`CBE_Lesson_Plan_${safeTitle}.pdf`);
  };

  // 4. GENERATE KNEC ASSESSMENT HANDLER
  const handleGenerateAssessment = async () => {
    const topicToUse = customTopic.trim() || selectedStrand;
    if (!topicToUse) return;

    setIsGeneratingAssessment(true);
    setSaveAssessmentSuccess(false);
    setGenerationError('');

    try {
      const items = await generateKicdQuiz(selectedSubject, selectedGrade, topicToUse, questionsCount);

      const generatedQuestions: Question[] = items.map((item, idx) => ({
        id: `q-gen-${selectedSubject}-${Date.now()}-${idx + 1}`,
        subjectId: selectedSubject,
        grade: selectedGrade,
        strand: topicToUse,
        subStrand: topicToUse.slice(0, 80),
        conceptId: `c-${selectedSubject}-gen`,
        stem: item.stem,
        questionType: item.questionType,
        options: item.options,
        correctOptionId: item.correctOptionId,
        difficulty: (Math.min(5, Math.max(1, item.difficulty || 2)) as 1 | 2 | 3 | 4 | 5),
        explanation: item.explanation,
        status: 'published',
      }));

      const newAsm: Assessment = {
        id: `asm-gen-${selectedSubject}-${Date.now()}`,
        title: assessmentTitle.trim() || `Grade ${selectedGrade} ${selectedSubject === 'pre_technical' ? 'Pre-Technical Studies' : selectedSubject === 'integrated_science' ? 'Integrated Science' : 'Mathematics'} CBE Milestone: ${topicToUse}`,
        subjectId: selectedSubject,
        grade: selectedGrade,
        strand: topicToUse,
        durationMinutes: assessmentDuration,
        questions: generatedQuestions,
        isTimed: true,
        allowHints: false,
        totalMarks: generatedQuestions.length * 5,
        assignedClassId: undefined,
        status: 'active',
      };

      setGeneratedAssessment(newAsm);
    } catch (err: any) {
      console.error('Failed to generate KNEC assessment with Waza AI:', err);
      setGenerationError(err?.message || 'AI question generation failed. Please retry.');
    } finally {
      setIsGeneratingAssessment(false);
    }
  };

  // 5. Save AI-generated assessment and explicit learner assignments to Supabase.
  const handleSaveAssessmentToSystem = async () => {
    if (!generatedAssessment) return;
    setAssessmentSaveError('');
    if (selectedLearnerIds.length === 0) {
      setAssessmentSaveError('Select at least one learner before saving and assigning this assessment.');
      return;
    }
    const supabase = getSupabase();
    if (!supabase) {
      setAssessmentSaveError('Assessment storage is not configured. Nothing was saved.');
      return;
    }
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) throw new Error('Your session could not be verified. Sign in again.');
      const { data: profile, error: profileError } = await supabase
        .from('profiles').select('school_id,role,is_active').eq('id', authData.user.id).maybeSingle();
      if (profileError) throw new Error(profileError.message);
      const targetSchoolId = schoolId || profile?.school_id;
      if (!targetSchoolId) throw new Error('This account has no school assigned.');
      if (!profile?.is_active || !['teacher','admin','school_admin','super_admin'].includes(profile.role)) {
        throw new Error('This account is not permitted to create assessments.');
      }
      const dbQuestions = generatedAssessment.questions.map((q) => ({
        id: q.id, stem: q.stem, questionType: q.questionType, options: q.options || [],
        correctOptionId: q.correctOptionId || null, acceptedAnswers: q.acceptedAnswers || [],
        explanation: q.explanation || '', difficulty: q.difficulty, conceptId: q.conceptId,
        strand: q.strand, subStrand: q.subStrand, sourceBlockType: q.sourceBlockType || 'assessment',
      }));
      const { data: saved, error: insertError } = await supabase.from('assessments').insert({
        title: generatedAssessment.title, subject_id: generatedAssessment.subjectId,
        grade: generatedAssessment.grade, total_marks: generatedAssessment.totalMarks,
        time_limit_minutes: generatedAssessment.durationMinutes, questions: dbQuestions,
        created_by: authData.user.id, school_id: targetSchoolId, is_active: true,
      }).select('id').single();
      if (insertError || !saved) throw new Error(insertError?.message || 'Assessment was not confirmed as saved.');
      const { error: assignmentError } = await supabase.from('assessment_assignments').insert(
        selectedLearnerIds.map((learnerId) => ({
          assessment_id: saved.id, learner_id: learnerId, assigned_by: authData.user.id, status: 'assigned',
        }))
      );
      if (assignmentError) throw new Error('Assessment was saved, but assignment failed: ' + assignmentError.message);
      onAddAssessment?.({ ...generatedAssessment, assignedClassId: selectedLearnerIds.join(',') });
      setSaveAssessmentSuccess(true);
      setTimeout(() => setSaveAssessmentSuccess(false), 3000);
    } catch (error) {
      setAssessmentSaveError(error instanceof Error ? error.message : 'Assessment save failed. No success was recorded.');
    }
  };

  // 6. DOWNLOAD ASSESSMENT AS KNEC PDF
  const handleDownloadAssessmentPdf = () => {
    if (!generatedAssessment) return;
    const doc = generateKnecExamPdf({
      assessment: generatedAssessment,
      schoolName: 'NAIROBI ELITE JUNIOR ACADEMY',
      term: 'TERM 1',
      year: '2026',
    });
    const safeTitle = generatedAssessment.title.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 30);
    doc.save(`KNEC_Assessment_${safeTitle}.pdf`);
  };

  // 7. PEDAGOGICAL CHAT HANDLER
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputPrompt.trim() || isChatThinking) return;

    const userText = inputPrompt.trim();
    setInputPrompt('');

    const newMsg = {
      id: `user-${Date.now()}`,
      role: 'user' as const,
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatMessages((prev) => [...prev, newMsg]);
    setIsChatThinking(true);

    try {
      const reply = await askWazaAi(
        [
          ...chatMessages.map((m) => ({ role: m.role, content: m.text })),
          { role: 'user', content: userText },
        ],
        {
          subject: selectedSubject,
          grade: selectedGrade,
          concept: selectedStrand || 'CBE Junior Secondary Curriculum & Pedagogy',
        }
      );

      setChatMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          text: reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err: any) {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          role: 'assistant',
          text: `Teacher note: Waza AI encountered a temporary network delay. For ${selectedSubject.replace('_', ' ')}, remember to link every learning outcome to the KICD core competencies and KNEC performance descriptors (EE, ME, AE, BE).`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsChatThinking(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* 1. Compact Top Strip with Only Necessities */}
      <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            AI Studio
          </span>
          <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
            Teacher &amp; Administrator AI Studio
          </h1>
          <span className="text-xs text-blue-200 hidden xl:inline">
            · KICD Lesson Plans &amp; KNEC Exam Papers
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-auto">
          {/* Subject Switcher */}
          <div className="flex items-center gap-1 bg-black/20 p-1 rounded-xl border border-white/20">
            <button
              onClick={() => setSelectedSubject('pre_technical')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedSubject === 'pre_technical'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              Pre-Tech
            </button>
            <button
              onClick={() => setSelectedSubject('integrated_science')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedSubject === 'integrated_science'
                  ? 'bg-teal-400 text-slate-950 shadow-xs'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              Int. Science
            </button>
            <button
              onClick={() => setSelectedSubject('mathematics')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedSubject === 'mathematics'
                  ? 'bg-blue-300 text-slate-950 shadow-xs'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              Math
            </button>
          </div>

          {/* Grade Selector */}
          <div className="flex items-center gap-1 bg-black/20 p-1 rounded-xl border border-white/20">
            {[7, 8, 9].map((gr) => (
              <button
                key={gr}
                onClick={() => setSelectedGrade(gr as Grade)}
                className={`px-2 py-1 rounded-lg text-xs font-bold font-mono transition-colors cursor-pointer ${
                  selectedGrade === gr
                    ? 'bg-white text-blue-900 shadow-2xs'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                G{gr}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Studio Mode Switcher Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('lessons')}
          className={`pb-3 px-5 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === 'lessons'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>CBE Lesson Generator &amp; Schemes</span>
        </button>

        <button
          onClick={() => setActiveTab('assessments')}
          className={`pb-3 px-5 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === 'assessments'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CheckSquare className="w-4 h-4" />
          <span>KNEC Assessment &amp; Exam Studio</span>
        </button>

        <button
          onClick={() => setActiveTab('chat')}
          className={`pb-3 px-5 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === 'chat'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Pedagogical Assistant (Chat)</span>
        </button>
      </div>

      {generationError && (
        <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">{generationError}</div>
      )}

      {/* 3. TAB 1: CBE LESSON GENERATOR */}
      {activeTab === 'lessons' && (
        <div className="space-y-6">
          <div className="waza-card p-6 bg-white rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Generate CBE Lesson Plan for {selectedSubject === 'pre_technical' ? 'Pre-Technical Studies' : selectedSubject === 'integrated_science' ? 'Integrated Science' : 'Mathematics'} (Grade {selectedGrade})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select an accredited KICD curriculum strand or type a customized sub-strand topic.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-blue-50 text-blue-700">
                Grade {selectedGrade}
              </span>
            </div>

            {/* Presets Chips */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Accredited KICD Syllabus Presets:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {PRESET_TOPICS[selectedSubject]?.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSelectedStrand(item.topic);
                      setCustomTopic('');
                    }}
                    className={`p-3 text-left rounded-xl border text-xs transition-all cursor-pointer ${
                      selectedStrand === item.topic && !customTopic
                        ? 'border-blue-600 bg-blue-50/70 text-blue-900 font-bold shadow-2xs ring-1 ring-blue-500'
                        : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100/80 text-slate-700'
                    }`}
                  >
                    <div className="text-[10px] uppercase font-bold text-slate-400">{item.strand}</div>
                    <div className="mt-0.5 leading-snug line-clamp-2">{item.topic}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Public source URL to crawl (HTTPS)</label>
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://... official curriculum page or readable study material"
                className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                required
              />
              <p className="text-[11px] text-slate-500">Waza AI reads the page text, cites its URL and generates a draft for review. It does not publish automatically.</p>
            </div>
            {/* Custom Topic Input */}
            <div className="space-y-1.5 pt-2">
              <label className="text-xs font-bold text-slate-700">
                Or Type a Specific Sub-Strand Topic:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  placeholder={`e.g. ${
                    selectedSubject === 'pre_technical'
                      ? 'Woodwork Hand Saws: Tenon Saw vs Rip Saw and Tooth Pitch'
                      : selectedSubject === 'integrated_science'
                      ? 'Chromatography Separation of Plant Pigments using Ethanol'
                      : 'Linear Inequalities in One Unknown with Real Number Number Line'
                  }`}
                  className="flex-1 text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                />
                <button
                  type="button"
                  onClick={handleGenerateLesson}
                  disabled={isGeneratingLesson || (!selectedStrand && !customTopic.trim())}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50 shrink-0"
                >
                  {isGeneratingLesson ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Formulating KICD Lesson...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <span>Generate Full CBE Lesson</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Generated Lesson Output Display */}
          {generatedLesson && (
            <div className="waza-card p-6 sm:p-7 bg-white rounded-3xl border border-blue-200/90 shadow-md space-y-6 animate-in slide-in-from-bottom-3 duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
                    Generated CBE Lesson Draft
                  </span>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                    {generatedLesson.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">{generatedLesson.introduction}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleDownloadLessonPdf}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Download official KICD lesson plan as PDF"
                  >
                    <FileDown className="w-4 h-4 text-slate-600" />
                    <span>Download PDF</span>
                  </button>

                  <button
                    onClick={handleSaveLessonToCurriculum}
                    disabled={saveLessonSuccess}
                    className={`px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-xs ${
                      saveLessonSuccess
                        ? 'bg-emerald-600 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {saveLessonSuccess ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Ingested to Active Lessons!</span>
                      </>
                    ) : (
                      <>
                        <Database className="w-4 h-4" />
                        <span>Save Draft for Curriculum Review</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {generatedSourceMeta && <div className="text-[11px] text-slate-500">Source: <a className="underline break-all" href={generatedSourceMeta.url} target="_blank" rel="noreferrer">{generatedSourceMeta.title || generatedSourceMeta.url}</a> · {generatedSourceQuestions.length} generated question drafts · requires Super Admin review/publication</div>}
              {/* Objectives */}
              <div className="p-4 bg-blue-50/60 rounded-2xl border border-blue-100 space-y-2">
                <div className="text-xs font-bold text-blue-900 uppercase">
                  Specific Learning Outcomes:
                </div>
                <ul className="text-xs text-blue-800 space-y-1">
                  {generatedLesson.objectives?.map((obj, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-blue-500 font-bold">•</span>
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Lesson Cards */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase text-slate-700">
                  Instructional Teaching Cards ({generatedLesson.cards.length}):
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {generatedLesson.cards.map((card) => (
                    <div
                      key={card.id}
                      className="p-5 rounded-2xl border border-slate-200 bg-slate-50/40 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900">{card.title}</span>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700">
                          {card.type.replace('_', ' ')}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                        {card.content}
                      </p>

                      {card.workedSteps && card.workedSteps.length > 0 && (
                        <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs space-y-1.5 font-mono text-slate-700">
                          {card.workedSteps.map((st, i) => (
                            <div key={i} className="text-[11px] leading-snug">
                              {st}
                            </div>
                          ))}
                        </div>
                      )}

                      {card.diagram && card.diagram.type === 'table' && card.diagram.tableHeaders && (
                        <div className="overflow-x-auto text-[11px] border border-slate-200 rounded-xl bg-white">
                          <table className="w-full text-left">
                            <thead className="bg-slate-100 text-slate-700">
                              <tr>
                                {card.diagram.tableHeaders.map((h, i) => (
                                  <th key={i} className="p-2 font-bold">{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {card.diagram.tableRows?.map((row, ri) => (
                                <tr key={ri} className="border-t border-slate-100">
                                  {row.map((c, ci) => (
                                    <td key={ci} className="p-2">{c}</td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {card.checkQuestion && (
                        <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200 text-xs space-y-2">
                          <div className="font-bold text-emerald-900">
                            Quick Check: {card.checkQuestion.stem}
                          </div>
                          <div className="space-y-1">
                            {card.checkQuestion.options?.map((optStr, optIdx) => (
                              <div
                                key={optIdx}
                                className={`p-1.5 rounded-lg text-[11px] ${
                                  optIdx === card.checkQuestion?.correctIndex
                                    ? 'bg-emerald-200/80 font-bold text-emerald-950'
                                    : 'text-emerald-800'
                                }`}
                              >
                                {optStr}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. TAB 2: KNEC ASSESSMENT & EXAM GENERATOR */}
      {activeTab === 'assessments' && (
        <div className="space-y-6">
          <div className="waza-card p-6 bg-white rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Generate KNEC-Standard Assessment for {selectedSubject === 'pre_technical' ? 'Pre-Technical Studies' : selectedSubject === 'integrated_science' ? 'Integrated Science' : 'Mathematics'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Produce Kenya Junior School Education Assessment (KJSEA) examination papers with official mark schemes.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-blue-50 text-blue-700">
                Grade {selectedGrade}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Assessment Title
                </label>
                <input
                  type="text"
                  value={assessmentTitle}
                  onChange={(e) => setAssessmentTitle(e.target.value)}
                  placeholder={`e.g. Grade ${selectedGrade} ${selectedSubject.replace('_', ' ')} Term 1 Exam`}
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Number of Assessment Items
                </label>
                <select
                  value={questionsCount}
                  onChange={(e) => setQuestionsCount(parseInt(e.target.value))}
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 bg-white"
                >
                  <option value={3}>3 Diagnostic Items (Quick Check)</option>
                  <option value={5}>5 Questions (Standard Milestone)</option>
                  <option value={8}>8 Questions (Mid-Term Assessment)</option>
                  <option value={12}>12 Questions (Comprehensive Exam Paper)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Time Allowed
                </label>
                <select
                  value={assessmentDuration}
                  onChange={(e) => setAssessmentDuration(parseInt(e.target.value))}
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 bg-white"
                >
                  <option value={30}>30 Minutes</option>
                  <option value={45}>45 Minutes (Standard Class Period)</option>
                  <option value={60}>60 Minutes (1 Hour)</option>
                  <option value={90}>90 Minutes (1 Hour 30 Mins)</option>
                </select>
              </div>
            </div>

            {/* Topic Input */}
            <div className="space-y-1.5 pt-2">
              <label className="text-xs font-bold text-slate-700">
                Target Strand / Exam Topic:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  placeholder={`e.g. ${selectedStrand || 'Safety, Drawing Instruments and Metallic Materials'}`}
                  className="flex-1 text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                />
                <button
                  type="button"
                  onClick={handleGenerateAssessment}
                  disabled={isGeneratingAssessment}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50 shrink-0"
                >
                  {isGeneratingAssessment ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Constructing KNEC Paper...</span>
                    </>
                  ) : (
                    <>
                      <CheckSquare className="w-4 h-4" />
                      <span>Generate KNEC Exam Paper</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Generated Assessment Display */}
          {generatedAssessment && (
            <div className="waza-card p-6 sm:p-7 bg-white rounded-3xl border border-blue-200/90 shadow-md space-y-6 animate-in slide-in-from-bottom-3 duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    KNEC Exam Instrument Ready
                  </span>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                    {generatedAssessment.title}
                  </h2>
                  <div className="text-xs text-slate-500 mt-0.5 space-x-3">
                    <span>{generatedAssessment.questions.length} Items</span>
                    <span>•</span>
                    <span>{generatedAssessment.durationMinutes} Minutes</span>
                    <span>•</span>
                    <span>Max Score: {generatedAssessment.totalMarks} Marks</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleDownloadAssessmentPdf}
                    className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-xs"
                    title="Download official printable KNEC assessment sheet formatted for printing"
                  >
                    <FileDown className="w-4 h-4 text-emerald-200" />
                    <span>Download as PDF (KNEC Format)</span>
                  </button>

                  <button
                    onClick={handleSaveAssessmentToSystem}
                    disabled={saveAssessmentSuccess || selectedLearnerIds.length === 0}
                    className={`px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-xs ${
                      saveAssessmentSuccess
                        ? 'bg-emerald-600 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {saveAssessmentSuccess ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Saved &amp; Assigned!</span>
                      </>
                    ) : (
                      <>
                        <Database className="w-4 h-4" />
                        <span>Save &amp; Assign Assessment</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-2 text-xs font-bold text-slate-800">Assign this assessment to specific learners</p>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {learners.filter((learner) => learner.grade === generatedAssessment.grade && !learner.isDeactivated && (!schoolName || learner.schoolName === schoolName)).map((learner) => (
                    <label key={learner.id} className="flex items-center gap-2 rounded-lg border border-slate-100 bg-white px-2.5 py-2 text-xs">
                      <input type="checkbox" checked={selectedLearnerIds.includes(learner.id)} onChange={() => setSelectedLearnerIds((prev) => prev.includes(learner.id) ? prev.filter((id) => id !== learner.id) : [...prev, learner.id])} />
                      <span className="font-semibold text-slate-800">{learner.name}</span>
                      <span className="ml-auto text-slate-500">{learner.stream} · Grade {learner.grade}</span>
                    </label>
                  ))}
                  {learners.filter((learner) => learner.grade === generatedAssessment.grade && !learner.isDeactivated).length === 0 && <p className="text-xs text-slate-500">No eligible learners found in the current roster.</p>}
                </div>
                <p className="mt-1 text-[11px] text-slate-500">{selectedLearnerIds.length} learner(s) selected. AI-generated questions are saved with this assessment and are not silently inserted into the published curriculum bank.</p>
              </div>
              {assessmentSaveError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-xs text-rose-700">{assessmentSaveError}</p>}
              {/* Questions List */}
              <div className="space-y-4">
                {generatedAssessment.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/40 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-xs font-bold text-slate-900">
                        <span className="text-blue-700 font-mono mr-2">Q{idx + 1}.</span>
                        {q.stem}
                      </div>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 shrink-0">
                        [2 marks]
                      </span>
                    </div>

                    {q.options && q.options.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {q.options.map((opt, oi) => (
                          <div
                            key={opt.id}
                            className={`p-2 rounded-xl text-xs flex items-center gap-2 border ${
                              opt.id === q.correctOptionId
                                ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950 font-bold'
                                : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold shrink-0">
                              {String.fromCharCode(65 + oi)}
                            </span>
                            <span>{opt.text}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="p-2.5 bg-blue-50/60 rounded-xl border border-blue-100 text-xs text-blue-900 leading-relaxed">
                      <strong className="font-semibold text-blue-950">KNEC Marking Rubric &amp; Rationale: </strong>
                      {q.explanation}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. TAB 3: PEDAGOGICAL ASSISTANT (CHAT) */}
      {activeTab === 'chat' && (
        <div className="waza-card bg-white rounded-3xl border border-slate-200/90 shadow-xs flex flex-col h-[650px] overflow-hidden">
          {/* Chat Header */}
          <div className="p-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center text-white">
                <Sparkles className="w-4 h-4 fill-amber-300 text-amber-300" />
              </div>
              <div>
                <div className="text-xs font-bold flex items-center gap-2">
                  <span>Waza AI Pedagogical Consultant</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <div className="text-[10px] text-slate-400">
                  Kenya Institute of Curriculum Development (KICD) CBE Expert Model
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-400 font-mono">
              Grade {selectedGrade} · {selectedSubject.replace('_', ' ')}
            </div>
          </div>

          {/* Messages Scroll Area */}
          <div
            ref={chatScrollRef}
            className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/50"
          >
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[85%] ${
                  msg.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-purple-100 text-purple-700 border border-purple-200'
                  }`}
                >
                  {msg.role === 'user' ? 'You' : <Sparkles className="w-4 h-4 text-purple-600" />}
                </div>

                <div
                  className={`p-4 rounded-2xl text-xs leading-relaxed space-y-2 ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white shadow-xs rounded-tr-xs'
                      : 'bg-white text-slate-800 border border-slate-200 shadow-xs rounded-tl-xs whitespace-pre-line'
                  }`}
                >
                  <div>{msg.text}</div>
                  <div
                    className={`text-[10px] ${
                      msg.role === 'user' ? 'text-blue-200' : 'text-slate-400'
                    }`}
                  >
                    {msg.timestamp}
                  </div>
                </div>
              </div>
            ))}

            {isChatThinking && (
              <div className="flex gap-3 max-w-[80%] mr-auto items-center text-xs text-slate-500 italic bg-white p-3 rounded-2xl border border-slate-200">
                <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                <span>Waza AI is formulating accredited pedagogical recommendations...</span>
              </div>
            )}
          </div>

          {/* Quick Prompts Bar */}
          <div className="px-4 py-2 bg-slate-100 border-t border-slate-200 overflow-x-auto flex items-center gap-2 text-xs shrink-0">
            <span className="text-[10px] font-bold uppercase text-slate-500 whitespace-nowrap">
              Suggested:
            </span>
            <button
              onClick={() =>
                setInputPrompt(
                  `How can I teach workshop fire extinguisher classes in Pre-Technical Studies using locally available props?`
                )
              }
              className="px-2.5 py-1 bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 rounded-lg whitespace-nowrap cursor-pointer transition-colors"
            >
              Fire safety teaching aids
            </button>
            <button
              onClick={() =>
                setInputPrompt(
                  `Give me a 3-tier differentiated remedial activity for Grade 7 Integrated Science learners struggling with liquid meniscus readings.`
                )
              }
              className="px-2.5 py-1 bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 rounded-lg whitespace-nowrap cursor-pointer transition-colors"
            >
              Remedial meniscus lesson
            </button>
            <button
              onClick={() =>
                setInputPrompt(
                  `Design a KNEC rubric for assessing technical pencil linework and construction sharpness.`
                )
              }
              className="px-2.5 py-1 bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 rounded-lg whitespace-nowrap cursor-pointer transition-colors"
            >
              Pencil grading rubric
            </button>
          </div>

          {/* Input Box */}
          <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-slate-200 flex gap-2 shrink-0">
            <input
              type="text"
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              placeholder={`Ask Waza AI about Grade ${selectedGrade} ${selectedSubject.replace('_', ' ')} schemes, rubrics, or experiment setups...`}
              className="flex-1 text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
            />
            <button
              type="submit"
              disabled={!inputPrompt.trim() || isChatThinking}
              className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl shadow-xs cursor-pointer transition-all disabled:opacity-50 flex items-center justify-center"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
