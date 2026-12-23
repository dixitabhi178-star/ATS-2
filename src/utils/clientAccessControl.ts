import {ClientAccount, ClientContact, ManagedUser, RoleAccount} from '../types/ats';

export type ClientRoleTier =
  | 'admin'
  | 'sales-manager'
  | 'sales-team-lead'
  | 'sales-exec'
  | 'recruitment';

export function resolveClientRoleTier(user: RoleAccount | null): ClientRoleTier {
  if (!user) return 'recruitment';
  const id = (user.id || '').toLowerCase();
  const role = (user.role || '').toLowerCase();

  if (id === 'super-admin' || id === 'admin' || role.includes('admin')) {
    return 'admin';
  }
  if (id === 'sales-manager' || role.includes('sales manager')) {
    return 'sales-manager';
  }
  if (id === 'sales-team-lead' || role.includes('sales team lead')) {
    return 'sales-team-lead';
  }
  if (user.department === 'Sales' || role.includes('sales')) {
    return 'sales-exec';
  }
  return 'recruitment';
}

const norm = (val?: string) => (val || '').trim().toLowerCase();

export function findManagedUserForActor(
  user: RoleAccount | null,
  managedUsers: ManagedUser[]
): ManagedUser | undefined {
  if (!user) return undefined;
  const email = norm(user.email);
  const name = norm(user.name);
  return managedUsers.find(
    (u) => (email && norm(u.email) === email) || (name && norm(u.name) === name)
  );
}

export interface AutoOwnershipInfo {
  ownerName: string;
  ownerId: string;
  salesManager: string;
  salesTeamLead: string;
}

export function resolveAutoOwnership(
  user: RoleAccount | null,
  managedUsers: ManagedUser[]
): AutoOwnershipInfo {
  const tier = resolveClientRoleTier(user);
  const actorRecord = findManagedUserForActor(user, managedUsers);
  const salesManagers = managedUsers.filter(
    (u) =>
      u.department === 'Sales' &&
      (u.designation || u.role).toLowerCase().includes('manager')
  );
  const salesTeamLeads = managedUsers.filter(
    (u) =>
      u.department === 'Sales' &&
      (u.designation || u.role).toLowerCase().includes('lead')
  );

  const defaultManager = salesManagers[0]?.name || 'Aditya Kapoor';
  const defaultTeamLead = salesTeamLeads[0]?.name || 'Riya Malhotra';

  const ownerName = actorRecord?.name || user?.name || 'Sales Executive';
  const ownerId = actorRecord?.id || user?.id || '';

  if (tier === 'sales-manager') {
    return {
      ownerName,
      ownerId,
      salesManager: ownerName,
      salesTeamLead: defaultTeamLead,
    };
  }

  if (tier === 'sales-team-lead') {
    return {
      ownerName,
      ownerId,
      salesManager: actorRecord?.reportingManager || defaultManager,
      salesTeamLead: ownerName,
    };
  }

  return {
    ownerName,
    ownerId,
    salesManager: actorRecord?.reportingManager || defaultManager,
    salesTeamLead: actorRecord?.teamLead || defaultTeamLead,
  };
}

function isSameActor(a?: string, b?: string): boolean {
  const na = norm(a);
  const nb = norm(b);
  return Boolean(na && nb && na === nb);
}

function isClientOwnedByUser(
  client: ClientAccount,
  user: RoleAccount,
  actorRecord?: ManagedUser
): boolean {
  if (client.ownerId && (client.ownerId === user.id || (actorRecord && client.ownerId === actorRecord.id))) {
    return true;
  }
  const ownerName = client.assignedSalesExecutive || client.owner;
  return (
    isSameActor(ownerName, user.name) ||
    isSameActor(client.owner, user.name) ||
    (actorRecord ? isSameActor(ownerName, actorRecord.name) : false)
  );
}

function findOwnerManagedUser(
  client: ClientAccount,
  managedUsers: ManagedUser[]
): ManagedUser | undefined {
  if (client.ownerId) {
    const byId = managedUsers.find((u) => u.id === client.ownerId);
    if (byId) return byId;
  }
  const ownerName = norm(client.assignedSalesExecutive || client.owner);
  if (!ownerName) return undefined;
  return managedUsers.find((u) => norm(u.name) === ownerName);
}

export function canViewClient(
  client: ClientAccount,
  user: RoleAccount | null,
  managedUsers: ManagedUser[]
): boolean {
  if (!user) return false;
  const tier = resolveClientRoleTier(user);

  // Recruitment Team: No access by default
  if (tier === 'recruitment') return false;

  // Admin: All company clients
  if (tier === 'admin') return true;

  const actorRecord = findManagedUserForActor(user, managedUsers);

  // Sales Person (Executive): strictly only their own clients
  if (tier === 'sales-exec') {
    return isClientOwnedByUser(client, user, actorRecord);
  }

  // Sales Manager: all clients under their management
  if (tier === 'sales-manager') {
    if (isClientOwnedByUser(client, user, actorRecord)) return true;
    const isGenericManager = user.id === 'sales-manager' && norm(user.email) === 'sales.manager@sages-demo.com';
    if (
      isSameActor(client.assignedSalesManager, user.name) ||
      (actorRecord && isSameActor(client.assignedSalesManager, actorRecord.name))
    ) {
      return true;
    }
    const ownerEmp = findOwnerManagedUser(client, managedUsers);
    if (
      ownerEmp &&
      (isSameActor(ownerEmp.reportingManager, user.name) ||
        (actorRecord && isSameActor(ownerEmp.reportingManager, actorRecord.name)))
    ) {
      return true;
    }
    // Generic demo Sales Manager account supervises the Sales department
    if (isGenericManager) {
      return true;
    }
    return false;
  }

  // Sales Team Lead: all clients under their assigned team
  if (tier === 'sales-team-lead') {
    if (isClientOwnedByUser(client, user, actorRecord)) return true;
    const isGenericLead = user.id === 'sales-team-lead' && norm(user.email) === 'sales.lead@sages-demo.com';
    if (
      isSameActor(client.assignedSalesTeamLead, user.name) ||
      (actorRecord && isSameActor(client.assignedSalesTeamLead, actorRecord.name))
    ) {
      return true;
    }
    const ownerEmp = findOwnerManagedUser(client, managedUsers);
    if (
      ownerEmp &&
      (isSameActor(ownerEmp.teamLead, user.name) ||
        (actorRecord && isSameActor(ownerEmp.teamLead, actorRecord.name)))
    ) {
      return true;
    }
    // Generic demo Sales Team Lead oversees their Sales team members
    if (isGenericLead) {
      return true;
    }
    return false;
  }

  return false;
}

export function filterAuthorizedClients(
  clients: ClientAccount[],
  user: RoleAccount | null,
  managedUsers: ManagedUser[]
): ClientAccount[] {
  return clients.filter((c) => canViewClient(c, user, managedUsers));
}

export function canCreateClient(user: RoleAccount | null): boolean {
  const tier = resolveClientRoleTier(user);
  return tier !== 'recruitment';
}

export function canEditClient(
  client: ClientAccount,
  user: RoleAccount | null,
  managedUsers: ManagedUser[]
): boolean {
  if (!user) return false;
  const tier = resolveClientRoleTier(user);
  if (tier === 'recruitment') return false;
  return canViewClient(client, user, managedUsers);
}

export function canDeleteClient(user: RoleAccount | null): boolean {
  return resolveClientRoleTier(user) === 'admin';
}

export function canReassignClient(
  client: ClientAccount,
  user: RoleAccount | null,
  managedUsers: ManagedUser[]
): boolean {
  const tier = resolveClientRoleTier(user);
  if (tier === 'admin') return true;
  if (tier === 'sales-manager' || tier === 'sales-team-lead') {
    return canViewClient(client, user, managedUsers);
  }
  return false;
}

export function recordMatchesAuthorizedClients(
  clientName: string | undefined,
  authorizedClients: ClientAccount[]
): boolean {
  const name = norm(clientName);
  if (!name) return false;
  return authorizedClients.some((c) => {
    const cn = norm(c.companyName);
    return cn && (cn === name || name.includes(cn) || cn.includes(name));
  });
}

export function contactBelongsToAuthorizedClients(
  contact: ClientContact,
  authorizedClients: ClientAccount[]
): boolean {
  if (contact.clientId) {
    return authorizedClients.some((c) => c.id === contact.clientId);
  }
  return recordMatchesAuthorizedClients(contact.company, authorizedClients);
}
