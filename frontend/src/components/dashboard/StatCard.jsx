import React from 'react';

const StatCard = React.memo(({ label, value, color = 'default', icon: Icon }) => {
  const valueColor =
    color === 'green'
      ? 'text-tech-lime'
      : color === 'red'
        ? 'text-tech-rose'
        : 'text-pro-text';

  const iconBg =
    color === 'green'
      ? 'bg-tech-lime/10 text-tech-lime border-tech-lime/20'
      : color === 'red'
        ? 'bg-tech-rose/10 text-tech-rose border-tech-rose/20'
        : 'bg-pro-blue/10 text-pro-blue border-pro-blue/20';

  return (
    <div className="pro-card px-4 sm:px-5 py-4 bg-pro-surface flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-pro-sub mb-1 truncate">{label}</p>
        <p className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${valueColor}`}>
          {value}
        </p>
      </div>
      {Icon && (
        <div
          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconBg}`}
        >
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
});

export default StatCard;
