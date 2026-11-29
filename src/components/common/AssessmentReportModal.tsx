import React, { useState, useEffect } from 'react';
import {
  X,
  Printer,
  Award,
  CheckCircle2,
  Calendar,
  Building,
  GraduationCap,
  Phone,
  ShieldCheck,
  FileCheck,
  Star,
  Check,
  FileDown,
  Loader2,
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Grade } from '../../types/waza';

export interface AssessmentReportData {
  studentName: string;
  admissionNo: string;
  grade: Grade;
  stream: string;
  schoolName: string;
  guardianName?: string;
  guardianPhone?: string;
  academicTerm: string; // e.g. "Term 1 · 2026 Academic Year"
  reportDate: string;
  overallMastery: number;
  overallLevel: 'EE (Exceeding Expectation)' | 'ME (Meeting Expectation)' | 'AE (Approaching Expectation)' | 'BE (Below Expectation)';
  subjects: {
    name: string;
    score: number;
    level: string;
    strandsEvaluated: { strand: string; score: number; level: string; comment: string }[];
    teacherName: string;
    teacherRemark: string;
  }[];
  coreValues: { name: string; rating: 'Exemplary' | 'Proficient' | 'Developing' }[];
  generalTeacherRemarks: string;
  headteacherSignature: string;
}

interface AssessmentReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: AssessmentReportData;
}

export const AssessmentReportModal: React.FC<AssessmentReportModalProps> = ({
  isOpen,
  onClose,
  data,
}) => {
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTriggerPrint = (e: React.MouseEvent) => {
    e.stopPropagation();
    window.print();
  };

  const handleExportPdf = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const element = document.getElementById('waza-printable-report');
    if (!element || isExportingPdf) return;

    try {
      setIsExportingPdf(true);

      const canvas = await html2canvas(element, {
        scale: 2, // 2x DPI resolution for sharp vector-like typography
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      // First page
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pdfHeight;

      // Handle multi-page if content overflows A4
      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pdfHeight;
      }

      const safeName = data.studentName.replace(/[^a-zA-Z0-9]/g, '_');
      const safeAdm = data.admissionNo.replace(/[^a-zA-Z0-9]/g, '_');
      pdf.save(`CBC_Assessment_Report_${safeName}_${safeAdm}.pdf`);

      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 2500);
    } catch (err) {
      console.error('Failed to generate PDF document:', err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-slate-900/70 backdrop-blur-sm overflow-hidden print:p-0 print:bg-white print:static"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[92vh] bg-white rounded-3xl shadow-2xl border border-blue-100 flex flex-col overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200 print:shadow-none print:border-none print:m-0 print:w-full print:max-w-none print:max-h-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Top Header Actions Bar (Hidden when printing) */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between shrink-0 print:hidden border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-blue-400" />
            <div>
              <div className="text-sm font-bold flex items-center gap-2">
                <span>CBC Assessment Report</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  {data.studentName}
                </span>
              </div>
              <div className="text-[10px] text-slate-400 hidden sm:block">
                Press Esc or click Close Preview to exit
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Export to PDF Button */}
            <button
              onClick={handleExportPdf}
              disabled={isExportingPdf}
              type="button"
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-sm cursor-pointer active:scale-95"
              title="Download official PDF report file"
            >
              {isExportingPdf ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Generating PDF...</span>
                </>
              ) : exportSuccess ? (
                <>
                  <Check className="w-4 h-4 text-white animate-bounce" />
                  <span>Downloaded!</span>
                </>
              ) : (
                <>
                  <FileDown className="w-4 h-4" />
                  <span>Export to PDF</span>
                </>
              )}
            </button>

            {/* Print Document Button */}
            <button
              onClick={handleTriggerPrint}
              type="button"
              className="px-3.5 py-2 bg-[#175CD3] hover:bg-[#1553C0] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer active:scale-95"
              title="Print directly or save via browser print dialog"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Print Document</span>
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              type="button"
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold rounded-xl flex items-center gap-1 transition-colors cursor-pointer border border-slate-700"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>
        </div>

        {/* Scrollable Printable Report Document (A4 Styled Container) */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-10 bg-white space-y-6 text-slate-800">
          <div id="waza-printable-report" className="space-y-6 bg-white p-2">
            {/* Official Document Header */}
            <div className="border-b-2 border-slate-900 pb-5 text-center space-y-1 relative">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                Republic of Kenya · Ministry of Education / CBE Framework
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#0B192C] tracking-tight uppercase">
                {data.schoolName}
              </h1>
              <div className="text-xs font-semibold text-slate-600">
                Junior Secondary School · Competency-Based Assessment & Evaluation Report
              </div>
              <div className="inline-block px-3 py-1 mt-1 rounded-full bg-blue-50 text-[#175CD3] text-xs font-bold border border-blue-200">
                {data.academicTerm} · Official Term Evaluation
              </div>
            </div>

            {/* Student Profile Info Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Learner Name</span>
                <span className="font-bold text-slate-900 text-sm">{data.studentName}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Admission No</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{data.admissionNo}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Class & Stream</span>
                <span className="font-bold text-slate-900 text-sm">
                  Grade {data.grade} ({data.stream})
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Guardian Phone</span>
                <span className="font-mono font-semibold text-slate-800 text-xs">
                  {data.guardianPhone || '+254 712 345 678'}
                </span>
              </div>
            </div>

            {/* Overall CBE Standing Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-900 to-indigo-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="text-[10px] uppercase font-bold text-blue-300 tracking-wider">
                  Overall Competency Standing
                </span>
                <div className="text-lg font-bold">{data.overallLevel}</div>
              </div>
              <div className="text-right sm:border-l sm:border-white/20 sm:pl-6">
                <span className="text-[10px] uppercase text-blue-300 font-medium block">
                  Composite Mastery
                </span>
                <span className="text-2xl font-mono font-extrabold">{data.overallMastery}%</span>
              </div>
            </div>

            {/* Strands & Learning Areas Breakdown Table */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                1. Learning Areas & Strands Performance
              </h3>

              {data.subjects.map((subj, idx) => (
                <div key={idx} className="border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="bg-slate-100/90 px-4 py-2.5 flex items-center justify-between border-b border-slate-200">
                    <span className="font-bold text-xs text-slate-900">{subj.name}</span>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="font-mono font-bold text-blue-800">{subj.score}%</span>
                      <span className="font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px]">
                        {subj.level}
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 text-xs">
                    {subj.strandsEvaluated.map((str, sIdx) => (
                      <div key={sIdx} className="p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <div className="sm:col-span-4 font-semibold text-slate-800">
                          {str.strand}
                        </div>
                        <div className="sm:col-span-2 font-mono font-bold text-slate-700 text-center sm:text-left">
                          {str.score}% ({str.level})
                        </div>
                        <div className="sm:col-span-6 text-[11px] text-slate-500 italic">
                          "{str.comment}"
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-slate-50 p-2.5 text-[11px] border-t border-slate-200 text-slate-600 flex justify-between">
                    <span>
                      <strong>Teacher:</strong> {subj.teacherName}
                    </span>
                    <span className="italic">"{subj.teacherRemark}"</span>
                  </div>
                </div>
              ))}
            </div>

            {/* 2. Core CBC Values & 21st Century Competencies */}
            <div className="space-y-2 pt-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                2. CBC Core Competencies & Values
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {data.coreValues.map((val, vIdx) => (
                  <div
                    key={vIdx}
                    className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between"
                  >
                    <span className="text-[11px] font-medium text-slate-700">{val.name}</span>
                    <span
                      className={`text-[10px] font-bold mt-1 inline-block ${
                        val.rating === 'Exemplary'
                          ? 'text-emerald-700'
                          : val.rating === 'Proficient'
                          ? 'text-blue-700'
                          : 'text-amber-700'
                      }`}
                    >
                      ★ {val.rating}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. General Remarks & Sign-off */}
            <div className="pt-4 border-t border-slate-200 space-y-4">
              <div className="p-3.5 bg-blue-50/60 rounded-2xl border border-blue-100 text-xs">
                <span className="font-bold text-blue-900 block mb-0.5">
                  Senior Teacher Remarks:
                </span>
                <p className="text-slate-700 leading-relaxed italic">
                  "{data.generalTeacherRemarks}"
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200 text-xs text-slate-600">
                <div>
                  <span className="block text-[10px] text-slate-400 font-bold uppercase">Date of Issue</span>
                  <span className="font-semibold text-slate-800">{data.reportDate}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 font-bold uppercase">Lead Teacher Signature</span>
                  <span className="font-serif italic font-bold text-slate-800">Mr. Emmanuel Voyo</span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="block text-[10px] text-slate-400 font-bold uppercase">Verification Seal</span>
                  <div className="flex items-center gap-1.5 text-emerald-700 font-bold text-[11px]">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Verified CBC Record</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Bottom Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden shrink-0">
          <div className="text-xs text-slate-500">
            A4 Standard Format · CBE Junior Secondary Evaluation Framework
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>

            <button
              onClick={handleExportPdf}
              disabled={isExportingPdf}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              {isExportingPdf ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Generating PDF...</span>
                </>
              ) : (
                <>
                  <FileDown className="w-4 h-4" />
                  <span>Export to PDF</span>
                </>
              )}
            </button>

            <button
              onClick={handleTriggerPrint}
              className="px-4 py-2 bg-[#175CD3] hover:bg-[#1553C0] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Printer className="w-4 h-4" />
              <span>Print Document</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
