import React from 'react';

export default function StatusBadge({ status }: { status: string }) {
  const normalized = (status || 'DRAFT').toUpperCase();

  const config: { [key: string]: { bg: string; text: string; border: string; dot: string } } = {
    PUBLISHED: {
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-400',
      border: 'border-emerald-500/20',
      dot: 'bg-emerald-400',
    },
    DRAFT: {
      bg: 'bg-amber-500/10',
      text: 'text-amber-400',
      border: 'border-amber-500/20',
      dot: 'bg-amber-400',
    },
    ARCHIVED: {
      bg: 'bg-rose-500/10',
      text: 'text-rose-400',
      border: 'border-rose-500/20',
      dot: 'bg-rose-400',
    },
  };

  const current = config[normalized] || config.DRAFT;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${current.bg} ${current.text} ${current.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${current.dot}`}></span>
      {normalized}
    </span>
  );
}
