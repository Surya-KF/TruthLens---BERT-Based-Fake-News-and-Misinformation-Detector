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

  if (!result || !result.probabilities) return null;

  const isFake = result.is_fake;
  const realPct = Math.round(result.probabilities.real * 100);
  const fakePct = Math.round(result.probabilities.fake * 100);
  const confidencePct = Math.round(result.confidence * 100);
  const StatusIcon = isFake ? ShieldAlert : CheckCircle2;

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

      {/* ── Plain-Language Reasoning ─────────────────────────────── */}
      <div className="pro-card bg-pro-surface p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-pro-blue/10 text-pro-blue flex items-center justify-center shrink-0">
            <Info className="w-4 h-4" />
          </div>
          <h3 className="text-base font-bold text-pro-text">Why we reached this verdict</h3>
        </div>
        <div className="text-sm sm:text-base text-pro-text/90 leading-relaxed bg-pro-card/45 border border-pro-border rounded-xl p-4">
          {result.reasoning ? (
            <p className="whitespace-pre-line">{result.reasoning}</p>
          ) : (
            <p className="text-pro-sub">
              Analysis completed based on language patterns and cross-referenced news reporting.
            </p>
          )}
        </div>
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
