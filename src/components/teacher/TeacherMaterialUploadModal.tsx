import React, { useState } from 'react';
import {
  Upload,
  FileText,
  Sparkles,
  CheckCircle2,
  X,
  Layers,
  BookOpen,
  Plus,
  Loader2,
  Check,
  Calculator,
  Wrench,
  FlaskConical,
} from 'lucide-react';
import { SubjectId, Grade, Question } from '../../types/waza';

interface TeacherMaterialUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMaterialUploaded: (data: {
    subjectId: SubjectId;
    grade: Grade;
    title: string;
    strand: string;
    subStrand: string;
    generatedQuestions: Partial<Question>[];
  }) => void;
}

export const TeacherMaterialUploadModal: React.FC<TeacherMaterialUploadModalProps> = ({
  isOpen,
  onClose,
  onMaterialUploaded,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>('mathematics');
  const [selectedGrade, setSelectedGrade] = useState<Grade>(7);
  const [documentTitle, setDocumentTitle] = useState('');
  const [strand, setStrand] = useState('Numbers');
  const [subStrand, setSubStrand] = useState('Whole Numbers & Operations');
  const [materialType, setMaterialType] = useState<'scheme_of_work' | 'lesson_notes' | 'past_paper' | 'quiz_worksheet'>('lesson_notes');
  const [textExcerpt, setTextExcerpt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [generatedCount, setGeneratedCount] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleProcessMaterial = () => {
    if (!documentTitle.trim() && !textExcerpt.trim()) return;

    setIsProcessing(true);
    setTimeout(() => {
      // Simulate intelligent parsing of KICD material and generating 3 questions
      const generated: Partial<Question>[] = [
        {
          id: `q-gen-${Date.now()}-1`,
          subjectId: selectedSubject,
          grade: selectedGrade,
          strand: strand,
          subStrand: subStrand,
          stem: `[${selectedSubject.toUpperCase()} KICD Drill] Evaluated competency for ${documentTitle || 'Curriculum Material'}: Calculate or state the primary outcome.`,
          questionType: 'multiple_choice',
          options: [
            { id: 'opt-a', text: 'Standard KICD Guideline Protocol A' },
            { id: 'opt-b', text: 'Standard KICD Guideline Protocol B (Correct)' },
            { id: 'opt-c', text: 'Alternative Formulation C' },
            { id: 'opt-d', text: 'Misconception Option D' },
          ],
          correctOptionId: 'opt-b',
          difficulty: 3,
          explanation: `Extracted from uploaded teacher material for ${strand} - ${subStrand}. Aligned with CBC grade-level competency indicators.`,
          status: 'approved',
        },
        {
          id: `q-gen-${Date.now()}-2`,
          subjectId: selectedSubject,
          grade: selectedGrade,
          strand: strand,
          subStrand: subStrand,
          stem: `Solve the application problem extracted from teacher lesson: In real-world practice, how does ${subStrand} apply to everyday situations?`,
          questionType: 'short_answer',
          acceptedAnswers: ['correct', 'verified', 'standard result'],
          difficulty: 2,
          explanation: 'Standard inquiry question derived from curriculum upload.',
          status: 'approved',
        },
      ];

      setGeneratedCount(generated.length);
      setIsProcessing(false);

      onMaterialUploaded({
        subjectId: selectedSubject,
        grade: selectedGrade,
        title: documentTitle || 'Uploaded Teacher Resource',
        strand,
        subStrand,
        generatedQuestions: generated,
      });

      setTimeout(() => {
        onClose();
        setGeneratedCount(null);
        setDocumentTitle('');
        setTextExcerpt('');
      }, 1200);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-blue-100 space-y-5 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Upload className="w-5 h-5 text-blue-700" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Upload &amp; Ingest Teacher Curriculum Material
              </h3>
              <p className="text-xs text-slate-500">
                Upload teacher lesson plans, schemes of work, PDF notes, or past KCSEA/KJSEA mock papers
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Subject & Grade Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Target Learning Area:</label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'mathematics', label: 'Math', icon: Calculator },
                { id: 'pre_technical', label: 'Pre-Tech', icon: Wrench },
                { id: 'integrated_science', label: 'Science', icon: FlaskConical },
              ].map((sub) => {
                const isSelected = selectedSubject === sub.id;
                const Icon = sub.icon;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setSelectedSubject(sub.id as SubjectId);
                      if (sub.id === 'mathematics') {
                        setStrand('Numbers');
                        setSubStrand('Whole Numbers');
                      } else if (sub.id === 'pre_technical') {
                        setStrand('Foundations of Pre-Technical');
                        setSubStrand('Safety & Tools');
                      } else {
                        setStrand('Scientific Inquiry');
                        setSubStrand('Laboratory Practice');
                      }
                    }}
                    className={`py-2 px-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{sub.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Target Grade Level:</label>
            <div className="grid grid-cols-3 gap-1.5">
              {[7, 8, 9].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSelectedGrade(g as Grade)}
                  className={`py-2 rounded-xl font-bold border transition-all cursor-pointer ${
                    selectedGrade === g
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  Grade {g}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Document Metadata Form */}
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Document / Scheme of Work Title:
            </label>
            <input
              type="text"
              value={documentTitle}
              onChange={(e) => setDocumentTitle(e.target.value)}
              placeholder="e.g. Grade 7 Mathematics Term 1 Scheme of Work - Linear Equations"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">KICD Strand:</label>
              <input
                type="text"
                value={strand}
                onChange={(e) => setStrand(e.target.value)}
                placeholder="e.g. Numbers, Geometry, Technical Drawing"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">KICD Sub-Strand:</label>
              <input
                type="text"
                value={subStrand}
                onChange={(e) => setSubStrand(e.target.value)}
                placeholder="e.g. Linear Equations, Workshop Safety"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Material Content / Excerpt / Lesson Notes:
            </label>
            <textarea
              rows={4}
              value={textExcerpt}
              onChange={(e) => setTextExcerpt(e.target.value)}
              placeholder="Paste lesson text, worked examples, exercise questions, or teacher pedagogical notes here..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans"
            />
          </div>
        </div>

        {/* Process & AI Generation Trigger */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>AI automatically parses objectives and generates KICD quizzes</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:text-slate-800 text-xs font-bold rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleProcessMaterial}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Parsing Material &amp; Generating Quizzes...</span>
                </>
              ) : generatedCount ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span>{generatedCount} Quizzes Added!</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload &amp; Generate Drills</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
