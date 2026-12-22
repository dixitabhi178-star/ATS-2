import React, {useState} from 'react';
import {CheckCircle2, Info, AlertTriangle, X} from 'lucide-react';
import {useAts} from '../../context/AtsContext';

export function Avatar({
  initials,
  src,
  alt,
  size = 'md',
  tone = 'indigo',
}: {
  initials: string;
  src?: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  tone?: 'indigo' | 'emerald' | 'slate';
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const sizeClass = {
    sm: 'w-7 h-7 text-[11px]',
    md: 'w-9 h-9 text-xs',
    lg: 'w-11 h-11 text-sm',
    xl: 'w-14 h-14 text-base',
  }[size];
  const bgClass = {
    indigo: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/15',
    emerald: 'bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-600/15',
    slate: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-600/15',
  }[tone];

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-lg object-cover shrink-0 border border-slate-200/80`}
      />
    );
  }
  return (
    <div
      className={`${sizeClass} ${bgClass} rounded-lg font-semibold flex items-center justify-center shrink-0 select-none`}
      aria-label={alt}
    >
      {initials}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
  meta,
}: {
  title: string;
  subtitle?: string;
  meta?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-5 border-b border-slate-200/80">
      <div className="min-w-0">
        {meta && (
          <p className="text-xs font-medium text-slate-500 mb-1 tabular-nums">{meta}</p>
        )}
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">{subtitle}</p>
        )}
      </div>
      {action && <div className="flex items-center gap-2 shrink-0 flex-wrap">{action}</div>}
    </div>
  );
}

export function StatusText({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'positive' | 'info' | 'warning' | 'danger';
}) {
  const color = {
    neutral: 'text-slate-600',
    positive: 'text-emerald-700',
    info: 'text-blue-700',
    warning: 'text-amber-700',
    danger: 'text-rose-700',
  }[tone];
  return <span className={`text-xs font-semibold ${color} whitespace-nowrap`}>{label}</span>;
}

export function statusTone(
  status: string
): 'neutral' | 'positive' | 'info' | 'warning' | 'danger' {
  const s = status.toLowerCase();
  if (
    s.includes('signed') ||
    s.includes('paid') ||
    s.includes('placed') ||
    s.includes('started') ||
    s.includes('accepted') ||
    s.includes('completed') ||
    s.includes('passed') ||
    s.includes('closed won') ||
    s.includes('converted') ||
    s.includes('online now') ||
    s === 'open'
  ) {
    return 'positive';
  }
  if (
    s.includes('overdue') ||
    s.includes('rejected') ||
    s.includes('declined') ||
    s.includes('cancelled') ||
    s.includes('disqualified') ||
    s.includes('lost') ||
    s.includes('high')
  ) {
    return 'danger';
  }
  if (
    s.includes('pending') ||
    s.includes('due today') ||
    s.includes('review') ||
    s.includes('draft') ||
    s.includes('negotiat') ||
    s.includes('hold') ||
    s.includes('background')
  ) {
    return 'warning';
  }
  if (
    s.includes('interview') ||
    s.includes('shortlisted') ||
    s.includes('submitted') ||
    s.includes('qualified') ||
    s.includes('extended') ||
    s.includes('scheduled') ||
    s.includes('proposal')
  ) {
    return 'info';
  }
  return 'neutral';
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="text-sm text-slate-500 mt-1.5 max-w-md mx-auto leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-2xl',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-[1px] p-4"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900 truncate">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto flex-1 p-6">{children}</div>
      </div>
    </div>
  );
}

export function ToastStack() {
  const {toasts, dismissToast} = useAts();
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 w-80 max-w-[calc(100vw-2.5rem)]">
      {toasts.map((t) => {
        const Icon =
          t.tone === 'success'
            ? CheckCircle2
            : t.tone === 'warning'
            ? AlertTriangle
            : Info;
        const iconColor =
          t.tone === 'success'
            ? 'text-teal-600'
            : t.tone === 'warning'
            ? 'text-amber-600'
            : 'text-blue-600';
        return (
          <div
            key={t.id}
            className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-start gap-2.5 shadow-lg shadow-slate-900/5"
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
            <span className="text-xs font-medium text-slate-800 flex-1 leading-relaxed">
              {t.message}
            </span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function exportCsv(filename: string, rows: Record<string, string | number>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((r) =>
      headers
        .map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`)
        .join(',')
    ),
  ].join('\n');
  const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
