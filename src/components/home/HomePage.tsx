import { MASTERY_THRESHOLDS } from '../../config/mastery';
import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Flame,
  Check,
  ArrowRight,
  Calculator,
  Wrench,
  FlaskConical,
  Award,
  Calendar,
  ChevronRight,
  TrendingUp,
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Shield,
  Layers,
  GraduationCap,
  User,
  Building,
  HelpCircle,
  Clock,
  BookOpen,
  Send,
  Zap,
  Star,
  Users,
  Search,
} from 'lucide-react';
import { Role, PlatformPlan } from '../../types/waza';
import { LearnerSelfRegisterModal } from './LearnerSelfRegisterModal';
import { UserAccount } from '../../services/authService';

interface HomePageProps {
  onEnterApp: (role: Role, account?: UserAccount) => void;
  onOpenLogin: () => void;
  plans: PlatformPlan[];
  onRegisterLearner?: (account: UserAccount) => void;
  onOpenAdminLogin?: () => void;
}

type HomeSubPage = 'overview' | 'whiteboard' | 'curriculum' | 'jeaf' | 'pricing' | 'about';

export const HomePage: React.FC<HomePageProps> = ({
  onEnterApp,
  onOpenLogin,
  plans,
  onRegisterLearner,
  onOpenAdminLogin,
}) => {
  // Public marketing pages have stable, shareable URLs as well as in-page navigation.
  const pagePaths: Record<HomeSubPage, string> = {
    overview: '/',
    whiteboard: '/ai-whiteboard/',
    curriculum: '/cbe-curriculum/',
    jeaf: '/jeaf-festival-500/',
    pricing: '/pricing-plans/',
    about: '/about-waza/',
  };
  const pageTitles: Record<HomeSubPage, string> = {
    overview: 'WazaSchool | Kenya CBE Learning for Grades 7–9',
    whiteboard: 'AI Whiteboard | WazaSchool Kenya',
    curriculum: 'CBE Curriculum for Grades 7–9 | WazaSchool',
    jeaf: 'JEAF Festival 500 | WazaSchool Kenya',
    pricing: 'Pricing Plans | WazaSchool Kenya',
    about: 'About WazaSchool | Kenya CBE Learning',
  };
  const pageDescriptions: Record<HomeSubPage, string> = {
    overview: 'WazaSchool supports Kenya’s CBE Junior Secondary learners in Grades 7–9 with structured learning in Mathematics, Integrated Science and Pre-Technical Studies.',
    whiteboard: 'Explore WazaSchool AI Whiteboard with worked examples, guided mathematical steps and visual explanations for Kenya CBE learners in Grades 7–9.',
    curriculum: 'Explore WazaSchool curriculum-led learning aligned to Kenya CBE Junior Secondary learning for Grades 7–9 across Mathematics, Integrated Science and Pre-Technical Studies.',
    jeaf: 'Discover the Junior Elite Academic Festival (JEAF – 500), Waza Innovation Network’s flagship annual event for STEM, creativity, leadership, hands-on learning and career inspiration. WazaSchool sponsors 500 dedicated learners who stay active, attend at least six Mathematics sessions each week and maintain this commitment for at least four months.',
    pricing: 'Compare WazaSchool weekly and monthly plans for structured CBE learning support in Kenya.',
    about: 'Learn about WazaSchool, a curriculum-led online learning platform supporting Kenya CBE Junior Secondary learners in Grades 7–9.',
  };
  const resolvePageFromPath = (): HomeSubPage => {
    if (typeof window === 'undefined') return 'overview';
    const normalizePath = (path: string) => path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
    const pathname = normalizePath(window.location.pathname);
    return (Object.entries(pagePaths).find(([, path]) => normalizePath(path) === pathname)?.[0] as HomeSubPage) || 'overview';
  };
  const [currentPage, setCurrentPageState] = useState<HomeSubPage>(() => resolvePageFromPath());
  const setCurrentPage = (page: HomeSubPage) => {
    setCurrentPageState(page);
    const targetPath = pagePaths[page];
    if (window.location.pathname !== targetPath) window.history.pushState({}, '', targetPath);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };
  const [showSelfRegisterModal, setShowSelfRegisterModal] = useState(false);

  // Keep direct links, browser back/forward, document titles and canonicals in sync.
  useEffect(() => {
    const syncPageFromLocation = () => setCurrentPageState(resolvePageFromPath());
    window.addEventListener('popstate', syncPageFromLocation);
    return () => window.removeEventListener('popstate', syncPageFromLocation);
  }, []);

  useEffect(() => {
    document.title = pageTitles[currentPage];
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) {
      description = document.createElement('meta');
      description.name = 'description';
      document.head.appendChild(description);
    }
    description.content = pageDescriptions[currentPage];
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = `https://www.wazaschool.app${pagePaths[currentPage]}`;
    document.documentElement.classList.add('public-marketing-scroll');
    document.body.classList.add('public-marketing-scroll');
    return () => {
      document.documentElement.classList.remove('public-marketing-scroll');
      document.body.classList.remove('public-marketing-scroll');
    };
  }, [currentPage]);

  // Orbit Animation Controls
  const [isOrbitPaused, setIsOrbitPaused] = useState(false);

  // Billing Cycle Toggle
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'weekly'>('monthly');
  const filteredPlans = plans.filter((p) => p.billingInterval === billingCycle);

  // Interactive Live Whiteboard Demo State (in Whiteboard Showcase)
  const [whiteboardStep, setWhiteboardStep] = useState<number>(2);
  const [isPlayingVoice, setIsPlayingVoice] = useState<boolean>(false);
  const [whiteboardTopic, setWhiteboardTopic] = useState<'angles' | 'algebra' | 'fractions'>('algebra');

  // Interactive CBE Practice Question on Landing Page
  const [selectedPracticeOption, setSelectedPracticeOption] = useState<number | null>(null);
  const [showPracticeFeedback, setShowPracticeFeedback] = useState<boolean>(false);

  // JEAF Calculator State
  const [calcWeeksCompleted, setCalcWeeksCompleted] = useState<number>(8);

  const whiteboardTopicsData = {
    algebra: {
      title: 'Solving Linear Equations: 3x + 12 = 45',
      grade: 'Grade 7 Mathematics · Unit 3',
      steps: [
        { label: 'Original Equation', math: '3x + 12 = 45', explanation: 'We begin with the balanced linear equation in one unknown variable x.' },
        { label: 'Subtract 12 from both sides', math: '3x = 45 - 12  →  3x = 33', explanation: 'To isolate the variable term 3x, apply the subtraction property of equality.' },
        { label: 'Divide by coefficient 3', math: 'x = 33 ÷ 3  →  x = 11', explanation: 'Divide both sides by 3 to arrive at the solution.' },
        { label: 'Check & Verify', math: '3(11) + 12 = 33 + 12 = 45 ✓', explanation: 'Substitute x = 11 back into original expression to confirm balance.' },
      ],
      voiceText: 'Notice how we subtract 12 from both sides first, leaving 3x equal to 33. When we divide by 3, x equals 11. Superbly done!',
    },
    angles: {
      title: 'Angles on a Straight Line: (2x + 10)° + (3x + 20)° = 180°',
      grade: 'Grade 7 Geometry · Unit 5',
      steps: [
        { label: 'Geometric Property', math: '∠A + ∠B = 180° (Supplementary angles)', explanation: 'Angles forming a linear pair on a straight line always sum to 180 degrees.' },
        { label: 'Combine Like Terms', math: '5x + 30° = 180°', explanation: 'Group unknown terms 2x + 3x = 5x and constant degrees 10° + 20° = 30°.' },
        { label: 'Isolate Variable', math: '5x = 180° - 30°  →  5x = 150°', explanation: 'Subtract 30° from both sides of the geometric equality.' },
        { label: 'Final Angle Solution', math: 'x = 30°  (∠A = 70°, ∠B = 110°)', explanation: 'Divide by 5 to obtain x = 30°. The individual angles evaluate to 70° and 110°.' },
      ],
      voiceText: 'Remember the geometric rule: supplementary angles on a straight transversal always add up to 180 degrees. Let us collect like terms carefully.',
    },
    fractions: {
      title: 'Reciprocal Division of Fractions: 3/4 ÷ 2/5',
      grade: 'Grade 7 Numbers · Unit 2',
      steps: [
        { label: 'Identify Divisor', math: 'Division problem: 3/4 ÷ 2/5', explanation: 'Dividing by a fraction is equivalent to multiplying by its multiplicative inverse (reciprocal).' },
        { label: 'Invert & Multiply', math: '3/4 × 5/2', explanation: 'The reciprocal of 2/5 is 5/2. Change operation from division to multiplication.' },
        { label: 'Multiply Numerators & Denominators', math: '(3 × 5) / (4 × 2) = 15/8', explanation: 'Multiply tops (3 × 5 = 15) and bottoms (4 × 2 = 8).' },
        { label: 'Convert to Mixed Number', math: '15/8 = 1 and 7/8 ✓', explanation: 'Express improper fraction 15/8 as the mixed number 1 7/8.' },
      ],
      voiceText: 'When dividing fractions, keep the first fraction unchanged, flip the second into its reciprocal, and multiply straight across!',
    },
  };

  const currentTopicData = whiteboardTopicsData[whiteboardTopic];

  const handleSpeakDemoVoice = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    if (isPlayingVoice) {
      setIsPlayingVoice(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 1.05;
    utterance.onend = () => setIsPlayingVoice(false);
    utterance.onerror = () => setIsPlayingVoice(false);
    setIsPlayingVoice(true);
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // The public teacher-registration link opens LoginPage, which reads this query
  // parameter and displays the teacher registration modal.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('registerTeacher') === '1') {
      onOpenLogin();
      return;
    }
    if (params.get('registerLearner') === '1') {
      setShowSelfRegisterModal(true);
      params.delete('registerLearner');
      const query = params.toString();
      window.history.replaceState({}, document.title, `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
    }
  }, [onOpenLogin]);

  return (
    <div className="waza-public-site min-h-screen waza-hero-grid text-[#0B192C] font-sans antialiased selection:bg-blue-200 selection:text-blue-900 flex flex-col justify-between">
      {/* Top Header Navigation */}
      <header className="waza-public-header sticky top-0 z-50 bg-white/95 backdrop-blur-xl border-b border-blue-100/80 px-4 sm:px-8 lg:px-12 py-3 flex flex-wrap items-center justify-between gap-y-3 shadow-sm">
        {/* Brand identity */}
        <div
          onClick={() => setCurrentPage('overview')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-2xl bg-[#0F3577] text-white flex items-center justify-center font-bold text-xl shadow-sm group-hover:scale-105 transition-transform">
            W
          </div>
          <div>
            <div className="text-base font-bold text-[#0B192C] tracking-tight leading-tight">
              WazaSchool
            </div>
            <div className="text-[10px] text-slate-400 font-medium -mt-0.5">
              Learn. Master. Progress.
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden lg:flex items-center gap-1 bg-slate-100/80 p-1 rounded-2xl text-xs font-semibold">
          {[
            { id: 'overview', label: 'Home' },
            { id: 'whiteboard', label: 'AI Whiteboard' },
            { id: 'curriculum', label: 'CBE Curriculum' },
            { id: 'jeaf', label: 'JEAF Festival 500' },
            { id: 'pricing', label: 'Pricing Plans' },
            { id: 'about', label: 'About Waza' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setCurrentPage(tab.id as HomeSubPage)}
              className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer ${
                currentPage === tab.id
                  ? 'bg-white text-[#175CD3] shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Compact navigation for phones and tablets. All public pages remain reachable. */}
        <nav aria-label="Public pages" className="flex lg:hidden order-3 basis-full items-center gap-1 overflow-x-auto border-t border-slate-100 pt-2 text-xs font-semibold">
          {[
            { id: 'overview', label: 'Home' },
            { id: 'whiteboard', label: 'AI Whiteboard' },
            { id: 'curriculum', label: 'CBE Curriculum' },
            { id: 'jeaf', label: 'JEAF 500' },
            { id: 'pricing', label: 'Pricing' },
            { id: 'about', label: 'About Waza' },
          ].map((tab) => (
            <button key={tab.id} type="button" onClick={() => setCurrentPage(tab.id as HomeSubPage)}
              className={"shrink-0 rounded-full px-3 py-2 transition-colors " + (currentPage === tab.id ? "bg-blue-50 text-[#175CD3]" : "text-slate-600 hover:bg-slate-50")}>
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Right CTA Actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={onOpenLogin}
            className="px-4 py-2 rounded-2xl bg-white border border-slate-200/90 text-slate-800 text-xs sm:text-sm font-semibold hover:bg-slate-50 shadow-xs transition-colors cursor-pointer"
          >
            Sign in
          </button>
          <button
            onClick={() => setShowSelfRegisterModal(true)}
            className="px-5 py-2 rounded-2xl bg-[#175CD3] hover:bg-[#1553C0] text-white text-xs sm:text-sm font-semibold shadow-md shadow-blue-500/20 transition-all active:scale-95 cursor-pointer"
          >
            Create account
          </button>
          <a
            href="/?registerTeacher=1"
            className="px-4 py-2 rounded-2xl bg-blue-50 border border-blue-200 text-[#175CD3] text-xs sm:text-sm font-semibold hover:bg-blue-100 transition-colors"
          >
            Register as a teacher
          </a>
        </div>
      </header>

      {/* SUBPAGE 1: OVERVIEW / HERO (Matches exact user screenshot) */}
      {currentPage === 'overview' && (
        <>
          <main className="waza-home-hero mx-auto grid w-full max-w-7xl items-center gap-10 px-5 pb-16 pt-10 sm:px-8 sm:pt-14 lg:grid-cols-12 lg:gap-12 lg:px-12 lg:pt-16">
            <div className="waza-home-copy space-y-6 lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-bold tracking-[0.16em] text-[#175CD3]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0088FF]" />
                KENYA · CBE · GRADES 7–9
              </span>
              <h1 className="waza-home-title max-w-3xl text-5xl font-extrabold leading-[1.04] tracking-tight text-[#0B192C] sm:text-6xl lg:text-[4rem]">
                Structured CBE learning.<br /><span className="text-[#175CD3]">Personalised support.</span><br />Measurable progress.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                WazaSchool helps Junior Secondary learners in Kenya build confidence across Mathematics, Integrated Science and Pre-Technical Studies through curriculum-led lessons, guided practice, AI-assisted explanations and progress tracking.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button type="button" onClick={() => setShowSelfRegisterModal(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#175CD3] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-900/15 transition hover:bg-[#124DB8] active:scale-[0.98] sm:px-7 sm:text-base">
                  Start learning free (1-Day Trial) <ArrowRight className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setCurrentPage('whiteboard')}
                  className="rounded-full border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 transition hover:border-blue-200 hover:bg-blue-50 sm:text-base">
                  See how Waza works
                </button>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-3 pt-2 text-xs font-semibold text-slate-500 sm:text-sm">
                {['Curriculum-driven', 'Evidence-based progress', 'Waza AI support'].map((item) => (
                  <span key={item} className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-emerald-600" />{item}</span>
                ))}
              </div>
            </div>

            <aside className="waza-home-preview relative lg:col-span-6">
              <div className="waza-preview-panel relative overflow-hidden rounded-[2rem] bg-[#102A56] p-5 text-white shadow-2xl shadow-slate-900/20 sm:p-7">
                <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3"><span className="text-xs font-bold uppercase tracking-[0.18em] text-blue-200">Inside WazaSchool</span><span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-slate-200">Platform preview</span></div>
                <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/10" />
                <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full border border-white/10" />
                <div className="relative space-y-3">
                  <div className="flex items-center gap-3 rounded-2xl bg-white/[0.07] p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-blue-200"><Sparkles className="h-5 w-5" /></div>
                    <div><div className="font-bold">Waza AI</div><div className="text-sm text-slate-300">Explaining concepts your way</div></div>
                  </div>
                  <div className="flex items-center gap-3 rounded-2xl bg-white/[0.07] p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-blue-200"><Calculator className="h-5 w-5" /></div>
                    <div><div className="font-bold">AI Whiteboard</div><div className="font-mono text-sm text-slate-300">2x + 15 = 45 → x = 15 ✓</div></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-center gap-2 rounded-2xl bg-white/[0.07] p-4">
                      <Flame className="h-5 w-5 shrink-0 text-orange-400" />
                      <div><div className="font-bold">7 day streak</div><div className="text-xs text-slate-300">Keep learning</div></div>
                    </div>
                    <div className="rounded-2xl bg-white/[0.07] p-4">
                      <div className="text-xs text-slate-300">Illustrative progress</div>
                      <div className="mt-1 text-3xl font-extrabold text-sky-300">78%</div>
                      <div className="mt-2 h-1.5 rounded-full bg-white/15"><div className="h-full w-[78%] rounded-full bg-sky-300" /></div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-2xl bg-white/[0.07] p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-amber-300">◆</div>
                    <div><div className="font-bold">Smart Mission</div><div className="text-sm text-slate-300">Strengthen weak concepts</div></div>
                  </div>
                </div>
              </div>
              <div className="relative -mt-5 ml-5 rounded-2xl border border-amber-200 bg-[#fffaf0] p-4 shadow-xl sm:ml-8 sm:p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#102746] text-amber-200"><Award className="h-5 w-5" /></div>
                  <div>
                    <h2 className="text-sm font-extrabold text-[#102746] sm:text-base">Dream bigger with JEAF – 500</h2>
                    <p className="mt-1 text-xs leading-relaxed text-amber-950 sm:text-sm">The Junior Elite Academic Festival is Waza Innovation Network’s flagship annual event for hands-on STEM, creativity, leadership and career inspiration. 500 dedicated WazaSchool learners can be sponsored to attend by staying active, attending at least six Mathematics sessions every week, and maintaining that commitment for four months.</p>
                    <button type="button" onClick={() => setCurrentPage('jeaf')} className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#102746] hover:text-amber-800">Explore JEAF – 500 <ArrowRight className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              </div>
            </aside>
          </main>

          {/* Existing interactive CBE practice activity and feedback are retained. */}
          <section className="border-y border-blue-100 bg-white/85 px-5 py-14 sm:px-8 lg:px-12">
            <div className="mx-auto grid max-w-7xl items-start gap-8 lg:grid-cols-2 lg:gap-14">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#175CD3]">Try It Yourself Right Now</span>
                <h2 className="mt-3 text-3xl font-extrabold leading-tight text-[#0B192C] sm:text-4xl">Grade 7 CBE Mathematics Interactive Sample</h2>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">Experience how WazaSchool provides immediate step-by-step reasoning rather than generic multiple choice.</p>
              </div>
              <div className="rounded-3xl border border-blue-100 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-3 text-xs font-semibold text-slate-500">
                  <span>Topic: Operations on Integers</span><span>Time: 1 min · CBE Level: Proficient</span>
                </div>
                <p className="mt-4 text-sm font-semibold leading-relaxed text-slate-900 sm:text-base">A diver descends 18 metres below sea level (-18m) and then ascends 7 metres (+7m). What is the diver's final position relative to sea level?</p>
                <div className="mt-5 grid gap-2 sm:grid-cols-2">
                  {[
                    { text: 'A) -25 metres', correct: false },
                    { text: 'B) -11 metres', correct: true },
                    { text: 'C) +11 metres', correct: false },
                    { text: 'D) -18 metres', correct: false },
                  ].map((option, index) => (
                    <button key={option.text} type="button"
                      onClick={() => { setSelectedPracticeOption(index); setShowPracticeFeedback(true); }}
                      className={"rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors " + (
                        selectedPracticeOption === index
                          ? (option.correct ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-rose-300 bg-rose-50 text-rose-900")
                          : "border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-blue-50"
                      )}>
                      {option.text}
                    </button>
                  ))}
                </div>
                {showPracticeFeedback && (
                  <div className={"mt-4 rounded-xl p-4 text-sm " + (selectedPracticeOption === 1 ? "bg-emerald-50" : "bg-amber-50")}>
                    <div className="flex items-center gap-2 font-bold">
                      {selectedPracticeOption === 1 ? <><CheckCircle2 className="h-4 w-4 text-emerald-600" /><span>Correct! (-18) + (+7) = -11 metres</span></> : <><HelpCircle className="h-4 w-4 text-amber-600" /><span>Think of directed movement on a vertical number line.</span></>}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">Ascending represents positive addition: -18 + 7 = -(18 - 7) = -11 metres below sea level. In WazaSchool, the digital whiteboard illustrates this visually step-by-step.</p>
                  </div>
                )}
              </div>
            </div>
          </section>
        </>
      )}
      
      {currentPage === 'whiteboard' && (
        <div className="flex-1 max-w-6xl mx-auto w-full px-6 sm:px-12 py-10 space-y-8">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0066CC]">
              Pedagogical Engine
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0B192C]">
              Digital Whiteboard with Authorized Voice
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Mathematics is grasped through step-by-step visual demonstration and teacher voice narration.
            </p>
          </div>

          {/* Topic selector */}
          <div className="flex justify-center gap-2">
            {[
              { id: 'algebra', label: 'Algebraic Balancing' },
              { id: 'angles', label: 'Geometric Supplementary Angles' },
              { id: 'fractions', label: 'Reciprocal Fraction Division' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setWhiteboardTopic(t.id as any);
                  setWhiteboardStep(1);
                  setIsPlayingVoice(false);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  whiteboardTopic === t.id
                    ? 'bg-[#175CD3] text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Whiteboard Interactive Canvas */}
          <div className="waza-card p-6 sm:p-8 bg-[#0F172A] text-white rounded-3xl shadow-2xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-700">
              <div>
                <div className="text-xs text-blue-400 font-semibold">{currentTopicData.grade}</div>
                <h2 className="text-lg sm:text-xl font-bold font-serif text-white">
                  {currentTopicData.title}
                </h2>
              </div>

              {/* Voice Controls */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleSpeakDemoVoice(currentTopicData.voiceText)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    isPlayingVoice
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  {isPlayingVoice ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{isPlayingVoice ? 'Stop Teacher Voice' : 'Play Teacher Voice'}</span>
                </button>
                <button
                  onClick={() => setWhiteboardStep(1)}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  title="Reset Steps"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Stepped Whiteboard Rendering */}
            <div className="space-y-4 min-h-[220px]">
              {currentTopicData.steps.slice(0, whiteboardStep).map((s, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1 animate-in fade-in"
                >
                  <div className="text-[11px] text-blue-300 font-bold uppercase tracking-wider">
                    Step {idx + 1}: {s.label}
                  </div>
                  <div className="text-base sm:text-lg font-mono font-bold text-amber-200">
                    {s.math}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{s.explanation}</p>
                </div>
              ))}
            </div>

            {/* Step advancement buttons */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-700">
              <span className="text-xs text-slate-400 font-mono">
                Step {whiteboardStep} of {currentTopicData.steps.length}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={whiteboardStep <= 1}
                  onClick={() => setWhiteboardStep((s) => Math.max(1, s - 1))}
                  className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Previous Step
                </button>
                <button
                  disabled={whiteboardStep >= currentTopicData.steps.length}
                  onClick={() => setWhiteboardStep((s) => Math.min(currentTopicData.steps.length, s + 1))}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-30 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Next Step →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBPAGE 3: CBE CURRICULUM ARCHITECTURE */}
      {currentPage === 'curriculum' && (
        <div className="flex-1 max-w-6xl mx-auto w-full px-6 sm:px-12 py-10 space-y-10">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0066CC]">
              KICD Curriculum Map
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0B192C]">
              Grade 7, 8 & 9 Competency Framework
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Built rigorously against Kenya Institute of Curriculum Development (KICD) standard outcomes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="waza-card p-6 bg-white space-y-4">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                7
              </div>
              <h3 className="text-lg font-bold text-slate-900">Grade 7 Curriculum</h3>
              <ul className="text-xs text-slate-600 space-y-2">
                <li>• Whole numbers & place value up to billions</li>
                <li>• Operations on integers and fractions</li>
                <li>• Linear equations & simple inequalities</li>
                <li>• Angle properties on straight transversals</li>
                <li>• Technical drawing scales and workshop safety</li>
              </ul>
              <button
                onClick={() => onEnterApp('learner')}
                className="text-xs font-bold text-[#175CD3] hover:underline"
              >
                Explore Grade 7 Units →
              </button>
            </div>

            <div className="waza-card p-6 bg-white space-y-4">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                8
              </div>
              <h3 className="text-lg font-bold text-slate-900">Grade 8 Curriculum</h3>
              <ul className="text-xs text-slate-600 space-y-2">
                <li>• Simultaneous linear equations in 2 unknowns</li>
                <li>• Coordinate geometry & line gradients</li>
                <li>• Surface area and volume of prisms</li>
                <li>• Pre-Tech electrical circuit diagrams</li>
                <li>• Science: pressure in fluids and mixtures</li>
              </ul>
              <button
                onClick={() => onEnterApp('learner')}
                className="text-xs font-bold text-[#175CD3] hover:underline"
              >
                Explore Grade 8 Units →
              </button>
            </div>

            <div className="waza-card p-6 bg-white space-y-4">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                9
              </div>
              <h3 className="text-lg font-bold text-slate-900">Grade 9 Curriculum</h3>
              <ul className="text-xs text-slate-600 space-y-2">
                <li>• Quadratic expressions and factorisation</li>
                <li>• Trigonometric ratios (sine, cosine, tangent)</li>
                <li>• KNEC summative assessment exam readiness</li>
                <li>• Engineering mechanisms & robotics basics</li>
                <li>• Environmental sustainability projects</li>
              </ul>
              <button
                onClick={() => onEnterApp('learner')}
                className="text-xs font-bold text-[#175CD3] hover:underline"
              >
                Explore Grade 9 Units →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUBPAGE 4: JEAF 500 FESTIVAL */}
      {currentPage === 'jeaf' && (
        <div className="waza-jeaf-page flex-1 max-w-6xl mx-auto w-full px-6 sm:px-12 py-10 space-y-10">
          <div className="waza-jeaf-heading text-center space-y-3 max-w-3xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#1769D2]">
              Annual Academic Festival
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#102A56]">
              Junior Elite Academic Festival (JEAF – 500)
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600">
              Waza Innovation Network’s flagship annual festival — inspiring young learners through STEM, creativity, leadership, hands-on experiences and career mentorship.
            </p>
          </div>

          {/* Interactive Days Calculator */}
          <div className="waza-jeaf-commitment waza-card p-8 bg-gradient-to-br from-[#102A56] via-[#164B83] to-[#1769D2] text-white rounded-3xl space-y-6 shadow-xl shadow-blue-950/15">
            <div className="max-w-2xl space-y-3">
              <div className="text-xs font-bold text-[#F6D58A] uppercase tracking-[0.14em]">
                The Four-Month Commitment
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">JEAF – 500 Sponsorship Readiness</h2>
              <p className="text-sm leading-relaxed text-blue-100">
                To be considered for sponsored attendance, be an active WazaSchool learner, attend at least 6 Mathematics sessions each week, and maintain that commitment for a minimum of 4 months.
              </p>
            </div>

            <div className="waza-jeaf-progress p-5 bg-white/10 rounded-2xl border border-white/20 space-y-4 backdrop-blur-sm">
              <div className="flex flex-wrap justify-between items-center gap-2 text-sm">
                <span className="text-blue-50">Illustrative Commitment Completed:</span>
                <span className="font-mono font-bold text-lg text-[#F6D58A]">{calcWeeksCompleted} / 16 Weeks</span>
              </div>
              <input
                type="range"
                min="0"
                max="16"
                value={calcWeeksCompleted}
                onChange={(e) => setCalcWeeksCompleted(Number(e.target.value))}
                className="w-full accent-[#F6D58A] cursor-pointer"
                aria-label="Illustrative weeks of commitment completed"
              />
              <div className="text-sm leading-relaxed text-blue-100">
                {calcWeeksCompleted >= 16 ? (
                  <span className="text-emerald-200 font-semibold">
                    🎉 You have completed the illustrative four-month timeline. Sponsorship eligibility still requires verification of active learner status and at least six Mathematics sessions every week.
                  </span>
                ) : (
                  <span>
                    Keep going: <strong className="text-white">{16 - calcWeeksCompleted} more weeks</strong> remain in this illustrative four-month timeline. Attend at least six Mathematics sessions each week.
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBPAGE 5: PRICING PLANS */}
      {currentPage === 'pricing' && (
        <div className="flex-1 max-w-6xl mx-auto w-full px-6 sm:px-12 py-10 space-y-10">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0066CC]">
              Simple & Accessible
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0B192C]">
              Transparent Subscription Plans
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Configured strictly for weekly and monthly access with full CBE curriculum entitlements.
            </p>

            <div className="inline-flex items-center p-1 bg-white border border-slate-200 rounded-xl shadow-xs text-xs font-bold mt-2">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  billingCycle === 'monthly' ? 'bg-[#175CD3] text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                Monthly Plans
              </button>
              <button
                onClick={() => setBillingCycle('weekly')}
                className={`px-4 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  billingCycle === 'weekly' ? 'bg-[#175CD3] text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                Weekly Pass
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredPlans.map((plan) => (
              <div
                key={plan.id}
                className="waza-card p-6 bg-white flex flex-col justify-between space-y-6 hover:shadow-xl transition-all"
              >
                <div className="space-y-4">
                  <span className="text-xs font-bold uppercase text-[#0066CC] font-mono">
                    {plan.billingInterval}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">{plan.name}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{plan.description}</p>
                  <div className="text-3xl font-extrabold font-mono text-slate-950">
                    {plan.currency} {plan.price.toLocaleString()}
                  </div>
                  <ul className="text-xs text-slate-600 space-y-1.5 list-disc list-inside pt-3 border-t border-slate-100">
                    {plan.entitlements.map((e, idx) => (
                      <li key={idx}>{e}</li>
                    ))}
                  </ul>
                </div>
                <button
                  onClick={() => onEnterApp('learner')}
                  className="w-full py-2.5 bg-[#175CD3] hover:bg-[#1553C0] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Choose {plan.name}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBPAGE 6: ABOUT WAZASCHOOL & WHAT IT ENTAILS */}
      {currentPage === 'about' && (
        <div className="flex-1 max-w-5xl mx-auto w-full px-6 sm:px-12 py-10 space-y-12">
          {/* Header */}
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EBF4FE] text-[#0066CC] font-bold text-xs tracking-wider border border-[#D5E8FD]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0088FF]" />
              KENYA COMPETENCY-BASED EDUCATION (CBE)
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0B192C] tracking-tight">
              About WazaSchool
            </h1>
            <p className="text-sm sm:text-base text-slate-500 leading-relaxed">
              An intelligent, curriculum-led online learning institution designed to ensure every Junior Secondary learner develops deep conceptual mastery, mathematical confidence, and lifelong learning habits.
            </p>
          </div>

          {/* Guiding Compass Card */}
          <div className="waza-card waza-guiding-compass p-8 bg-gradient-to-r from-[#102A56] via-[#164B83] to-[#1769D2] text-white rounded-3xl shadow-xl space-y-4">
            <div className="text-xs font-bold text-amber-300 uppercase tracking-widest">
              Our Guiding Compass
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              "Did the learner master the concept?"
            </h2>
            <p className="text-xs sm:text-sm text-blue-100 leading-relaxed max-w-3xl">
              Traditional online education often rewards rapid guessing through endless multiple-choice drills. WazaSchool was engineered from the ground up around a fundamentally different belief: true education happens when a student understands the underlying mechanism of a concept, sees it explained step-by-step, works it out with pencil and paper, and receives clear, constructive guidance.
            </p>
          </div>

          {/* What WazaSchool Entails - Deep Pillar Breakdown */}
          <div className="space-y-6">
            <div className="text-center space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0066CC]">
                Educational Architecture
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B192C]">
                What WazaSchool Entails
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Pillar 1: Concept-First Learning */}
              <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100/90 shadow-sm space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
                  <Calculator className="w-5 h-5 text-[#175CD3]" />
                </div>
                <h3 className="text-base font-bold text-[#0B192C]">
                  1. Concept-First Curriculum Maps
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Every subject is decomposed into discrete, bite-sized concepts strictly aligned with KICD standards. Each concept features explicit learning outcomes, worked examples, key invariants, and common misconception alerts, ensuring students build structured mental models.
                </p>
              </div>

              {/* Pillar 2: AI Whiteboard & Voice */}
              <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100/90 shadow-sm space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-[#1764D8]" />
                </div>
                <h3 className="text-base font-bold text-[#0B192C]">
                  2. Interactive Digital Whiteboard & Voice
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Our proprietary chalkboard renderer simulates progressive teacher handwriting and geometric diagrams alongside calm, authorized teacher voice narration. Learners witness problem-solving unfold line-by-line rather than seeing sudden, unexplained answers.
                </p>
              </div>

              {/* Pillar 3: Adaptive Practice & configurable Mastery Gate */}
              <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100/90 shadow-sm space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                </div>
                <h3 className="text-base font-bold text-[#0B192C]">
                  3. {MASTERY_THRESHOLDS.exceeding}% Mastery Progression Gate
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  To eliminate cumulative learning gaps, learners must demonstrate genuine competency (≥{MASTERY_THRESHOLDS.exceeding}% score) on end-of-concept assessments before advancing. Adaptive practice questions dynamically adjust difficulty while offering hints that encourage thinking without giving away solutions.
                </p>
              </div>

              {/* Pillar 4: Pencil-and-Paper & Mistake Crusher */}
              <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100/90 shadow-sm space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center">
                  <Flame className="w-5 h-5 text-amber-600" />
                </div>
                <h3 className="text-base font-bold text-[#0B192C]">
                  4. Pencil-and-Paper & "Mistake Crusher"
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  CBE emphasizes authentic problem-solving. Students work on paper and scan submissions for multi-step verification. Mistakes are automatically captured into a personal "Mistake Crusher" queue, reframing past errors as exciting revision missions.
                </p>
              </div>

              {/* Pillar 5: Three Core Junior Secondary Learning Areas */}
              <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100/90 shadow-sm space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center">
                  <Wrench className="w-5 h-5 text-teal-600" />
                </div>
                <h3 className="text-base font-bold text-[#0B192C]">
                  5. Integrated CBE Subject Breadth
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Comprehensive coverage across **Mathematics** (algebra, geometry, fractions, integers), **Pre-Technical Studies** (technical drawing standards, tool classification, workshop safety, circuitry), and **Integrated Science** (cytology, mixtures, and fluid dynamics).
                </p>
              </div>

              {/* Pillar 6: JEAF 500 Festival Connection */}
              <div className="waza-card p-6 bg-white rounded-3xl border border-blue-100/90 shadow-sm space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
                  <Award className="w-5 h-5 text-[#1764D8]" />
                </div>
                <h3 className="text-base font-bold text-[#0B192C]">
                  6. Junior Elite Academic Festival (JEAF – 500)
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  The Junior Elite Academic Festival (JEAF – 500) is Waza Innovation Network’s flagship annual event. It opens doors to hands-on STEM activities, creativity, leadership development and conversations with inspiring professionals including doctors, lawyers, engineers, pilots, artists and athletes. Through WazaSchool, 500 dedicated learners can be sponsored to attend. To qualify, learners must remain active, attend at least six WazaSchool Mathematics sessions each week, and sustain this commitment for a minimum of four months.
                </p>
              </div>
            </div>
          </div>

          {/* Educational Values Banner */}
          <div className="p-8 bg-[#F8FAFC] rounded-3xl border border-blue-200/80 space-y-4">
            <h3 className="text-lg font-bold text-[#0B192C]">
              The WazaSchool Educational Ethos
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-600">
              <div className="space-y-1">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Growth Over Rank</span>
                </div>
                <p className="text-slate-500">
                  Focusing on personal bests and concept mastery rather than high-stakes public shaming.
                </p>
              </div>
              <div className="space-y-1">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Consistency Over Cramming</span>
                </div>
                <p className="text-slate-500">
                  Daily bite-sized engagement of 25–40 minutes yields proven long-term retention.
                </p>
              </div>
              <div className="space-y-1">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Teacher-Empowered</span>
                </div>
                <p className="text-slate-500">
                  AI acts as a tireless pedagogical amplifier, giving teachers automated diagnostic insights.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}



      {/* Comprehensive public-page content. Existing sections and interactions remain intact. */}
      {currentPage === 'overview' && (
        <div className="waza-content-stack">
          <section className="waza-section-shell">
            <div className="waza-section-heading"><span className="waza-eyebrow">A complete learning experience</span><h2>Everything learners need to build understanding, step by step.</h2><p>WazaSchool brings curriculum content, guided explanations, practice and progress information into one learning experience for Junior Secondary.</p></div>
            <div className="waza-feature-grid">
              <article className="waza-feature-card"><span className="waza-feature-icon"><BookOpen /></span><h3>Curriculum-led lessons</h3><p>Explore learning topics in Mathematics, Integrated Science and Pre-Technical Studies across Grades 7, 8 and 9.</p></article>
              <article className="waza-feature-card"><span className="waza-feature-icon"><Sparkles /></span><h3>Guided explanations</h3><p>Use worked examples and the interactive whiteboard to follow the reasoning behind a solution.</p></article>
              <article className="waza-feature-card"><span className="waza-feature-icon"><CheckCircle2 /></span><h3>Practice with feedback</h3><p>Attempt questions, review explanations and use feedback to identify the next concept to strengthen.</p></article>
              <article className="waza-feature-card"><span className="waza-feature-icon"><TrendingUp /></span><h3>Progress with purpose</h3><p>Build learning consistency and work towards the platform’s configured mastery expectations.</p></article>
            </div>
          </section>
          <section className="waza-subject-band"><div><span className="waza-eyebrow">Learning areas</span><h2>Three core subjects. One connected learning space.</h2><p>Start with the subject and grade you are studying, then work through lessons and practice activities.</p></div><div className="waza-subject-list">
            <div><Calculator /><span><strong>Mathematics</strong><small>Numbers, algebra, geometry and problem-solving</small></span></div>
            <div><FlaskConical /><span><strong>Integrated Science</strong><small>Scientific concepts, investigation and application</small></span></div>
            <div><Wrench /><span><strong>Pre-Technical Studies</strong><small>Technical drawing, tools, safety and practical concepts</small></span></div>
          </div></section>
          <section className="waza-section-shell"><div className="waza-section-heading"><span className="waza-eyebrow">How learning works</span><h2>A clear path from a new topic to stronger understanding.</h2></div><div className="waza-journey-grid">{['Choose your grade and subject','Study a focused lesson','Follow a worked example','Practise and review feedback'].map((step,i)=><div className="waza-journey-step" key={step}><span>0{i+1}</span><h3>{step}</h3></div>)}</div></section>
          <section className="waza-audience-band"><div><span className="waza-eyebrow">Designed around learning</span><h2>Support for learners, teachers and education communities.</h2><p>WazaSchool combines learner-facing study tools with teacher and school access pathways.</p></div><div className="waza-audience-actions"><button type="button" onClick={()=>setShowSelfRegisterModal(true)}>Create a learner account <ArrowRight /></button><a href="/?registerTeacher=1">Teacher registration <ArrowRight /></a><button type="button" onClick={onOpenLogin}>Sign in to your account <ArrowRight /></button></div></section>
        </div>
      )}
      {currentPage === 'whiteboard' && (
        <section className="waza-section-shell waza-page-extension"><div className="waza-section-heading"><span className="waza-eyebrow">From explanation to understanding</span><h2>See the reasoning, not only the final answer.</h2><p>The demonstration above lets you select a topic, reveal each working step, move backwards and forwards, and listen to the narration where browser speech support is available.</p></div>
          <div className="waza-feature-grid waza-feature-grid-three">
            <article className="waza-feature-card"><span className="waza-feature-icon"><Calculator /></span><h3>Follow each step</h3><p>Break a problem into manageable stages and review the explanation attached to each stage.</p></article>
            <article className="waza-feature-card"><span className="waza-feature-icon"><Volume2 /></span><h3>Listen and review</h3><p>Use the voice control in the demonstration to hear a spoken explanation of the selected example.</p></article>
            <article className="waza-feature-card"><span className="waza-feature-icon"><RotateCcw /></span><h3>Practise at your pace</h3><p>Reset the example, change topics and revisit earlier working whenever you need to.</p></article>
          </div><div className="waza-note-panel"><strong>Try the demonstration.</strong><span>Choose algebra, angles or fractions above, then use the step controls to move through the solution.</span></div>
        </section>
      )}
      {currentPage === 'curriculum' && (
        <section className="waza-section-shell waza-page-extension"><div className="waza-section-heading"><span className="waza-eyebrow">Across the learning areas</span><h2>Connect curriculum topics with practical learning.</h2><p>The grade examples above introduce selected topics. Learners should use the signed-in learning workspace to access available lessons and activities.</p></div>
          <div className="waza-feature-grid waza-feature-grid-three">
            <article className="waza-feature-card"><span className="waza-feature-icon"><Calculator /></span><h3>Mathematics</h3><p>Develop number sense, algebraic reasoning, geometry skills and confidence with multi-step problems.</p></article>
            <article className="waza-feature-card"><span className="waza-feature-icon"><FlaskConical /></span><h3>Integrated Science</h3><p>Study scientific ideas through concepts, examples and connections to everyday contexts.</p></article>
            <article className="waza-feature-card"><span className="waza-feature-icon"><Wrench /></span><h3>Pre-Technical Studies</h3><p>Explore technical drawing, tools, workshop safety and introductory technical applications.</p></article>
          </div><div className="waza-note-panel"><strong>Explore the learning workspace.</strong><span>Use the grade cards above to enter the learner area and view the curriculum content available to your account.</span></div>
        </section>
      )}
      {currentPage === 'jeaf' && (
        <section className="waza-section-shell waza-page-extension"><div className="waza-section-heading"><span className="waza-eyebrow">Participation pathway</span><h2>Understand the commitment behind JEAF – 500.</h2><p>The programme information describes an opportunity for 500 dedicated WazaSchool learners to be sponsored for the annual festival.</p></div>
          <div className="waza-journey-grid"><div className="waza-journey-step"><span>01</span><h3>Stay active</h3><p>Maintain active learner status on WazaSchool.</p></div><div className="waza-journey-step"><span>02</span><h3>Attend six sessions weekly</h3><p>Complete at least six Mathematics sessions every week.</p></div><div className="waza-journey-step"><span>03</span><h3>Maintain the commitment</h3><p>Sustain the weekly participation for at least four months.</p></div></div>
          <div className="waza-note-panel"><strong>Important programme detail.</strong><span>The calculator above illustrates a 16-week timeline. Completion alone does not confirm sponsorship. Active learner status and weekly session participation require verification.</span></div>
        </section>
      )}
      {currentPage === 'pricing' && (
        <section className="waza-section-shell waza-page-extension"><div className="waza-section-heading"><span className="waza-eyebrow">Choosing access</span><h2>Compare the available access options.</h2><p>Switch between monthly and weekly plans above. Review each plan’s price, description and listed entitlements before choosing.</p></div>
          {filteredPlans.length > 0 ? <div className="waza-pricing-summary">{filteredPlans.map(plan=><div key={plan.id}><span>{plan.name}</span><strong>{plan.currency} {plan.price.toLocaleString()}</strong><small>{plan.billingInterval} access</small></div>)}</div> : <div className="waza-note-panel"><strong>No plans are currently listed for this billing period.</strong><span>Switch the billing option above or contact WazaSchool for current plan information.</span></div>}
          <div className="waza-note-panel"><strong>Need an account?</strong><span>Use Create account to begin learner registration, or sign in if you already have an account.</span></div>
        </section>
      )}
      {currentPage === 'about' && (
        <section className="waza-section-shell waza-page-extension"><div className="waza-section-heading"><span className="waza-eyebrow">Our approach</span><h2>Learning should make understanding visible.</h2><p>WazaSchool’s approach connects clear explanations, deliberate practice and constructive feedback so learners can work towards genuine concept mastery.</p></div>
          <div className="waza-feature-grid waza-feature-grid-three">
            <article className="waza-feature-card"><span className="waza-feature-icon"><GraduationCap /></span><h3>For learners</h3><p>Structured learning, worked examples and practice activities that support independent study.</p></article>
            <article className="waza-feature-card"><span className="waza-feature-icon"><Users /></span><h3>For teachers</h3><p>A digital learning environment with a dedicated teacher registration pathway and role-based access.</p></article>
            <article className="waza-feature-card"><span className="waza-feature-icon"><Building /></span><h3>For education communities</h3><p>A platform built around Junior Secondary learning areas and the Kenyan CBE context.</p></article>
          </div>
        </section>
      )}

      {/* Self-Registration Modal */}
      {showSelfRegisterModal && (
        <LearnerSelfRegisterModal
          isOpen={showSelfRegisterModal}
          onClose={() => setShowSelfRegisterModal(false)}
          onRegisteredSuccess={(account) => {
            setShowSelfRegisterModal(false);
            if (onRegisterLearner) {
              onRegisterLearner(account);
            }
            onEnterApp('learner', account);
          }}
        />
      )}

      {/* Public, crawlable learning-guide links for learners, caregivers and teachers */}
      <section aria-labelledby="public-learning-guides" className="w-full bg-[#F8FAFC] border-t border-blue-100 px-6 sm:px-12 py-10">
        <div className="max-w-7xl mx-auto space-y-4">
          <h2 id="public-learning-guides" className="text-xl sm:text-2xl font-extrabold text-[#0B192C]">Explore WazaSchool learning guides</h2>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-600">WazaSchool supports Kenya’s CBE Junior Secondary learning in Grades 7–9. Explore practical guides for Mathematics, Integrated Science and Pre-Technical Studies, then create an account or sign in to access available learning activities.</p>
          <nav aria-label="Public learning guides" className="flex flex-wrap gap-2">
            <a href="/grade-7-mathematics/" className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-50">Grade 7 Mathematics</a>
            <a href="/grade-8-learning/" className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-50">Grade 8 learning</a>
            <a href="/grade-9-learning/" className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-50">Grade 9 learning</a>
            <a href="/integrated-science/" className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-50">Integrated Science</a>
            <a href="/pre-technical-studies/" className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-50">Pre-Technical Studies</a>
          </nav>
        </div>
      </section>

      {/* Clean Minimalist Footer */}
      <footer className="w-full px-6 sm:px-12 py-8 border-t border-slate-200/80 bg-white text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-lg bg-[#0F3577] text-white flex items-center justify-center font-bold text-xs">
            W
          </div>
          <span className="font-bold text-slate-800">WazaSchool</span>
          <span>· Kenya Competency-Based Education (Grades 7–9)</span>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={() => setCurrentPage('overview')} className="hover:text-blue-700 cursor-pointer">
            Home
          </button>
          <button onClick={() => setCurrentPage('whiteboard')} className="hover:text-blue-700 cursor-pointer">
            Whiteboard
          </button>
          <button onClick={() => setCurrentPage('curriculum')} className="hover:text-blue-700 cursor-pointer">
            Curriculum
          </button>
          <button onClick={() => setCurrentPage('pricing')} className="hover:text-blue-700 cursor-pointer">
            Pricing
          </button>
          <span>&copy; 2026 Waza School</span>
          <button type="button" onClick={onOpenAdminLogin} aria-label="Administration portal" title="Administration portal" className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 text-slate-400 transition hover:border-slate-400 hover:bg-slate-50 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"><Shield className="h-3.5 w-3.5" /></button>
        </div>
      </footer>
    </div>
  );
};
