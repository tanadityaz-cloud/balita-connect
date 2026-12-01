import { describe, expect, it } from 'vitest';
import { canManageBranchFeatureToggles } from '@/lib/branch-features';
import {
  canAccessSection,
  hasPermission,
  PERMISSIONS,
  ROLE_ORDER,
  ROLE_PERMISSIONS,
  TOTAL_ROLE_PERMISSION_MAPPINGS,
  type PermissionKey,
} from '@/lib/rbac';
import type { DemoRole } from '@/lib/types';

describe('RBAC hasPermission - 10 peran Balita Center', () => {
  it('mencakup tepat 10 peran dan 105 pemetaan izin sesuai PRD v2.0', () => {
    expect(ROLE_ORDER).toHaveLength(10);
    expect(TOTAL_ROLE_PERMISSION_MAPPINGS).toBe(105);
  });

  const roleExpectations: {
    role: DemoRole;
    expectedCount: number;
    allowed: PermissionKey[];
    denied: PermissionKey[];
  }[] = [
    {
      role: 'super_admin',
      expectedCount: 22,
      allowed: [
        PERMISSIONS.SYSTEM_SETTINGS,
        PERMISSIONS.BRANCHES_MANAGE,
        PERMISSIONS.USERS_MANAGE,
        PERMISSIONS.AUDIT_VIEW,
      ],
      denied: [PERMISSIONS.PARENT_PORTAL_OWN_CHILD],
    },
    {
      role: 'owner',
      expectedCount: 21,
      allowed: [
        PERMISSIONS.BRANCHES_MANAGE,
        PERMISSIONS.INVESTOR_VIEW,
        PERMISSIONS.FINANCE_MANAGE,
      ],
      denied: [
        PERMISSIONS.SYSTEM_SETTINGS,
        PERMISSIONS.PARENT_PORTAL_OWN_CHILD,
      ],
    },
    {
      role: 'investor',
      expectedCount: 2,
      allowed: [PERMISSIONS.INVESTOR_VIEW, PERMISSIONS.REPORTS_VIEW],
      denied: [
        PERMISSIONS.FINANCE_MANAGE,
        PERMISSIONS.CHILDREN_VIEW,
        PERMISSIONS.SYSTEM_SETTINGS,
      ],
    },
    {
      role: 'branch_manager',
      expectedCount: 16,
      allowed: [
        PERMISSIONS.FINANCE_MANAGE,
        PERMISSIONS.HR_MANAGE,
        PERMISSIONS.DAILY_REPORTS_APPROVE,
        PERMISSIONS.USERS_MANAGE,
      ],
      denied: [
        PERMISSIONS.SYSTEM_SETTINGS,
        PERMISSIONS.BRANCHES_MANAGE,
        PERMISSIONS.INVESTOR_VIEW,
      ],
    },
    {
      role: 'kepala_sekolah',
      expectedCount: 15,
      allowed: [
        PERMISSIONS.DAILY_REPORTS_APPROVE,
        PERMISSIONS.REPORT_CARDS_APPROVE,
        PERMISSIONS.RULES_AILSA_MANAGE,
      ],
      denied: [
        PERMISSIONS.FINANCE_MANAGE,
        PERMISSIONS.USERS_MANAGE,
        PERMISSIONS.SYSTEM_SETTINGS,
      ],
    },
    {
      role: 'koordinator_akademik',
      expectedCount: 10,
      allowed: [
        PERMISSIONS.CURRICULUM_MANAGE,
        PERMISSIONS.DAILY_REPORTS_APPROVE,
        PERMISSIONS.REPORT_CARDS_WRITE,
      ],
      denied: [
        PERMISSIONS.REPORT_CARDS_APPROVE,
        PERMISSIONS.FINANCE_VIEW,
        PERMISSIONS.HR_MANAGE,
      ],
    },
    {
      role: 'guru',
      expectedCount: 6,
      allowed: [
        PERMISSIONS.CHILDREN_VIEW,
        PERMISSIONS.DAILY_REPORTS_WRITE,
        PERMISSIONS.ASSESSMENT_MANAGE,
      ],
      denied: [
        PERMISSIONS.DAILY_REPORTS_APPROVE,
        PERMISSIONS.REPORT_CARDS_APPROVE,
        PERMISSIONS.FINANCE_VIEW,
      ],
    },
    {
      role: 'staf_keuangan',
      expectedCount: 6,
      allowed: [
        PERMISSIONS.FINANCE_VIEW,
        PERMISSIONS.FINANCE_MANAGE,
        PERMISSIONS.REPORTS_VIEW,
      ],
      denied: [
        PERMISSIONS.DAILY_REPORTS_WRITE,
        PERMISSIONS.HR_MANAGE,
        PERMISSIONS.SYSTEM_SETTINGS,
      ],
    },
    {
      role: 'staf_hr',
      expectedCount: 6,
      allowed: [
        PERMISSIONS.HR_VIEW,
        PERMISSIONS.HR_MANAGE,
        PERMISSIONS.USERS_MANAGE,
      ],
      denied: [
        PERMISSIONS.FINANCE_MANAGE,
        PERMISSIONS.CHILDREN_MANAGE,
        PERMISSIONS.DAILY_REPORTS_APPROVE,
      ],
    },
    {
      role: 'orang_tua',
      expectedCount: 1,
      allowed: [PERMISSIONS.PARENT_PORTAL_OWN_CHILD],
      denied: [
        PERMISSIONS.CHILDREN_VIEW,
        PERMISSIONS.DAILY_REPORTS_WRITE,
        PERMISSIONS.FINANCE_VIEW,
        PERMISSIONS.SYSTEM_SETTINGS,
      ],
    },
  ];

  it('memverifikasi daftar uji mencakup semua 10 peran tanpa terlewat', () => {
    const testedRoles = roleExpectations.map((r) => r.role).sort();
    const allRoles = [...ROLE_ORDER].sort();
    expect(testedRoles).toEqual(allRoles);
  });

  for (const spec of roleExpectations) {
    it(`peran ${spec.role}: memiliki ${spec.expectedCount} izin, mengizinkan aksi sah dan menolak aksi di luar hak`, () => {
      expect(ROLE_PERMISSIONS[spec.role]).toHaveLength(spec.expectedCount);

      for (const perm of spec.allowed) {
        expect(hasPermission(spec.role, perm)).toBe(true);
      }
      for (const perm of spec.denied) {
        expect(hasPermission(spec.role, perm)).toBe(false);
      }
    });
  }

  it('orang_tua terkunci ketat hanya pada seksi balita-connect', () => {
    expect(canAccessSection('orang_tua', 'balita-connect')).toBe(true);
    expect(canAccessSection('orang_tua', 'dasbor')).toBe(false);
    expect(canAccessSection('orang_tua', 'anak')).toBe(false);
    expect(canAccessSection('orang_tua', 'keuangan')).toBe(false);
    expect(canAccessSection('orang_tua', 'pengaturan')).toBe(false);
  });

  it('saklar fitur tambahan per cabang hanya boleh diubah oleh owner dan branch_manager', () => {
    const allowed = ROLE_ORDER.filter((r) => canManageBranchFeatureToggles(r));
    expect(allowed).toEqual(['owner', 'branch_manager']);
  });
});
