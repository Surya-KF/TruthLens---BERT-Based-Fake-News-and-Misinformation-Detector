import React from 'react';

export const TruthLensMark = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle
      cx="14.5"
      cy="14.5"
      r="8.5"
      stroke="currentColor"
      strokeWidth="2.1"
    />
    <path
      d="M20.75 20.75L26.5 26.5"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
    />
    <path
      d="M11.25 14.75L13.5 17L18 12"
      stroke="rgb(var(--color-accent1))"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Logo = ({ showWordmark = true, size = 'md', className = '' }) => {
  const sizes = {
    sm: { mark: 'w-5 h-5', text: 'text-lg' },
    md: { mark: 'w-6 h-6', text: 'text-xl sm:text-2xl' },
    lg: { mark: 'w-8 h-8', text: 'text-2xl sm:text-3xl' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <TruthLensMark className={`${s.mark} text-pro-text shrink-0`} />
      {showWordmark && (
        <span className={`font-serif ${s.text} font-semibold tracking-tight text-pro-text leading-none`}>
          TruthLens
        </span>
      )}
    </span>
  );
};

export default Logo;
