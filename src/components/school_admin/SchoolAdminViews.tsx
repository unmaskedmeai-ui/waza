import { MASTERY_THRESHOLDS } from '../../config/mastery';
import React, { useState } from 'react';
import {
  Building,
  GraduationCap,
  Users,
  CheckSquare,
  BarChart3,
  CreditCard,
  Plus,
  Mail,
  CheckCircle2,
  AlertCircle,
  Calendar,
  DollarSign,
  Download,
  Edit,
  X,
  Save,
} from 'lucide-react';
import { School, SchoolClass, PlatformPlan, EnrolledLearner } from '../../types/waza';
import { getUserAccounts } from '../../services/authService';

interface SchoolAdminViewsProps {
  activeTab: string;
  school: School;
  classes: SchoolClass[];
  plans: PlatformPlan[];
  learners?: EnrolledLearner[];
  onAddTeacher: (email: string, name: string) => void;
  onUpdateLearnerDays?: (learnerId: string, days: number) => Promise<boolean | void> | boolean | void;
}

export const SchoolAdminViews: React.FC<SchoolAdminViewsProps> = ({
  activeTab,
  school,
  classes,
  plans,
  learners = [],
  onAddTeacher,
  onUpdateLearnerDays,
}) => {
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteSuccess, setInviteSuccess] = useState(false);

  // Edit Student Modal State
  const [editingLearner, setEditingLearner] = useState<EnrolledLearner | null>(null);
  const [editDays, setEditDays] = useState<number>(30);
  const [editFeePlan, setEditFeePlan] = useState<string>('Monthly Mathematics Master');
  const [editStream, setEditStream] = useState<string>('Alpha');
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);


  // Dynamic Staff List: Loaded from user accounts & persistent storage (no hardcoded dummy faculty)
  const getDynamicStaff = () => {
    try {
      const rawStaff = localStorage.getItem('waza_platform_staff_v2');
      const staffArr: any[] = rawStaff ? JSON.parse(rawStaff) : [];
      const accounts = getUserAccounts();
      const teacherAccounts = accounts.filter(
        (a) => a.role === 'teacher' || (a.role as string) === 'teacher_lead'
      );

      const list: Array<{ id: string; name: string; role: string; status: string; classes: string }> = [];

      for (const acc of teacherAccounts) {
        list.push({
          id: acc.id,
          name: acc.name,
          role: 'Class Teacher',
          status: 'active',
          classes: 'Grade 7 Alpha',
        });
      }

      for (const stf of staffArr) {
        if (!list.some((l) => l.id === stf.id || l.name === stf.name)) {
          list.push({
            id: stf.id,
            name: stf.name,
            role: stf.role === 'teacher_lead' ? 'Teacher Lead' : 'Educator',
            status: stf.status || 'active',
            classes: 'Assigned Classes',
          });
        }
      }

      return list;
    } catch {
      return [];
    }
  };

  const staff = getDynamicStaff();

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    onAddTeacher(inviteEmail, inviteName || 'Invited Teacher');
    setInviteSuccess(true);
    setTimeout(() => {
      setInviteSuccess(false);
      setInviteEmail('');
      setInviteName('');
    }, 1800);
  };

  switch (activeTab) {
    case 'overview':
      return (
        <div className="space-y-6">
          <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
                <Building className="w-3.5 h-3.5 text-cyan-300" />
                School Dashboard
              </span>
              <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                {school.name}
              </h2>
              <span className="text-xs text-blue-200 hidden md:inline">
                · Code: {school.code} · {school.county} · {school.planName}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              <span className="px-2.5 py-1 bg-white/15 text-emerald-300 border border-white/20 rounded-xl text-xs font-bold font-mono">
                ● Active Plan
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="waza-card p-4">
              <div className="text-xs text-slate-500 font-medium">Total Enrolled Learners</div>
              <div className="text-2xl font-extrabold text-slate-900 font-mono mt-1">{learners ? learners.length : school.learnerCount}</div>
              <div className="text-[11px] text-emerald-700 font-semibold mt-1">
                {learners.filter((l) => l.paymentStatus === 'paid').length} Paid · {learners.filter((l) => l.paymentStatus === 'unpaid').length} Overdue
              </div>
            </div>
            <div className="waza-card p-4">
              <div className="text-xs text-slate-500 font-medium">Teaching Faculty</div>
              <div className="text-2xl font-extrabold text-blue-700 font-mono mt-1">{school.teacherCount}</div>
              <div className="text-[11px] text-slate-500 mt-1">3 Subject Leads</div>
            </div>
            <div className="waza-card p-4">
              <div className="text-xs text-slate-500 font-medium">Average Mastery</div>
              <div className="text-2xl font-extrabold text-emerald-700 font-mono mt-1">{school.averageMastery}%</div>
              <div className="text-[11px] text-slate-500 mt-1">Target threshold: {MASTERY_THRESHOLDS.exceeding}%</div>
            </div>
            <div className="waza-card p-4">
              <div className="text-xs text-slate-500 font-medium">Active Streams</div>
              <div className="text-2xl font-extrabold text-purple-700 font-mono mt-1">{classes.length}</div>
              <div className="text-[11px] text-slate-500 mt-1">4 Classrooms</div>
            </div>
          </div>
        </div>
      );

    case 'learners':
      const displayLearners = learners.length > 0 ? learners : [
        { id: 'learner-1', name: 'Amani Mwangi', grade: 7, stream: 'Alpha', admissionNo: 'WZA-2026-0742', daysRemaining: 30, feePlan: 'Monthly Mathematics Master', paymentStatus: 'paid' },
        { id: 'learner-2', name: 'Baraka Kiprop', grade: 7, stream: 'Alpha', admissionNo: 'WZA-2026-0789', daysRemaining: 0, feePlan: 'Weekly Mathematics Pass', paymentStatus: 'unpaid' },
        { id: 'learner-3', name: 'Zawadi Otieno', grade: 7, stream: 'Beta', admissionNo: 'WZA-2026-0811', daysRemaining: 24, feePlan: 'Monthly Full CBE Package', paymentStatus: 'paid' },
        { id: 'learner-4', name: 'Kiprono Cheruiyot', grade: 7, stream: 'Beta', admissionNo: 'WZA-2026-0824', daysRemaining: 0, feePlan: 'Weekly Mathematics Pass', paymentStatus: 'unpaid' },
        { id: 'learner-5', name: 'Wanjiku Kamau', grade: 7, stream: 'Alpha', admissionNo: 'WZA-2026-0835', daysRemaining: 1, feePlan: 'Monthly Mathematics Master', paymentStatus: 'paid' },
      ];

      return (
        <div className="space-y-6">
          {saveSuccessMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-2xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{saveSuccessMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-between pb-2 border-b border-blue-100">
            <div>
              <h2 className="text-xl font-bold text-slate-900">School Learner Enrollment &amp; Subscription Days</h2>
              <p className="text-xs text-slate-500">Manage student enrollment, stream placements, and set subscription active days.</p>
            </div>
            <span className="text-xs font-bold text-blue-700 font-mono">{displayLearners.length} Total Students</span>
          </div>

          <div className="waza-card divide-y divide-slate-100 overflow-hidden bg-white rounded-3xl border border-blue-100/90 shadow-xs">
            {displayLearners.map((s) => {
              const isPaid = s.paymentStatus === 'paid' && (s.daysRemaining ?? 0) > 0;

              return (
                <div key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs hover:bg-slate-50">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{s.name}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {s.admissionNo}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2">
                      <span>Grade {s.grade} ({s.stream})</span>
                      <span>·</span>
                      <span className="font-semibold text-blue-800">{s.feePlan}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-full font-bold text-[10px] border ${
                        isPaid
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-rose-50 text-rose-800 border-rose-200'
                      }`}
                    >
                      {isPaid ? `Paid (${s.daysRemaining} Days Active)` : 'Overdue / 0 Days'}
                    </span>

                    <button
                      onClick={() => {
                        setEditingLearner(s as EnrolledLearner);
                        setEditDays(s.daysRemaining ?? 30);
                        setEditFeePlan(s.feePlan || 'Monthly Mathematics Master');
                        setEditStream(s.stream || 'Alpha');
                      }}
                      className="px-3.5 py-1.5 bg-[#175CD3] hover:bg-[#1553C0] text-white font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer text-xs shadow-xs"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit Student</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* EDIT STUDENT MODAL */}
          {editingLearner && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="waza-card p-6 bg-white rounded-3xl border border-slate-200 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#175CD3] border border-blue-200 flex items-center justify-center font-bold">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Edit Student Record</h3>
                      <p className="text-xs text-slate-500">Configure subscription active days and placement</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setEditingLearner(null)}
                    className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Student Name</label>
                    <input
                      type="text"
                      disabled
                      value={editingLearner.name}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Admission Number</label>
                    <input
                      type="text"
                      disabled
                      value={editingLearner.admissionNo}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-slate-600"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Class Stream</label>
                    <select
                      value={editStream}
                      onChange={(e) => setEditStream(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold text-slate-800"
                    >
                      <option value="Alpha">Grade 7 Alpha</option>
                      <option value="Beta">Grade 7 Beta</option>
                      <option value="North">Grade 8 North</option>
                      <option value="Pioneer">Grade 9 Pioneer</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Subscription Fee Plan</label>
                    <select
                      value={editFeePlan}
                      onChange={(e) => setEditFeePlan(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold text-slate-800"
                    >
                      <option value="Monthly Mathematics Master">Monthly Mathematics Master</option>
                      <option value="Weekly Mathematics Pass">Weekly Mathematics Pass</option>
                      <option value="Monthly Full CBE Package">Monthly Full CBE Package</option>
                    </select>
                  </div>

                  {/* Active Subscription Days Input Field */}
                  <div className="p-4 bg-blue-50/70 rounded-2xl border border-blue-200 space-y-2">
                    <label className="block font-bold text-blue-900">
                      Active Subscription Days Remaining
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={editDays}
                      onChange={(e) => setEditDays(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-blue-300 bg-white font-mono font-black text-lg text-blue-900 shadow-xs focus:ring-2 focus:ring-blue-500/20"
                    />
                    <span className="text-[11px] text-blue-700 block leading-tight">
                      Setting days to 0 immediately marks subscription as overdue and locks learner access to Tuition &amp; Billing only.
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => setEditingLearner(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={async () => {
                      if (!editingLearner) return;
                      if (!onUpdateLearnerDays) {
                        setSaveSuccessMsg('Access update is not configured. No changes were saved.');
                        return;
                      }
                      const saved = await onUpdateLearnerDays(editingLearner.id, editDays);
                      if (saved === false) {
                        setSaveSuccessMsg('Access extension failed to save. Please retry.');
                        return;
                      }
                      setSaveSuccessMsg(`Saved access for ${editingLearner.name}: ${editDays} day(s) remaining.`);
                      setEditingLearner(null);
                      setTimeout(() => setSaveSuccessMsg(null), 3000);
                    }}
                    className="px-5 py-2 bg-[#175CD3] hover:bg-[#1553C0] text-white font-bold text-xs rounded-xl shadow-md cursor-pointer flex items-center gap-1.5"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Student Changes</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      );


    case 'teachers_staff':
      return (
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-2 border-b border-blue-100">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Teachers & Faculty Directory</h2>
              <p className="text-xs text-slate-500">Invite, assign, and manage teacher permissions.</p>
            </div>
          </div>

          {/* Invite Form */}
          <div className="waza-card p-5 space-y-3 bg-gradient-to-r from-blue-50/50 to-white">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Invite New Teacher</h3>
            <form onSubmit={handleInviteSubmit} className="flex flex-col sm:flex-row items-center gap-2">
              <input
                type="text"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="Teacher Name (e.g. Mr. John Ochieng)"
                className="w-full sm:w-1/3 text-xs p-2.5 rounded-lg border border-slate-200 bg-white"
              />
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="teacher@school.ac.ke"
                className="w-full sm:w-1/2 text-xs p-2.5 rounded-lg border border-slate-200 bg-white"
              />
              <button
                type="submit"
                className="w-full sm:w-auto px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs shrink-0 flex items-center justify-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Send Invitation</span>
              </button>
            </form>
            {inviteSuccess && (
              <div className="text-xs text-emerald-700 font-semibold flex items-center gap-1.5 p-2 bg-emerald-50 rounded-xl border border-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Teacher invited successfully! Initial login default password is <strong className="font-mono bg-white px-1.5 py-0.5 rounded border border-emerald-300">1234</strong></span>
              </div>
            )}
          </div>

          {staff.length === 0 ? (
            <div className="waza-card p-6 text-center text-xs text-slate-500 border border-dashed border-slate-200">
              No faculty members invited yet. Use the invitation form above to authorize and add teachers.
            </div>
          ) : (
            <div className="waza-card divide-y divide-slate-100 overflow-hidden">
              {staff.map((st) => (
                <div key={st.id} className="p-4 flex items-center justify-between text-xs hover:bg-slate-50">
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{st.name}</div>
                    <div className="text-slate-500">{st.role} · {st.classes}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        st.status === 'active' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {st.status}
                    </span>
                    <button className="px-3 py-1 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 font-medium">
                      Manage
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );

    case 'classes':
      return (
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-2 border-b border-blue-100">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Class Streams & Sections</h2>
              <p className="text-xs text-slate-500">Configure Grade 7, 8, and 9 cohorts and stream supervisors.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {classes.map((cls) => (
              <div key={cls.id} className="waza-card p-5 space-y-3 flex flex-col justify-between">
                <div>
                  <div className="text-[11px] font-mono font-bold text-blue-700 uppercase">
                    Grade {cls.grade}
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{cls.name}</h3>
                  <div className="text-xs text-slate-500 mt-1">Lead: {cls.teacherName}</div>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-slate-700">{cls.learnerCount} Learners</span>
                  <button className="text-blue-600 font-bold hover:underline">View Roster</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'assessments':
      return (
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-2 border-b border-blue-100">
            <div>
              <h2 className="text-xl font-bold text-slate-900">School Assessment Oversight</h2>
              <p className="text-xs text-slate-500">Aggregated examination schedules, pass rates, and performance.</p>
            </div>
          </div>

          <div className="waza-card p-5 space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Scheduled School Exams</h3>
            <div className="divide-y divide-slate-100">
              <div className="py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-slate-900">Grade 7 Term 1 Mathematics Assessment</div>
                  <div className="text-slate-500">Scheduled: April 10, 2026 · All Streams</div>
                </div>
                <span className="px-2 py-0.5 bg-blue-50 text-blue-800 font-semibold rounded">Scheduled</span>
              </div>
              <div className="py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-slate-900">Pre-Technical Studies Workshop Evaluation</div>
                  <div className="text-slate-500">Completed: March 28, 2026 · Average: 79.2%</div>
                </div>
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 font-semibold rounded">Completed</span>
              </div>
            </div>
          </div>
        </div>
      );

    case 'analytics':
      return (
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-2 border-b border-blue-100">
            <div>
              <h2 className="text-xl font-bold text-slate-900">School-Wide Learning Analytics</h2>
              <p className="text-xs text-slate-500">Curriculum progression, pass rates, and teacher activity metrics.</p>
            </div>
          </div>

          <div className="waza-card p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Stream Mastery Comparison</h3>
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between font-bold text-slate-800 mb-1">
                  <span>Grade 7 Alpha (Math)</span>
                  <span className="font-mono text-emerald-700">81.4%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-emerald-600 h-full rounded-full" style={{ width: '81.4%' }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between font-bold text-slate-800 mb-1">
                  <span>Grade 7 Beta (Math)</span>
                  <span className="font-mono text-blue-700">74.2%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-full rounded-full" style={{ width: '74.2%' }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between font-bold text-slate-800 mb-1">
                  <span>Grade 8 North (Pre-Tech)</span>
                  <span className="font-mono text-indigo-700">77.8%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-indigo-600 h-full rounded-full" style={{ width: '77.8%' }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      );

    case 'billing':
      return (
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-2 border-b border-blue-100">
            <div>
              <h2 className="text-xl font-bold text-slate-900">School Subscription & Billing</h2>
              <p className="text-xs text-slate-500">
                Manage your institutional subscription (Weekly or Monthly plans only).
              </p>
            </div>
          </div>

          <div className="waza-card p-6 bg-gradient-to-br from-white to-blue-50/40 border-blue-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase text-blue-700 font-mono">Current Plan</span>
                <h3 className="text-lg font-bold text-slate-900">{school.planName}</h3>
                <p className="text-xs text-slate-500">Billed monthly · KSh 2,980 per learner / month</p>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full">
                  Status: Active
                </span>
                <div className="text-[11px] text-slate-400 mt-1">Renews on: May 1, 2026</div>
              </div>
            </div>

            <div className="p-4 bg-white rounded-xl border border-blue-100 space-y-2 text-xs">
              <div className="font-bold text-slate-800">Included Institutional Entitlements:</div>
              <ul className="list-disc list-inside space-y-1 text-slate-600">
                <li>Full Grade 7-9 Mathematics interactive whiteboard & lessons</li>
                <li>Pre-Technical Studies and Integrated Science question banks & drills</li>
                <li>Unlimited Waza AI teacher assistance & paper homework scanning</li>
                <li>Junior Elite Annual Academic Festival (JEAF) registration tracking</li>
              </ul>
            </div>
          </div>

          {/* Billing Receipts */}
          <div className="waza-card p-5 space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Payment History & Receipts</h3>
            <div className="divide-y divide-slate-100 text-xs">
              {[
                { date: '2026-04-01', amount: 'KSh 125,160', desc: 'Monthly School Pass - 42 learners', ref: 'REC-2026-0419' },
                { date: '2026-03-01', amount: 'KSh 125,160', desc: 'Monthly School Pass - 42 learners', ref: 'REC-2026-0312' },
              ].map((inv, i) => (
                <div key={i} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-800">{inv.desc}</div>
                    <div className="text-[11px] text-slate-500 font-mono">Ref: {inv.ref} · {inv.date}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-slate-900">{inv.amount}</span>
                    <button className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded">
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    default:
      return null;
  }
};
