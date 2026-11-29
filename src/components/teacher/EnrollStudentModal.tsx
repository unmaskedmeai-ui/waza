import React, { useState, useEffect } from 'react';
import {
  X,
  UserPlus,
  Building,
  GraduationCap,
  Phone,
  BookOpen,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Lock,
} from 'lucide-react';
import { Grade, SubjectId, EnrolledLearner } from '../../types/waza';
import { getUserAccounts, saveUserAccounts, UserAccount } from '../../services/authService';

interface EnrollStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEnroll: (newLearner: EnrolledLearner) => void;
  existingSchools?: string[];
}

export const EnrollStudentModal: React.FC<EnrollStudentModalProps> = ({
  isOpen,
  onClose,
  onEnroll,
  existingSchools = [
    'Nairobi Elite Junior Academy',
    'Moi Forces Junior Academy',
    'Hillcrest Junior Secondary',
    'St. Mary’s Junior High',
    'Kilimani Junior Academy',
  ],
}) => {
  const generateAdmissionNo = () => `WZA-2026-${Math.floor(1000 + Math.random() * 9000)}`;

  const [fullName, setFullName] = useState('');
  const [admissionNo, setAdmissionNo] = useState(generateAdmissionNo());
  const [grade, setGrade] = useState<Grade>(7);
  const [stream, setStream] = useState('Alpha');
  const [selectedSchool, setSelectedSchool] = useState(existingSchools[0]);
  const [customSchool, setCustomSchool] = useState('');
  const [isCustomSchool, setIsCustomSchool] = useState(false);
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [assignedSubjects, setAssignedSubjects] = useState<SubjectId[]>([
    'mathematics',
    'pre_technical',
    'integrated_science',
  ]);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAdmissionNo(generateAdmissionNo());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubjectToggle = (sub: SubjectId) => {
    if (assignedSubjects.includes(sub)) {
      if (assignedSubjects.length > 1) {
        setAssignedSubjects(assignedSubjects.filter((s) => s !== sub));
      }
    } else {
      setAssignedSubjects([...assignedSubjects, sub]);
    }
  };

  const handleRegenerateAdmission = () => {
    setAdmissionNo(generateAdmissionNo());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;

    const schoolName = isCustomSchool && customSchool.trim() ? customSchool.trim() : selectedSchool;

    const newLearner: EnrolledLearner = {
      id: `learner-${Date.now()}`,
      name: fullName.trim(),
      admissionNo: admissionNo.trim(),
      grade,
      stream: stream.trim(),
      schoolName,
      guardianName: guardianName.trim() || undefined,
      guardianPhone: guardianPhone.trim() || '+254 712 345 678',
      streak: 1,
      mastery: 75,
      status: 'nominal',
      joinedDate: new Date().toISOString().split('T')[0],
      assignedSubjects,
      activityStatus: 'active_now',
      lastActiveText: 'Enrolled today · Ready for lessons',
      paymentStatus: 'paid',
      feePlan: 'Term 1 2026 Tuition (KES 1,500)',
      paidDate: new Date().toISOString().split('T')[0],
      amountPaid: 1500,
      termAssessmentScore: 75,
    };


    const nameParts = fullName.trim().split(' ');
    const firstName = nameParts[0] || 'Student';
    const lastName = nameParts.slice(1).join(' ') || '';

    // Register UserAccount for login credentials
    const newAccount: UserAccount = {
      id: newLearner.id,
      role: 'learner',
      name: newLearner.name,
      firstName,
      lastName,
      email: `${firstName.toLowerCase()}@wazaschool.ac.ke`,
      guardianPhone: newLearner.guardianPhone,
      guardianName: newLearner.guardianName,
      password: '1234',
      mustChangePassword: true,
      schoolName: newLearner.schoolName,
      grade: newLearner.grade,
      admissionNo: newLearner.admissionNo,
      isTrialAccount: false,
      assignedTeacherName: 'Mr. Emmanuel Voyo',
      assignedSubjects,
      createdAt: newLearner.joinedDate,
    };

    const currentAccounts = getUserAccounts();
    saveUserAccounts([newAccount, ...currentAccounts]);

    onEnroll(newLearner);
    setIsSuccess(true);
    setTimeout(() => {
      setIsSuccess(false);
      onClose();
      // Reset
      setFullName('');
      setAdmissionNo(generateAdmissionNo());
      setGuardianName('');
      setGuardianPhone('');
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-blue-100 overflow-hidden">
        {/* Modal Header */}
        <div className="p-6 bg-gradient-to-r from-blue-900 to-indigo-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center border border-white/20">
              <UserPlus className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Enroll New Student</h3>
              <p className="text-xs text-blue-200">
                Register a learner from any school into your coaching roster
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSuccess ? (
          <div className="p-10 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-xl font-bold text-[#0B192C]">Student Enrolled Successfully!</h4>
            <p className="text-xs text-slate-500">
              {fullName} (Adm: {admissionNo}) has been added to {isCustomSchool ? customSchool : selectedSchool} ({stream})
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            {/* Student Basic Information */}
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                1. Student Details
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Student Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Cynthia Moraa"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#175CD3] bg-white font-medium"
                  />
                </div>

                {/* Strictly Auto-Generated Admission Number */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                    <span>Admission Number</span>
                    <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-emerald-600" />
                      Auto-Generated
                    </span>
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono font-bold text-slate-800 flex items-center justify-between">
                      <span>{admissionNo}</span>
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                    <button
                      type="button"
                      onClick={handleRegenerateAdmission}
                      className="p-2.5 text-slate-500 hover:text-[#175CD3] hover:bg-blue-50 rounded-xl border border-slate-200 transition-colors cursor-pointer"
                      title="Regenerate unique ID"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* School Selection (Can be any school) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                  <span>Student's School *</span>
                  <button
                    type="button"
                    onClick={() => setIsCustomSchool(!isCustomSchool)}
                    className="text-[11px] text-[#175CD3] hover:underline font-normal cursor-pointer"
                  >
                    {isCustomSchool ? '← Select Existing School' : '+ Add Other School'}
                  </button>
                </label>

                {isCustomSchool ? (
                  <input
                    type="text"
                    required
                    value={customSchool}
                    onChange={(e) => setCustomSchool(e.target.value)}
                    placeholder="Enter school name (e.g. Alliance Junior Academy)"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#175CD3] bg-white"
                  />
                ) : (
                  <select
                    value={selectedSchool}
                    onChange={(e) => setSelectedSchool(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#175CD3] bg-white"
                  >
                    {existingSchools.map((sch) => (
                      <option key={sch} value={sch}>
                        {sch}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Grade & Stream */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Grade Level</label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(Number(e.target.value) as Grade)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#175CD3] bg-white"
                  >
                    <option value={7}>Grade 7 (JSS Year 1)</option>
                    <option value={8}>Grade 8 (JSS Year 2)</option>
                    <option value={9}>Grade 9 (JSS Year 3)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Class Stream</label>
                  <input
                    type="text"
                    value={stream}
                    onChange={(e) => setStream(e.target.value)}
                    placeholder="e.g. Alpha, Beta, Blue"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#175CD3] bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Assigned Learning Areas */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                2. Assigned Learning Areas
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'mathematics', label: 'Mathematics' },
                  { id: 'pre_technical', label: 'Pre-Technical' },
                  { id: 'integrated_science', label: 'Science' },
                ].map((item) => {
                  const isChecked = assignedSubjects.includes(item.id as SubjectId);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSubjectToggle(item.id as SubjectId)}
                      className={`p-2.5 rounded-xl text-xs font-semibold border transition-all text-center cursor-pointer ${
                        isChecked
                          ? 'bg-blue-50 border-[#175CD3] text-[#175CD3]'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Parent / Guardian Contact: PHONE NUMBER */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                3. Guardian Contact
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Guardian Name
                  </label>
                  <input
                    type="text"
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    placeholder="e.g. Mary Moraa"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#175CD3] bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#175CD3]" />
                    <span>Guardian Phone Number *</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={guardianPhone}
                    onChange={(e) => setGuardianPhone(e.target.value)}
                    placeholder="e.g. +254 712 345 678"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#175CD3] bg-white font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#175CD3] hover:bg-[#1553C0] text-white text-xs font-bold rounded-xl shadow-md shadow-blue-500/20 transition-all flex items-center gap-2 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Confirm Student Enrollment</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
