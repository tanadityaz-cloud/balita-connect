import type {
  Branch,
  BranchDocumentStampConfig,
  BranchExtraFeatureToggles,
  DemoRole,
} from '@/lib/types';

export const EXTRA_FEATURE_DISCLAIMER =
  'Fitur tambahan di luar PRD Balita Center v2.0';

/**
 * Only owner and branch_manager are permitted to toggle extra branch features.
 * Enforced in UI, client handlers, and Firestore security rules.
 */
export function canManageBranchFeatureToggles(role: DemoRole): boolean {
  return role === 'owner' || role === 'branch_manager';
}

export function canManageBranchStampConfig(role: DemoRole): boolean {
  return (
    role === 'super_admin' ||
    role === 'owner' ||
    role === 'branch_manager' ||
    role === 'kepala_sekolah'
  );
}

export function createDefaultBranchFeatureToggles(
  branchId: string
): BranchExtraFeatureToggles {
  return {
    branchId,
    onlinePaymentEnabled: false,
    directMediaUploadEnabled: false,
    manualPaymentInstruction: '',
  };
}

export function resolveBranchFeatureToggles(
  branchId: string | undefined | null,
  list: BranchExtraFeatureToggles[] | undefined
): BranchExtraFeatureToggles {
  const safeId = (branchId || '').trim();
  if (!safeId || !Array.isArray(list)) {
    return createDefaultBranchFeatureToggles(safeId);
  }
  const found = list.find((item) => item.branchId === safeId);
  if (!found) {
    return createDefaultBranchFeatureToggles(safeId);
  }
  return {
    branchId: safeId,
    onlinePaymentEnabled: Boolean(found.onlinePaymentEnabled),
    directMediaUploadEnabled: Boolean(found.directMediaUploadEnabled),
    manualPaymentInstruction:
      typeof found.manualPaymentInstruction === 'string'
        ? found.manualPaymentInstruction
        : '',
    updatedAt: found.updatedAt,
    updatedBy: found.updatedBy,
  };
}

export function resolveManualPaymentInstruction(
  branch: Branch | null | undefined,
  toggles: BranchExtraFeatureToggles
): string {
  if (toggles.manualPaymentInstruction && toggles.manualPaymentInstruction.trim()) {
    return toggles.manualPaymentInstruction.trim();
  }
  const branchLabel = branch?.name || 'cabang sekolah Anda';
  const contactPart = branch?.phone ? ` (${branch.phone})` : '';
  return `Lakukan pembayaran SPP melalui transfer ke rekening resmi ${branchLabel} atau langsung di loket administrasi cabang, lalu kirim bukti transfer ke staf keuangan${contactPart} untuk diverifikasi menjadi Lunas.`;
}

export function resolveBranchStampConfig(
  branch: Branch | null | undefined,
  list: BranchDocumentStampConfig[] | undefined
): BranchDocumentStampConfig {
  const safeId = branch?.id || '';
  const found = Array.isArray(list)
    ? list.find((item) => item.branchId === safeId)
    : undefined;
  if (found) {
    return {
      branchId: safeId,
      enabled: Boolean(found.enabled),
      signerName: found.signerName || branch?.principalName || '',
      signerTitle: found.signerTitle || 'Kepala Sekolah',
      stampLabel: found.stampLabel || branch?.shortName || branch?.name || 'STEMPEL RESMI',
      updatedAt: found.updatedAt,
    };
  }
  return {
    branchId: safeId,
    enabled: false,
    signerName: branch?.principalName || '',
    signerTitle: 'Kepala Sekolah',
    stampLabel: branch?.shortName || branch?.name || '',
  };
}
