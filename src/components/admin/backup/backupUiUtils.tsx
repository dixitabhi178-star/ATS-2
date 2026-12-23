import React from 'react';

export const bkInputCls =
  'w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-900';

export const bkLabelCls = 'block text-[11px] font-semibold text-slate-600 mb-1';

export function formatSizeMb(mb: number): string {
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(2)} GB`;
  }
  return `${mb.toFixed(mb < 10 ? 1 : 0)} MB`;
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}

export function backupBadgeClass(status: string): string {
  switch (status) {
    case 'Success':
    case 'Verified':
    case 'Passed':
    case 'Connected':
    case 'Protected':
    case 'Completed':
    case 'Synced':
    case 'Yes':
    case 'AES-256 + KMS':
    case 'AES-256 Enabled':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Pending':
    case 'Warning':
    case 'Degraded':
    case 'Restricted':
    case 'In Progress':
    case 'Running':
    case 'Rolled Back':
    case 'Archived':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Failed':
    case 'Verification Failed':
    case 'Disconnected':
    case 'Issue Found':
    case 'Critical':
    case 'No':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'High':
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'Info':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

export function StatusBadge({label}: {label: string}) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${backupBadgeClass(
        label
      )}`}
    >
      {label}
    </span>
  );
}

export function nowTimestamp(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const sec = String(d.getSeconds()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}:${sec}`;
}

export async function computeSha256(text: string): Promise<string> {
  try {
    if (window.crypto?.subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(text);
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback deterministic hash if subtle crypto unavailable
  }
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0').repeat(8);
}
