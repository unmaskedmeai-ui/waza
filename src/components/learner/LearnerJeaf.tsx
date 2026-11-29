import React from 'react';
import { Award, FlaskConical, Lightbulb, Users, HeartHandshake, CheckCircle2, CalendarCheck, BookOpen, ArrowRight } from 'lucide-react';
import { Grade, JuniorEliteStats } from '../../types/waza';

interface LearnerJeafProps {
  learnerName: string;
  grade: Grade;
  jeafStats: JuniorEliteStats;
}

export const LearnerJeaf: React.FC<LearnerJeafProps> = ({ learnerName, grade, jeafStats }) => {
  const criteria = [
    { title: 'Be an active WazaSchool learner', detail: 'Keep your learner account active and continue learning.', icon: BookOpen },
    { title: 'Attend at least 6 Mathematics sessions every week', detail: 'Build a steady weekly learning habit, not a last-minute sprint.', icon: CalendarCheck },
    { title: 'Maintain the commitment for at least 4 months', detail: 'Consistent participation helps demonstrate dedication and readiness.', icon: CheckCircle2 },
  ];
  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 text-slate-800">
      <section className="relative overflow-hidden rounded-3xl border border-[#d9b76b]/50 bg-gradient-to-br from-[#071321] via-[#0b192c] to-[#18375a] p-6 text-white shadow-lg sm:p-9">
        <div aria-hidden="true" className="absolute -right-16 -top-20 h-64 w-64 rounded-full border-[10px] border-[#d9b76b]/20" />
        <div className="relative z-10 max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#f2d28a]/40 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-[#f2d28a]"><Award className="h-4 w-4" /> Junior Elite Academic Festival</div>
          <h1 className="text-3xl font-black leading-tight sm:text-5xl">JEAF – 500</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">Your learning today can open doors tomorrow. JEAF is Waza Innovation Network’s flagship annual festival, created to help young people discover talents, grow practical skills and imagine bigger futures.</p>
          <p className="mt-3 text-sm font-semibold text-[#f2d28a]">Nurturing Every Learner’s Potential.</p>
        </div>
      </section>
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[{icon:FlaskConical,title:'Explore STEM',text:'Discover Science, Technology, Engineering and Mathematics through fun, hands-on activities.'},{icon:Lightbulb,title:'Create and lead',text:'Try creative challenges, develop leadership and build confidence by learning through doing.'},{icon:Users,title:'Meet inspiring role models',text:'Hear from doctors, lawyers, engineers, pilots, artists, athletes and other professionals.'}].map(({icon:Icon,title,text}) => <article key={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800"><Icon className="h-5 w-5" /></div><h2 className="font-bold text-slate-900">{title}</h2><p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p></article>)}
      </section>
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_.8fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-xl font-extrabold text-slate-900">How to qualify for sponsored attendance</h2>
          <p className="mt-2 text-sm text-slate-600">WazaSchool will sponsor 500 dedicated learners to attend JEAF. Start building the habits that can help you qualify:</p>
          <div className="mt-5 space-y-4">{criteria.map(({title,detail,icon:Icon},i)=><div key={title} className="flex gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0b192c] text-[#f2d28a]"><Icon className="h-4 w-4"/></div><div><h3 className="text-sm font-bold text-slate-900">{i+1}. {title}</h3><p className="mt-1 text-sm text-slate-600">{detail}</p></div></div>)}</div>
          <div className="mt-5 rounded-xl border border-amber-200 bg-[#fdf8ed] p-4 text-sm leading-relaxed text-amber-950">Eligibility is based on verified participation. Your current streak and recorded activity are useful progress signals, but they do not by themselves confirm the required six sessions each week for four months.</div>
        </div>
        <aside className="rounded-2xl border border-[#d9b76b]/40 bg-gradient-to-b from-[#102746] to-[#071321] p-5 text-white shadow-sm sm:p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#f2d28a]">Your JEAF journey</p>
          <h2 className="mt-2 text-xl font-extrabold">{learnerName || 'Learner'}, keep going!</h2>
          <p className="mt-1 text-sm text-slate-300">Grade {grade} · Every consistent session moves your skills forward.</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3"><BookOpen className="mb-2 h-5 w-5 text-[#f2d28a]"/><div className="text-2xl font-black">{jeafStats.currentStreak}</div><div className="text-xs text-slate-300">Day streak</div></div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3"><CalendarCheck className="mb-2 h-5 w-5 text-[#f2d28a]"/><div className="text-2xl font-black">{jeafStats.daysAttended}</div><div className="text-xs text-slate-300">Recorded activity days</div></div>
          </div>
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-white/10 p-3 text-sm"><HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-[#f2d28a]"/><span>Your activity counters are progress indicators, not a final qualification decision. Eligibility requires a verified record of at least six Mathematics sessions every week for a minimum of four months.</span></div>
        </aside>
      </section>
      <section className="rounded-2xl border border-amber-200 bg-[#fdf8ed] p-5 text-center sm:p-7"><h2 className="text-xl font-black text-[#102746] sm:text-2xl">Your talent matters. Your dreams matter.</h2><p className="mt-2 text-sm text-amber-950">Your future starts here — learn consistently, discover what inspires you, and take your next step toward JEAF – 500.</p></section>
    </main>
  );
};
