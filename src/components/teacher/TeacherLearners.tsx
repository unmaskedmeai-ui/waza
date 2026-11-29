import { MASTERY_THRESHOLDS, getCompetencyLevel } from '../../config/mastery';
import React, { useState } from 'react';
import {
  Users,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  FileText,
  Camera,
  UserPlus,
  Building,
  GraduationCap,
  Flame,
  Award,
  Sparkles,
  Send,
  MessageSquare,
  Phone,
  Printer,
  CreditCard,
  Clock,
  Calendar,
  Check,
  BellRing,
  Key,
} from 'lucide-react';

import { HandwrittenSubmission, LearnerMasteryRecord, EnrolledLearner } from '../../types/waza';
import { resetUserPassword, getUserAccounts, registerUserAccount, UserAccount } from '../../services/authService';
import { EnrollStudentModal } from './EnrollStudentModal';
import { AssessmentReportModal, AssessmentReportData } from '../common/AssessmentReportModal';
import { PrintReport } from '../common/PrintReport';


interface TeacherLearnersProps {
  submissions: HandwrittenSubmission[];
  masteryList: LearnerMasteryRecord[];
  learners?: EnrolledLearner[];
  onReviewSubmission: (submissionId: string, comment: string) => void;
  onEnrollStudent?: (newLearner: EnrolledLearner) => void;
}

export const TeacherLearners: React.FC<TeacherLearnersProps> = ({
  submissions,
  masteryList,
  learners: propLearners,
  onReviewSubmission,
  onEnrollStudent,
}) => {

  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState<string>('all');
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState<string>('all');
  const [selectedActivityStatus, setSelectedActivityStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLearnerId, setActiveLearnerId] = useState<string>('learner-1');
  const [teacherCommentInput, setTeacherCommentInput] = useState('');

  // Report Modal State
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportModalData, setReportModalData] = useState<AssessmentReportData | null>(null);
  const [reminderSentLearnerId, setReminderSentLearnerId] = useState<string | null>(null);
  const [resetPassSuccess, setResetPassSuccess] = useState<string | null>(null);

  const defaultLearners: EnrolledLearner[] = [];

  const allLearners = propLearners || defaultLearners;
  const distinctSchools = Array.from(new Set(allLearners.map((l) => l.schoolName)));

  const filteredLearners = allLearners.filter((l) => {
    // Filter out deactivated / inactive learners from main dashboard list
    const isDeactivated = l.status === 'inactive' || l.isDeactivated;
    if (isDeactivated) return false;

    const matchSchool = selectedSchool === 'all' || l.schoolName === selectedSchool;
    const matchPayment = selectedPaymentStatus === 'all' || l.paymentStatus === selectedPaymentStatus;
    const matchActivity =
      selectedActivityStatus === 'all' ||
      (selectedActivityStatus === 'active' && l.activityStatus === 'active_now') ||
      (selectedActivityStatus === 'offline' && l.activityStatus !== 'active_now');
    const matchSearch =
      l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.admissionNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.schoolName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchSchool && matchPayment && matchActivity && matchSearch;
  });


  const currentLearner = allLearners.find((l) => l.id === activeLearnerId) || filteredLearners[0] || allLearners[0];
  const learnerSubmissions = submissions.filter((s) => s.learnerId === currentLearner?.id);

  const handleSaveComment = (subId: string) => {
    if (!teacherCommentInput.trim()) return;
    onReviewSubmission(subId, teacherCommentInput);
    setTeacherCommentInput('');
  };

  const handleSendPaymentReminder = (learnerId: string) => {
    setReminderSentLearnerId(learnerId);
    setTimeout(() => {
      setReminderSentLearnerId(null);
    }, 2500);
  };

  const handleOpenPrintReport = (learner: EnrolledLearner) => {
    const reportData: AssessmentReportData = {
      studentName: learner.name,
      admissionNo: learner.admissionNo,
      grade: learner.grade,
      stream: learner.stream,
      schoolName: learner.schoolName,
      guardianName: learner.guardianName,
      guardianPhone: learner.guardianPhone,
      academicTerm: 'Term 1 · 2026 Academic Year',
      reportDate: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      overallMastery: learner.mastery,
      overallLevel:
        learner.mastery >= MASTERY_THRESHOLDS.exceeding
          ? 'EE (Exceeding Expectation)'
          : learner.mastery >= MASTERY_THRESHOLDS.meeting
          ? 'ME (Meeting Expectation)'
          : learner.mastery >= 40
          ? 'AE (Approaching Expectation)'
          : 'BE (Below Expectation)',
      subjects: [
        {
          name: 'Mathematics',
          score: learner.mastery,
          level: getCompetencyLevel(learner.mastery),
          strandsEvaluated: [
            {
              strand: 'Numbers: Whole Numbers & Place Value',
              score: Math.min(100, learner.mastery + 4),
              level: 'EE',
              comment: 'Consistently applies place value rules up to millions.',
            },
            {
              strand: 'Algebra: Linear Expressions & Equations',
              score: learner.mastery,
              level: getCompetencyLevel(learner.mastery),
              comment: 'Skilled in balance method; working on negative coefficients.',
            },
            {
              strand: 'Geometry & Measurement: Angles on Transversals',
              score: Math.max(40, learner.mastery - 6),
              level: getCompetencyLevel(learner.mastery),
              comment: 'Demonstrates good geometric construction techniques.',
            },
          ],
          teacherName: 'Mr. Emmanuel Voyo',
          teacherRemark: `${learner.name} shows strong analytical and deductive reasoning in mathematics problem solving.`,
        },
        {
          name: 'Pre-Technical Studies',
          score: Math.min(100, learner.mastery - 2),
          level: getCompetencyLevel(learner.mastery),
          strandsEvaluated: [
            {
              strand: 'Technical Drawing & Dimensioning',
              score: 82,
              level: 'EE',
              comment: 'High accuracy in isometric and orthographic sketches.',
            },
            {
              strand: 'Workshop Tools & Safety Protocols',
              score: 78,
              level: 'ME',
              comment: 'Follows safety and material handling protocols with care.',
            },
          ],
          teacherName: 'Ms. Faith Wanjiku',
          teacherRemark: 'Diligent workshop discipline and keen interest in engineering design principles.',
        },
        {
          name: 'Integrated Science',
          score: Math.min(100, learner.mastery - 5),
          level: learner.mastery >= MASTERY_THRESHOLDS.meeting ? 'ME' : 'AE',
          strandsEvaluated: [
            {
              strand: 'Scientific Inquiry & Lab Equipment',
              score: 80,
              level: 'EE',
              comment: 'Accurate hypothesis formulation and data recording.',
            },
            {
              strand: 'Mixtures & Chemical Separation',
              score: 74,
              level: 'ME',
              comment: 'Demonstrated solid understanding of fractional distillation.',
            },
          ],
          teacherName: 'Mr. Brian Omondi',
          teacherRemark: 'Active participant in practical laboratory experiments and group science inquiries.',
        },
      ],
      coreValues: [
        { name: 'Critical Thinking & Problem Solving', rating: 'Exemplary' },
        { name: 'Communication & Collaboration', rating: 'Proficient' },
        { name: 'Digital Literacy & Self-Efficacy', rating: 'Exemplary' },
        { name: 'Creativity & Innovation', rating: 'Proficient' },
      ],
      generalTeacherRemarks: `${learner.name} has maintained consistent academic diligence and positive class participation across all CBC competencies throughout Term 1. Ready for advanced strand extension.`,
      headteacherSignature: 'Verified by Head of Institution',
    };

    setReportModalData(reportData);
    setIsReportModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* 1. Compact Top Strip with Only Necessities */}
      <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
            <Users className="w-3.5 h-3.5 text-cyan-200" />
            Roster &amp; Tracking
          </span>
          <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
            Enrolled Learners ({allLearners.length})
          </h1>
          <span className="text-xs text-blue-200 hidden md:inline">
            · Activity &amp; Tuition Payment Tracking
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          {currentLearner && (
            <PrintReport
              onClick={() => handleOpenPrintReport(currentLearner)}
              variant="outline"
              label="Print Report"
              size="sm"
            />
          )}

          <button
            onClick={() => setIsEnrollModalOpen(true)}
            className="px-3.5 py-1.5 bg-white text-blue-900 hover:bg-blue-50 font-bold text-xs rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>+ Enroll Student</span>
          </button>
        </div>
      </div>

      {/* 2. Multi-Filter Bar (School, Payment Status, Activity, Search) */}
      <div className="waza-card p-4 bg-white rounded-3xl border border-blue-100/90 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search learner name, admission no, or school..."
            className="w-full text-xs pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#175CD3] bg-white font-medium"
          />
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* School Filter */}
          <select
            value={selectedSchool}
            onChange={(e) => setSelectedSchool(e.target.value)}
            className="text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-[#175CD3] bg-white font-medium text-slate-700"
          >
            <option value="all">All Schools ({allLearners.length})</option>
            {distinctSchools.map((sch) => (
              <option key={sch} value={sch}>
                {sch}
              </option>
            ))}
          </select>

          {/* Payment Status Filter */}
          <select
            value={selectedPaymentStatus}
            onChange={(e) => setSelectedPaymentStatus(e.target.value)}
            className="text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-[#175CD3] bg-white font-medium text-slate-700"
          >
            <option value="all">All Fees Status</option>
            <option value="paid">Paid (Term 1)</option>
            <option value="unpaid">Unpaid / Overdue</option>
          </select>

          {/* Activity Status Filter */}
          <select
            value={selectedActivityStatus}
            onChange={(e) => setSelectedActivityStatus(e.target.value)}
            className="text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-[#175CD3] bg-white font-medium text-slate-700"
          >
            <option value="all">All Activity</option>
            <option value="active">Active Now</option>
            <option value="offline">Idle / Offline</option>
          </select>
        </div>
      </div>

      {/* 3. Two-Column Layout: Student Roster with Activity & Payment Badges on Left, Selected Student Portfolio on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Student Cards List (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          {filteredLearners.length === 0 ? (
            <div className="waza-card p-8 text-center space-y-2 bg-white rounded-3xl border border-dashed border-slate-200">
              <p className="text-xs text-slate-500">No students match your filter criteria.</p>
              <button
                onClick={() => {
                  setSelectedSchool('all');
                  setSelectedPaymentStatus('all');
                  setSelectedActivityStatus('all');
                  setSearchQuery('');
                }}
                className="text-xs text-[#175CD3] font-bold hover:underline"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            filteredLearners.map((learner) => {
              const isSelected = learner.id === currentLearner?.id;
              const isPaid = learner.paymentStatus === 'paid';
              const isActive = learner.activityStatus === 'active_now';

              return (
                <div
                  key={learner.id}
                  onClick={() => setActiveLearnerId(learner.id)}
                  className={`waza-card p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#175CD3] bg-blue-50/50 shadow-md ring-2 ring-blue-500/10'
                      : 'border-slate-200/80 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#0B192C] truncate">
                          {learner.name}
                        </span>

                        {/* Live Activity Pulse Indicator */}
                        {isActive ? (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 shrink-0"
                            title="Learner is currently active on WazaSchool"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Active
                          </span>
                        ) : (
                          <span
                            className="text-[10px] font-medium text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded shrink-0"
                            title={learner.lastActiveText}
                          >
                            Offline
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] font-medium text-slate-600 flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{learner.schoolName}</span>
                      </div>

                      {/* Payment Status Pill & Subscription Type */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {isPaid ? (
                          learner.daysRemaining !== undefined && learner.daysRemaining <= 2 && learner.daysRemaining > 0 ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md border bg-amber-50 text-amber-900 border-amber-200">
                              ⚠️ Expiring Soon ({learner.daysRemaining} Days)
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md border bg-emerald-50 text-emerald-800 border-emerald-200">
                              Paid
                            </span>
                          )
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md border bg-rose-50 text-rose-800 border-rose-200">
                            Overdue / Unpaid
                          </span>
                        )}

                        <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                          {learner.feePlan}
                        </span>

                        <span className="text-[10px] text-slate-400">
                          Grade {learner.grade} ({learner.stream})
                        </span>
                      </div>

                    </div>

                    <div className="text-right space-y-1 shrink-0">
                      <div className="text-base font-extrabold text-[#0B192C] font-mono">
                        {learner.mastery}%
                      </div>
                      <div className="text-[10px] font-semibold text-orange-600 flex items-center justify-end gap-1">
                        <Flame className="w-3 h-3 fill-orange-500 text-orange-500" />
                        <span>{learner.streak}d streak</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Selected Learner Portfolio & Actions (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {currentLearner ? (
            <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100/90 shadow-sm space-y-6">
              {/* Student Header Summary */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#0F3577] text-white flex items-center justify-center font-bold text-lg shadow-sm">
                    {currentLearner.name.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-[#0B192C]">{currentLearner.name}</h3>
                      {currentLearner.activityStatus === 'active_now' && (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Online Now
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                      <span className="font-semibold text-slate-700">{currentLearner.schoolName}</span>
                      <span>·</span>
                      <span>Grade {currentLearner.grade} ({currentLearner.stream})</span>
                    </div>
                  </div>
                </div>

                {/* Print Report CTA */}
                <PrintReport
                  onClick={() => handleOpenPrintReport(currentLearner)}
                  variant="primary"
                  label="Print Official Report Card"
                  size="sm"
                />
              </div>


              {/* Student Details Grid (with Phone, Auto Adm No, Activity & Payment) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-50/80 rounded-2xl border border-slate-100">
                  <div className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-between">
                    <span>Admission No</span>
                    <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                      Auto
                    </span>
                  </div>
                  <div className="font-mono font-bold text-slate-800 mt-0.5">{currentLearner.admissionNo}</div>
                </div>

                <div className="p-3 bg-slate-50/80 rounded-2xl border border-slate-100">
                  <div className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1">
                    <Phone className="w-3 h-3 text-[#175CD3]" />
                    <span>Guardian Phone</span>
                  </div>
                  <div className="font-mono font-semibold text-slate-800 mt-0.5 truncate">
                    {currentLearner.guardianPhone || '+254 712 345 678'}
                  </div>
                </div>

                <div className="p-3 bg-slate-50/80 rounded-2xl border border-slate-100">
                  <div className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>Live Activity</span>
                  </div>
                  <div className="font-semibold text-slate-800 mt-0.5 truncate text-[11px]">
                    {currentLearner.lastActiveText}
                  </div>
                </div>

                <div className="p-3 bg-slate-50/80 rounded-2xl border border-slate-100 space-y-0.5">
                  <div className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1">
                    <CreditCard className="w-3 h-3 text-slate-400" />
                    <span>Tuition Status &amp; Plan</span>
                  </div>
                  <div className="font-semibold text-slate-800 truncate text-[11px]">
                    {currentLearner.feePlan}
                  </div>
                  <div className="mt-1">
                    {currentLearner.paymentStatus === 'paid' ? (
                      currentLearner.daysRemaining !== undefined && currentLearner.daysRemaining <= 2 && currentLearner.daysRemaining > 0 ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md inline-block bg-amber-100 text-amber-900 border border-amber-200">
                          ⚠️ Expiring Soon ({currentLearner.daysRemaining} Days Left)
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md inline-block bg-emerald-100 text-emerald-800">
                          Paid
                        </span>
                      )
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md inline-block bg-rose-100 text-rose-800">
                        Overdue / Unpaid
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Learner Login Credentials & Password Management */}
              <div className="p-3 bg-blue-50/60 rounded-2xl border border-blue-100 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-blue-600" />
                    <span>Student Login Credentials</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Identifier: <span className="font-mono font-semibold text-slate-700">{currentLearner.guardianPhone || currentLearner.admissionNo}</span> · Name: <span className="font-semibold text-slate-700">{currentLearner.name.split(' ')[0]}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const accounts = getUserAccounts();
                    const target = accounts.find((a) => a.id === currentLearner.id || a.admissionNo === currentLearner.admissionNo);
                    if (target) {
                      resetUserPassword(target.id, '1234');
                    } else {
                      const nameParts = currentLearner.name.trim().split(' ');
                      const newAcc: UserAccount = {
                        id: currentLearner.id,
                        role: 'learner',
                        name: currentLearner.name,
                        firstName: nameParts[0] || 'Learner',
                        lastName: nameParts.slice(1).join(' ') || '',
                        guardianPhone: currentLearner.guardianPhone,
                        guardianName: currentLearner.guardianName,
                        password: '1234',
                        mustChangePassword: false,
                        schoolName: currentLearner.schoolName,
                        grade: currentLearner.grade,
                        admissionNo: currentLearner.admissionNo,
                        createdAt: new Date().toISOString().split('T')[0],
                      };
                      registerUserAccount(newAcc);
                    }
                    setResetPassSuccess(`Password reset to default "1234" for ${currentLearner.name}!`);
                    setTimeout(() => setResetPassSuccess(null), 3500);
                  }}
                  className="px-3 py-1.5 bg-white hover:bg-slate-50 text-blue-700 font-bold rounded-xl border border-blue-200 transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer shadow-2xs text-xs"
                >
                  <Key className="w-3 h-3 text-blue-600" />
                  <span>Reset Password (1234)</span>
                </button>
              </div>

              {resetPassSuccess && (
                <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{resetPassSuccess}</span>
                </div>
              )}

              {/* Payment Follow-up Banner if Unpaid or Expiring Soon */}
              {(currentLearner.paymentStatus !== 'paid' || (currentLearner.daysRemaining !== undefined && currentLearner.daysRemaining <= 2)) && (
                <div className="p-3.5 bg-rose-50 rounded-2xl border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-900">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>
                      Subscription for <strong>{currentLearner.feePlan}</strong> is {currentLearner.paymentStatus !== 'paid' ? 'unpaid / overdue' : `expiring in ${currentLearner.daysRemaining} days`}.
                    </span>
                  </div>
                  <button
                    onClick={() => handleSendPaymentReminder(currentLearner.id)}
                    className="px-3.5 py-1.5 bg-rose-700 hover:bg-rose-800 text-white font-bold rounded-xl transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer text-xs"
                  >

                    <BellRing className="w-3.5 h-3.5" />
                    <span>
                      {reminderSentLearnerId === currentLearner.id
                        ? 'SMS Reminder Sent!'
                        : 'Send SMS Reminder'}
                    </span>
                  </button>
                </div>
              )}

              {/* Handwritten Work & AI Marked Submissions */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#175CD3]" />
                    <h4 className="text-sm font-bold text-[#0B192C]">
                      Handwritten Submissions & Feedback
                    </h4>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium">
                    {learnerSubmissions.length} Submissions
                  </span>
                </div>

                {learnerSubmissions.length === 0 ? (
                  <div className="p-6 bg-slate-50/60 rounded-2xl text-center text-xs text-slate-500 border border-dashed border-slate-200">
                    No recent submissions for {currentLearner.name}.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {learnerSubmissions.map((sub) => (
                      <div
                        key={sub.id}
                        className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-slate-800">{sub.questionStem}</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              Submitted on {sub.createdAt.split('T')[0]} · Exercise #{sub.id.slice(-4)}
                            </div>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              sub.status === 'teacher_reviewed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {sub.status === 'teacher_reviewed' ? 'Reviewed' : 'Awaiting Teacher Sign-Off'}
                          </span>
                        </div>

                        {/* AI Pre-Mark Summary */}
                        <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs space-y-1.5">
                          <div className="flex justify-between font-bold text-slate-700">
                            <span>AI Step Evaluation</span>
                            <span className="text-emerald-700 font-mono font-bold">
                              {sub.isCorrect ? 'Correct (100%)' : 'Needs Method Review'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 leading-relaxed">
                            {sub.aiFeedback}
                          </p>
                        </div>

                        {/* Teacher Endorsement / Comment Box */}
                        {sub.status === 'teacher_reviewed' ? (
                          <div className="p-2.5 bg-blue-50/80 rounded-xl border border-blue-100 text-xs text-slate-700 flex items-start gap-2">
                            <MessageSquare className="w-3.5 h-3.5 text-[#175CD3] shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold text-blue-900">Your Feedback: </span>
                              <span>{sub.teacherComment || 'Endorsed. Step reasoning looks solid.'}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 pt-1">
                            <input
                              type="text"
                              value={teacherCommentInput}
                              onChange={(e) => setTeacherCommentInput(e.target.value)}
                              placeholder="Add teacher note (e.g. 'Great work on step 2 balancing!')..."
                              className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#175CD3]"
                            />
                            <button
                              onClick={() => handleSaveComment(sub.id)}
                              className="px-3.5 py-2 bg-[#175CD3] hover:bg-[#1553C0] text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Sign Off</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="waza-card p-10 text-center text-xs text-slate-400 bg-white rounded-3xl">
              Select a learner to view their complete academic portfolio.
            </div>
          )}
        </div>
      </div>

      {/* Enroll Student Modal */}
      <EnrollStudentModal
        isOpen={isEnrollModalOpen}
        onClose={() => setIsEnrollModalOpen(false)}
        onEnroll={(newLearner) => {
          if (onEnrollStudent) {
            onEnrollStudent(newLearner);
          }
        }}
        existingSchools={distinctSchools}
      />

      {/* Printable Assessment Report Modal */}
      {reportModalData && (
        <AssessmentReportModal
          isOpen={isReportModalOpen}
          onClose={() => setIsReportModalOpen(false)}
          data={reportModalData}
        />
      )}
    </div>
  );
};
