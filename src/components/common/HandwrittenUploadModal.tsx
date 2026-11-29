import React, { useState } from 'react';
import { X, Upload, Camera, Check, AlertCircle, FileText, Sparkles, Loader2 } from 'lucide-react';
import { HandwrittenSubmission, Question } from '../../types/waza';
import { analyzeHandwrittenPhoto } from '../../services/aiService';

interface HandwrittenUploadModalProps {
  isOpen: boolean;
  question: Question;
  learnerId: string;
  learnerName: string;
  onClose: () => void;
  onSubmitSuccess: (submission: HandwrittenSubmission) => void;
}

export const HandwrittenUploadModal: React.FC<HandwrittenUploadModalProps> = ({
  isOpen,
  question,
  learnerId,
  learnerName,
  onClose,
  onSubmitSuccess,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUri, setPreviewUri] = useState<string>('');
  const [typedNotes, setTypedNotes] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUri(url);
      setAnalysisResult(null);
    }
  };

  const handleUseSamplePhoto = () => {
    // Provide realistic sample photo
    setPreviewUri('https://images.unsplash.com/photo-1596495577886-d920f1fb7238?auto=format&fit=crop&w=600&q=80');
    setAnalysisResult(null);
  };

  const handleRunAiAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      const expectedAns = question.acceptedAnswers?.[0] || 'Correct Answer';
      const analysis = await analyzeHandwrittenPhoto(question.stem, expectedAns);
      setAnalysisResult(analysis);

      const submission: HandwrittenSubmission = {
        id: `sub-${Date.now()}`,
        learnerId,
        learnerName,
        questionId: question.id,
        questionStem: question.stem,
        imageUri: previewUri || 'https://images.unsplash.com/photo-1596495577886-d920f1fb7238?auto=format&fit=crop&w=600&q=80',
        extractedWorking: analysis.extractedSteps,
        finalAnswerExtracted: analysis.extractedFinalAnswer,
        isCorrect: analysis.isCorrect,
        errorClassification: analysis.classification,
        aiFeedback: analysis.feedback,
        status: 'ai_marked',
        createdAt: new Date().toISOString(),
      };

      onSubmitSuccess(submission);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-blue-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-700 to-blue-800 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-blue-200" />
            <h3 className="text-base font-semibold">Upload Handwritten Paper Work</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-blue-200 hover:text-white hover:bg-blue-600/40 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Question context */}
          <div className="p-4 bg-blue-50/60 border border-blue-100 rounded-xl">
            <div className="text-xs font-semibold text-blue-800 uppercase tracking-wider mb-1">
              Active Question · Mathematics
            </div>
            <div className="text-sm font-medium text-slate-800">{question.stem}</div>
          </div>

          {/* Upload / Camera zone */}
          {!previewUri ? (
            <div className="border-2 border-dashed border-blue-200 rounded-2xl p-8 text-center bg-blue-50/20 hover:bg-blue-50/40 transition-colors">
              <div className="w-14 h-14 mx-auto rounded-full bg-blue-100 text-blue-700 flex items-center justify-center mb-3">
                <Upload className="w-7 h-7" />
              </div>
              <h4 className="text-sm font-semibold text-slate-800 mb-1">Upload Photo of Your Pencil/Pen Working</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto mb-4">
                Take a clear snapshot of your exercise book page. Waza AI will transcribe your steps and evaluate your mathematical methodology.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <label className="cursor-pointer px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors flex items-center gap-1.5">
                  <Camera className="w-4 h-4" />
                  <span>Choose Image File</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                </label>
                <button
                  type="button"
                  onClick={handleUseSamplePhoto}
                  className="px-4 py-2 border border-blue-200 hover:border-blue-400 bg-white text-blue-700 text-xs font-semibold rounded-lg transition-colors"
                >
                  Load Sample Homework Image
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 max-h-56 flex items-center justify-center">
                <img
                  src={previewUri}
                  alt="Handwritten work preview"
                  referrerPolicy="no-referrer"
                  className="max-h-56 w-auto object-contain opacity-95"
                />
                <button
                  onClick={() => setPreviewUri('')}
                  className="absolute top-2 right-2 p-1 bg-black/60 hover:bg-black text-white rounded-lg text-xs"
                >
                  Retake / Change
                </button>
              </div>

              {!analysisResult && (
                <div className="flex justify-end">
                  <button
                    onClick={handleRunAiAnalysis}
                    disabled={isAnalyzing}
                    className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-md transition-all"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Analyzing Working with Waza AI...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" /> Scan & Analyze Mathematical Steps
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* AI Analysis feedback */}
          {analysisResult && (
            <div className="p-5 rounded-2xl bg-white border border-blue-100 shadow-sm space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Waza AI Computer Vision Analysis
                  </span>
                </div>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    analysisResult.isCorrect
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : analysisResult.classification === 'arithmetic_slip'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {analysisResult.isCorrect
                    ? 'Full Marks'
                    : analysisResult.classification === 'arithmetic_slip'
                    ? 'Minor Calculation Slip'
                    : 'Method Error'}
                </span>
              </div>

              {/* Transcribed steps */}
              <div>
                <div className="text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  Extracted Mathematical Steps:
                </div>
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-1.5">
                  {analysisResult.extractedSteps.map((s: string, idx: number) => (
                    <div key={idx} className="text-xs font-mono text-slate-700 flex items-start gap-2">
                      <span className="text-blue-500 font-bold shrink-0">{idx + 1}.</span>
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Detailed pedagogical feedback */}
              <div className="p-3 bg-blue-50/70 border border-blue-200/60 rounded-xl">
                <div className="text-xs font-bold text-blue-900 mb-1">Pedagogical Feedback:</div>
                <div className="text-xs text-slate-700 leading-relaxed">{analysisResult.feedback}</div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={onClose}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
                >
                  Save to My Learning Portfolio
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
