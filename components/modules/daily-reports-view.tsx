'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  CircleAlert,
  Eye,
  Link2,
  Loader2,
  Plus,
  Send,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ChildAvatar,
  EmptyState,
  StatusChip,
  getReportStatusMeta,
} from '@/components/ui-primitives';
import {
  EXTRA_FEATURE_DISCLAIMER,
  resolveBranchFeatureToggles,
} from '@/lib/branch-features';
import {
  HOME_ACTIVITY_CATALOG,
  SAMPLE_REPORT_PHOTOS,
} from '@/lib/seed-data';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import { cn, formatShortDate } from '@/lib/utils';
import type {
  BranchExtraFeatureToggles,
  Child,
  DailyReport,
  DemoRole,
  MontessoriArea,
  ReportActivity,
  ReportStatus,
  StaffMember,
  TeachingMaterial,
} from '@/lib/types';

import {
  evaluatePublishChecklist,
  type PublishRequirementFailure,
} from '@/lib/server-rules';

export { evaluatePublishChecklist };

export interface SaveReportResult {
  ok: boolean;
  error?: string;
  unmetRequirements?: PublishRequirementFailure[];
  report?: DailyReport;
}

interface DailyReportsViewProps {
  demoMode?: boolean;
  demoRole: DemoRole;
  activeBranchId: string;
  branchFeatureToggles: BranchExtraFeatureToggles[];
  reports: DailyReport[];
  childrenList: Child[];
  staffList: StaffMember[];
  materials: TeachingMaterial[];
  openCreateDirectly: boolean;
  onConsumeOpenCreate: () => void;
  onSaveReport: (report: DailyReport, message: string) => Promise<SaveReportResult>;
}

const STATUS_FILTERS: { id: 'semua' | ReportStatus; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'draft', label: 'Draft' },
  { id: 'menunggu_review', label: 'Menunggu Review' },
  { id: 'revisi', label: 'Revisi' },
  { id: 'published', label: 'Terbit' },
];

function createBlankDraft(
  branchId: string,
  defaultChildId: string,
  defaultFacilitatorId: string
): DailyReport {
  return {
    id: `rep-${Date.now()}`,
    branchId,
    childId: defaultChildId,
    date: '2026-11-27',
    facilitatorId: defaultFacilitatorId,
    status: 'draft',
    activities: [
      {
        id: `act-${Date.now()}`,
        time: '08:45',
        area: 'Sensorial',
        apparatus: '',
        description: '',
        isStarred: true,
      },
    ],
    photos: [],
    condition: {
      mood: 'Ceria',
      moodNote: '',
      napQuality: 'Nyenyak (60-90 mnt)',
      mealLevel: 'Habis',
      snackNote: '',
      toiletNote: 'Mandiri ke toilet.',
    },
    homeActivityId: HOME_ACTIVITY_CATALOG[0].id,
    homeActivityTitle: HOME_ACTIVITY_CATALOG[0].title,
    homeActivityGuide: HOME_ACTIVITY_CATALOG[0].guide,
  };
}

export function DailyReportsView({
  demoMode = false,
  demoRole,
  activeBranchId,
  branchFeatureToggles,
  reports,
  childrenList,
  staffList,
  materials,
  openCreateDirectly,
  onConsumeOpenCreate,
  onSaveReport,
}: DailyReportsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'semua' | ReportStatus>('semua');
  const [revisionNoteInput, setRevisionNoteInput] = useState('');
  const [showRevisionBox, setShowRevisionBox] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [photoCaptionInput, setPhotoCaptionInput] = useState('');
  const [savingReport, setSavingReport] = useState(false);
  const [serverRejection, setServerRejection] = useState<{
    error: string;
    unmetRequirements: PublishRequirementFailure[];
  } | null>(null);

  const scopedChildren = useMemo(
    () =>
      childrenList.filter(
        (c) => activeBranchId === 'all' || c.branchId === activeBranchId
      ),
    [childrenList, activeBranchId]
  );

  const [editingReport, setEditingReport] = useState<DailyReport | null>(() => {
    if (!openCreateDirectly) return null;
    const defaultChild = scopedChildren[0] || childrenList[0];
    const defaultFac =
      staffList.find((s) => s.rbacKey === 'guru')?.id || staffList[0]?.id || '';
    return createBlankDraft(
      defaultChild?.branchId || 'cabang-malang',
      defaultChild?.id || 'anak-1',
      defaultFac
    );
  });

  React.useEffect(() => {
    if (openCreateDirectly) {
      onConsumeOpenCreate();
    }
  }, [openCreateDirectly, onConsumeOpenCreate]);

  const scopedReports = useMemo(() => {
    const allowedChildIds = new Set(scopedChildren.map((c) => c.id));
    return reports.filter((r) => {
      const branchOk = activeBranchId === 'all' || r.branchId === activeBranchId;
      if (!branchOk) return false;
      if (demoRole === 'guru' && !allowedChildIds.has(r.childId)) {
        return false;
      }
      if (statusFilter !== 'semua' && r.status !== statusFilter) return false;
      return true;
    });
  }, [reports, activeBranchId, demoRole, scopedChildren, statusFilter]);

  const openCreateEditor = () => {
    const defaultChild = scopedChildren[0] || childrenList[0];
    const defaultFac =
      staffList.find((s) => s.rbacKey === 'guru')?.id || staffList[0]?.id || '';
    setEditingReport(
      createBlankDraft(
        defaultChild?.branchId || 'cabang-malang',
        defaultChild?.id || 'anak-1',
        defaultFac
      )
    );
    setShowRevisionBox(false);
    setRevisionNoteInput('');
    setServerRejection(null);
  };

  const openExistingReport = (rep: DailyReport) => {
    setEditingReport(structuredClone(rep));
    setRevisionNoteInput(rep.reviewerNote || '');
    setShowRevisionBox(false);
    setServerRejection(null);
  };

  const activeReportToggles = resolveBranchFeatureToggles(
    editingReport?.branchId,
    branchFeatureToggles
  );

  const handleAddPhotoByUrl = () => {
    if (!editingReport) return;
    const rawUrl = photoUrlInput.trim();
    if (!rawUrl) {
      setUploadError('Isi URL foto terlebih dahulu (contoh: https://...).');
      return;
    }
    const isValidUrl =
      /^https?:\/\/\S+/i.test(rawUrl) || rawUrl.startsWith('/api/media/');
    if (!isValidUrl) {
      setUploadError(
        'URL foto harus diawali dengan https:// atau http:// yang valid.'
      );
      return;
    }
    setUploadError('');
    setEditingReport({
      ...editingReport,
      photos: [
        ...editingReport.photos,
        {
          id: `photo-url-${Date.now()}`,
          url: rawUrl,
          caption: photoCaptionInput.trim() || 'Dokumentasi kegiatan kelas',
        },
      ],
    });
    setPhotoUrlInput('');
    setPhotoCaptionInput('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editingReport) return;

    if (!activeReportToggles.directMediaUploadEnabled) {
      setUploadError(
        'Unggah media langsung sedang MATI untuk cabang ini. Gunakan tautan URL foto atau aktifkan saklar di Pengaturan (khusus Owner / Branch Manager).'
      );
      return;
    }

    setUploadError('');
    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/media/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengunggah foto ke server.');
      }

      setEditingReport((prev) =>
        prev
          ? {
              ...prev,
              photos: [
                ...prev.photos,
                {
                  id: `photo-${Date.now()}`,
                  url: data.url,
                  caption: file.name.replace(/\.[^.]+$/, ''),
                },
              ],
            }
          : null
      );
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Gagal mengunggah berkas foto. Pastikan format JPG/PNG/WebP maksimal 5 MB.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const canReview = hasPermission(demoRole, PERMISSIONS.DAILY_REPORTS_APPROVE);

  // 2-Column 7-Step Editor & Review Screen
  if (editingReport) {
    const selectedChild = childrenList.find((c) => c.id === editingReport.childId);
    const facilitator = staffList.find((s) => s.id === editingReport.facilitatorId);
    const checklist = evaluatePublishChecklist(editingReport);
    const statusMeta = getReportStatusMeta(editingReport.status);

    const updateActivity = (actId: string, patch: Partial<ReportActivity>) => {
      setEditingReport((prev) =>
        prev
          ? {
              ...prev,
              activities: prev.activities.map((a) =>
                a.id === actId ? { ...a, ...patch } : a
              ),
            }
          : null
      );
    };

    const addActivityRow = () => {
      setEditingReport((prev) =>
        prev
          ? {
              ...prev,
              activities: [
                ...prev.activities,
                {
                  id: `act-${Date.now()}`,
                  time: '10:00',
                  area: 'Practical Life',
                  apparatus: '',
                  description: '',
                  isStarred: false,
                },
              ],
            }
          : null
      );
    };

    const removeActivityRow = (actId: string) => {
      setEditingReport((prev) =>
        prev && prev.activities.length > 1
          ? {
              ...prev,
              activities: prev.activities.filter((a) => a.id !== actId),
            }
          : prev
      );
    };

    const handleSaveWithStatus = async (
      nextStatus: ReportStatus,
      toastText: string,
      extraPatch?: Partial<DailyReport>
    ) => {
      setServerRejection(null);
      setSavingReport(true);
      try {
        const updated: DailyReport = {
          ...editingReport,
          status: nextStatus,
          ...extraPatch,
        };
        const result = await onSaveReport(updated, toastText);
        if (!result.ok) {
          setServerRejection({
            error:
              result.error ||
              'Server menolak penyimpanan laporan harian.',
            unmetRequirements: result.unmetRequirements || [],
          });
          return;
        }
        setEditingReport(result.report || updated);
        setShowRevisionBox(false);
      } finally {
        setSavingReport(false);
      }
    };

    return (
      <div className="space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setEditingReport(null)}
            className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E6EAF2] bg-white px-4 py-2 text-sm font-semibold text-[#16233F] hover:bg-[#FFF9F0]"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Daftar Laporan
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <StatusChip label={statusMeta.label} tone={statusMeta.tone} />
            <button
              type="button"
              onClick={() =>
                handleSaveWithStatus(
                  'draft',
                  'Draft laporan harian berhasil disimpan.'
                )
              }
              className="btn-press min-h-[44px] rounded-xl border border-[#D4DCEB] bg-white px-4 py-2 text-sm font-semibold text-[#16233F] hover:bg-[#FFF9F0]"
            >
              Simpan Draft
            </button>
            <button
              type="button"
              onClick={() =>
                handleSaveWithStatus(
                  'menunggu_review',
                  'Laporan dikirim ke antrean review Kepala Sekolah.'
                )
              }
              className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-4 py-2 text-sm font-semibold text-white hover:bg-[#102C7A]"
            >
              <Send className="h-4 w-4" />
              Kirim Review
            </button>
          </div>
        </div>

        {/* Reviewer Feedback Banner when status is Revisi */}
        {editingReport.status === 'revisi' && editingReport.reviewerNote && (
          <div className="flex items-start gap-3 rounded-2xl border border-[#F6C5C0] bg-[#FDECEA] p-4 text-sm text-[#B3261E]">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">
                Catatan Revisi dari {editingReport.reviewedBy || 'Kepala Sekolah'}:
              </p>
              <p className="mt-1 text-sm text-[#8D1E18]">
                {editingReport.reviewerNote}
              </p>
            </div>
          </div>
        )}

        {/* 2-Column Editor Layout */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
          {/* LEFT COLUMN: 7 Numbered PRD Steps */}
          <div className="space-y-5 xl:col-span-7">
            {/* Step 1: Pilih Anak & Tanggal */}
            <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#173FAD] font-display text-xs font-bold text-white">
                  1
                </span>
                <h3 className="font-display text-base font-bold text-[#16233F]">
                  Pilih Anak dan Tanggal Laporan
                </h3>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="rep-child"
                    className="block text-sm font-semibold text-[#16233F]"
                  >
                    Nama Anak
                  </label>
                  <select
                    id="rep-child"
                    value={editingReport.childId}
                    onChange={(e) => {
                      const nextChild = childrenList.find(
                        (c) => c.id === e.target.value
                      );
                      setEditingReport({
                        ...editingReport,
                        childId: e.target.value,
                        branchId: nextChild?.branchId || editingReport.branchId,
                      });
                    }}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm font-medium text-[#16233F]"
                  >
                    {childrenList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName} ({c.program})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="rep-date"
                    className="block text-sm font-semibold text-[#16233F]"
                  >
                    Tanggal Laporan
                  </label>
                  <input
                    id="rep-date"
                    type="date"
                    value={editingReport.date}
                    onChange={(e) =>
                      setEditingReport({ ...editingReport, date: e.target.value })
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
                  />
                </div>
              </div>

              {selectedChild && selectedChild.health.allergies.length > 0 && (
                <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#F6C5C0] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-semibold text-[#B3261E]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    Pengingat Alergi {selectedChild.nickname}:{' '}
                    {selectedChild.health.allergies.join(', ')}
                  </span>
                </div>
              )}
            </section>

            {/* Step 2: Fasilitator Utama */}
            <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#173FAD] font-display text-xs font-bold text-white">
                  2
                </span>
                <h3 className="font-display text-base font-bold text-[#16233F]">
                  Fasilitator Utama
                </h3>
              </div>

              <div className="mt-4">
                <label
                  htmlFor="rep-facilitator"
                  className="block text-sm font-semibold text-[#16233F]"
                >
                  Guru Pengamat &amp; Pendamping Hari Ini
                </label>
                <select
                  id="rep-facilitator"
                  value={editingReport.facilitatorId}
                  onChange={(e) =>
                    setEditingReport({
                      ...editingReport,
                      facilitatorId: e.target.value,
                    })
                  }
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm"
                >
                  <option value="">-- Pilih fasilitator utama --</option>
                  {staffList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.roleLabel})
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {/* Step 3: Aktivitas Hari Ini */}
            <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#173FAD] font-display text-xs font-bold text-white">
                    3
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold text-[#16233F]">
                      Aktivitas Hari Ini &amp; Apparatus Montessori
                    </h3>
                    <p className="text-xs text-[#5A6B8A]">
                      Tandai bintang pada minimal 1 aktivitas utama lengkap dengan apparatus katalog.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={addActivityRow}
                  className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#173FAD]/30 bg-[#E8EEFC] px-3 py-1.5 text-xs font-semibold text-[#173FAD] hover:bg-[#dce6fb]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Aktivitas
                </button>
              </div>

              <div className="mt-4 space-y-4">
                {editingReport.activities.map((act, idx) => (
                  <div
                    key={act.id}
                    className="rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/55 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#5A6B8A]">
                        Aktivitas #{idx + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateActivity(act.id, { isStarred: !act.isStarred })
                          }
                          className={cn(
                            'btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                            act.isStarred
                              ? 'bg-[#FEF3DC] text-[#92400E] border border-[#F5D89A]'
                              : 'border border-[#E6EAF2] bg-white text-[#5A6B8A]'
                          )}
                        >
                          <Star
                            className={cn(
                              'h-3.5 w-3.5',
                              act.isStarred && 'fill-[#D97706] text-[#D97706]'
                            )}
                          />
                          {act.isStarred ? 'Aktivitas Utama' : 'Tandai Utama'}
                        </button>
                        {editingReport.activities.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeActivityRow(act.id)}
                            aria-label="Hapus aktivitas"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6EAF2] bg-white text-[#B3261E] hover:bg-[#FDECEA]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor={`act-time-${act.id}`}
                          className="block text-xs font-semibold text-[#16233F]"
                        >
                          Jam Aktivitas
                        </label>
                        <input
                          id={`act-time-${act.id}`}
                          type="time"
                          value={act.time}
                          onChange={(e) =>
                            updateActivity(act.id, { time: e.target.value })
                          }
                          className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3 text-sm tabular-nums"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`act-area-${act.id}`}
                          className="block text-xs font-semibold text-[#16233F]"
                        >
                          Area Montessori
                        </label>
                        <select
                          id={`act-area-${act.id}`}
                          value={act.area}
                          onChange={(e) =>
                            updateActivity(act.id, {
                              area: e.target.value as MontessoriArea,
                            })
                          }
                          className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3 text-sm"
                        >
                          <option value="Practical Life">Practical Life</option>
                          <option value="Sensorial">Sensorial</option>
                          <option value="Bahasa">Bahasa</option>
                          <option value="Matematika">Matematika</option>
                          <option value="Budaya dan Alam">Budaya dan Alam</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`act-app-${act.id}`}
                          className="block text-xs font-semibold text-[#16233F]"
                        >
                          Apparatus Katalog
                        </label>
                        <select
                          id={`act-app-${act.id}`}
                          value={act.apparatus}
                          onChange={(e) =>
                            updateActivity(act.id, { apparatus: e.target.value })
                          }
                          className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3 text-sm"
                        >
                          <option value="">-- Pilih apparatus --</option>
                          {materials
                            .filter((m) => m.area === act.area)
                            .map((m) => (
                              <option key={m.id} value={m.apparatus}>
                                {m.apparatus}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>

                    <div className="mt-3">
                      <label
                        htmlFor={`act-desc-${act.id}`}
                        className="block text-xs font-semibold text-[#16233F]"
                      >
                        Catatan Observasi Guru
                      </label>
                      <textarea
                        id={`act-desc-${act.id}`}
                        rows={2}
                        value={act.description}
                        onChange={(e) =>
                          updateActivity(act.id, { description: e.target.value })
                        }
                        placeholder="Tuliskan bagaimana anak berinteraksi dan mengoreksi diri saat bekerja..."
                        className="mt-1 w-full rounded-xl border border-[#D4DCEB] bg-white p-3 text-sm"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Step 4: Foto Dokumentasi */}
            <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#173FAD] font-display text-xs font-bold text-white">
                  4
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-[#16233F]">
                    Foto Dokumentasi
                  </h3>
                  <p className="text-xs text-[#5A6B8A]">
                    {activeReportToggles.directMediaUploadEnabled
                      ? 'Masukkan URL foto (sesuai PRD) atau unggah berkas JPG/PNG/WebP langsung (saklar fitur tambahan cabang menyala).'
                      : 'Masukkan tautan URL foto dokumentasi kegiatan (sesuai perilaku PRD Balita Center v2.0).'}
                  </p>
                </div>
              </div>

              {/* PRD Standard: Photo via URL */}
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                <div className="sm:col-span-6">
                  <label
                    htmlFor="report-photo-url"
                    className="block text-xs font-semibold text-[#16233F]"
                  >
                    URL Foto Dokumentasi (HTTPS)
                  </label>
                  <input
                    id="report-photo-url"
                    type="url"
                    value={photoUrlInput}
                    onChange={(e) => setPhotoUrlInput(e.target.value)}
                    placeholder="https://contoh-penyimpanan-sekolah.id/foto-kegiatan.jpg"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label
                    htmlFor="report-photo-caption"
                    className="block text-xs font-semibold text-[#16233F]"
                  >
                    Keterangan Foto
                  </label>
                  <input
                    id="report-photo-caption"
                    type="text"
                    value={photoCaptionInput}
                    onChange={(e) => setPhotoCaptionInput(e.target.value)}
                    placeholder="Mis. Kerja Menara Merah Muda"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
                  />
                </div>
                <div className="flex items-end sm:col-span-3">
                  <button
                    type="button"
                    onClick={handleAddPhotoByUrl}
                    className="btn-press inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#173FAD] px-3.5 text-xs font-semibold text-white hover:bg-[#102C7A]"
                  >
                    <Link2 className="h-4 w-4" />
                    Tambah URL Foto
                  </button>
                </div>
              </div>

              {/* Extra Feature Toggle: Direct File Upload (OFF by default) */}
              <div className="mt-4 flex flex-col gap-3 border-t border-[#E6EAF2] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                {activeReportToggles.directMediaUploadEnabled ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="btn-press inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#173FAD] bg-[#E8EEFC]/40 px-4 py-2.5 text-sm font-semibold text-[#173FAD] hover:bg-[#E8EEFC]">
                      {uploadingPhoto ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      {uploadingPhoto
                        ? 'Mengunggah foto...'
                        : 'Unggah Berkas Foto Langsung'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={uploadingPhoto}
                        onChange={(e) => void handleFileUpload(e)}
                        className="sr-only"
                      />
                    </label>
                    <span className="text-[11px] font-medium text-[#5A6B8A]">
                      {EXTRA_FEATURE_DISCLAIMER} (aktif untuk cabang ini)
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-[#5A6B8A]">
                    Unggah berkas langsung sedang <strong>MATI</strong> untuk cabang ini ({EXTRA_FEATURE_DISCLAIMER}). Owner atau Branch Manager dapat menyalakannya di Pengaturan bila diperlukan.
                  </p>
                )}

                {demoMode && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextSample =
                        SAMPLE_REPORT_PHOTOS[
                          editingReport.photos.length % SAMPLE_REPORT_PHOTOS.length
                        ];
                      setEditingReport({
                        ...editingReport,
                        photos: [
                          ...editingReport.photos,
                          {
                            ...nextSample,
                            id: `sample-${Date.now()}`,
                          },
                        ],
                      });
                    }}
                    className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#E6EAF2] bg-white px-4 py-2.5 text-xs font-semibold text-[#16233F] hover:bg-[#FFF9F0]"
                  >
                    <Camera className="h-4 w-4 text-[#008F83]" />
                    Isi URL Foto Contoh (Mode Demo)
                  </button>
                )}
              </div>

              {uploadError && (
                <div
                  role="alert"
                  className="mt-3 rounded-xl border border-[#F6C5C0] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]"
                >
                  {uploadError}
                </div>
              )}

              {editingReport.photos.length > 0 ? (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {editingReport.photos.map((photo) => (
                    <div
                      key={photo.id}
                      className="overflow-hidden rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/40"
                    >
                      <img
                        src={photo.url}
                        alt={photo.caption}
                        className="h-36 w-full object-cover"
                      />
                      <div className="flex items-center justify-between gap-2 p-3">
                        <input
                          type="text"
                          value={photo.caption}
                          aria-label="Keterangan foto"
                          onChange={(e) =>
                            setEditingReport({
                              ...editingReport,
                              photos: editingReport.photos.map((p) =>
                                p.id === photo.id
                                  ? { ...p, caption: e.target.value }
                                  : p
                              ),
                            })
                          }
                          className="w-full rounded-lg border border-transparent bg-transparent px-1.5 py-1 text-xs text-[#16233F] focus:border-[#D4DCEB] focus:bg-white focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label="Hapus foto"
                          onClick={() =>
                            setEditingReport({
                              ...editingReport,
                              photos: editingReport.photos.filter(
                                (p) => p.id !== photo.id
                              ),
                            })
                          }
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#B3261E] hover:bg-[#FDECEA]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-xs text-[#B3261E]">
                  Belum ada foto terlampir. Minimal 1 foto wajib ada sebelum laporan diterbitkan.
                </p>
              )}
            </section>

            {/* Step 5: Kondisi Anak */}
            <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#173FAD] font-display text-xs font-bold text-white">
                  5
                </span>
                <h3 className="font-display text-base font-bold text-[#16233F]">
                  Kondisi Anak Hari Ini
                </h3>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="cond-mood" className="block text-xs font-semibold text-[#16233F]">
                    Suasana Hati (Mood)
                  </label>
                  <select
                    id="cond-mood"
                    value={editingReport.condition.mood}
                    onChange={(e) =>
                      setEditingReport({
                        ...editingReport,
                        condition: {
                          ...editingReport.condition,
                          mood: e.target.value as DailyReport['condition']['mood'],
                        },
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3 text-sm"
                  >
                    <option value="Ceria">Ceria</option>
                    <option value="Tenang">Tenang</option>
                    <option value="Butuh Pendampingan">Butuh Pendampingan</option>
                    <option value="Lelah">Lelah</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="cond-nap" className="block text-xs font-semibold text-[#16233F]">
                    Tidur Siang
                  </label>
                  <select
                    id="cond-nap"
                    value={editingReport.condition.napQuality}
                    onChange={(e) =>
                      setEditingReport({
                        ...editingReport,
                        condition: {
                          ...editingReport.condition,
                          napQuality: e.target.value as DailyReport['condition']['napQuality'],
                        },
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3 text-sm"
                  >
                    <option value="Nyenyak (60-90 mnt)">Nyenyak (60-90 mnt)</option>
                    <option value="Sebentar (30 mnt)">Sebentar (30 mnt)</option>
                    <option value="Tidak Tidur Siang">Tidak Tidur Siang</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="cond-meal" className="block text-xs font-semibold text-[#16233F]">
                    Makan Siang
                  </label>
                  <select
                    id="cond-meal"
                    value={editingReport.condition.mealLevel}
                    onChange={(e) =>
                      setEditingReport({
                        ...editingReport,
                        condition: {
                          ...editingReport.condition,
                          mealLevel: e.target.value as DailyReport['condition']['mealLevel'],
                        },
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3 text-sm"
                  >
                    <option value="Habis">Habis</option>
                    <option value="Sebagian Besar">Sebagian Besar</option>
                    <option value="Sedikit">Sedikit</option>
                  </select>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="cond-snack" className="block text-xs font-semibold text-[#16233F]">
                    Catatan Camilan &amp; Mood
                  </label>
                  <input
                    id="cond-snack"
                    type="text"
                    value={editingReport.condition.snackNote}
                    onChange={(e) =>
                      setEditingReport({
                        ...editingReport,
                        condition: {
                          ...editingReport.condition,
                          snackNote: e.target.value,
                        },
                      })
                    }
                    placeholder="Contoh: Buah potong dan air putih habis"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D4DCEB] px-3 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="cond-toilet" className="block text-xs font-semibold text-[#16233F]">
                    Catatan Toilet / Popok
                  </label>
                  <input
                    id="cond-toilet"
                    type="text"
                    value={editingReport.condition.toiletNote}
                    onChange={(e) =>
                      setEditingReport({
                        ...editingReport,
                        condition: {
                          ...editingReport.condition,
                          toiletNote: e.target.value,
                        },
                      })
                    }
                    placeholder="Contoh: Mandiri ke toilet 3 kali"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D4DCEB] px-3 text-sm"
                  />
                </div>
              </div>
            </section>

            {/* Step 6: Saran Kegiatan di Rumah */}
            <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#173FAD] font-display text-xs font-bold text-white">
                  6
                </span>
                <h3 className="font-display text-base font-bold text-[#16233F]">
                  Saran Kegiatan di Rumah (Katalog)
                </h3>
              </div>

              <div className="mt-4">
                <label htmlFor="rep-home-act" className="block text-xs font-semibold text-[#16233F]">
                  Pilih Kegiatan Penguatan untuk Orang Tua
                </label>
                <select
                  id="rep-home-act"
                  value={editingReport.homeActivityId}
                  onChange={(e) => {
                    const item = HOME_ACTIVITY_CATALOG.find(
                      (h) => h.id === e.target.value
                    );
                    if (!item) return;
                    setEditingReport({
                      ...editingReport,
                      homeActivityId: item.id,
                      homeActivityTitle: item.title,
                      homeActivityGuide: item.guide,
                    });
                  }}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm"
                >
                  {HOME_ACTIVITY_CATALOG.map((item) => (
                    <option key={item.id} value={item.id}>
                      [{item.area}] {item.title}
                    </option>
                  ))}
                </select>
                <p className="mt-2.5 rounded-xl bg-[#F2FBF7] p-3 text-xs leading-relaxed text-[#0E4D45]">
                  {editingReport.homeActivityGuide}
                </p>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: Step 7 — Publish Gate Checklist, Review Mode & Parent Preview */}
          <div className="space-y-5 xl:sticky xl:top-24 xl:col-span-5">
            {/* Step 7 & Publish Guard Checklist */}
            <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#008F83] font-display text-xs font-bold text-white">
                  7
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-[#16233F]">
                    Syarat Terbit &amp; Panel Review
                  </h3>
                  <p className="text-xs text-[#5A6B8A]">
                    Ketiga syarat wajib terpenuhi sebelum laporan terbit ke Balita Connect.
                  </p>
                </div>
              </div>

              {/* Hard Publish Checklist */}
              <ul className="mt-4 space-y-2.5">
                {[
                  {
                    ok: checklist.hasFacilitator,
                    label: 'Fasilitator utama sudah dipilih',
                  },
                  {
                    ok: checklist.hasStarredApparatus,
                    label: 'Minimal 1 aktivitas berbintang dengan apparatus terisi',
                  },
                  {
                    ok: checklist.hasPhoto,
                    label: 'Minimal 1 foto dokumentasi terlampir',
                  },
                ].map((item) => (
                  <li
                    key={item.label}
                    className={cn(
                      'flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium',
                      item.ok
                        ? 'border-[#BCE9D7] bg-[#F2FBF7] text-[#0E4D45]'
                        : 'border-[#F6C5C0] bg-[#FDECEA] text-[#B3261E]'
                    )}
                  >
                    {item.ok ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#008F83]" />
                    ) : (
                      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B3261E]" />
                    )}
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>

              {!checklist.canPublish && !serverRejection && (
                <div className="mt-3 rounded-xl bg-[#FFF9F0] p-3 text-xs leading-relaxed text-[#92400E]">
                  <strong>Pratinjau syarat belum lengkap:</strong>{' '}
                  {checklist.missing.join('; ')}. Jika Anda menekan Terbitkan sekarang, server dan aturan Firestore akan menolak dan mengembalikan daftar syarat yang belum terpenuhi.
                </div>
              )}

              {serverRejection && (
                <div
                  role="alert"
                  className="mt-3 rounded-2xl border border-[#F6C5C0] bg-[#FDECEA] p-3.5 text-xs text-[#B3261E]"
                >
                  <div className="flex items-start gap-2">
                    <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-bold">
                        Ditolak Server: {serverRejection.error}
                      </p>
                      {serverRejection.unmetRequirements.length > 0 && (
                        <ul className="mt-2 list-disc space-y-1 pl-4 text-[#8D1E18]">
                          {serverRejection.unmetRequirements.map((req) => (
                            <li key={req.code}>
                              <strong>{req.label}:</strong> {req.detail}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  disabled={savingReport}
                  onClick={() =>
                    void handleSaveWithStatus(
                      'published',
                      `Laporan ${selectedChild?.nickname || ''} resmi terbit dan kini tampil di Balita Connect.`,
                      {
                        reviewedBy: 'Ibu Rini Rahmawati, S.Pd',
                        reviewerNote: undefined,
                      }
                    )
                  }
                  className={cn(
                    'btn-press flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-60',
                    checklist.canPublish
                      ? 'bg-[#008F83] hover:bg-[#00776D]'
                      : 'bg-[#5A6B8A] hover:bg-[#465672]'
                  )}
                >
                  {savingReport ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  {savingReport
                    ? 'Memvalidasi Syarat Terbit di Server...'
                    : 'Terbitkan ke Balita Connect'}
                </button>

                {canReview && (
                  <div className="space-y-2 pt-1">
                    {!showRevisionBox ? (
                      <button
                        type="button"
                        onClick={() => setShowRevisionBox(true)}
                        className="btn-press min-h-[42px] w-full rounded-xl border border-[#F6C5C0] bg-white px-4 py-2 text-xs font-semibold text-[#B3261E] hover:bg-[#FDECEA]"
                      >
                        Mode Review Kepala Sekolah: Minta Revisi
                      </button>
                    ) : (
                      <div className="space-y-2 rounded-2xl border border-[#F6C5C0] bg-[#FFF9F0] p-3">
                        <label
                          htmlFor="rev-note"
                          className="block text-xs font-semibold text-[#16233F]"
                        >
                          Catatan Revisi untuk Guru
                        </label>
                        <textarea
                          id="rev-note"
                          rows={2}
                          value={revisionNoteInput}
                          onChange={(e) => setRevisionNoteInput(e.target.value)}
                          placeholder="Tuliskan bagian observasi atau foto yang perlu dilengkapi..."
                          className="w-full rounded-xl border border-[#D4DCEB] bg-white p-2.5 text-xs"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowRevisionBox(false)}
                            className="min-h-[36px] rounded-lg border border-[#E6EAF2] bg-white px-3 text-xs font-semibold text-[#5A6B8A]"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleSaveWithStatus(
                                'revisi',
                                'Status laporan diubah ke Revisi beserta catatan untuk guru.',
                                {
                                  reviewerNote:
                                    revisionNoteInput.trim() ||
                                    'Mohon lengkapi catatan observasi aktivitas utama.',
                                  reviewedBy: 'Ibu Rini Rahmawati, S.Pd',
                                }
                              )
                            }
                            className="min-h-[36px] rounded-lg bg-[#B3261E] px-3 text-xs font-semibold text-white"
                          >
                            Kirim Permintaan Revisi
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Live Parent Preview Card */}
            <section className="rounded-[20px] border border-[#E6EAF2] bg-[#FFF9F0] p-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#173FAD]">
                  <Eye className="h-4 w-4" />
                  Pratinjau Tampilan Orang Tua
                </span>
                <span className="text-[11px] text-[#5A6B8A]">Balita Connect</span>
              </div>

              <div className="mt-3 rounded-2xl border border-[#E6EAF2] bg-white p-4">
                <div className="flex items-center gap-3">
                  {selectedChild && (
                    <ChildAvatar
                      name={selectedChild.fullName}
                      seed={selectedChild.id}
                      size="sm"
                    />
                  )}
                  <div>
                    <p className="font-display text-sm font-bold text-[#16233F]">
                      {selectedChild?.fullName || 'Anak'}
                    </p>
                    <p className="text-[11px] text-[#5A6B8A]">
                      {formatShortDate(editingReport.date)} · Fasilitator:{' '}
                      {facilitator?.name || 'Belum dipilih'}
                    </p>
                  </div>
                </div>

                {editingReport.photos[0] && (
                  <img
                    src={editingReport.photos[0].url}
                    alt={editingReport.photos[0].caption}
                    className="mt-3 h-32 w-full rounded-xl object-cover"
                  />
                )}

                <div className="mt-3 space-y-2">
                  {editingReport.activities.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-xl bg-[#FFF9F0] p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#16233F]">
                          {a.apparatus || '(Apparatus belum dipilih)'}
                        </span>
                        <span className="tabular-nums text-[#5A6B8A]">
                          {a.time}
                        </span>
                      </div>
                      {a.description && (
                        <p className="mt-1 text-[#5A6B8A]">{a.description}</p>
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#E6EAF2] pt-3 text-center text-[11px]">
                  <div className="rounded-lg bg-[#F2FBF7] p-1.5">
                    <p className="text-[#5A6B8A]">Mood</p>
                    <p className="font-semibold text-[#16233F]">
                      {editingReport.condition.mood}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#F2FBF7] p-1.5">
                    <p className="text-[#5A6B8A]">Makan</p>
                    <p className="font-semibold text-[#16233F]">
                      {editingReport.condition.mealLevel}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#F2FBF7] p-1.5">
                    <p className="text-[#5A6B8A]">Tidur</p>
                    <p className="truncate font-semibold text-[#16233F]">
                      {editingReport.condition.napQuality.split(' ')[0]}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  // Main Daily Reports List Screen
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-[#16233F]">
            Laporan Harian Anak (Produk Inti)
          </h2>
          <p className="mt-0.5 text-sm text-[#5A6B8A]">
            Setiap laporan melewati alur Draft, Review Kepala Sekolah, hingga Terbit di Balita Connect dengan syarat apparatus dan foto terjaga.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateEditor}
          className="btn-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#102C7A] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Buat Laporan
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_FILTERS.map((f) => {
          const count = reports.filter((r) => {
            const branchOk = activeBranchId === 'all' || r.branchId === activeBranchId;
            return branchOk && (f.id === 'semua' || r.status === f.id);
          }).length;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={cn(
                'btn-press min-h-[42px] rounded-xl px-4 py-2 text-xs font-semibold transition-colors',
                statusFilter === f.id
                  ? 'bg-[#173FAD] text-white'
                  : 'border border-[#E6EAF2] bg-white text-[#5A6B8A] hover:text-[#16233F]'
              )}
            >
              {f.label}{' '}
              <span className="ml-1 tabular-nums opacity-80">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Reports List */}
      {scopedReports.length === 0 ? (
        <EmptyState
          title="Belum ada laporan pada status ini"
          description="Buat laporan harian baru untuk mencatat aktivitas Montessori dan kondisi anak hari ini."
          actionLabel="Buat Laporan Pertama"
          onAction={openCreateEditor}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {scopedReports.map((rep) => {
            const child = childrenList.find((c) => c.id === rep.childId);
            const fac = staffList.find((s) => s.id === rep.facilitatorId);
            const statusMeta = getReportStatusMeta(rep.status);
            const check = evaluatePublishChecklist(rep);
            const starred = rep.activities.find((a) => a.isStarred);

            return (
              <article
                key={rep.id}
                className="flex flex-col justify-between rounded-[20px] border border-[#E6EAF2] bg-white p-5 transition-colors hover:border-[#173FAD]/35"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {child && (
                        <ChildAvatar
                          name={child.fullName}
                          seed={child.id}
                          size="md"
                        />
                      )}
                      <div>
                        <h3 className="font-display text-base font-bold text-[#16233F]">
                          {child?.fullName || 'Anak'}
                        </h3>
                        <p className="text-xs text-[#5A6B8A]">
                          {child?.program} · {formatShortDate(rep.date)} ·{' '}
                          {fac?.name || 'Fasilitator belum dipilih'}
                        </p>
                      </div>
                    </div>
                    <StatusChip label={statusMeta.label} tone={statusMeta.tone} />
                  </div>

                  <div className="mt-4 rounded-2xl bg-[#FFF9F0]/75 p-3.5 text-xs">
                    <p className="font-semibold text-[#16233F]">
                      Aktivitas Utama:{' '}
                      <span className="text-[#173FAD]">
                        {starred?.apparatus || 'Belum ada apparatus berbintang'}
                      </span>
                    </p>
                    <p className="mt-1 line-clamp-2 text-[#5A6B8A]">
                      {starred?.description || rep.activities[0]?.description || 'Catatan observasi belum diisi.'}
                    </p>
                  </div>

                  {rep.status === 'revisi' && rep.reviewerNote && (
                    <p className="mt-3 rounded-xl border border-[#F6C5C0] bg-[#FDECEA] px-3 py-2 text-xs text-[#B3261E]">
                      Catatan revisi: {rep.reviewerNote}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6EAF2] pt-3.5">
                  <div className="flex items-center gap-3 text-xs text-[#5A6B8A]">
                    <span>{rep.activities.length} aktivitas</span>
                    <span aria-hidden="true">·</span>
                    <span>{rep.photos.length} foto</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={cn(
                        'font-semibold',
                        check.canPublish ? 'text-[#008F83]' : 'text-[#B3261E]'
                      )}
                    >
                      {check.canPublish ? 'Syarat terbit lengkap' : 'Syarat belum lengkap'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openExistingReport(rep)}
                    className="btn-press min-h-[40px] rounded-xl bg-[#173FAD] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#102C7A]"
                  >
                    {rep.status === 'menunggu_review' && canReview
                      ? 'Tinjau & Terbitkan'
                      : 'Buka Editor'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
