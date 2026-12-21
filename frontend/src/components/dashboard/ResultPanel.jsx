import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  ShieldAlert,
  Clock,
  ChevronDown,
  ExternalLink,
  Newspaper,
  Info,
  AlertTriangle,
  Check,
  Copy,
  Lightbulb,
  Image as ImageIcon,
} from 'lucide-react';

const ResultGauge = ({ realPct, isFake }) => {
  const radius = 38;
  const circumference = Math.PI * radius;
  const progress = Math.max(4, Math.min(100, realPct));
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
          {realPct}%
        </span>
        <span className="block text-[11px] font-semibold text-pro-sub uppercase tracking-wider">
          Real Score
        </span>
      </div>
    </div>
  );
};

const ResultPanel = React.memo(({ result, analysisTime }) => {
  const [expandedSources, setExpandedSources] = useState(true);
  const [copied, setCopied] = useState(false);

  if (!result || !result.probabilities) return null;

  const isFake = result.is_fake;
  const realPct = Math.round(result.probabilities.real * 100);
  const fakePct = Math.round(result.probabilities.fake * 100);
  const confidencePct = Math.round(result.confidence * 100);
  const StatusIcon = isFake ? ShieldAlert : CheckCircle2;

  const details = result.reasoning_details;
  const summaryText =
    details?.summary ||
    result.reasoning ||
    'Analysis completed based on language patterns and cross-referenced news reporting.';
  const keyEvidence = details?.key_evidence || [];
  const redFlags = details?.red_flags || [];
  const recommendation = details?.recommendation;

  const handleCopySummary = async () => {
    const verdictLabel = isFake ? 'Likely Fake or Misleading' : 'Likely Real News';
    const lines = [
      `TruthLens Fact-Check: ${verdictLabel} (${confidencePct}% confidence)`,
      `Claim: "${result.text}"`,
      `Summary: ${summaryText}`,
    ];
    if (recommendation) {
      lines.push(`Advice: ${recommendation}`);
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-5"
    >
      {/* ── Optical Verdict Card ─────────────────────────────────── */}
      <div
        className={`pro-card bg-pro-surface p-6 sm:p-7 border-l-4 ${
          isFake ? 'border-l-tech-rose' : 'border-l-tech-lime'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <ResultGauge realPct={realPct} isFake={isFake} />

          <div className="flex-1 text-center sm:text-left space-y-2.5">
            <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2.5">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                    isFake
                      ? 'bg-tech-rose/10 text-tech-rose'
                      : 'bg-tech-lime/10 text-tech-lime'
                  }`}
                >
                  <StatusIcon className="w-4 h-4" />
                  {isFake ? 'Likely Fake or Misleading' : 'Likely Real News'}
                </span>

                <span className="text-xs font-semibold text-pro-sub">
                  {confidencePct}% Confidence
                </span>

                {analysisTime && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-pro-sub">
                    <Clock className="w-3.5 h-3.5" />
                    {analysisTime}s
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleCopySummary}
                aria-label="Copy fact-check summary"
                className="min-h-[44px] px-3.5 rounded-xl border border-pro-border bg-pro-card/60 hover:bg-pro-card text-xs font-semibold text-pro-text inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-tech-lime" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-pro-sub" />
                    <span>Copy summary</span>
                  </>
                )}
              </button>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold text-pro-text tracking-tight">
              {isFake
                ? 'Be cautious before believing or sharing this claim.'
                : 'This claim aligns with trustworthy news reporting.'}
            </h2>

            {/* Dual-Alignment Bar */}
            <div className="pt-1 space-y-1.5 max-w-lg mx-auto sm:mx-0">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-tech-lime">{realPct}% Likely Real</span>
                <span className="text-tech-rose">{fakePct}% Likely Fake</span>
              </div>
              <div className="h-2 w-full rounded-full bg-pro-card overflow-hidden flex">
                <div
                  className="h-full bg-tech-lime transition-all duration-500"
                  style={{ width: `${realPct}%` }}
                />
                <div
                  className="h-full bg-tech-rose transition-all duration-500"
                  style={{ width: `${fakePct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Extracted Screenshot Info (when from image) ─────────── */}
      {result.image_extraction?.title && (
        <div className="pro-card bg-pro-surface p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-pro-sub">
            <ImageIcon className="w-4 h-4 text-pro-blue" />
            <span>Text Extracted from Screenshot</span>
          </div>
          <p className="text-sm sm:text-base font-bold text-pro-text">
            “{result.image_extraction.title}”
          </p>
          {(result.image_extraction.source || result.image_extraction.date) && (
            <p className="text-xs font-medium text-pro-sub">
              {[result.image_extraction.source, result.image_extraction.date]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
        </div>
      )}

      {/* ── Detailed Reasoning Breakdown ─────────────────────────── */}
      <div className="pro-card bg-pro-surface p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-pro-blue/10 text-pro-blue flex items-center justify-center shrink-0">
              <Info className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-pro-text">
                Detailed Fact-Check Breakdown
              </h3>
              <p className="text-xs font-medium text-pro-sub">
                Evidence checked and signals found
              </p>
            </div>
          </div>
          {result.prediction_source && (
            <span className="px-2.5 py-1 rounded-lg bg-pro-card border border-pro-border text-xs font-semibold text-pro-sub">
              {result.prediction_source === 'gemini_ai'
                ? 'AI + Live News'
                : 'BERT Pattern Engine'}
            </span>
          )}
        </div>

        {/* Summary */}
        <div className="text-sm sm:text-base text-pro-text leading-relaxed bg-pro-card/45 border border-pro-border rounded-xl p-4">
          <p className="whitespace-pre-line">{summaryText}</p>
        </div>

        {/* Evidence & Red Flags Grid */}
        {(keyEvidence.length > 0 || redFlags.length > 0) && (
          <div className="grid sm:grid-cols-2 gap-4">
            {keyEvidence.length > 0 && (
              <div className="p-4 rounded-xl border border-pro-border bg-pro-card/30 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-tech-lime flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Key Evidence Checked
                </p>
                <ul className="space-y-2">
                  {keyEvidence.map((item, idx) => (
                    <li
                      key={idx}
                      className="text-sm text-pro-text flex items-start gap-2 leading-snug"
                    >
                      <Check className="w-4 h-4 text-tech-lime shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="p-4 rounded-xl border border-pro-border bg-pro-card/30 space-y-2.5">
              <p
                className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                  redFlags.length > 0 ? 'text-tech-rose' : 'text-pro-sub'
                }`}
              >
                <AlertTriangle className="w-4 h-4" />
                Red Flags &amp; Signals
              </p>
              {redFlags.length > 0 ? (
                <ul className="space-y-2">
                  {redFlags.map((flag, idx) => (
                    <li
                      key={idx}
                      className="text-sm text-pro-text flex items-start gap-2 leading-snug"
                    >
                      <AlertTriangle className="w-4 h-4 text-tech-rose shrink-0 mt-0.5" />
                      <span>{flag}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-pro-sub">
                  No major manipulation or clickbait red flags detected.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Reader Recommendation */}
        {recommendation && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-pro-blue/10 border border-pro-blue/20">
            <Lightbulb className="w-5 h-5 text-pro-blue shrink-0 mt-0.5" />
            <div className="text-sm text-pro-text leading-snug">
              <span className="font-bold">What to do next: </span>
              <span>{recommendation}</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Related News Articles ────────────────────────────────── */}
      {result.news_validation && (
        <div className="pro-card bg-pro-surface overflow-hidden">
          <button
            type="button"
            aria-expanded={expandedSources}
            onClick={() => setExpandedSources((prev) => !prev)}
            className="w-full min-h-[56px] flex items-center justify-between px-6 py-4 hover:bg-pro-card/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 text-left">
              <div className="w-9 h-9 rounded-lg bg-pro-card border border-pro-border flex items-center justify-center text-pro-blue shrink-0">
                <Newspaper className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-pro-text">
                  Related news reporting
                </h3>
                <p className="text-xs font-medium text-pro-sub mt-0.5">
                  {result.news_validation.verification_status}
                </p>
              </div>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-pro-sub transition-transform ${
                expandedSources ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence>
            {expandedSources && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="px-6 pb-5"
              >
                <div className="divide-y divide-pro-border border-t border-pro-border">
                  {result.news_validation.articles &&
                  result.news_validation.articles.length > 0 ? (
                    result.news_validation.articles.map((article, i) => (
                      <a
                        key={i}
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center justify-between gap-4 py-3.5 hover:bg-pro-card/30 -mx-2 px-2 rounded-lg transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm sm:text-base font-semibold text-pro-text group-hover:text-pro-blue transition-colors truncate">
                            {article.title}
                          </h4>
                          <div className="flex items-center gap-2.5 mt-1 text-xs text-pro-sub">
                            <span className="font-semibold text-pro-text">
                              {article.source}
                            </span>
                            <span>·</span>
                            <span>
                              {article.published_at
                                ? new Date(article.published_at).toLocaleDateString()
                                : 'Recent'}
                            </span>
                          </div>
                        </div>
                        <ExternalLink className="w-4 h-4 text-pro-sub group-hover:text-pro-blue shrink-0" />
                      </a>
                    ))
                  ) : (
                    <p className="py-5 text-center text-sm text-pro-sub">
                      No matching external news articles were found for this claim.
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
});

export default ResultPanel;
