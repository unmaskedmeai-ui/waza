import React from 'react';
import {
  ArrowRight, Calculator, Wrench, FlaskConical, BookOpen, PencilLine,
  Video, ClipboardCheck, BarChart3, Trophy, Target,
  Flame, Star, Bot, House, Grid2X2, GraduationCap, BookMarked, Settings,
} from 'lucide-react';
import { Unit, LearnerMasteryRecord, JuniorEliteStats, Grade, SubjectId } from '../../types/waza';

interface LearnerOverviewProps {
  grade: Grade;
  currentSubject: SubjectId;
  units: Unit[];
  masteryList: LearnerMasteryRecord[];
  jeafStats: JuniorEliteStats;
  points: number;
  badgesCount?: number;
  learnerSubscription?: { daysRemaining: number; status: string; countdownLabel?: string };
  onNavigate: (tab: string) => void;
  onSelectConcept: (conceptId: string) => void;
  onSubjectChange?: (sub: SubjectId) => void;
  assignedSubjects?: SubjectId[];
  learnerName?: string;
  schoolName?: string;
  assignedClass?: string;
}

export const LearnerOverview: React.FC<LearnerOverviewProps> = ({
  grade, currentSubject, units, masteryList, jeafStats, learnerSubscription,
  onNavigate, onSelectConcept, onSubjectChange, assignedSubjects = [], learnerName = '',
}) => {
  const subjectCards: { id: SubjectId; label: string; icon: React.ElementType; iconStyle: string; progressStyle: string }[] = [
    { id: 'mathematics' as SubjectId, label: 'Mathematics', icon: Calculator, iconStyle: 'bg-[#102c50]', progressStyle: 'bg-[#c69a43]' },
    { id: 'pre_technical' as SubjectId, label: 'Pre-Technical Studies', icon: Settings, iconStyle: 'bg-[#08765e]', progressStyle: 'bg-[#08765e]' },
    { id: 'integrated_science' as SubjectId, label: 'Integrated Science', icon: FlaskConical, iconStyle: 'bg-[#5b26a8]', progressStyle: 'bg-[#6929b5]' },
  ].filter((subject) => assignedSubjects.includes(subject.id));

  const publishedUnits = units.filter((unit) =>
    unit.status === 'published' && unit.grade === grade &&
    assignedSubjects.includes(unit.subjectId) && unit.concepts.length > 0
  );
  const orderedLessons = publishedUnits.flatMap((unit) =>
    unit.concepts.map((concept) => ({ unit, concept }))
  ).sort((a, b) => units.indexOf(a.unit) - units.indexOf(b.unit) || a.concept.orderIndex - b.concept.orderIndex);
  const masteryByConcept = new Map(masteryList.map((record) => [record.conceptId, record]));
  const unlockedLessons = orderedLessons.filter(({ concept }) => masteryByConcept.get(concept.id)?.status !== 'locked');
  const inProgressLessons = unlockedLessons.filter(({ concept }) => masteryByConcept.get(concept.id)?.status === 'in_progress')
    .sort((a, b) => (Date.parse(masteryByConcept.get(b.concept.id)?.lastAttemptAt || '') || 0) - (Date.parse(masteryByConcept.get(a.concept.id)?.lastAttemptAt || '') || 0));
  const nextLesson = unlockedLessons.find(({ concept }) => {
    const status = masteryByConcept.get(concept.id)?.status;
    return !status || ['available', 'requires_revision', 'repeating'].includes(status);
  });
  const firstName = learnerName.trim().split(/\s+/)[0] || 'Learner';
  const masteredCount = masteryList.filter((record) => record.status === 'mastered').length;
  const averageMastery = masteryList.length ? Math.round(masteryList.reduce((sum, record) => sum + record.score, 0) / masteryList.length) : 0;
  const dailyMissionDone = masteryList.some((record) => record.lastAttemptAt && Date.now() - Date.parse(record.lastAttemptAt) < 86400000);

  const continueSubject = (subjectId: SubjectId) => {
    const lesson = orderedLessons.find(({ unit, concept }) =>
      unit.subjectId === subjectId && masteryByConcept.get(concept.id)?.status !== 'locked'
    );
    onSubjectChange?.(subjectId);
    if (lesson) onSelectConcept(lesson.concept.id);
    onNavigate('learn');
  };

  const quickLinks: { label: string; description: string; tab: string; icon: React.ElementType; iconStyle: string; cardStyle: string }[] = [
    { label: 'My Learning', description: 'Lessons & content', tab: 'learn', icon: BookOpen, iconStyle: 'bg-[#102b4d]', cardStyle: 'bg-[#f6f4ef]' },
    { label: 'Practice', description: 'Questions & exercises', tab: 'practice', icon: PencilLine, iconStyle: 'bg-[#102b4d]', cardStyle: 'bg-[#f6f4ef]' },
    { label: 'Live Classes (Meet)', description: 'Join your classes', tab: 'live_classes', icon: Video, iconStyle: 'bg-[#102b4d]', cardStyle: 'bg-[#edf2f7]' },
    { label: 'Assessments', description: 'Test your progress', tab: 'assessments', icon: ClipboardCheck, iconStyle: 'bg-[#9b7628]', cardStyle: 'bg-[#f8f1df]' },
    { label: 'My Progress', description: 'See your growth', tab: 'progress', icon: BarChart3, iconStyle: 'bg-[#102b4d]', cardStyle: 'bg-[#edf1f7]' },
    { label: 'JEAF 500', description: 'Academic Festival', tab: 'progress', icon: Trophy, iconStyle: 'bg-[#a27a25]', cardStyle: 'bg-[#f8f1df]' },
  ];

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-1.5 text-[#102747] sm:space-y-4 lg:space-y-5">
      {learnerSubscription && learnerSubscription.daysRemaining <= 2 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950 sm:flex-row sm:items-center">
          <div><strong className="block text-sm">Subscription expiring soon</strong><span className="text-sm">Time remaining: {learnerSubscription.countdownLabel || `${learnerSubscription.daysRemaining} days`}. Renew to keep learning.</span></div>
          <button onClick={() => onNavigate('billing')} className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-amber-700">Renew subscription <ArrowRight className="ml-1 inline h-4 w-4" /></button>
        </div>
      )}

      <section className="relative isolate min-h-[76px] overflow-hidden rounded-xl border border-[#d9b76b]/50 bg-gradient-to-r from-[#07182d] via-[#102c50] to-[#071321] px-2 py-1.5 text-white shadow-sm sm:min-h-[210px] sm:px-7 sm:py-6 lg:min-h-[230px] lg:px-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-24 hidden h-[330px] w-[330px] rounded-full border-[3px] border-[#d9b76b]/80 sm:-right-2 sm:h-[390px] sm:w-[390px]" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 hidden h-[360px] w-[360px] rounded-full border-[12px] border-[#b88936]/25 sm:h-[430px] sm:w-[430px]" />
        <div className="absolute inset-y-0 right-0 hidden w-[37%] items-end justify-center overflow-hidden bg-gradient-to-l from-[#e8e4dc] via-[#a9b4bd]/70 to-transparent sm:flex">
          <div className="relative mb-7 mr-8 h-24 w-52">
            <div className="absolute bottom-0 h-5 w-52 rounded-sm border border-slate-300 bg-[#e9e5dc] shadow-md" />
            <div className="absolute bottom-5 left-2 h-5 w-48 rounded-sm border border-slate-300 bg-[#f7f5ef] shadow-md" />
            <div className="absolute bottom-10 left-5 h-5 w-44 rounded-sm border border-slate-300 bg-[#c5d0d6] shadow-md" />
            <div className="absolute -top-4 right-8 h-14 w-1 bg-[#d4a83e]" />
            <div className="absolute -top-7 right-2 h-3 w-14 rotate-[-8deg] rounded-sm bg-[#0b192c] shadow" />
            <div className="absolute -top-1 right-0 h-10 w-4 rounded-b-full bg-[#d4a83e]" />
          </div>
        </div>
        <div className="relative z-10 flex h-full items-center gap-3 sm:max-w-[68%] sm:gap-5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#e7c979] bg-gradient-to-br from-slate-200 to-slate-400 text-sm font-black text-[#102747] shadow-lg sm:h-32 sm:w-32 sm:border-4 sm:text-5xl" aria-label="Learner profile">{firstName.slice(0, 1).toUpperCase()}</div>
          <div className="min-w-0">
            <h1 className="text-sm font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-4xl">Welcome, <span className="text-[#f2d28a]">{firstName}</span>!</h1>
            <p className="mt-0.5 text-[10px] text-slate-100 sm:mt-2 sm:text-lg">Grade {grade} <span className="mx-2 text-[#e5c36d]">|</span> {subjectCards.find((s) => s.id === currentSubject)?.label || 'Your learning'}</p>
            <div className="hidden mt-2 flex items-center gap-2 border-l-[3px] border-[#e7c979] pl-2 text-[10px] italic leading-snug text-slate-200 sm:mt-5 sm:gap-3 sm:pl-3 sm:text-sm">Small steps today,<br className="sm:hidden" /> big dreams tomorrow.</div>
          </div>
        </div>
        <GraduationCap aria-hidden="true" className="absolute bottom-4 right-[18%] hidden h-12 w-12 rotate-[-12deg] text-[#f2d28a] drop-shadow-lg sm:block" />
      </section>

      <section className="rounded-xl border border-slate-100 bg-white p-2 shadow-sm sm:rounded-2xl sm:p-4 lg:p-5">
        <div className="mb-1.5 flex items-center justify-between sm:mb-4">
          <h2 className="text-sm font-extrabold tracking-tight text-[#102747] sm:text-2xl">Your Learning Journey</h2>
          <button onClick={() => onNavigate('learn')} className="shrink-0 text-xs font-semibold text-[#102747] transition hover:text-[#b8862e] sm:text-sm">View All <ArrowRight className="ml-1 inline h-4 w-4" /></button>
        </div>
        <div className="space-y-1 sm:space-y-3">
          {subjectCards.map((subject) => {
            const Icon = subject.icon;
            const subjectUnits = publishedUnits.filter((unit) => unit.subjectId === subject.id);
            const subjectLessons = subjectUnits.flatMap((unit) => unit.concepts);
            const completed = subjectLessons.filter((concept) => masteryByConcept.get(concept.id)?.status === 'mastered').length;
            const active = inProgressLessons.find(({ unit }) => unit.subjectId === subject.id);
            const next = active || orderedLessons.find(({ unit, concept }) => unit.subjectId === subject.id && masteryByConcept.get(concept.id)?.status !== 'locked');
            const pct = subjectLessons.length ? Math.round(completed * 100 / subjectLessons.length) : 0;
            return (
              <article key={subject.id} className="flex items-center gap-1.5 rounded-lg border border-slate-100 bg-white px-1.5 py-1 shadow-[0_2px_10px_rgba(15,23,42,0.05)] transition hover:border-[#e7d3a4] sm:gap-5 sm:p-4">
                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${subject.iconStyle} text-white shadow-sm sm:h-[72px] sm:w-[72px]`}><Icon className="h-4 w-4 sm:h-10 sm:w-10" /></div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-xs font-extrabold text-[#102747] sm:text-lg">{subject.label}</h3>
                  <p className="hidden mt-0.5 truncate text-xs text-[#344c69] sm:block sm:text-sm">Current: {next?.concept.title || 'Ready to start learning'}</p>
                  <div className="mt-1 flex items-center gap-1 sm:mt-2 sm:gap-3">
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#e9edf2] sm:h-3"><div className={`h-full rounded-full ${subject.progressStyle} transition-all`} style={{ width: `${pct}%` }} /></div>
                    <span className="w-9 shrink-0 text-[10px] font-medium text-[#344c69]">{pct}%</span>
                  </div>
                </div>
                <button onClick={() => continueSubject(subject.id)} className="flex shrink-0 items-center gap-0.5 rounded-md bg-[#0b2442] px-1.5 py-1 text-[8px] font-bold text-white shadow-sm transition hover:bg-[#173b63] sm:gap-2 sm:rounded-xl sm:px-4 sm:py-3 sm:text-sm"><span className="sm:hidden">Continue</span><span className="hidden sm:inline">Continue Learning</span><ArrowRight className="h-3.5 w-3.5" /></button>
              </article>
            );
          })}
          {subjectCards.length === 0 && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Your assigned learning areas will appear here.</p>}
        </div>
      </section>

      <section className="rounded-xl border border-slate-100 bg-white p-2 shadow-sm sm:rounded-2xl sm:p-4 lg:p-5">
        <div className="mb-1 flex items-center gap-1.5 sm:mb-4"><Grid2X2 className="h-4 w-4 text-[#173655]" /><h2 className="text-sm font-extrabold tracking-tight text-[#102747] sm:text-xl">Quick Access</h2></div>
        <div className="grid grid-cols-3 gap-1 sm:grid-cols-4 sm:gap-3">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.label} onClick={() => onNavigate(item.tab)} className={`group relative flex min-h-[58px] flex-col items-start rounded-lg border border-white p-1.5 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#e1c786] hover:shadow-md sm:min-h-[154px] sm:p-4 ${item.cardStyle}`}>
                <span className={`mb-1 flex h-6 w-6 items-center justify-center rounded-full text-white shadow-sm sm:mb-3 sm:h-[68px] sm:w-[68px]`}><span className={`flex h-full w-full items-center justify-center rounded-full ${item.iconStyle}`}><Icon className="h-3.5 w-3.5 sm:h-8 sm:w-8" strokeWidth={2.4} /></span></span>
                <span className="pr-3 text-[10px] font-extrabold leading-tight text-[#102747] sm:text-sm">{item.label}</span>
                <span className="hidden mt-1 pr-4 text-[10px] leading-snug sm:block text-[#344c69] sm:text-xs">{item.description}</span>
                <ArrowRight className="absolute bottom-2 right-2 h-3 w-3 text-[#102747] transition group-hover:translate-x-0.5" />
              </button>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-1 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.5fr)] sm:gap-3">
        <button onClick={() => onNavigate('learn')} className="flex min-w-0 items-center gap-1 rounded-lg border border-[#ead8ad] bg-[#fdf8ed] px-1.5 py-1 text-left shadow-sm transition hover:border-[#d3ae5a] sm:p-5">
          <Target className="h-4 w-4 shrink-0 text-[#ad842f] sm:h-12 sm:w-12" />
          <span className="min-w-0 flex-1"><strong className="block text-[9px] font-extrabold leading-tight text-[#8d6b28] sm:text-base">Your Daily Mission</strong><span className="hidden mt-1 block text-xs leading-relaxed text-[#344c69] sm:block sm:text-sm">{dailyMissionDone ? 'Great work! You completed a learning activity today.' : 'Complete one learning activity today.'}</span></span><ArrowRight className="h-3 w-3 shrink-0 text-[#ad842f]" />
        </button>
        <div className="rounded-lg bg-gradient-to-br from-[#07182d] to-[#102c50] px-2 py-1 text-white shadow-sm sm:rounded-2xl sm:p-5">
          <div className="mb-0.5 flex items-center gap-1"><BarChart3 className="h-3.5 w-3.5 text-[#f2ce79]" /><h2 className="text-[9px] font-extrabold sm:text-base">Your Progress</h2></div>
          <div className="grid grid-cols-3 divide-x divide-white/25">
            <div className="px-2 first:pl-0"><BookMarked className="mb-0 h-3.5 w-3.5 text-[#f2ce79] sm:h-7 sm:w-7" /><strong className="block text-sm font-extrabold sm:text-xl">{masteredCount}</strong><p className="mt-0.5 text-[8px] leading-tight text-slate-200 sm:text-xs">Concepts mastered</p></div>
            <div className="px-3"><Flame className="mb-0 h-3.5 w-3.5 text-[#f2ce79] sm:h-7 sm:w-7" /><strong className="block text-sm font-extrabold sm:text-xl">{jeafStats.currentStreak || 0}</strong><p className="mt-0.5 text-[8px] leading-tight text-slate-200 sm:text-xs">Day streak</p></div>
            <div className="px-2 pl-3"><Star className="mb-0 h-3.5 w-3.5 fill-[#f2ce79] text-[#f2ce79] sm:h-7 sm:w-7" /><strong className="block text-lg font-extrabold sm:text-xl">{masteryList.length ? averageMastery : 0}%</strong><p className="mt-0.5 text-[10px] leading-tight text-slate-200 sm:text-xs">Last assessment score</p></div>
          </div>
        </div>
      </section>

      <footer className="hidden sm:flex flex-col items-center justify-center gap-2 border-t border-[#d9c28e]/70 px-2 py-4 text-center sm:flex-row sm:gap-6 sm:py-5">
        <span className="hidden h-px flex-1 bg-[#d9c28e] sm:block" />
        <span className="text-[11px] tracking-[0.22em] text-[#344c69] sm:text-xs">Think. Understand. Excel.</span>
        <span className="hidden h-px flex-1 bg-[#d9c28e] sm:block" />
        <span className="text-[10px] text-[#344c69]"><strong className="mr-2 text-sm font-black text-[#102747]">W</strong>Powered by Waza Innovation Network</span>
      </footer>
    </div>
  );
};
