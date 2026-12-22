import {
  DiceCreditAllocation,
  DiceCreditSettings,
  RoleAccount,
} from '../types/ats';

export function getAvailableCredits(alloc: DiceCreditAllocation | null | undefined): number {
  if (!alloc) return 0;
  return Math.max(0, alloc.allocatedCredits - alloc.usedCredits);
}

export function isAllocationExpired(
  alloc: DiceCreditAllocation | null | undefined,
  todayIso: string = new Date().toISOString().slice(0, 10)
): boolean {
  if (!alloc) return false;
  if (alloc.status === 'Expired') return true;
  if (!alloc.validUntil) return false;
  return alloc.validUntil < todayIso;
}

export function getEffectiveCreditStatus(
  alloc: DiceCreditAllocation | null | undefined,
  lowThresholdPercent: number = 20
): 'Active' | 'Low Balance' | 'Exhausted' | 'Expired' | 'Suspended' | 'Inactive' {
  if (!alloc) return 'Inactive';
  if (alloc.status === 'Suspended') return 'Suspended';
  if (alloc.status === 'Inactive') return 'Inactive';
  if (isAllocationExpired(alloc)) return 'Expired';
  const remaining = getAvailableCredits(alloc);
  if (remaining <= 0) return 'Exhausted';
  const pct = alloc.allocatedCredits > 0 ? (remaining / alloc.allocatedCredits) * 100 : 0;
  if (pct <= lowThresholdPercent) return 'Low Balance';
  return 'Active';
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function canModifyDiceCredits(
  user: RoleAccount | null,
  settings: DiceCreditSettings
): boolean {
  if (!user) return false;
  if (user.id === 'admin' || user.id === 'super-admin') return true;
  if (user.id === 'rec-manager' && settings.allowRecManagerModify) return true;
  if (user.id === 'team-lead' && settings.allowTeamLeadModify) return true;
  return false;
}

export function canViewTeamDiceCredits(user: RoleAccount | null): boolean {
  if (!user) return false;
  return (
    user.id === 'admin' ||
    user.id === 'super-admin' ||
    user.id === 'rec-manager' ||
    user.id === 'team-lead'
  );
}

export function findAllocationForCurrentUser(
  allocations: DiceCreditAllocation[],
  currentUser: RoleAccount | null,
  activeManagedEmail?: string | null
): DiceCreditAllocation | null {
  if (!allocations.length) return null;
  if (activeManagedEmail) {
    const byEmail = allocations.find(
      (a) => a.email && a.email.toLowerCase() === activeManagedEmail.toLowerCase()
    );
    if (byEmail) return byEmail;
  }
  if (!currentUser) return allocations[0];
  const byName = allocations.find(
    (a) => a.recruiterName.toLowerCase() === currentUser.name.toLowerCase()
  );
  if (byName) return byName;
  const byId = allocations.find(
    (a) => a.recruiterId === currentUser.id || a.employeeId.toLowerCase() === currentUser.id.toLowerCase()
  );
  if (byId) return byId;
  // Default demo Recruiter role links to REC001 (Rahul Sharma)
  if (currentUser.id === 'recruiter') {
    return allocations.find((a) => a.employeeId === 'REC001') || allocations[0];
  }
  return null;
}

export function endOfMonthIso(baseDateIso?: string): string {
  const dt = baseDateIso ? new Date(`${baseDateIso}T00:00:00`) : new Date();
  const lastDay = new Date(dt.getFullYear(), dt.getMonth() + 1, 0);
  const y = lastDay.getFullYear();
  const m = String(lastDay.getMonth() + 1).padStart(2, '0');
  const d = String(lastDay.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function startOfMonthIso(baseDateIso?: string): string {
  const dt = baseDateIso ? new Date(`${baseDateIso}T00:00:00`) : new Date();
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

export function makeCreditIdempotencyKey(
  prefix: 'search' | 'view' | 'download' | 'contact' | 'alloc' | 'refund',
  recruiterId: string,
  target: string
): string {
  const cleanTarget = target.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 64);
  return `${prefix}:${recruiterId}:${cleanTarget}`;
}
