import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Newspaper,
  ScanText,
  Globe,
  ShieldCheck,
  Sparkles,
  Calendar,
  Share2,
  Eye,
  Check,
  X,
} from 'lucide-react';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';

const INSPECTOR_CASES = [
  {
    id: 'real',
    tab: 'Science Report',
    category: 'Verified Reporting',
    headlineParts: [
      { text: 'NASA confirms ', flag: false },
      { text: 'water molecules found on the sunlit surface of the Moon', flag: false },
    ],
    verdict: 'Likely Real News',
    isFake: false,
    score: 96,
    signals: [
      { label: 'Official Source Match', status: 'pass', value: 'NASA · Reuters · BBC' },
      { label: 'Emotional Manipulation', status: 'pass', value: 'None detected' },
      { label: 'Date & Context Check', status: 'pass', value: 'Consistent timeline' },
    ],
    sources: [
      { name: 'NASA Science', status: 'Confirmed' },
      { name: 'Reuters', status: 'Confirmed' },
      { name: 'Associated Press', status: 'Confirmed' },
    ],
    explanation:
      'Multiple independent newsrooms and official space agency publications confirm this finding with matching data.',
  },
  {
    id: 'fake-health',
    tab: 'Viral Health Hoax',
    category: 'Medical Misinformation',
    headlineParts: [
      { text: 'DOCTORS SHOCKED: ', flag: true },
      { text: 'Drinking hot lemon water ', flag: false },
      { text: 'cures every virus in 24 hours!', flag: true },
    ],
    verdict: 'Likely Fake or Misleading',
    isFake: true,
    score: 8,
    signals: [
      { label: 'Official Source Match', status: 'fail', value: '0 medical sources' },
      { label: 'Emotional Manipulation', status: 'fail', value: '2 clickbait triggers' },
      { label: 'Date & Context Check', status: 'warn', value: 'Recycled 2020 hoax' },
    ],
    sources: [
      { name: 'WHO Guidance', status: 'Contradicted' },
      { name: 'Reuters Health', status: 'Debunked' },
      { name: 'FactCheck.org', status: 'False' },
    ],
    explanation:
      'Highlighted phrases use exaggerated promises ("DOCTORS SHOCKED", "cures every") with zero clinical or newsroom backing.',
  },
  {
    id: 'fake-scam',
    tab: 'Urgent Forward',
    category: 'Panic Rumor',
    headlineParts: [
      { text: 'Share this immediately! ', flag: true },
      { text: 'All banks will freeze ATMs nationwide ', flag: false },
      { text: 'tonight at midnight.', flag: true },
    ],
    verdict: 'Likely Fake or Misleading',
    isFake: true,
    score: 12,
    signals: [
      { label: 'Official Source Match', status: 'fail', value: 'Denied by Central Bank' },
      { label: 'Emotional Manipulation', status: 'fail', value: 'Urgent panic cue' },
      { label: 'Date & Context Check', status: 'fail', value: 'No named location' },
    ],
    sources: [
      { name: 'Banking Association', status: 'Denied' },
      { name: 'National Press', status: 'No Report' },
      { name: 'Fraud Watch', status: 'Hoax Pattern' },
    ],
    explanation:
      'Chain messages demanding immediate forwarding without naming an official bank or date are a classic panic-hoax pattern.',
  },
];

const CredibilityGauge = ({ score, isFake }) => {
  const radius = 38;
  const circumference = Math.PI * radius;
  const progress = Math.max(4, Math.min(100, score));
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="relative flex flex-col items-center justify-center w-28 shrink-0">
      <svg viewBox="0 0 100 58" className="w-28 h-16 overflow-visible" aria-hidden="true">
        <path
          d="M 12 50 A 38 38 0 0 1 88 50"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
          className="text-pro-card"
        />
        <motion.path
          d="M 12 50 A 38 38 0 0 1 88 50"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className={isFake ? 'text-tech-rose' : 'text-tech-lime'}
        />
      </svg>
      <div className="-mt-6 text-center">
        <span className="text-2xl font-extrabold tracking-tight text-pro-text">
          {score}%
        </span>
        <span className="block text-[11px] font-semibold text-pro-sub uppercase tracking-wider">
          Trust Score
        </span>
      </div>
    </div>
  );
};

const Home = () => {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = INSPECTOR_CASES[activeIdx];

  const tips = [
    {
      icon: Newspaper,
      title: 'Verify the Publisher',
      desc: 'Trusted stories name their reporters and link to real newsrooms—not anonymous forwards.',
    },
    {
      icon: AlertTriangle,
      title: 'Spot Manipulation Cues',
      desc: 'ALL CAPS, urgent "SHARE NOW!" commands, and miracle claims are strong warning signs.',
    },
    {
      icon: Calendar,
      title: 'Check the Timestamp',
      desc: 'Old disasters and outdated quotes are often recycled years later as breaking news.',
    },
    {
      icon: Share2,
      title: 'Pause Before Forwarding',
      desc: 'Taking 10 seconds to verify stops false rumors from spreading to family and friends.',
    },
  ];

  return (
    <div className="min-h-screen bg-pro-bg text-pro-text selection:bg-pro-blue/20">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* ── Precision Glass Navbar ─────────────────────────────────── */}
      <header className="sticky top-0 inset-x-0 z-50 pro-glass">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[72px] py-3 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <Logo size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-8" aria-label="Primary navigation">
            <a
              href="#inspector"
              className="text-sm font-semibold text-pro-sub hover:text-pro-text transition-colors"
            >
              Claim Inspector
            </a>
            <a
              href="#capabilities"
              className="text-sm font-semibold text-pro-sub hover:text-pro-text transition-colors"
            >
              Capabilities
            </a>
            <a
              href="#literacy"
              className="text-sm font-semibold text-pro-sub hover:text-pro-text transition-colors"
            >
              Reader Guide
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeToggle />
            <Link
              to="/login"
              className="min-h-[44px] px-3 sm:px-4 inline-flex items-center justify-center rounded-xl text-sm font-semibold text-pro-sub hover:text-pro-text hover:bg-pro-card transition-colors"
            >
              Sign in
            </Link>
            <Link to="/register" className="btn-pro-accent !min-h-[44px] !px-3.5 sm:!px-5 text-sm">
              Start Free
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content">
        {/* ── Hero + Optical Claim Inspector (USP) ───────────────────── */}
        <section className="relative overflow-hidden border-b border-pro-border/60">
          <div className="absolute inset-0 architect-grid opacity-75 pointer-events-none" />
          <div
            className="absolute -top-28 left-1/2 -translate-x-1/2 w-[720px] h-[320px] rounded-full blur-3xl opacity-20 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(229,169,59,0.5) 0%, rgba(180,83,9,0.12) 55%, transparent 75%)',
            }}
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-16 sm:pb-24">
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left: High-Craft Value Prop */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="lg:col-span-5 space-y-6 text-center lg:text-left"
              >
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-pro-surface border border-pro-border text-xs font-semibold text-pro-text shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-tech-lime animate-pulse" />
                  <span>Live News &amp; Screenshot Verification · Ages 10–98+</span>
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08] text-pro-text">
                  See the truth behind{' '}
                  <span className="font-serif italic font-normal text-pro-blue">
                    every headline.
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-pro-sub leading-relaxed max-w-xl mx-auto lg:mx-0">
                  TruthLens inspects claims, highlights manipulative wording, and
                  cross-checks trusted newsrooms in seconds—so everyone from students
                  to grandparents can verify what they read.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1">
                  <Link to="/register" className="btn-pro-accent !min-h-[50px] !px-6 w-full sm:w-auto">
                    <span>Check a Story Free</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link to="/login" className="btn-pro-ghost !min-h-[50px] !px-6 w-full sm:w-auto">
                    <span>Sign In</span>
                  </Link>
                </div>

                <div className="pt-3 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-xs sm:text-sm font-medium text-pro-sub">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-tech-lime shrink-0" />
                    Text &amp; photo OCR
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-tech-lime shrink-0" />
                    Live source citations
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-tech-lime shrink-0" />
                    Large Text &amp; Calm Mode
                  </span>
                </div>
              </motion.div>

              {/* Right: Signature USP — Optical Claim Inspector */}
              <motion.div
                id="inspector"
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="lg:col-span-7 scroll-mt-24"
              >
                <div className="pro-card bg-pro-surface overflow-hidden">
                  {/* Inspector Header Bar */}
                  <div className="px-4 sm:px-6 py-3.5 border-b border-pro-border bg-pro-card/50 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-pro-blue" />
                      <span className="text-xs font-bold uppercase tracking-wider text-pro-sub">
                        Optical Claim Inspector
                      </span>
                    </div>

                    <div
                      className="flex flex-wrap items-center gap-1.5"
                      role="tablist"
                      aria-label="Sample fact-check claims"
                    >
                      {INSPECTOR_CASES.map((item, idx) => {
                        const selected = idx === activeIdx;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            onClick={() => setActiveIdx(idx)}
                            className={`relative min-h-[44px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                              selected
                                ? 'text-pro-bg'
                                : 'text-pro-sub hover:text-pro-text hover:bg-pro-surface'
                            }`}
                          >
                            {selected && (
                              <motion.span
                                layoutId="inspector-active-tab"
                                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                                className="absolute inset-0 rounded-lg bg-pro-text shadow-sm"
                              />
                            )}
                            <span className="relative z-10">{item.tab}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Inspector Body */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={current.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="p-5 sm:p-7 space-y-5"
                    >
                      {/* Highlighted Claim Box with live optical scan sweep */}
                      <div className="relative overflow-hidden p-4 sm:p-5 rounded-xl bg-pro-card/60 border border-pro-border space-y-2">
                        <motion.div
                          key={`scan-${current.id}`}
                          initial={{ x: '-100%' }}
                          animate={{ x: '220%' }}
                          transition={{ duration: 1.1, ease: 'easeInOut' }}
                          className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-pro-text/10 to-transparent"
                        />
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-pro-sub">
                          <span>Analyzed Headline · {current.category}</span>
                          {current.isFake && (
                            <span className="text-tech-rose font-bold">
                              Red-flag wording highlighted
                            </span>
                          )}
                        </div>
                        <p className="text-base sm:text-xl font-bold text-pro-text leading-snug">
                          “
                          {current.headlineParts.map((part, i) =>
                            part.flag ? (
                              <mark
                                key={i}
                                className="px-1.5 py-0.5 rounded bg-tech-rose/15 text-tech-rose underline decoration-tech-rose/50 decoration-2 underline-offset-4"
                              >
                                {part.text}
                              </mark>
                            ) : (
                              <span key={i}>{part.text}</span>
                            )
                          )}
                          ”
                        </p>
                      </div>

                      {/* Verdict + SVG Credibility Gauge */}
                      <div className="flex flex-col sm:flex-row items-center gap-5 p-4 sm:p-5 rounded-xl border border-pro-border bg-pro-bg/50">
                        <CredibilityGauge score={current.score} isFake={current.isFake} />

                        <div className="flex-1 text-center sm:text-left space-y-1.5">
                          <div className="inline-flex items-center gap-2">
                            {current.isFake ? (
                              <AlertTriangle className="w-5 h-5 text-tech-rose shrink-0" />
                            ) : (
                              <CheckCircle2 className="w-5 h-5 text-tech-lime shrink-0" />
                            )}
                            <span
                              className={`text-lg sm:text-xl font-extrabold ${
                                current.isFake ? 'text-tech-rose' : 'text-tech-lime'
                              }`}
                            >
                              {current.verdict}
                            </span>
                          </div>
                          <p className="text-sm text-pro-sub leading-relaxed">
                            {current.explanation}
                          </p>
                        </div>
                      </div>

                      {/* 3-Signal Verification Matrix + Live Source Pills */}
                      <div className="grid sm:grid-cols-3 gap-3">
                        {current.signals.map((sig) => (
                          <div
                            key={sig.label}
                            className="p-3.5 rounded-xl border border-pro-border bg-pro-card/40"
                          >
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-pro-sub mb-1">
                              {sig.status === 'pass' ? (
                                <Check className="w-3.5 h-3.5 text-tech-lime shrink-0" />
                              ) : sig.status === 'warn' ? (
                                <AlertTriangle className="w-3.5 h-3.5 text-tech-amber shrink-0" />
                              ) : (
                                <X className="w-3.5 h-3.5 text-tech-rose shrink-0" />
                              )}
                              <span>{sig.label}</span>
                            </div>
                            <p className="text-sm font-bold text-pro-text">{sig.value}</p>
                          </div>
                        ))}
                      </div>

                      {/* Cross-Referenced Sources Footer */}
                      <div className="pt-3 border-t border-pro-border flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-pro-sub mr-1">
                            Sources:
                          </span>
                          {current.sources.map((src) => (
                            <span
                              key={src.name}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-pro-card border border-pro-border text-pro-text"
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  current.isFake ? 'bg-tech-rose' : 'bg-tech-lime'
                                }`}
                              />
                              {src.name}: {src.status}
                            </span>
                          ))}
                        </div>

                        <Link
                          to="/register"
                          className="min-h-[44px] px-2 inline-flex items-center gap-1 text-sm font-bold text-pro-blue hover:underline shrink-0"
                        >
                          <span>Try your own</span>
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ── Bento Capabilities Grid ────────────────────────────────── */}
        <section id="capabilities" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 scroll-mt-20">
          <div className="max-w-7xl mx-auto">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-bold uppercase tracking-widest text-pro-blue mb-2">
                How TruthLens Works
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-pro-text">
                Built for speed, clarity, and real-world proof.
              </h2>
            </div>

            <div className="grid md:grid-cols-12 gap-5 sm:gap-6">
              {/* Bento Card 1 (Large) */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4 }}
                className="md:col-span-7 pro-card p-6 sm:p-8 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-pro-blue/10 border border-pro-blue/20 text-pro-blue flex items-center justify-center">
                    <Globe className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-pro-text">
                    Live Newsroom Cross-Referencing
                  </h3>
                  <p className="text-sm sm:text-base text-pro-sub leading-relaxed max-w-xl">
                    Every claim is checked against real-time reporting from Google News,
                    NewsAPI, and SerpAPI before a verdict is formed—giving you clickable
                    articles to read yourself.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-3 pt-4 border-t border-pro-border">
                  <div>
                    <p className="text-2xl sm:text-3xl font-extrabold text-pro-text">95%</p>
                    <p className="text-xs font-medium text-pro-sub">Accuracy</p>
                  </div>
                  <div>
                    <p className="text-2xl sm:text-3xl font-extrabold text-pro-text">&lt; 5s</p>
                    <p className="text-xs font-medium text-pro-sub">Check Time</p>
                  </div>
                  <div>
                    <p className="text-2xl sm:text-3xl font-extrabold text-pro-text">3-Tier</p>
                    <p className="text-xs font-medium text-pro-sub">Verification</p>
                  </div>
                </div>
              </motion.div>

              {/* Bento Card 2 */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: 0.06 }}
                className="md:col-span-5 pro-card p-6 sm:p-8 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-tech-lime/10 border border-tech-lime/20 text-tech-lime flex items-center justify-center">
                    <ScanText className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-pro-text">
                    Multilingual Screenshot OCR
                  </h3>
                  <p className="text-sm sm:text-base text-pro-sub leading-relaxed">
                    Upload any social media or news screenshot. Gemini Vision extracts
                    headlines in English, Nepali, Hindi, and regional scripts automatically.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {['English', 'नेपाली', 'हिन्दी', 'PNG / JPG / WEBP'].map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-lg text-xs font-semibold bg-pro-card border border-pro-border text-pro-text"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </motion.div>

              {/* Bento Card 3 */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="md:col-span-5 pro-card p-6 sm:p-8 space-y-3"
              >
                <div className="w-11 h-11 rounded-xl bg-tech-amber/10 border border-tech-amber/20 text-tech-amber flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-pro-text">
                  Dual AI + Fine-Tuned BERT Engine
                </h3>
                <p className="text-sm sm:text-base text-pro-sub leading-relaxed">
                  Combines contextual LLM reasoning with fine-tuned LIAR and WELFake BERT
                  models so verification stays reliable even under heavy load.
                </p>
              </motion.div>

              {/* Bento Card 4 */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: 0.14 }}
                className="md:col-span-7 pro-card p-6 sm:p-8 space-y-3"
              >
                <div className="w-11 h-11 rounded-xl bg-pro-blue/10 border border-pro-blue/20 text-pro-blue flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-pro-text">
                  Designed Comfortably for Ages 10 to 98+
                </h3>
                <p className="text-sm sm:text-base text-pro-sub leading-relaxed">
                  Plain-English verdicts, high-contrast colors, one-tap{' '}
                  <strong className="text-pro-text">Large Text</strong>, and{' '}
                  <strong className="text-pro-text">Calm Mode</strong> (to stop animations)
                  are always available in the bottom-right corner.
                </p>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ── 4 Ways to Spot Fake News ───────────────────────────────── */}
        <section
          id="literacy"
          className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 border-y border-pro-border/60 bg-pro-surface/50 scroll-mt-20"
        >
          <div className="max-w-7xl mx-auto">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-bold uppercase tracking-widest text-pro-blue mb-2">
                Media Literacy
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-pro-text">
                4 quick habits to spot fake news yourself.
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {tips.map((tip) => (
                <div key={tip.title} className="pro-card p-6 space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-pro-card border border-pro-border flex items-center justify-center text-pro-blue">
                    <tip.icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-pro-text">
                    {tip.title}
                  </h3>
                  <p className="text-sm text-pro-sub leading-relaxed">{tip.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Final CTA ──────────────────────────────────────────────── */}
        <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 text-center">
          <div className="max-w-2xl mx-auto space-y-5">
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-pro-text">
              Verify before you{' '}
              <span className="font-serif italic font-normal text-pro-blue">share.</span>
            </h2>
            <p className="text-base sm:text-lg text-pro-sub">
              Create a free account in seconds to check news headlines, articles, and
              screenshots.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <Link to="/register" className="btn-pro-accent !min-h-[50px] !px-8">
                <span>Create Free Account</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/login" className="btn-pro-ghost !min-h-[50px] !px-8">
                <span>Sign In</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-pro-border py-8 px-4 sm:px-6 lg:px-8 bg-pro-surface/40">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-pro-sub">
          <div className="flex items-center gap-2.5">
            <Logo size="sm" />
            <span>· Precision Fact-Checking</span>
          </div>
          <p className="text-xs sm:text-sm">
            Adjust text size, calm mode, or light/dark theme anytime in the top bar.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Home;
