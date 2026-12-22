import {JobRequirement, RoleAccount} from '../types/ats';

export function isRecruiterRole(user: RoleAccount | null): boolean {
  if (!user) return false;
  const id = (user.id || '').toLowerCase();
  const role = (user.role || '').toLowerCase();
  return id === 'recruiter' || role === 'recruiter';
}

export function isJobAssignedToUser(req: JobRequirement, user: RoleAccount | null): boolean {
  if (!user) return false;
  const assignedName = (req.assignedRecruiter || '').trim().toLowerCase();
  const assignedId = (req.assignedRecruiterId || '').trim().toLowerCase();
  const assignedList = (req.assignedRecruiters || []).map((n) => n.trim().toLowerCase());

  if (!assignedName && !assignedId && assignedList.length === 0) return false;
  if (assignedName === 'unassigned') return false;

  const userName = (user.name || '').trim().toLowerCase();
  const userId = (user.id || '').trim().toLowerCase();
  const empAlias = user.initials ? `emp-${user.initials.toLowerCase()}` : '';

  if (userName && (assignedName === userName || assignedList.includes(userName))) {
    return true;
  }
  if (assignedId && (assignedId === userId || (empAlias && assignedId === empAlias))) {
    return true;
  }
  return false;
}

/**
 * Returns only jobs assigned to the current recruiter when signed in as a Recruiter.
 * Management, Admin, Team Lead, and Sales roles continue to see all requirements.
 */
export function filterJobsForRole(
  requirements: JobRequirement[],
  user: RoleAccount | null
): JobRequirement[] {
  if (!isRecruiterRole(user)) return requirements;
  return requirements.filter((req) => isJobAssignedToUser(req, user));
}
