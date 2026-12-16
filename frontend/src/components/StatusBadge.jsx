import React from 'react';

const STYLES = {
  critical: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  high: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  medium: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  low: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  pending: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  verified: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  assigned: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
  accepted: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
  en_route: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  in_progress: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  completed: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  rejected: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  declined: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  available: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  low_stock: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  depleted: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  busy: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  offline: 'bg-slate-600/30 text-slate-300 border-slate-500/40',
  open: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
};

export default function StatusBadge({ value }) {
  const cls = STYLES[value] || 'bg-slate-700/60 text-slate-200 border-slate-600';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${cls}`}>
      {String(value || '').replace(/_/g, ' ')}
    </span>
  );
}
