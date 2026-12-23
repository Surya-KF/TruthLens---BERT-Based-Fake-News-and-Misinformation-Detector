import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { predictionAPI, authAPI } from '../api';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Loader2,
  Upload,
  X,
  ChevronRight,
  Menu,
  Search,
  RotateCcw,
  Image as ImageIcon,
  FileText,
  CheckCircle2,
  Cpu,
  ClipboardPaste,
  ScanText,
  Globe,
  ShieldCheck,
  MapPin,
} from 'lucide-react';

import Sidebar from '../components/dashboard/Sidebar';
import StatCard from '../components/dashboard/StatCard';
import ResultPanel from '../components/dashboard/ResultPanel';

const getTimeGreeting = (timeZone) => {
  try {
    const hourStr = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hour12: false,
      ...(timeZone ? { timeZone } : {}),
    }).format(new Date());
    const hour = parseInt(hourStr, 10);
    if (!Number.isNaN(hour)) {
      if (hour < 12) return 'Good morning';
      if (hour < 17) return 'Good afternoon';
      return 'Good evening';
    }
  } catch {
    // Fallback to local clock
  }
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const getTimezoneCity = () => {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const parts = tz.split('/');
    const rawCity = parts[parts.length - 1] || '';
    return rawCity.replace(/_/g, ' ').trim();
  } catch {
    return '';
  }
};

const GREETING_PREFS_KEY = 'truthlens_greeting_prefs';

const readGreetingPrefs = () => {
  try {
    const raw = localStorage.getItem(GREETING_PREFS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const QUICK_EXAMPLES = [
  {
    tag: 'Science',
    text: 'NASA confirms water molecules found on the sunlit surface of the Moon',
  },
  {
    tag: 'Health Hoax',
    text: 'SHOCKING: Drinking hot lemon water cures every virus in 24 hours!',
  },
  {
    tag: 'Rumor',
    text: 'Share immediately: All ATMs nationwide will shut down tonight at midnight',
  },
];

const Dashboard = () => {
  const { user } = useAuth();
  const { calmMode } = useTheme();
  const [activeTab, setActiveTab] = useState('analysis');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsSidebarOpen] = useState(false);
  const [greetingPrefs, setGreetingPrefs] = useState(() => readGreetingPrefs());
  const [showLocationEditor, setShowLocationEditor] = useState(false);
  const [manualCityInput, setManualCityInput] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');

  const [title, setTitle] = useState('');
  const [articleText, setArticleText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [analysisTime, setAnalysisTime] = useState(null);

  const [inputMode, setInputMode] = useState('text');
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const resultsRef = useRef(null);

  const TITLE_MIN_LENGTH = 5;
  const TITLE_MAX_LENGTH = 140;
  const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
  const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

  useEffect(() => {
    loadStats();
    loadHistory();

    if (window.innerWidth < 1280) {
      setIsSidebarCollapsed(true);
    }
  }, []);

  const saveGreetingPrefs = (prefs) => {
    setGreetingPrefs(prefs);
    try {
      localStorage.setItem(GREETING_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  };

  const handleRequestDeviceLocation = () => {
    setGeoError('');
    if (!navigator.geolocation) {
      setGeoError('Location is not supported by this browser. You can enter your city instead.');
      setShowLocationEditor(true);
      return;
    }

    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        let city = getTimezoneCity();
        let country = '';
        try {
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
          );
          if (res.ok) {
            const data = await res.json();
            city = data.city || data.locality || data.principalSubdivision || city;
            country = data.countryName || '';
          }
        } catch {
          // Fall back to timezone city
        }
        saveGreetingPrefs({
          mode: 'enabled',
          city,
          country,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
        });
        setGeoLoading(false);
        setShowLocationEditor(false);
      },
      () => {
        setGeoLoading(false);
        setGeoError('Location permission was declined. You can type your city below instead.');
        setShowLocationEditor(true);
      },
      { timeout: 8000, maximumAge: 600000 }
    );
  };

  const handleSaveManualCity = (e) => {
    e.preventDefault();
    const cleaned = manualCityInput.trim();
    if (!cleaned) return;
    saveGreetingPrefs({
      mode: 'enabled',
      city: cleaned,
      country: '',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
    });
    setManualCityInput('');
    setShowLocationEditor(false);
    setGeoError('');
  };

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setIsSidebarOpen(false);
      } else if (window.innerWidth < 1280) {
        setIsSidebarCollapsed(true);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (result && resultsRef.current) {
      const timer = setTimeout(() => {
        resultsRef.current.scrollIntoView({
          behavior: calmMode ? 'auto' : 'smooth',
          block: 'start',
        });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [result, calmMode]);

  // Support Ctrl+V pasting an image directly when in Screenshot mode
  useEffect(() => {
    if (inputMode !== 'image' || activeTab !== 'analysis') return;
    const handlePaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) processImageFile(file);
          break;
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [inputMode, activeTab]);

  const handleModeSwitch = (mode) => {
    if (mode === inputMode) return;
    setInputMode(mode);
    setResult(null);
    setError('');
  };

  const loadStats = async () => {
    try {
      const response = await authAPI.getStats();
      setStats(response.data);
    } catch {
      setStats({ total_checks: 0, real_count: 0, fake_count: 0 });
    }
  };

  const loadHistory = async () => {
    setHistoryLoading(true);
    try {
      const response = await authAPI.getHistory(20);
      setHistory(response.data.predictions || []);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleAnalyze = async () => {
    const normalizedTitle = title.trim();
    const normalizedArticle = articleText.trim();
    if (!normalizedTitle || normalizedTitle.length < TITLE_MIN_LENGTH) {
      setError(`Please enter at least ${TITLE_MIN_LENGTH} characters.`);
      return;
    }
    setError('');
    setLoading(true);
    setResult(null);
    const startTime = Date.now();
    try {
      const response = await predictionAPI.predict(normalizedTitle, normalizedArticle || null);
      setResult(response.data);
      setAnalysisTime(((Date.now() - startTime) / 1000).toFixed(1));
      loadStats();
      loadHistory();
    } catch {
      setError('Could not complete the check. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const processImageFile = (file) => {
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Unsupported format. Please upload a PNG, JPG, or WEBP image.');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError('Image is too large. Maximum size is 5 MB.');
      return;
    }
    setError('');
    setResult(null);
    setSelectedImage(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) processImageFile(file);
    e.target.value = '';
  };

  const handleImageAnalyze = async () => {
    if (!selectedImage) {
      setError('Please select a screenshot or image first.');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    const startTime = Date.now();
    try {
      const base64 = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(selectedImage);
      });
      const response = await predictionAPI.imagePredict(base64, selectedImage.type);
      setResult(response.data);
      setAnalysisTime(((Date.now() - startTime) / 1000).toFixed(1));
      loadStats();
      loadHistory();
    } catch {
      setError('Could not read text from this image. Please try a clearer screenshot.');
    } finally {
      setLoading(false);
    }
  };

  const handleHistoryPrefill = (item) => {
    setTitle(item.text || '');
    setInputMode('text');
    setActiveTab('analysis');
    setResult(null);
    const mainContainer = document.querySelector('main');
    if (mainContainer) mainContainer.scrollTo({ top: 0, behavior: calmMode ? 'auto' : 'smooth' });
  };

  const canSubmit =
    !loading &&
    ((inputMode === 'text' && title.trim().length >= TITLE_MIN_LENGTH) ||
      (inputMode === 'image' && Boolean(selectedImage)));

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="min-h-[100dvh] h-[100dvh] bg-pro-bg text-pro-text flex font-sans overflow-hidden relative">
      <a href="#dashboard-main" className="skip-link">
        Skip to main content
      </a>

      <Sidebar
        isCollapsed={isSidebarCollapsed}
        toggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isMobileOpen={isMobileSidebarOpen}
        closeMobile={() => setIsSidebarOpen(false)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      <AnimatePresence>
        {isMobileSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      <motion.main
        id="dashboard-main"
        initial={false}
        animate={{
          paddingLeft: isSidebarCollapsed
            ? typeof window !== 'undefined' && window.innerWidth < 1024
              ? 0
              : 76
            : typeof window !== 'undefined' && window.innerWidth < 1024
              ? 0
              : 256,
        }}
        transition={{ type: 'spring', damping: 28, stiffness: 260 }}
        className="flex-1 h-screen lg:h-[100dvh] overflow-y-auto relative z-10 w-full custom-scrollbar"
      >
        <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8 p-4 sm:p-8 lg:p-10 pb-24">
          {/* Header */}
          <header className="flex items-start justify-between gap-4 pt-1">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center bg-pro-surface border border-pro-border rounded-xl shrink-0"
            >
              <Menu className="w-5 h-5 text-pro-text" />
            </button>

            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-pro-text">
                  {activeTab === 'analysis' ? (
                    <>
                      {getTimeGreeting(greetingPrefs?.timezone)}
                      {greetingPrefs?.mode === 'enabled' && greetingPrefs.city
                        ? ` from ${greetingPrefs.city}`
                        : ''}
                      ,{' '}
                      <span className="font-black text-pro-blue uppercase">
                        {user?.username || 'Reader'}
                      </span>
                    </>
                  ) : (
                    'Saved Check History'
                  )}
                </h1>
                {activeTab === 'analysis' && greetingPrefs?.mode === 'enabled' && greetingPrefs.city && (
                  <button
                    type="button"
                    onClick={() => {
                      setManualCityInput(greetingPrefs.city || '');
                      setShowLocationEditor((prev) => !prev);
                    }}
                    title="Change or turn off personalized location greeting"
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pro-card border border-pro-border hover:border-pro-blue/50 text-xs font-semibold text-pro-sub hover:text-pro-text transition-colors cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-pro-blue shrink-0" />
                    <span>
                      {[greetingPrefs.city, greetingPrefs.country].filter(Boolean).join(', ')}
                    </span>
                  </button>
                )}
              </div>
              <p className="text-pro-sub text-sm sm:text-base mt-1.5">
                {activeTab === 'analysis'
                  ? 'Fact-Check Workbench — verify any news headline or screenshot against live reporting.'
                  : 'Select any past check below to re-run or inspect it.'}
              </p>
            </div>
          </header>

          {/* Ask User for Personalized Local Greeting */}
          {activeTab === 'analysis' && (greetingPrefs === null || showLocationEditor) && (
            <div className="pro-card bg-pro-surface p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-pro-blue/10 text-pro-blue flex items-center justify-center shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-pro-text">
                      Personalize your greeting with your local location?
                    </p>
                    <p className="text-xs text-pro-sub mt-0.5">
                      Show your city and local time-of-day greeting on this device only.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleRequestDeviceLocation}
                    disabled={geoLoading}
                    className="btn-pro-accent !min-h-[44px] !px-4 text-xs"
                  >
                    {geoLoading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Detecting...</span>
                      </>
                    ) : (
                      <span>Use my location</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLocationEditor((prev) => !prev)}
                    className="btn-pro-ghost !min-h-[44px] !px-3.5 text-xs"
                  >
                    Enter city
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      saveGreetingPrefs({ mode: 'off' });
                      setShowLocationEditor(false);
                      setGeoError('');
                    }}
                    className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-pro-sub hover:text-pro-text hover:bg-pro-card transition-colors cursor-pointer"
                  >
                    No thanks
                  </button>
                </div>
              </div>

              {geoError && (
                <p className="text-xs font-medium text-tech-rose">{geoError}</p>
              )}

              {showLocationEditor && (
                <form onSubmit={handleSaveManualCity} className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    value={manualCityInput}
                    onChange={(e) => setManualCityInput(e.target.value)}
                    placeholder="Enter your city (e.g. Kathmandu, London, Pokhara)..."
                    className="input-pro !min-h-[44px] text-sm flex-1"
                    maxLength={60}
                  />
                  <button
                    type="submit"
                    disabled={!manualCityInput.trim()}
                    className="btn-pro !min-h-[44px] !px-4 text-xs shrink-0"
                  >
                    Save city
                  </button>
                </form>
              )}
            </div>
          )}

          <AnimatePresence mode="wait">
            {activeTab === 'analysis' ? (
              <motion.div
                key="analysis"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-6"
              >
                {/* Stats Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  <StatCard label="Stories Checked" value={stats?.total_checks || 0} icon={Cpu} />
                  <StatCard label="Likely Real" value={stats?.real_count || 0} color="green" icon={CheckCircle2} />
                  <StatCard label="Likely Fake" value={stats?.fake_count || 0} color="red" icon={AlertTriangle} />
                </div>

                {/* Fact-Check Workbench Card */}
                <div className="pro-card bg-pro-surface overflow-hidden">
                  {/* Top Segmented Mode Tabs */}
                  <div
                    className="grid grid-cols-2 border-b border-pro-border bg-pro-card/40"
                    role="tablist"
                    aria-label="Verification input method"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={inputMode === 'text'}
                      onClick={() => handleModeSwitch('text')}
                      className={`relative min-h-[56px] px-4 py-3 flex items-center justify-center sm:justify-start gap-3 text-left transition-colors cursor-pointer ${
                        inputMode === 'text'
                          ? 'bg-pro-surface text-pro-text'
                          : 'text-pro-sub hover:text-pro-text hover:bg-pro-surface/50'
                      }`}
                    >
                      {inputMode === 'text' && (
                        <motion.div
                          layoutId="workbench-tab-indicator"
                          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                          className="absolute bottom-0 inset-x-0 h-0.5 bg-pro-text"
                        />
                      )}
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          inputMode === 'text'
                            ? 'bg-pro-text text-pro-bg'
                            : 'bg-pro-card text-pro-sub'
                        }`}
                      >
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-sm font-bold leading-tight">
                          Headline or Text
                        </span>
                        <span className="hidden sm:block text-xs text-pro-sub mt-0.5">
                          Paste a claim or forwarded message
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={inputMode === 'image'}
                      onClick={() => handleModeSwitch('image')}
                      className={`relative min-h-[56px] px-4 py-3 flex items-center justify-center sm:justify-start gap-3 text-left transition-colors cursor-pointer ${
                        inputMode === 'image'
                          ? 'bg-pro-surface text-pro-text'
                          : 'text-pro-sub hover:text-pro-text hover:bg-pro-surface/50'
                      }`}
                    >
                      {inputMode === 'image' && (
                        <motion.div
                          layoutId="workbench-tab-indicator"
                          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                          className="absolute bottom-0 inset-x-0 h-0.5 bg-pro-text"
                        />
                      )}
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          inputMode === 'image'
                            ? 'bg-pro-text text-pro-bg'
                            : 'bg-pro-card text-pro-sub'
                        }`}
                      >
                        <ImageIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-sm font-bold leading-tight">
                          News Screenshot
                        </span>
                        <span className="hidden sm:block text-xs text-pro-sub mt-0.5">
                          Upload or paste a photo (OCR)
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* Workbench Body */}
                  <div className="p-5 sm:p-7 space-y-5">
                    {error && (
                      <div
                        className="flex items-start gap-2.5 p-3.5 rounded-xl border border-tech-rose/25 bg-tech-rose/10 text-tech-rose text-sm font-medium"
                        role="status"
                        aria-live="polite"
                      >
                        <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                        <span>{error}</span>
                      </div>
                    )}

                    {inputMode === 'text' ? (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor="headline-input"
                              className="text-sm font-bold text-pro-text"
                            >
                              News Headline or Claim
                            </label>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const clip = await navigator.clipboard.readText();
                                    if (clip) {
                                      setTitle(clip.trim().slice(0, TITLE_MAX_LENGTH));
                                      setError('');
                                    }
                                  } catch {
                                    setError('Clipboard access blocked. Please paste manually.');
                                  }
                                }}
                                className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-pro-sub hover:text-pro-text rounded-lg hover:bg-pro-card transition-colors cursor-pointer"
                              >
                                <ClipboardPaste className="w-3.5 h-3.5" /> Paste
                              </button>
                              {(title || articleText) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTitle('');
                                    setArticleText('');
                                    setResult(null);
                                    setError('');
                                  }}
                                  className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-pro-sub hover:text-pro-text rounded-lg hover:bg-pro-card transition-colors cursor-pointer"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" /> Clear
                                </button>
                              )}
                              <span className="text-xs font-mono text-pro-sub pl-1">
                                {title.trim().length}/{TITLE_MAX_LENGTH}
                              </span>
                            </div>
                          </div>

                          <input
                            id="headline-input"
                            type="text"
                            value={title}
                            onChange={(e) => {
                              setTitle(e.target.value.slice(0, TITLE_MAX_LENGTH));
                              if (error) setError('');
                            }}
                            onKeyDown={(e) => e.key === 'Enter' && canSubmit && handleAnalyze()}
                            placeholder="e.g. NASA confirms water molecules on the sunlit Moon..."
                            maxLength={TITLE_MAX_LENGTH}
                            className="input-pro text-base font-medium"
                          />
                        </div>

                        <div className="space-y-2">
                          <label
                            htmlFor="article-input"
                            className="block text-sm font-semibold text-pro-sub"
                          >
                            Full Story or Forwarded Message{' '}
                            <span className="font-normal">(optional — adds context)</span>
                          </label>
                          <textarea
                            id="article-input"
                            value={articleText}
                            onChange={(e) => {
                              setArticleText(e.target.value);
                              if (error) setError('');
                            }}
                            onKeyDown={(e) =>
                              e.key === 'Enter' && e.ctrlKey && canSubmit && handleAnalyze()
                            }
                            placeholder="Paste the rest of the article or social media post if available..."
                            className="input-pro h-24 resize-none text-sm"
                          />
                        </div>

                        {/* Sample Claims + Submit Row */}
                        <div className="pt-2 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-pro-sub">
                              Samples:
                            </span>
                            {QUICK_EXAMPLES.map((ex) => (
                              <button
                                key={ex.tag}
                                type="button"
                                onClick={() => {
                                  setTitle(ex.text);
                                  setError('');
                                }}
                                title={ex.text}
                                className="min-h-[44px] px-3 py-1.5 rounded-lg border border-pro-border bg-pro-card/60 hover:bg-pro-card hover:border-pro-blue/40 text-xs font-semibold text-pro-text transition-colors cursor-pointer"
                              >
                                {ex.tag}
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={handleAnalyze}
                            disabled={!canSubmit}
                            className="btn-pro-accent !min-h-[48px] !px-6 w-full lg:w-auto shrink-0"
                          >
                            {loading ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Verifying...</span>
                              </>
                            ) : (
                              <>
                                <Search className="w-4 h-4" />
                                <span>Verify Claim</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Screenshot Verification Mode */
                      <div>
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleImageSelect}
                          accept={ALLOWED_IMAGE_TYPES.join(',')}
                          className="hidden"
                        />

                        {!imagePreview ? (
                          <div
                            role="button"
                            tabIndex={0}
                            aria-label="Upload or drop a news screenshot (PNG, JPG, or WEBP, max 5 MB)"
                            onClick={() => fileInputRef.current?.click()}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                fileInputRef.current?.click();
                              }
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={(e) => {
                              e.preventDefault();
                              setIsDragging(false);
                              const dropped = e.dataTransfer.files?.[0];
                              if (dropped) processImageFile(dropped);
                            }}
                            className={`border-2 border-dashed rounded-2xl p-8 sm:p-14 text-center cursor-pointer transition-all ${
                              isDragging
                                ? 'border-pro-blue bg-pro-blue/10'
                                : 'border-pro-border hover:border-pro-blue/50 hover:bg-pro-card/40'
                            }`}
                          >
                            <div className="w-12 h-12 rounded-2xl bg-pro-blue/10 text-pro-blue flex items-center justify-center mx-auto mb-4">
                              <Upload className="w-6 h-6" />
                            </div>
                            <p className="text-base sm:text-lg font-bold text-pro-text mb-1">
                              Drop a news screenshot here, click to browse, or press Ctrl+V
                            </p>
                            <p className="text-xs sm:text-sm text-pro-sub mb-4">
                              Supports PNG, JPG, and WEBP up to 5 MB
                            </p>
                            <div className="flex flex-wrap justify-center gap-2">
                              {['English', 'नेपाली', 'हिन्दी', 'Multilingual OCR'].map((lang) => (
                                <span
                                  key={lang}
                                  className="px-2.5 py-1 rounded-md text-xs font-semibold bg-pro-card border border-pro-border text-pro-sub"
                                >
                                  {lang}
                                </span>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="grid md:grid-cols-12 gap-6 items-center">
                            {/* Left: Framed Screenshot Preview */}
                            <div className="md:col-span-7 space-y-3">
                              <div className="relative rounded-2xl overflow-hidden border border-pro-border bg-pro-card/50 aspect-video flex items-center justify-center p-3">
                                <img
                                  src={imagePreview}
                                  alt="Uploaded news screenshot preview"
                                  className="max-w-full max-h-full object-contain rounded-lg"
                                />
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-pro-sub">
                                <span className="font-medium truncate max-w-[260px]">
                                  {selectedImage?.name} ({formatFileSize(selectedImage?.size)})
                                </span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="min-h-[44px] px-3 rounded-lg border border-pro-border bg-pro-card/60 hover:bg-pro-card text-pro-text font-semibold cursor-pointer"
                                  >
                                    Change image
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedImage(null);
                                      setImagePreview(null);
                                      setError('');
                                    }}
                                    aria-label="Remove uploaded image"
                                    className="min-h-[44px] px-3 rounded-lg border border-pro-border bg-pro-card/60 hover:text-tech-rose text-pro-sub font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" /> Remove
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Right: Verification Summary & Action */}
                            <div className="md:col-span-5 space-y-4">
                              <div className="p-4 rounded-xl bg-pro-card/50 border border-pro-border space-y-3">
                                <p className="text-xs font-bold uppercase tracking-wider text-pro-sub">
                                  Screenshot Pipeline
                                </p>
                                <div className="space-y-2.5 text-sm text-pro-text">
                                  <div className="flex items-center gap-2.5">
                                    <ScanText className="w-4 h-4 text-pro-blue shrink-0" />
                                    <span>Extract headline &amp; source via Vision OCR</span>
                                  </div>
                                  <div className="flex items-center gap-2.5">
                                    <Globe className="w-4 h-4 text-pro-blue shrink-0" />
                                    <span>Cross-check against live newsrooms</span>
                                  </div>
                                  <div className="flex items-center gap-2.5">
                                    <ShieldCheck className="w-4 h-4 text-pro-blue shrink-0" />
                                    <span>Deliver verdict, red flags &amp; sources</span>
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={handleImageAnalyze}
                                disabled={!canSubmit}
                                className="btn-pro-accent !min-h-[50px] w-full"
                              >
                                {loading ? (
                                  <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    <span>Reading &amp; Verifying...</span>
                                  </>
                                ) : (
                                  <>
                                    <ScanText className="w-4 h-4" />
                                    <span>Scan &amp; Verify Screenshot</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Sleek Animated Progress Bar during verification */}
                  {loading && (
                    <div
                      className="relative overflow-hidden px-5 sm:px-7 py-3.5 border-t border-pro-border bg-pro-card/40 flex items-center gap-3"
                      role="status"
                      aria-live="polite"
                    >
                      <motion.div
                        initial={{ x: '-100%' }}
                        animate={{ x: '250%' }}
                        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                        className="pointer-events-none absolute top-0 left-0 h-0.5 w-1/3 bg-tech-lime"
                      />
                      <Loader2 className="w-4 h-4 text-tech-lime animate-spin shrink-0" />
                      <p className="text-xs sm:text-sm font-semibold text-pro-text">
                        {inputMode === 'image'
                          ? 'Extracting text from screenshot and checking live news sources…'
                          : 'Searching live news reporting and analyzing claim…'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Result Section */}
                <div ref={resultsRef} className="scroll-mt-8">
                  <ResultPanel result={result} analysisTime={analysisTime} />
                </div>
              </motion.div>
            ) : (
              /* Saved History Tab */
              <motion.div
                key="history"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
              >
                <div className="pro-card bg-pro-surface overflow-hidden">
                  {historyLoading ? (
                    <div className="p-6 space-y-3">
                      {[...Array(4)].map((_, i) => (
                        <div
                          key={i}
                          className="h-16 bg-pro-card/60 rounded-lg animate-pulse"
                        />
                      ))}
                    </div>
                  ) : history.length > 0 ? (
                    <div className="divide-y divide-pro-border">
                      {history.map((item, i) => (
                        <div
                          key={i}
                          onClick={() => handleHistoryPrefill(item)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleHistoryPrefill(item);
                            }
                          }}
                          className="group px-5 sm:px-6 py-4 hover:bg-pro-card/40 transition-colors cursor-pointer flex items-center justify-between gap-4"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm sm:text-base font-medium text-pro-text truncate mb-1">
                              {item.text}
                            </p>
                            <div className="flex items-center gap-2.5 text-xs">
                              <span
                                className={`font-semibold ${
                                  item.is_fake ? 'text-tech-rose' : 'text-tech-lime'
                                }`}
                              >
                                {item.prediction}
                              </span>
                              <span className="text-pro-sub">·</span>
                              <span className="text-pro-sub">
                                {(item.confidence * 100).toFixed(0)}% confidence
                              </span>
                              <span className="text-pro-sub">·</span>
                              <span className="text-pro-sub">
                                {new Date(item.created_at).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-pro-sub group-hover:text-pro-text shrink-0 transition-colors" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-16 px-6">
                      <p className="text-base font-medium text-pro-text">No saved checks yet</p>
                      <p className="text-sm text-pro-sub mt-1">
                        Check a headline or screenshot and it will appear here.
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.main>
    </div>
  );
};

export default Dashboard;
