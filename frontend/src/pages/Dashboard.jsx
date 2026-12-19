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
  ArrowUp,
  RotateCcw,
  Image as ImageIcon,
  FileText,
  CheckCircle2,
  Cpu,
} from 'lucide-react';

import Sidebar from '../components/dashboard/Sidebar';
import StatCard from '../components/dashboard/StatCard';
import ResultPanel from '../components/dashboard/ResultPanel';

const QUICK_EXAMPLES = [
  'NASA confirms water molecules found on the sunlit surface of the Moon',
  'SHOCKING: Drinking hot lemon water cures every virus in 24 hours!',
  'Share immediately: All ATMs nationwide will shut down tonight at midnight',
];

const Dashboard = () => {
  const { user } = useAuth();
  useTheme();
  const [activeTab, setActiveTab] = useState('analysis');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsSidebarOpen] = useState(false);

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
        resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [result]);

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
    } catch (err) {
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
    } catch (err) {
      setError('Could not complete the check. Please check your internet connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Unsupported format. Please upload a PNG, JPG, or WEBP image.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError('Image is too large. Maximum size is 5 MB.');
      e.target.value = '';
      return;
    }
    setError('');
    setResult(null);
    setSelectedImage(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleImageAnalyze = async () => {
    if (!selectedImage) {
      setError('Please select a screenshot or image first.');
      return;
    }
    setLoading(true);
    setError('');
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
    } catch (err) {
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
    if (mainContainer) mainContainer.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const canSubmit =
    !loading &&
    ((inputMode === 'text' && title.trim().length >= TITLE_MIN_LENGTH) ||
      (inputMode === 'image' && Boolean(selectedImage)));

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
        <div className="max-w-3xl mx-auto space-y-8 p-4 sm:p-8 md:p-10 pb-24">
          {/* Top Mobile Trigger + Greeting */}
          <header className="flex items-start justify-between gap-4 pt-1">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center bg-pro-surface border border-pro-border rounded-lg shrink-0"
            >
              <Menu className="w-5 h-5 text-pro-text" />
            </button>

            <div className="flex-1">
              <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-pro-text">
                {activeTab === 'analysis'
                  ? `Hello, ${user?.username || 'Reader'}`
                  : 'Saved history'}
              </h1>
              <p className="text-pro-sub text-sm sm:text-base mt-1">
                {activeTab === 'analysis'
                  ? 'What headline or screenshot would you like to verify?'
                  : 'Click any past check to load it back into the workspace.'}
              </p>
            </div>
          </header>

          <AnimatePresence mode="wait">
            {activeTab === 'analysis' ? (
              <motion.div
                key="analysis"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* Stats Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  <StatCard label="Stories Checked" value={stats?.total_checks || 0} icon={Cpu} />
                  <StatCard label="Likely Real" value={stats?.real_count || 0} color="green" icon={CheckCircle2} />
                  <StatCard label="Likely Fake" value={stats?.fake_count || 0} color="red" icon={AlertTriangle} />
                </div>

                {/* Claude-style Tactile Fact-Check Composer */}
                <div className="pro-card bg-pro-surface p-5 sm:p-6 space-y-4">
                  {error && (
                    <div
                      className="flex items-start gap-2.5 p-3.5 rounded-lg border border-tech-rose/25 bg-tech-rose/10 text-tech-rose text-sm font-medium"
                      role="status"
                      aria-live="polite"
                    >
                      <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {inputMode === 'text' ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="headline-input" className="text-xs font-medium text-pro-sub">
                          Headline or claim
                        </label>
                        <div className="flex items-center gap-3">
                          {(title || articleText) && (
                            <button
                              type="button"
                              onClick={() => {
                                setTitle('');
                                setArticleText('');
                                setResult(null);
                                setError('');
                              }}
                              className="inline-flex items-center gap-1 text-xs font-medium text-pro-sub hover:text-pro-text cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" /> Clear
                            </button>
                          )}
                          <span className="text-xs font-mono text-pro-sub">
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
                        placeholder="Paste a news headline or forwarded claim..."
                        maxLength={TITLE_MAX_LENGTH}
                        className="w-full bg-transparent text-base sm:text-lg font-medium text-pro-text placeholder:text-pro-sub/80 focus:outline-none py-1"
                      />

                      <textarea
                        id="article-input"
                        value={articleText}
                        onChange={(e) => {
                          setArticleText(e.target.value);
                          if (error) setError('');
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && e.ctrlKey && canSubmit && handleAnalyze()}
                        placeholder="Optional: paste the full article or message for extra context..."
                        className="w-full h-20 resize-none bg-pro-card/50 border border-pro-border rounded-xl p-3 text-sm text-pro-text placeholder:text-pro-sub/80 focus:outline-none focus:border-pro-blue"
                      />
                    </div>
                  ) : (
                    <div>
                      {!imagePreview ? (
                        <div
                          role="button"
                          tabIndex={0}
                          aria-label="Upload a news screenshot (PNG, JPG, or WEBP, max 5 MB)"
                          onClick={() => fileInputRef.current?.click()}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              fileInputRef.current?.click();
                            }
                          }}
                          className="border border-dashed border-pro-border rounded-xl p-8 sm:p-12 text-center cursor-pointer hover:bg-pro-card/40 transition-colors"
                        >
                          <Upload className="w-8 h-8 mx-auto text-pro-sub mb-3" />
                          <p className="text-sm sm:text-base font-medium text-pro-text mb-1">
                            Upload a news screenshot
                          </p>
                          <p className="text-xs text-pro-sub">
                            PNG, JPG, or WEBP up to 5 MB · Reads English, Nepali, Hindi &amp; more
                          </p>
                          <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleImageSelect}
                            accept={ALLOWED_IMAGE_TYPES.join(',')}
                            className="hidden"
                          />
                        </div>
                      ) : (
                        <div className="relative rounded-xl overflow-hidden border border-pro-border bg-pro-card/40 aspect-video flex items-center justify-center p-4">
                          <img
                            src={imagePreview}
                            alt="Uploaded news screenshot preview"
                            className="max-w-full max-h-full object-contain rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedImage(null);
                              setImagePreview(null);
                              setError('');
                            }}
                            aria-label="Remove uploaded image"
                            className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center bg-pro-surface border border-pro-border text-pro-text rounded-lg hover:text-tech-rose transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Bottom Composer Toolbar */}
                  <div className="pt-3 border-t border-pro-border flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleModeSwitch('text')}
                        className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          inputMode === 'text'
                            ? 'bg-pro-card text-pro-text'
                            : 'text-pro-sub hover:text-pro-text hover:bg-pro-card/50'
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Text</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleModeSwitch('image')}
                        className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          inputMode === 'image'
                            ? 'bg-pro-card text-pro-text'
                            : 'text-pro-sub hover:text-pro-text hover:bg-pro-card/50'
                        }`}
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Screenshot</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={inputMode === 'text' ? handleAnalyze : handleImageAnalyze}
                      disabled={!canSubmit}
                      className="btn-pro-accent !min-h-[44px] !px-4 !rounded-lg text-sm"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Checking...</span>
                        </>
                      ) : (
                        <>
                          <span>Check story</span>
                          <ArrowUp className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Quick Examples */}
                {inputMode === 'text' && !result && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-pro-sub">Try an example:</span>
                    {QUICK_EXAMPLES.map((example, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setTitle(example);
                          setError('');
                        }}
                        className="min-h-[44px] text-xs font-medium px-3.5 py-2 rounded-lg border border-pro-border bg-pro-surface hover:border-pro-sub/40 text-pro-sub hover:text-pro-text transition-colors truncate max-w-[260px] cursor-pointer"
                        title={example}
                      >
                        {example}
                      </button>
                    ))}
                  </div>
                )}

                {/* Result Section */}
                <div ref={resultsRef} className="scroll-mt-8">
                  <ResultPanel result={result} analysisTime={analysisTime} />
                </div>
              </motion.div>
            ) : (
              /* Saved History Tab */
              <motion.div
                key="history"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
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
