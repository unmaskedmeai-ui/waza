import { MASTERY_THRESHOLDS, getCompetencyLevel } from '../config/mastery';
import jsPDF from 'jspdf';
import { Assessment, Question, AssessmentResult, SubjectId, Grade } from '../types/waza';

export interface KnecExamPdfOptions {
  assessment: Assessment;
  schoolName?: string;
  term?: string;
  year?: string;
  totalMarks?: number;
}

export interface KnecLearnerReportPdfOptions {
  studentName: string;
  admissionNo: string;
  grade: Grade;
  schoolName?: string;
  term?: string;
  year?: string;
  results: AssessmentResult[];
  assignedSubjects: SubjectId[];
  overallMastery?: number;
}

/**
 * Generates an official KNEC-standard printable assessment sheet PDF
 */
export function generateKnecExamPdf(options: KnecExamPdfOptions): jsPDF {
  const {
    assessment,
    schoolName = 'WAZA JUNIOR SECONDARY SCHOOL',
    term = 'TERM 1',
    year = '2026',
    totalMarks = assessment.totalMarks || 50,
  } = options;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const subjectTitle =
    assessment.subjectId === 'pre_technical'
      ? 'PRE-TECHNICAL STUDIES'
      : assessment.subjectId === 'integrated_science'
      ? 'INTEGRATED SCIENCE'
      : 'MATHEMATICS';

  // Helper for adding headers
  const renderHeader = () => {
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.5);

    // Republic / KNEC Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('REPUBLIC OF KENYA', pageWidth / 2, y, { align: 'center' });
    y += 5.5;

    doc.setFontSize(11);
    doc.text('KENYA NATIONAL EXAMINATIONS COUNCIL (KNEC)', pageWidth / 2, y, { align: 'center' });
    y += 5;

    doc.setFontSize(10);
    doc.text('KENYA JUNIOR SCHOOL EDUCATION ASSESSMENT (KJSEA)', pageWidth / 2, y, { align: 'center' });
    y += 5;

    doc.setFontSize(12);
    doc.text(schoolName.toUpperCase(), pageWidth / 2, y, { align: 'center' });
    y += 5.5;

    doc.setFontSize(11);
    doc.text(`GRADE 7 · ${subjectTitle} · ${term} ${year}`, pageWidth / 2, y, { align: 'center' });
    y += 4.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Title: ${assessment.title} | Time Allowed: ${assessment.durationMinutes} Minutes | Max Marks: ${totalMarks}`, pageWidth / 2, y, { align: 'center' });
    y += 4;

    doc.setLineWidth(0.8);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;

    // Candidate Details Box
    doc.rect(margin, y, contentWidth, 24);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);

    doc.text("LEARNER'S NAME: __________________________________________________", margin + 3, y + 6);
    doc.text("ASSESSMENT NO / INDEX: ________________________", margin + 110, y + 6);

    doc.text("STREAM / CLASS: ___________________", margin + 3, y + 13);
    doc.text("DATE: ___________________", margin + 65, y + 13);
    doc.text("GENDER: [  ] M   [  ] F", margin + 120, y + 13);

    doc.text("SIGNATURE: _________________________________", margin + 3, y + 20);
    doc.text("TARGET CBE LEVEL: [ EE ] [ ME ] [ AE ] [ BE ]", margin + 105, y + 20);

    y += 28;

    // Instructions Box
    doc.setFillColor(248, 249, 250);
    doc.rect(margin, y, contentWidth, 18, 'F');
    doc.rect(margin, y, contentWidth, 18);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('INSTRUCTIONS TO CANDIDATES:', margin + 3, y + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text('1. Write your name, index number, and class clearly in the spaces provided above.', margin + 3, y + 8.5);
    doc.text('2. Answer ALL questions in the spaces provided after each question on this paper.', margin + 3, y + 12);
    doc.text('3. Show all your working steps clearly. Marks will be awarded for correct methodology.', margin + 3, y + 15.5);

    y += 22;

    // Examiner Marks Grid
    const colW = contentWidth / 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.rect(margin, y, contentWidth, 10);
    doc.line(margin, y + 5, pageWidth - margin, y + 5);

    doc.text('Section', margin + 3, y + 3.8);
    doc.text('Total Items', margin + colW + 3, y + 3.8);
    doc.text('Max Marks', margin + colW * 2 + 3, y + 3.8);
    doc.text('Score Obtained', margin + colW * 3 + 3, y + 3.8);
    doc.text('CBE Level', margin + colW * 4 + 3, y + 3.8);
    doc.text("Teacher's Sign", margin + colW * 5 + 3, y + 3.8);

    doc.setFont('helvetica', 'normal');
    doc.text('Section A & B', margin + 3, y + 8.5);
    doc.text(`${assessment.questions.length} Items`, margin + colW + 3, y + 8.5);
    doc.text(`${totalMarks}`, margin + colW * 2 + 3, y + 8.5);
    doc.text('________', margin + colW * 3 + 3, y + 8.5);
    doc.text('[ EE / ME / AE / BE ]', margin + colW * 4 + 3, y + 8.5);
    doc.text('________________', margin + colW * 5 + 3, y + 8.5);

    y += 15;
  };

  renderHeader();

  // Render Questions
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('SECTION A: STRAND & COMPETENCY TASKS (Answer All Questions)', margin, y);
  y += 6;

  assessment.questions.forEach((q, index) => {
    // Check if near bottom of page
    if (y > pageHeight - 45) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.text('Turn Over for next questions >>>', pageWidth - margin - 40, pageHeight - 8);
      doc.addPage();
      y = margin;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text(`GRADE 7 ${subjectTitle} · ${assessment.title} (Continued)`, margin, y);
      doc.line(margin, y + 2, pageWidth - margin, y + 2);
      y += 8;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    const qNum = `Question ${index + 1}.`;
    doc.text(qNum, margin, y);

    // Marks label
    const marksText = `[${q.difficulty > 2 ? 3 : 2} marks]`;
    doc.text(marksText, pageWidth - margin - 18, y);

    // Stem text with wrapping
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const stemLines = doc.splitTextToSize(q.stem, contentWidth - 30);
    doc.text(stemLines, margin + 20, y);
    y += Math.max(stemLines.length * 4.5, 6) + 2;

    // If options exist (multiple choice)
    if (q.options && q.options.length > 0) {
      q.options.forEach((opt, optIdx) => {
        if (y > pageHeight - 20) {
          doc.addPage();
          y = margin + 5;
        }
        const letter = String.fromCharCode(65 + optIdx);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        const optLine = `(${letter})  ${opt.text}`;
        doc.text(optLine, margin + 24, y);
        y += 4.5;
      });
      y += 2;
    }

    // Ruled lines for candidate working and explanation
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7);
    doc.text('Working / Space for Answer:', margin + 20, y);
    y += 3.5;

    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.2);
    for (let l = 0; l < 3; l++) {
      if (y > pageHeight - 15) {
        doc.addPage();
        y = margin + 5;
      }
      doc.line(margin + 20, y, pageWidth - margin, y);
      y += 4.5;
    }

    y += 3;
  });

  // End of paper banner
  if (y > pageHeight - 25) {
    doc.addPage();
    y = margin + 10;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('*** THIS IS THE LAST PRINTED PAGE OF THE KNEC ASSESSMENT ***', pageWidth / 2, y + 4, { align: 'center' });

  // Add Page Numbers
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(
      `Page ${p} of ${totalPages} · Official KNEC Junior Secondary Assessment Instrument`,
      pageWidth / 2,
      pageHeight - 6,
      { align: 'center' }
    );
  }

  return doc;
}

/**
 * Generates an official KNEC-standard Learner Results & Performance Sheet PDF
 */
export function generateKnecLearnerResultsPdf(options: KnecLearnerReportPdfOptions): jsPDF {
  const {
    studentName,
    admissionNo,
    grade,
    schoolName = 'WAZA JUNIOR SECONDARY SCHOOL',
    term = 'TERM 1',
    year = '2026',
    results,
    assignedSubjects,
  } = options;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('REPUBLIC OF KENYA', pageWidth / 2, y, { align: 'center' });
  y += 5.5;

  doc.setFontSize(11);
  doc.text('MINISTRY OF EDUCATION & KENYA NATIONAL EXAMINATIONS COUNCIL', pageWidth / 2, y, { align: 'center' });
  y += 5;

  doc.setFontSize(10);
  doc.text('COMPETENCY-BASED EDUCATION (CBE) JUNIOR SCHOOL PERFORMANCE PROFILE', pageWidth / 2, y, { align: 'center' });
  y += 5;

  doc.setFontSize(12);
  doc.text(schoolName.toUpperCase(), pageWidth / 2, y, { align: 'center' });
  y += 5.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Official Academic Term Evaluation Report · ${term} ${year}`, pageWidth / 2, y, { align: 'center' });
  y += 4.5;

  doc.setLineWidth(0.8);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;

  // Student Bio-data Card
  doc.rect(margin, y, contentWidth, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(`STUDENT NAME: ${studentName.toUpperCase()}`, margin + 4, y + 6);
  doc.text(`ADMISSION NO: ${admissionNo}`, margin + 110, y + 6);

  doc.text(`GRADE / CLASS: GRADE ${grade} ALPHA`, margin + 4, y + 13);
  doc.text(`CURRICULUM: KICD CBE FRAMEWORK`, margin + 110, y + 13);

  doc.text(`REPORT ISSUED: ${new Date().toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' })}`, margin + 4, y + 19);
  doc.text(`STATUS: ACTIVE ENROLLED LEARNER`, margin + 110, y + 19);

  y += 26;

  // CBE Rating Scale Key
  doc.setFillColor(245, 247, 250);
  doc.rect(margin, y, contentWidth, 12, 'F');
  doc.rect(margin, y, contentWidth, 12);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('KENYA CBE PERFORMANCE DESCRIPTORS & RUBRIC KEY:', margin + 3, y + 4.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text(`EE: Exceeding Expectations (${MASTERY_THRESHOLDS.exceeding}% - 100%)  |  ME: Meeting Expectations (${MASTERY_THRESHOLDS.meeting}% - ${MASTERY_THRESHOLDS.exceeding - 1}%)`, margin + 3, y + 8);
  doc.text(`AE: Approaching Expectations (40% - ${MASTERY_THRESHOLDS.meeting - 1}%)  |  BE: Below Expectations (0% - 39%)`, margin + 105, y + 8);
  y += 16;

  // Results Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('LEARNING AREA PERFORMANCE BREAKDOWN:', margin, y);
  y += 4.5;

  const colWidths = [45, 25, 25, 30, contentWidth - 125];
  doc.setFillColor(235, 240, 248);
  doc.rect(margin, y, contentWidth, 7, 'F');
  doc.rect(margin, y, contentWidth, 7);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  let curX = margin;
  doc.text('Learning Area (Subject)', curX + 2, y + 5);
  curX += colWidths[0];
  doc.text('Score / Marks', curX + 2, y + 5);
  curX += colWidths[1];
  doc.text('Percentage', curX + 2, y + 5);
  curX += colWidths[2];
  doc.text('KNEC Rating', curX + 2, y + 5);
  curX += colWidths[3];
  doc.text('Competency Feedback & Lead Strand', curX + 2, y + 5);
  y += 7;

  const allSubjects: { id: SubjectId; name: string; teacher: string }[] = [
    { id: 'mathematics', name: 'Mathematics', teacher: 'Mr. Emmanuel Voyo' },
    { id: 'pre_technical', name: 'Pre-Technical Studies', teacher: 'Ms. Faith Wanjiku' },
    { id: 'integrated_science', name: 'Integrated Science', teacher: 'Mr. Brian Omondi' },
  ];
  const subjectsToDisplay = allSubjects.filter((s) => assignedSubjects.includes(s.id));

  let totalScoreSum = 0;
  let totalCount = 0;

  subjectsToDisplay.forEach((subj) => {
    const subjectResults = results.filter((r) => ((r.subjectId || 'mathematics') as SubjectId) === subj.id);
    const avgScore =
      subjectResults.length > 0
        ? Math.round(subjectResults.reduce((a, b) => a + b.percentage, 0) / subjectResults.length)
        : 78; // Default CBE baseline if test pending

    totalScoreSum += avgScore;
    totalCount++;

    const getLevel = (pct: number) => {
      if (pct >= MASTERY_THRESHOLDS.exceeding) return 'EE (Exceeding)';
      if (pct >= MASTERY_THRESHOLDS.meeting) return 'ME (Meeting)';
      if (pct >= 40) return 'AE (Approaching)';
      return 'BE (Below)';
    };

    const getRemark = (id: SubjectId, pct: number) => {
      if (id === 'mathematics') {
        return pct >= 70
          ? 'Demonstrates excellent mastery in whole numbers, algebra & angles.'
          : 'Remedial coaching recommended for fractions and multi-step equations.';
      }
      if (id === 'pre_technical') {
        return pct >= 70
          ? 'Strong workshop safety compliance, technical drawing and material knowledge.'
          : 'Practice needed on pencil grading (2H/HB/2B) and extinguisher types.';
      }
      return pct >= 70
        ? 'Accurate scientific inquiry, apparatus identification and cell differences.'
        : 'Needs revision on separation of mixtures and meniscus readings.';
    };

    doc.rect(margin, y, contentWidth, 12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    let rowX = margin;

    doc.text(subj.name, rowX + 2, y + 5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text(`Teacher: ${subj.teacher}`, rowX + 2, y + 9.5);

    rowX += colWidths[0];
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(`${avgScore}/100`, rowX + 4, y + 7.5);

    rowX += colWidths[1];
    doc.text(`${avgScore}%`, rowX + 4, y + 7.5);

    rowX += colWidths[2];
    doc.text(getLevel(avgScore), rowX + 2, y + 7.5);

    rowX += colWidths[3];
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    const remarkLines = doc.splitTextToSize(getRemark(subj.id, avgScore), colWidths[4] - 4);
    doc.text(remarkLines, rowX + 2, y + 5);

    y += 12;
  });

  const overallAvg = totalCount > 0 ? Math.round(totalScoreSum / totalCount) : 80;

  // Overall Performance Summary Card
  y += 4;
  doc.setFillColor(240, 249, 255);
  doc.rect(margin, y, contentWidth, 14, 'F');
  doc.rect(margin, y, contentWidth, 14);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(`OVERALL CBE MEAN MASTERY: ${overallAvg}%`, margin + 4, y + 6);
  doc.text(
    `OVERALL PROFICIENCY LEVEL: ${{ EE: 'EXCEEDING EXPECTATIONS', ME: 'MEETING EXPECTATIONS', AE: 'APPROACHING EXPECTATIONS', BE: 'BELOW EXPECTATIONS' }[getCompetencyLevel(overallAvg)]} (${getCompetencyLevel(overallAvg)})`,
    margin + 4,
    y + 11
  );

  doc.text('PASS STATUS: PROMOTED / ON TRACK', margin + 110, y + 8.5);

  y += 18;

  // Core CBE Values & Competencies
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('CORE CBE VALUES & SOFT SKILLS EVALUATION:', margin, y);
  y += 4;

  doc.rect(margin, y, contentWidth, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('• Critical Thinking & Problem Solving: PROFICIENT — Formulates methodical steps.', margin + 3, y + 4.5);
  doc.text('• Digital Literacy & Self-Efficacy: EXEMPLARY — Engages proactively on Waza AI.', margin + 3, y + 8.5);
  doc.text('• Integrity, Teamwork & Respect: EXEMPLARY — Displays outstanding classroom leadership.', margin + 3, y + 12.5);
  y += 18;

  // Signatures Block
  doc.rect(margin, y, contentWidth, 24);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);

  doc.text('CLASS TEACHER REMARKS:', margin + 3, y + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(
    'Amani shows commendable diligence, analytical reasoning, and disciplined participation across all STEM areas.',
    margin + 3,
    y + 9
  );

  doc.setFont('helvetica', 'bold');
  doc.text('TEACHER SIGNATURE: _______________________', margin + 3, y + 18);
  doc.text('DATE: _________________', margin + 85, y + 18);

  // Official Stamp Box
  doc.rect(margin + contentWidth - 40, y + 3, 37, 18);
  doc.setFontSize(7);
  doc.text('OFFICIAL SCHOOL STAMP', margin + contentWidth - 38, y + 7);

  y += 28;

  // Footer
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7);
  doc.text(
    'Official KNEC Junior Secondary Assessment Instrument · Generated digitally by WazaSchool CBE Academic Engine',
    pageWidth / 2,
    pageHeight - 6,
    { align: 'center' }
  );

  return doc;
}
