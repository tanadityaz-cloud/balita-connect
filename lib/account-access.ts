import { canViewAllBranches, isSuperAdminEmail } from '@/lib/rbac';
import type { Child, DemoRole, ProgramLevel } from '@/lib/types';

export interface UserRoleAssignment {
  email: string;
  workspaceId: string;
  staffId: string;
  name: string;
  role: DemoRole;
  branchId: string;
  assignedClasses: ProgramLevel[];
  active: boolean;
  invitedBy?: string;
  updatedAt: string;
}

export type OperationalAccessResolution =
  | {
      status: 'authorized';
      role: DemoRole;
      workspaceId: string;
      branchId: string;
      assignedClasses: ProgramLevel[];
      displayName: string;
      email: string;
      isPrimarySuperAdmin: boolean;
      source: 'super_admin_allowlist' | 'workspace_user_doc';
    }
  | {
      status: 'unassigned';
      role: null;
      email: string;
      reason: string;
    }
  | {
      status: 'inactive';
      role: null;
      email: string;
      reason: string;
    };

export function normalizeAccountEmail(email?: string | null): string {
  return (email || '').trim().toLowerCase();
}

/**
 * Resolves the real operational RBAC role for a Google-authenticated user.
 * Never allows self-selected roles in operational mode: only verified primary
 * Super Admin or an active `/userRoles/{email}` document written by
 * super_admin/owner grants access.
 */
export function resolveOperationalAccountAccess(params: {
  email?: string | null;
  uid: string;
  displayName?: string | null;
  roleAssignment: UserRoleAssignment | null;
}): OperationalAccessResolution {
  const email = normalizeAccountEmail(params.email);

  if (isSuperAdminEmail(email)) {
    return {
      status: 'authorized',
      role: 'super_admin',
      workspaceId: params.roleAssignment?.workspaceId || params.uid,
      branchId: 'all',
      assignedClasses: [],
      displayName:
        params.roleAssignment?.name?.trim() ||
        params.displayName?.trim() ||
        'Super Admin',
      email,
      isPrimarySuperAdmin: true,
      source: 'super_admin_allowlist',
    };
  }

  if (!params.roleAssignment) {
    return {
      status: 'unassigned',
      role: null,
      email,
      reason: 'Akunmu belum diberi peran — hubungi admin sekolah',
    };
  }

  if (!params.roleAssignment.active) {
    return {
      status: 'inactive',
      role: null,
      email,
      reason: 'Akunmu sedang dinonaktifkan — hubungi admin sekolah',
    };
  }

  return {
    status: 'authorized',
    role: params.roleAssignment.role,
    workspaceId: params.roleAssignment.workspaceId,
    branchId: params.roleAssignment.branchId || 'all',
    assignedClasses: Array.isArray(params.roleAssignment.assignedClasses)
      ? params.roleAssignment.assignedClasses
      : [],
    displayName:
      params.roleAssignment.name?.trim() ||
      params.displayName?.trim() ||
      email ||
      'Pengguna Sekolah',
    email,
    isPrimarySuperAdmin: false,
    source: 'workspace_user_doc',
  };
}

/**
 * Enforces child-level visibility per role:
 * - `guru`: strictly locked to their branch AND their assignedClasses.
 * - `orang_tua`: strictly locked to their own child only.
 * - single-branch roles: strictly locked to their assigned branch.
 * - multi-branch roles: see all children (further filtered by UI branch selector).
 */
export function scopeChildrenForRole(params: {
  role: DemoRole;
  childrenList: Child[];
  branchId: string;
  assignedClasses: ProgramLevel[];
  parentChildId?: string | null;
}): Child[] {
  const { role, childrenList, branchId, assignedClasses, parentChildId } = params;

  if (role === 'orang_tua') {
    if (!parentChildId) return [];
    return childrenList.filter((c) => c.id === parentChildId);
  }

  if (role === 'guru') {
    if (assignedClasses.length === 0) return [];
    return childrenList.filter((c) => {
      const branchOk = branchId === 'all' || c.branchId === branchId;
      const classOk = assignedClasses.includes(c.program);
      return branchOk && classOk;
    });
  }

  if (!canViewAllBranches(role) && branchId !== 'all') {
    return childrenList.filter((c) => c.branchId === branchId);
  }

  return childrenList;
}

export function isChildAllowedForRole(
  child: Child,
  params: {
    role: DemoRole;
    branchId: string;
    assignedClasses: ProgramLevel[];
    parentChildId?: string | null;
  }
): boolean {
  if (params.role === 'orang_tua') {
    return Boolean(params.parentChildId && child.id === params.parentChildId);
  }
  if (params.role === 'guru') {
    const branchOk = params.branchId === 'all' || child.branchId === params.branchId;
    const classOk = params.assignedClasses.includes(child.program);
    return branchOk && classOk;
  }
  if (!canViewAllBranches(params.role) && params.branchId !== 'all') {
    return child.branchId === params.branchId;
  }
  return true;
}
