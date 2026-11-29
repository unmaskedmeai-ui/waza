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
    <div className="min-h-screen waza-hero-grid text-[#0B192C] font-sans antialiased selection:bg-blue-200 selection:text-blue-900 flex flex-col justify-between">
      {/* Top Header Navigation */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-blue-100/80 px-4 sm:px-12 py-3.5 flex items-center justify-between shadow-xs">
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
          {/* Main Hero Section */}
          <main className="flex-1 max-w-7xl mx-auto w-full px-6 sm:px-12 pt-8 sm:pt-14 pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-6 items-center">
              {/* Left Column: Headline, Subtitle, and CTAs */}
              <div className="lg:col-span-7 space-y-6 max-w-2xl">
                {/* Pill Badge */}
                <div>
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EBF4FE] text-[#0066CC] font-bold text-xs tracking-wider border border-[#D5E8FD]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0088FF]" />
                    KENYA · CBE · GRADES 7–9
                  </span>
                </div>

                {/* Giant Title */}
                <h1 className="text-5xl sm:text-7xl font-extrabold text-[#0B192C] tracking-tight leading-[1.05]">
                  Learning that <br />
                  moves with <br />
                  you.
                </h1>

                {/* Subtitle */}
                <p className="text-base sm:text-lg text-slate-500 leading-relaxed max-w-xl">
                  WazaSchool supports Kenya’s CBE learners in Grades 7–9 with curriculum-led Mathematics,
                  Integrated Science and Pre-Technical Studies lessons, guided practice, clear feedback,
                  and progress learners can understand.
                </p>

                <div className="rounded-2xl border border-amber-200 bg-[#fdf8ed] p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0b192c] text-[#f2d28a]"><Award className="h-5 w-5" /></div>
                    <div>
                      <h2 className="text-sm font-extrabold text-[#102746] sm:text-base">Dream bigger with JEAF – 500</h2>
                      <p className="mt-1 text-xs leading-relaxed text-amber-950 sm:text-sm">The Junior Elite Academic Festival is Waza Innovation Network’s flagship annual event for hands-on STEM, creativity, leadership and career inspiration. 500 dedicated WazaSchool learners can be sponsored to attend by staying active, attending at least six Mathematics sessions every week, and maintaining that commitment for four months.</p>
                      <button onClick={() => setCurrentPage('jeaf')} className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#102746] hover:text-amber-800">Explore JEAF – 500 <ArrowRight className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                </div>

                {/* CTA Buttons */}
                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <button
                    onClick={() => setShowSelfRegisterModal(true)}
                    className="px-7 py-3.5 bg-[#175CD3] hover:bg-[#1553C0] text-white text-sm sm:text-base font-semibold rounded-2xl shadow-lg shadow-blue-600/25 flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
                  >
                    <span>Start learning free (1-Day Trial)</span>
                    <span className="text-blue-200">→</span>
                  </button>

                  <button
                    onClick={() => setCurrentPage('whiteboard')}
                    className="px-6 py-3.5 bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-800 text-sm sm:text-base font-semibold rounded-2xl shadow-xs transition-colors cursor-pointer"
                  >
                    See how Waza works
                  </button>
                </div>

                {/* Feature Checkmarks Footer */}
                <div className="pt-4 flex flex-wrap items-center gap-6 text-xs sm:text-sm text-slate-500 font-medium">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-600 font-bold">✓</span>
                    <span>Curriculum-driven</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-600 font-bold">✓</span>
                    <span>Evidence-based progress</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-600 font-bold">✓</span>
                    <span>Waza AI support</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Orbital Rotating & Bouncy Floating Cards (Never Colliding) */}
              <div className="lg:col-span-5 relative flex items-center justify-center min-h-[480px] sm:min-h-[540px]">
                {/* Orbit Control Indicator */}
                <div className="absolute top-0 right-0 z-30">
                  <button
                    onClick={() => setIsOrbitPaused(!isOrbitPaused)}
                    className="px-2.5 py-1 rounded-full bg-white/90 border border-slate-200 text-[10px] font-semibold text-slate-500 hover:text-blue-700 shadow-xs flex items-center gap-1 cursor-pointer"
                    title="Toggle orbital rotation"
                  >
                    {isOrbitPaused ? <Play className="w-2.5 h-2.5" /> : <Pause className="w-2.5 h-2.5" />}
                    <span>{isOrbitPaused ? 'Resume Orbit' : 'Orbit Active'}</span>
                  </button>
                </div>

                {/* Concentric Circles Background & Orbit Tracks */}
                <div className="relative w-[380px] sm:w-[480px] h-[380px] sm:h-[480px] flex items-center justify-center">
                  {/* Atmospheric Center Sky Glow */}
                  <div className="absolute w-44 sm:w-60 h-44 sm:h-60 rounded-full bg-gradient-to-tr from-blue-200/50 via-sky-100/35 to-transparent blur-2xl pointer-events-none" />

                  {/* ============================================================== */}
                  {/* OUTER ORBIT (Radius: ~205px): 3 Elements separated by 120°      */}
                  {/* They rotate together on the rigid circle, so NEVER COLLIDE!   */}
                  {/* ============================================================== */}
                  <div
                    className={`absolute w-[360px] sm:w-[430px] h-[360px] sm:h-[430px] rounded-full border border-blue-200/55 orbit-track ${
                      isOrbitPaused ? '' : 'animate-orbit-slow'
                    }`}
                  >
                    {/* Item 1 at 0° (Top): Waza AI Card */}
                    <div
                      className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20"
                      style={{ transformOrigin: 'center center' }}
                    >
                      <div className={isOrbitPaused ? '' : 'animate-counter-spin'}>
                        <div className="animate-bouncy-bob bg-white/95 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-xl shadow-blue-900/10 border border-white flex items-center gap-3 hover:scale-105 transition-transform cursor-pointer">
                          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                            <Sparkles className="w-4 h-4 text-blue-600" />
                          </div>
                          <div>
                            <div className="text-xs sm:text-sm font-bold text-[#0B192C]">Waza AI</div>
                            <div className="text-[10px] sm:text-[11px] text-slate-400 font-medium">Explaining concepts your way</div>
                          </div>
                          <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs font-bold ml-1.5 shrink-0">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Item 2 at 120° (Bottom Right): AI Whiteboard Mini-Solver */}
                    <div
                      className="absolute bottom-[10%] right-[2%] z-20"
                      style={{ transformOrigin: 'center center' }}
                    >
                      <div className={isOrbitPaused ? '' : 'animate-counter-spin'}>
                        <div className="animate-bouncy-bob-delayed bg-[#0F172A] text-white px-3.5 py-2.5 rounded-2xl shadow-xl shadow-slate-900/20 border border-slate-700/80 flex items-center gap-2.5 hover:scale-105 transition-transform cursor-pointer">
                          <div className="w-7 h-7 rounded-lg bg-blue-600/30 text-blue-300 flex items-center justify-center shrink-0 border border-blue-500/30">
                            <Calculator className="w-3.5 h-3.5 text-blue-300" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-bold text-blue-300">AI Whiteboard</span>
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            </div>
                            <div className="text-[10px] font-mono text-slate-300">2x + 15 = 45 → x = 15 ✓</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Item 3 at 240° (Bottom Left): 7 Day Streak */}
                    <div
                      className="absolute bottom-[10%] left-[2%] z-20"
                      style={{ transformOrigin: 'center center' }}
                    >
                      <div className={isOrbitPaused ? '' : 'animate-counter-spin'}>
                        <div className="animate-bouncy-bob-alt bg-white/95 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-xl shadow-blue-900/10 border border-white flex items-center gap-2.5 hover:scale-105 transition-transform cursor-pointer">
                          <div className="w-7 h-7 flex items-center justify-center shrink-0">
                            <Flame className="w-5 h-5 text-orange-500 fill-orange-500" />
                          </div>
                          <div>
                            <div className="text-xs sm:text-sm font-bold text-[#0B192C]">7 day streak</div>
                            <div className="text-[10px] sm:text-[11px] text-slate-400 font-medium">Keep learning today</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ============================================================== */}
                  {/* INNER ORBIT (Radius: ~130px): 2 Elements separated by 180°     */}
                  {/* They rotate smoothly on the smaller circle, NEVER COLLIDING!  */}
                  {/* ============================================================== */}
                  <div
                    className={`absolute w-[240px] sm:w-[280px] h-[240px] sm:h-[280px] rounded-full border border-blue-200/65 orbit-track ${
                      isOrbitPaused ? '' : 'animate-orbit-reverse'
                    }`}
                  >
                    {/* Item 4 at 0° (Top of inner circle): Mastery Progress 78% */}
                    <div
                      className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20"
                      style={{ transformOrigin: 'center center' }}
                    >
                      <div className={isOrbitPaused ? '' : 'animate-counter-spin-reverse'}>
                        <div className="animate-bouncy-bob bg-white/95 backdrop-blur-md px-4 py-3 rounded-2xl shadow-lg shadow-blue-900/10 border border-white space-y-1 hover:scale-105 transition-transform cursor-pointer min-w-[140px]">
                          <div className="text-[10px] text-slate-400 font-medium">Mastery progress</div>
                          <div className="text-2xl font-extrabold text-[#0B192C] font-mono leading-none">
                            78%
                          </div>
                          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1">
                            <div className="bg-[#0088FF] h-full rounded-full" style={{ width: '78%' }} />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Item 5 at 180° (Bottom of inner circle): Smart Mission */}
                    <div
                      className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 z-20"
                      style={{ transformOrigin: 'center center' }}
                    >
                      <div className={isOrbitPaused ? '' : 'animate-counter-spin-reverse'}>
                        <div className="animate-bouncy-bob-delayed bg-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-2xl shadow-lg shadow-blue-900/10 border border-white flex items-center gap-2 hover:scale-105 transition-transform cursor-pointer">
                          <div className="w-5 h-5 text-[#0F3577] flex items-center justify-center font-bold text-xs shrink-0">
                            ◆
                          </div>
                          <div>
                            <div className="text-xs font-bold text-[#0B192C]">Smart Mission</div>
                            <div className="text-[10px] text-slate-400 font-medium">Strengthen weak concept</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </main>

          {/* Interactive CBE Practice Simulator on Home Page */}
          <section className="py-14 px-6 sm:px-12 bg-white/80 border-y border-blue-100">
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="text-center space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0066CC]">
                  Try It Yourself Right Now
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B192C]">
                  Grade 7 CBE Mathematics Interactive Sample
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Experience how WazaSchool provides immediate step-by-step reasoning rather than generic multiple choice.
                </p>
              </div>

              <div className="waza-card p-6 bg-white border border-blue-200/80 rounded-3xl shadow-md space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 text-xs text-slate-500">
                  <span className="font-semibold text-blue-900">Topic: Operations on Integers</span>
                  <span className="font-mono">Time: 1 min · CBE Level: Proficient</span>
                </div>

                <div className="space-y-2">
                  <p className="text-sm sm:text-base font-semibold text-slate-900">
                    A diver descends 18 metres below sea level (-18m) and then ascends 7 metres (+7m). What is the diver's final position relative to sea level?
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                  {[
                    { text: 'A) -25 metres', correct: false },
                    { text: 'B) -11 metres', correct: true },
                    { text: 'C) +11 metres', correct: false },
                    { text: 'D) -18 metres', correct: false },
                  ].map((opt, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setSelectedPracticeOption(idx);
                        setShowPracticeFeedback(true);
                      }}
                      className={`p-3 rounded-xl border text-xs font-semibold text-left transition-all cursor-pointer ${
                        selectedPracticeOption === idx
                          ? opt.correct
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900 ring-2 ring-emerald-400'
                            : 'bg-rose-50 border-rose-300 text-rose-900 ring-2 ring-rose-400'
                          : 'bg-slate-50/80 hover:bg-blue-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      {opt.text}
                    </button>
                  ))}
                </div>

                {showPracticeFeedback && (
                  <div
                    className={`p-4 rounded-2xl text-xs space-y-1.5 animate-in fade-in ${
                      selectedPracticeOption === 1
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-950'
                        : 'bg-amber-50 border border-amber-200 text-amber-950'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      {selectedPracticeOption === 1 ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Correct! (-18) + (+7) = -11 metres</span>
                        </>
                      ) : (
                        <>
                          <HelpCircle className="w-4 h-4 text-amber-600" />
                          <span>Think of directed movement on a vertical number line.</span>
                        </>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Ascending represents positive addition: -18 + 7 = -(18 - 7) = -11 metres below sea level. In WazaSchool, the digital whiteboard illustrates this visually step-by-step.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

        </>
      )}

      {/* SUBPAGE 2: AI WHITEBOARD DEEP DIVE */}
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
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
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
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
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
        <div className="flex-1 max-w-6xl mx-auto w-full px-6 sm:px-12 py-10 space-y-10">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-700">
              Annual Academic Festival
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0B192C]">
              Junior Elite Academic Festival (JEAF – 500)
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Waza Innovation Network’s flagship annual festival — inspiring young learners through STEM, creativity, leadership, hands-on experiences and career mentorship.
            </p>
          </div>

          {/* Interactive Days Calculator */}
          <div className="waza-card p-8 bg-gradient-to-r from-purple-900 to-indigo-900 text-white rounded-3xl space-y-6">
            <div className="max-w-xl space-y-2">
              <div className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                The Four-Month Commitment
              </div>
              <h2 className="text-2xl font-bold">JEAF – 500 Sponsorship Readiness</h2>
              <p className="text-xs text-purple-100">
                To be considered for sponsored attendance, be an active WazaSchool learner, attend at least 6 Mathematics sessions each week, and maintain that commitment for a minimum of 4 months.
              </p>
            </div>

            <div className="p-4 bg-white/10 rounded-2xl border border-white/20 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span>Illustrative Commitment Completed:</span>
                <span className="font-mono font-bold text-lg text-amber-300">{calcWeeksCompleted} / 16 Weeks</span>
              </div>
              <input
                type="range"
                min="0"
                max="16"
                value={calcWeeksCompleted}
                onChange={(e) => setCalcWeeksCompleted(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
              <div className="text-xs text-purple-200">
                {calcWeeksCompleted >= 16 ? (
                  <span className="text-emerald-300 font-bold">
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
          <div className="waza-card p-8 bg-gradient-to-r from-blue-900 via-indigo-900 to-[#0F3577] text-white rounded-3xl shadow-xl space-y-4">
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
                <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-purple-600" />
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
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                  <Award className="w-5 h-5 text-indigo-600" />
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
