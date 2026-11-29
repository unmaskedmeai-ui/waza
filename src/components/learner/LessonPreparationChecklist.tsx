import React, { useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, CheckCircle2, ClipboardList, X } from 'lucide-react';
import { SubjectId, Grade } from '../../types/waza';

type PreparationMode = 'lesson' | 'practice' | 'assessment';

interface LessonPreparationChecklistProps {
  open: boolean;
  mode: PreparationMode;
  subject: SubjectId;
  grade: Grade;
  strand: string;
  subtopic: string;
  onContinue: () => void;
  onClose?: () => void;
}

const subjectMaterials: Record<SubjectId, string[]> = {
  mathematics: [
    'Exercise book and a sharpened pencil for showing every working step',
    'Ruler and eraser for neat tables, number lines, or geometric sketches',
  ],
  integrated_science: [
    'Science notebook and pencil for labelled observations',
    'Relevant safe classroom apparatus or a labelled diagram supplied by the teacher',
  ],
  pre_technical: [
    'Design/technology notebook and pencil for sketches and measurements',
    'Ruler and only the safe tools or materials specified for this activity',
  ],
};

function topicMaterials(subject: SubjectId, strand: string, subtopic: string, mode: PreparationMode) {
  const text = (strand + ' ' + subtopic).toLowerCase();
  const tailored: string[] = [];
  if (/fraction|ratio|percent|percentage|proportion/.test(text)) tailored.push('Fraction strips or a simple fraction/ratio table to compare quantities');
  if (/number|integer|place value|round|whole|decimal|operation|arithmetic/.test(text)) tailored.push('Place-value chart or number line, plus counters if available');
  if (/algebra|equation|expression|sequence|formula/.test(text)) tailored.push('Squared paper for arranging terms and recording each equation-solving step');
  if (/measure|length|mass|capacity|time|perimeter|area|volume|unit/.test(text)) tailored.push('Ruler or tape measure and a written list of the measurement units used');
  if (/geometry|angle|shape|triangle|circle|polygon|construction|coordinate/.test(text)) tailored.push('Ruler, protractor, and a geometry sketch/coordinate grid where relevant');
  if (/data|statistics|chart|graph|probability/.test(text)) tailored.push('Graph paper and a table for organising the given data before interpreting it');
  if (/money|cost|price|profit|loss|budget/.test(text)) tailored.push('A clearly labelled working table for amounts, units, and calculations');
  if (/plant|animal|ecosystem|matter|energy|force|electric|human body|health|environment/.test(text) && subject === 'integrated_science') tailored.push('A labelled diagram or observation table specific to this science concept');
  if (/design|tool|material|structure|circuit|safety|technical/.test(text) && subject === 'pre_technical') tailored.push('A labelled design sketch and the relevant safety instructions');
  const base = subjectMaterials[subject] || subjectMaterials.mathematics;
  const modeItems = mode === 'lesson'
    ? ['Read the subtopic title and learning objective; underline unfamiliar vocabulary', 'Keep the worked-example steps visible and note one question to ask']
    : mode === 'practice'
      ? ['Review the matching lesson notes and one worked example before answering', 'Show your own working; check units, signs, labels, and reasonableness before submitting']
      : ['Revise the matching subtopic notes and key rules before starting', 'Prepare to work independently; check each response and leave time to review'];
  const result = [...tailored, ...base, ...modeItems];
  const unique = [...new Set(result)];
  return unique.slice(0, 7);
}

export const LessonPreparationChecklist: React.FC<LessonPreparationChecklistProps> = ({
  open, mode, subject, grade, strand, subtopic, onContinue, onClose,
}) => {
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [validationMessage, setValidationMessage] = useState('');
  const materials = useMemo(() => topicMaterials(subject, strand, subtopic, mode), [subject, strand, subtopic, mode]);
  useEffect(() => { if (open) { setChecked({}); setValidationMessage(''); } }, [open, mode, strand, subtopic]);
  const confirmPreparation = () => {
    const unchecked = materials.filter((_, index) => !checked[index]);
    if (unchecked.length > 0) {
      setValidationMessage(`Please confirm every learning material before continuing. ${unchecked.length} item${unchecked.length === 1 ? ' is' : 's are'} still unchecked: ${unchecked.join('; ')}.`);
      return;
    }
    setValidationMessage('');
    onContinue();
  };
  if (!open) return null;
  const label = mode === 'lesson' ? 'Lesson preparation' : mode === 'practice' ? 'Practice preparation' : 'Assessment preparation';
  const action = mode === 'lesson' ? 'Open lesson' : mode === 'practice' ? 'Start practice' : 'Start assessment';
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="lesson-preparation-title">
      <div className="w-full max-w-md max-h-[82vh] overflow-y-auto rounded-2xl border border-blue-100 bg-white p-4 shadow-2xl sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl bg-blue-50 p-3 text-blue-700"><BookOpenCheck className="h-6 w-6" /></div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700">{label} · Grade {grade}</p>
              <h2 id="lesson-preparation-title" className="mt-1 text-xl font-black text-slate-900">{subtopic || 'Selected subtopic'}</h2>
              <p className="mt-1 text-sm text-slate-500">{strand} · {subject.replace('_', ' ')}</p>
            </div>
          </div>
          {onClose && <button type="button" onClick={onClose} aria-label="Close preparation checklist" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>}
        </div>
        <div className="mt-5 rounded-2xl bg-blue-50/70 p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900"><ClipboardList className="h-4 w-4 text-blue-700" /> Check the materials you have ready</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">This list is tailored to the selected subtopic. Tick each item as you prepare. If something is unavailable, arrange an equivalent or ask your teacher before beginning.</p>
        </div>
        <ul className="mt-4 space-y-2">
          {materials.map((material, index) => (
            <li key={material}>
              <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors ${checked[index] ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                <input type="checkbox" checked={Boolean(checked[index])} onChange={(event) => { setChecked((previous) => ({ ...previous, [index]: event.target.checked })); setValidationMessage(''); }} className="mt-0.5 h-4 w-4 accent-emerald-600" />
                <span className="text-sm leading-relaxed text-slate-700">{material}</span>
                {checked[index] && <CheckCircle2 className="ml-auto mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />}
              </label>
            </li>
          ))}
        </ul>
        {validationMessage && <div role="alert" className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-900">{validationMessage}</div>}
        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {onClose && <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">Back</button>}
          <button type="button" onClick={confirmPreparation} className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-blue-700">Confirm and {mode === 'lesson' ? 'open lesson' : mode === 'practice' ? 'confirm materials and start practice' : 'confirm materials and start assessment'}</button>
        </div>
      </div>
    </div>
  );
};
