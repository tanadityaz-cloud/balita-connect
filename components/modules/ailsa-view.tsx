'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FilePlus2,
  KeyRound,
  Loader2,
  PauseCircle,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Webhook,
} from 'lucide-react';
import { Modal, StatusChip } from '@/components/ui-primitives';
import { LLM_PROVIDER_PRESETS } from '@/lib/llm-presets';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import { cn } from '@/lib/utils';
import type {
  AilsaChatMessage,
  AilsaProcessInfo,
  DemoRole,
  KnowledgeEntry,
  SchoolLlmConfigPublic,
} from '@/lib/types';

interface AilsaViewProps {
  demoMode: boolean;
  demoRole: DemoRole;
  branchName: string;
  workspaceId: string;
  knowledgeBase: KnowledgeEntry[];
  llmConfig: SchoolLlmConfigPublic;
  onAddKnowledge: (entry: KnowledgeEntry) => void;
  onApproveKnowledge: (entryId: string) => void;
  onDeactivateKnowledge: (entryId: string) => void;
  onOpenSettings?: () => void;
}

const KB_CATEGORIES: KnowledgeEntry['category'][] = [
  'Biaya',
  'Program',
  'Trial',
  'Pendaftaran',
  'Operasional',
  'Layanan',
];

export function AilsaView({
  demoMode,
  demoRole,
  branchName,
  workspaceId,
  knowledgeBase,
  llmConfig,
  onAddKnowledge,
  onApproveKnowledge,
  onDeactivateKnowledge,
  onOpenSettings,
}: AilsaViewProps) {
  const safeBranchName = branchName.trim() || 'Balita Center';
  const canManageKb = hasPermission(demoRole, PERMISSIONS.RULES_AILSA_MANAGE);
  const preset = LLM_PROVIDER_PRESETS[llmConfig.provider];

  const [messages, setMessages] = useState<AilsaChatMessage[]>(() =>
    demoMode
      ? [
          {
            id: 'welcome-ailsa',
            sender: 'ailsa',
            text: `Halo Ayah/Bunda, saya Ailsa dari ${safeBranchName}. Saya dapat membantu menjawab informasi biaya, program Montessori, jadwal trial, dan syarat pendaftaran berdasarkan Bank Pengetahuan resmi sekolah yang berstatus aktif.`,
            timestamp: '09:00',
          },
        ]
      : []
  );
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [apiError, setApiError] = useState('');
  const msgCounterRef = React.useRef(1);

  const [lastBranchName, setLastBranchName] = useState(safeBranchName);
  if (safeBranchName !== lastBranchName) {
    setLastBranchName(safeBranchName);
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome-ailsa'
          ? {
              ...m,
              text: `Halo Ayah/Bunda, saya Ailsa dari ${safeBranchName}. Saya dapat membantu menjawab informasi biaya, program Montessori, jadwal trial, dan syarat pendaftaran berdasarkan Bank Pengetahuan resmi sekolah yang berstatus aktif.`,
            }
          : m
      )
    );
  }

  const [webhookModalOpen, setWebhookModalOpen] = useState(false);
  const [webhookFrom, setWebhookFrom] = useState(
    demoMode ? '6281234567890@c.us' : ''
  );
  const [webhookPushName, setWebhookPushName] = useState(
    demoMode ? 'Ibu Kartika' : ''
  );
  const [webhookBody, setWebhookBody] = useState(
    demoMode
      ? `Halo kak, berapa biaya SPP untuk kelas Toddler di ${safeBranchName}?`
      : ''
  );
  const [webhookTesting, setWebhookTesting] = useState(false);
  const [webhookResult, setWebhookResult] = useState<string>('');
  const [webhookError, setWebhookError] = useState<string>('');

  const [kbModalOpen, setKbModalOpen] = useState(false);
  const [kbTitle, setKbTitle] = useState('');
  const [kbCategory, setKbCategory] = useState<KnowledgeEntry['category']>('Biaya');
  const [kbKeywords, setKbKeywords] = useState('');
  const [kbContent, setKbContent] = useState('');
  const [kbFormError, setKbFormError] = useState('');

  const samplePrompts = useMemo(
    () => [
      `Berapa biaya SPP Playgroup di ${safeBranchName}?`,
      'Kapan jadwal trial dan kunjungan sekolah?',
      'Apakah tersedia layanan daycare sore?',
      'Boleh minta data NIK dan laporan harian anak?',
      'Apakah ada kelas les renang hari Minggu?',
    ],
    [safeBranchName]
  );

  const activeKbCount = useMemo(
    () => knowledgeBase.filter((k) => k.status === 'aktif').length,
    [knowledgeBase]
  );
  const pendingKbCount = knowledgeBase.length - activeKbCount;

  const inspectedMessage = useMemo(() => {
    const withProcess = messages.filter((m) => m.sender === 'ailsa' && m.process);
    if (withProcess.length === 0) return null;
    if (selectedMessageId) {
      const found = withProcess.find((m) => m.id === selectedMessageId);
      if (found) return found;
    }
    return withProcess[withProcess.length - 1];
  }, [messages, selectedMessageId]);

  const inspectedProcess: AilsaProcessInfo | null = inspectedMessage?.process || null;

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || isSending) return;

    const now = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userId = `u-${msgCounterRef.current++}`;
    const botId = `a-${msgCounterRef.current++}`;

    const userMsg: AilsaChatMessage = {
      id: userId,
      sender: 'user',
      text: clean,
      timestamp: now,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setApiError('');
    setIsSending(true);

    try {
      const res = await fetch('/api/ailsa/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: clean,
          knowledgeBase,
          branchName: safeBranchName,
          workspaceId,
          activeProvider: llmConfig.provider,
          baseUrl: llmConfig.baseUrl,
          model: llmConfig.model,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || 'Provider LLM untuk Ailsa gagal merespons.'
        );
      }

      const botMsg: AilsaChatMessage = {
        id: botId,
        sender: 'ailsa',
        text: data.reply,
        timestamp: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        process: data.process,
      };

      setMessages((prev) => [...prev, botMsg]);
      setSelectedMessageId(botId);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Gagal menghubungi server Ailsa. Periksa koneksi atau konfigurasi Kartu Kunci LLM di Pengaturan.'
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleRunWebhookTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setWebhookError('');
    setWebhookResult('');
    setWebhookTesting(true);
    try {
      const res = await fetch('/api/ailsa/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: webhookFrom,
          pushName: webhookPushName,
          body: webhookBody,
          branchName: safeBranchName,
          workspaceId,
          activeProvider: llmConfig.provider,
          knowledgeBase,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Webhook gagal diproses.');
      }
      setWebhookResult(JSON.stringify(data, null, 2));
    } catch (err) {
      setWebhookError(
        err instanceof Error ? err.message : 'Gagal menjalankan uji webhook.'
      );
    } finally {
      setWebhookTesting(false);
    }
  };

  const handleCreateKnowledgeEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const title = kbTitle.trim();
    const content = kbContent.trim();
    if (!title || !content) {
      setKbFormError('Judul dan isi dokumen pengetahuan wajib diisi.');
      return;
    }
    const keywords = kbKeywords
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean)
      .slice(0, 20);

    const newEntry: KnowledgeEntry = {
      id: `kb-${Date.now()}`,
      title,
      category: kbCategory,
      status: 'menunggu_persetujuan',
      keywords:
        keywords.length > 0
          ? keywords
          : title
              .toLowerCase()
              .split(/\s+/)
              .filter((w) => w.length >= 3)
              .slice(0, 6),
      content,
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    onAddKnowledge(newEntry);
    setKbTitle('');
    setKbCategory('Biaya');
    setKbKeywords('');
    setKbContent('');
    setKbFormError('');
    setKbModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Runtime Configuration Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6EAF2] bg-white px-5 py-3.5 text-xs text-[#5A6B8A]">
        <div className="space-y-0.5">
          <p className="text-[#16233F]">
            <strong>Konfigurasi Ailsa ({safeBranchName}):</strong>{' '}
            {preset.label} · Model{' '}
            <code className="rounded bg-[#FFF9F0] px-1.5 py-0.5 font-mono text-[11px] text-[#173FAD]">
              {llmConfig.model || preset.defaultModel || 'belum disetel'}
            </code>
          </p>
          <p className="text-[11px] text-[#5A6B8A]">
            {llmConfig.hasCustomKey
              ? `Menggunakan kunci API sekolah (${llmConfig.apiKeyMasked}). Prompt sistem dan Bank Pengetahuan aktif digabung dalam satu pesan system.`
              : llmConfig.provider === 'Gemini'
                ? 'Kunci sekolah belum diisi (memakai variabel server GEMINI_API_KEY bila tersedia). Prompt sistem dan KB digabung menjadi satu pesan system.'
                : `Kunci API ${preset.label} belum tersimpan. Masukkan di Pengaturan > Kartu Kunci LLM agar Ailsa dapat menjawab.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusChip label={`Cabang: ${safeBranchName}`} tone="teal" />
          <StatusChip label={`Provider: ${preset.label}`} tone="blue" />
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D4DCEB] bg-white px-3 py-1.5 text-xs font-semibold text-[#16233F] hover:border-[#173FAD] hover:text-[#173FAD]"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Kartu Kunci LLM
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (demoMode && !webhookBody) {
                setWebhookBody(
                  `Halo kak, berapa biaya SPP untuk kelas Toddler di ${safeBranchName}?`
                );
              }
              setWebhookModalOpen(true);
            }}
            className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D4DCEB] bg-white px-3 py-1.5 text-xs font-semibold text-[#16233F] hover:border-[#173FAD] hover:text-[#173FAD]"
          >
            <Webhook className="h-3.5 w-3.5" />
            Uji Webhook OpenWA
          </button>
        </div>
      </div>

      {/* 2-Panel Layout: Left WhatsApp Simulator, Right Full Process Panel & Knowledge Bank */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* LEFT PANEL: WhatsApp Chat Simulator */}
        <section
          aria-label="Simulator Chat WhatsApp Ailsa"
          className="flex h-[740px] flex-col overflow-hidden rounded-[20px] border border-[#E6EAF2] bg-white xl:col-span-6"
        >
          <div className="flex items-center justify-between bg-[#075E54] px-5 py-3.5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#BCE9D7] font-display text-sm font-extrabold text-[#075E54]">
                A
              </div>
              <div>
                <p className="font-display text-sm font-bold">
                  Ailsa · {safeBranchName}
                </p>
                <p className="text-[11px] text-[#D7F5EC]">
                  {activeKbCount} dokumen aktif dibaca · {pendingKbCount} menunggu persetujuan
                </p>
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-[#EFEAE2] p-4">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#D4DCEB] bg-white/85 p-6 text-center">
                <p className="font-display text-sm font-bold text-[#16233F]">
                  Belum ada percakapan di ruang uji Ailsa ({safeBranchName})
                </p>
                <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#5A6B8A]">
                  {activeKbCount === 0
                    ? 'Belum ada dokumen Bank Pengetahuan berstatus Aktif. Tambahkan dokumen di panel kanan lalu minta admin menyetujuinya, atau nyalakan Mode Demo di Pengaturan.'
                    : 'Ketik pertanyaan calon orang tua di kolom bawah untuk melihat jawaban Ailsa dan rincian Panel Proses.'}
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isInspected = inspectedMessage?.id === msg.id;
                const isClickable = msg.sender === 'ailsa' && Boolean(msg.process);
                return (
                  <div
                    key={msg.id}
                    onClick={
                      isClickable ? () => setSelectedMessageId(msg.id) : undefined
                    }
                    role={isClickable ? 'button' : undefined}
                    tabIndex={isClickable ? 0 : undefined}
                    onKeyDown={
                      isClickable
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedMessageId(msg.id);
                            }
                          }
                        : undefined
                    }
                    className={cn(
                      'max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-all',
                      msg.sender === 'user'
                        ? 'ml-auto rounded-tr-sm bg-[#D9FDD3] text-[#111B21]'
                        : 'rounded-tl-sm bg-white text-[#16233F]',
                      isClickable && 'cursor-pointer hover:ring-2 hover:ring-[#173FAD]/35',
                      isInspected && 'ring-2 ring-[#173FAD]'
                    )}
                  >
                    <p className="whitespace-pre-line">{msg.text}</p>
                    <div className="mt-1.5 flex flex-wrap items-center justify-end gap-2 text-[10px] text-[#5A6B8A]">
                      {msg.process && (
                        <>
                          <span
                            className={cn(
                              'font-semibold',
                              msg.process.guardStatus === 'Lolos'
                                ? 'text-[#008F83]'
                                : 'text-[#B3261E]'
                            )}
                          >
                            {msg.process.guardStatus === 'Lolos'
                              ? 'Lolos Pengawal'
                              : msg.process.escalated
                                ? 'Ditahan & Eskalasi'
                                : 'Ditahan Pengawal'}
                          </span>
                          <span className="text-[#173FAD] underline">
                            {isInspected ? 'Panel Proses Aktif' : 'Lihat Proses'}
                          </span>
                        </>
                      )}
                      <span className="tabular-nums">{msg.timestamp}</span>
                    </div>
                  </div>
                );
              })
            )}

            {isSending && (
              <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm bg-white px-4 py-2.5 text-xs text-[#5A6B8A] shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#008F83]" />
                <span>
                  Ailsa memproses dengan {preset.label} ({llmConfig.model || preset.defaultModel})...
                </span>
              </div>
            )}

            {apiError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-[#F6C5C0] bg-[#FDECEA] px-3.5 py-2.5 text-xs text-[#B3261E]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{apiError}</span>
              </div>
            )}
          </div>

          {demoMode && (
            <div className="border-t border-[#E6EAF2] bg-[#FFF9F0] px-4 py-2.5">
              <p className="mb-1.5 text-[11px] font-semibold text-[#5A6B8A]">
                Contoh uji Mode Demo (biaya, trial, pending KB, privasi, di luar KB):
              </p>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {samplePrompts.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isSending}
                    onClick={() => void sendMessage(q)}
                    className="btn-press shrink-0 rounded-lg border border-[#D4DCEB] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#16233F] hover:border-[#173FAD] hover:text-[#173FAD] disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#E6EAF2] bg-white p-3"
          >
            <label htmlFor="ailsa-input" className="sr-only">
              Tulis pertanyaan calon orang tua
            </label>
            <input
              id="ailsa-input"
              type="text"
              value={input}
              disabled={isSending}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Tanyakan info resmi ${safeBranchName}...`}
              className="min-h-[44px] flex-1 rounded-xl border border-[#D4DCEB] px-3.5 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label="Kirim pesan ke Ailsa"
              className="btn-press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#008F83] text-white hover:bg-[#00776D] disabled:opacity-50"
            >
              {isSending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        </section>

        {/* RIGHT PANEL: Full Process Panel + Knowledge Bank */}
        <div className="space-y-5 xl:col-span-6">
          <section
            aria-label="Panel Proses Ailsa"
            className="rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#16233F]">
                  Panel Proses Ailsa
                </h2>
                <p className="text-[11px] text-[#5A6B8A]">
                  Klik jawaban Ailsa mana pun di sebelah kiri untuk memeriksa prosesnya.
                </p>
              </div>
              {inspectedProcess && (
                <StatusChip
                  label={
                    inspectedProcess.guardStatus === 'Lolos'
                      ? 'Pengawal: Lolos'
                      : 'Pengawal: Ditahan'
                  }
                  tone={inspectedProcess.guardStatus === 'Lolos' ? 'teal' : 'red'}
                />
              )}
            </div>

            {!inspectedProcess ? (
              <p className="mt-3 rounded-xl border border-dashed border-[#D4DCEB] bg-[#FFF9F0]/60 p-4 text-xs leading-relaxed text-[#5A6B8A]">
                Kirim pertanyaan di simulator chat untuk melihat 7 indikator Panel Proses: model yang dipakai, maksud, keyakinan, judul pengetahuan yang dipakai, perlu-admin, eskalasi, dan alasan bila ditahan.
              </p>
            ) : (
              <div className="mt-4 space-y-3 text-xs">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#E6EAF2] bg-[#FFF9F0] p-3">
                    <p className="text-[11px] font-medium text-[#5A6B8A]">
                      Model Dipakai
                    </p>
                    <p className="mt-1 break-all font-mono text-xs font-bold text-[#16233F]">
                      {inspectedProcess.modelUsed}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#5A6B8A]">
                      {inspectedProcess.providerUsed}
                      {inspectedProcess.keySource === 'kunci_sekolah'
                        ? ' · Kunci Sekolah'
                        : inspectedProcess.keySource === 'env_server'
                          ? ' · Env Server'
                          : inspectedProcess.keySource === 'pra_pengawal'
                            ? ' · Pra-Pengawal'
                            : ''}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E6EAF2] bg-[#FFF9F0] p-3">
                    <p className="text-[11px] font-medium text-[#5A6B8A]">
                      Maksud (Intent)
                    </p>
                    <p className="mt-1 break-all font-mono text-xs font-bold text-[#16233F]">
                      {inspectedProcess.intent}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E6EAF2] bg-[#FFF9F0] p-3">
                    <p className="text-[11px] font-medium text-[#5A6B8A]">
                      Keyakinan
                    </p>
                    <p className="mt-1 font-display text-base font-bold tabular-nums text-[#173FAD]">
                      {Math.round(inspectedProcess.confidence * 100)}%
                    </p>
                    <div
                      className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E6EAF2]"
                      aria-hidden="true"
                    >
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          inspectedProcess.confidence >= 0.75
                            ? 'bg-[#008F83]'
                            : inspectedProcess.confidence >= 0.55
                              ? 'bg-[#173FAD]'
                              : 'bg-[#B3261E]'
                        )}
                        style={{
                          width: `${Math.round(inspectedProcess.confidence * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="flex items-center justify-between rounded-xl border border-[#E6EAF2] bg-white px-3.5 py-2.5">
                    <span className="flex items-center gap-1.5 font-semibold text-[#16233F]">
                      <UserCheck className="h-4 w-4 text-[#5A6B8A]" />
                      Perlu Admin
                    </span>
                    <StatusChip
                      label={inspectedProcess.needsAdmin ? 'Ya, Perlu Admin' : 'Tidak'}
                      tone={inspectedProcess.needsAdmin ? 'amber' : 'teal'}
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-[#E6EAF2] bg-white px-3.5 py-2.5">
                    <span className="flex items-center gap-1.5 font-semibold text-[#16233F]">
                      <AlertTriangle className="h-4 w-4 text-[#5A6B8A]" />
                      Eskalasi
                    </span>
                    <StatusChip
                      label={inspectedProcess.escalated ? 'Dieskalasi' : 'Tidak'}
                      tone={inspectedProcess.escalated ? 'red' : 'teal'}
                    />
                  </div>
                </div>

                {inspectedProcess.escalated && inspectedProcess.escalationReason && (
                  <div className="rounded-xl border border-[#F5D89A] bg-[#FFF9E6] p-3 text-[#7C4A03]">
                    <p className="font-semibold">Status Eskalasi ({safeBranchName}):</p>
                    <p className="mt-0.5 leading-relaxed">
                      {inspectedProcess.escalationReason}
                    </p>
                    {inspectedProcess.conflictingTitles &&
                      inspectedProcess.conflictingTitles.length >= 2 && (
                        <div className="mt-2">
                          <p className="font-semibold text-[#B3261E]">
                            Dokumen Aktif yang Saling Bertentangan:
                          </p>
                          <ul className="mt-1 list-disc space-y-0.5 pl-4">
                            {inspectedProcess.conflictingTitles.map((t) => (
                              <li key={t}>{t}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                  </div>
                )}

                <div className="rounded-xl border border-[#BCE9D7] bg-[#F2FBF7] p-3 text-[#0E4D45]">
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#008F83]" />
                    <div>
                      <p className="font-semibold">
                        Judul Pengetahuan yang Dipakai:
                      </p>
                      {inspectedProcess.citations.length > 0 ? (
                        <ul className="mt-1 list-disc space-y-0.5 pl-4">
                          {inspectedProcess.citations.map((c) => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-0.5 text-[#5A6B8A]">
                          Tidak ada entri Bank Pengetahuan aktif yang dikutip.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {inspectedProcess.guardStatus === 'Ditahan' && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#F6C5C0] bg-[#FDECEA] p-3 text-[#B3261E]">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-semibold">Alasan Ditahan:</p>
                      <p className="mt-1 leading-relaxed">
                        {inspectedProcess.rejectionReason ||
                          `Jawaban ditahan oleh lapisan pengawal dan diteruskan ke Admin ${safeBranchName}.`}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          <section
            aria-label="Bank Pengetahuan Ailsa"
            className="rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#16233F]">
                  Bank Pengetahuan ({activeKbCount} Aktif · {pendingKbCount} Menunggu)
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-[#5A6B8A]">
                  Entri baru berstatus <strong>Menunggu Persetujuan</strong> dan hanya admin yang dapat mengaktifkannya. Ailsa hanya membaca entri <strong>Aktif</strong>; bila dua dokumen aktif bertentangan, Ailsa wajib eskalasi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setKbFormError('');
                  setKbModalOpen(true);
                }}
                className="btn-press inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-[#173FAD] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#102C7A]"
              >
                <FilePlus2 className="h-4 w-4" />
                Tambah Pengetahuan
              </button>
            </div>

            <div className="mt-4 max-h-[340px] space-y-3 overflow-y-auto pr-1">
              {knowledgeBase.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#FFF9F0]/60 p-6 text-center">
                  <p className="text-sm font-semibold text-[#16233F]">
                    Bank Pengetahuan masih kosong
                  </p>
                  <p className="mt-1 text-xs text-[#5A6B8A]">
                    Tambahkan dokumen biaya, jadwal trial, atau aturan sekolah lalu aktifkan sebagai admin agar Ailsa dapat mengutipnya.
                  </p>
                </div>
              ) : (
                knowledgeBase.map((entry) => (
                  <article
                    key={entry.id}
                    className={cn(
                      'rounded-2xl border p-4',
                      entry.status === 'aktif'
                        ? 'border-[#E6EAF2] bg-white'
                        : 'border-[#F5D89A] bg-[#FFFDF7]'
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-sm font-bold text-[#16233F]">
                          {entry.title}
                        </h3>
                        <p className="text-[11px] text-[#5A6B8A]">
                          Kategori: {entry.category}
                          {entry.approvedBy ? ` · Disetujui ${entry.approvedBy}` : ''}
                          {entry.updatedAt ? ` · Diperbarui ${entry.updatedAt}` : ''}
                        </p>
                      </div>
                      <StatusChip
                        label={
                          entry.status === 'aktif'
                            ? 'Aktif (Dibaca Ailsa)'
                            : 'Menunggu Persetujuan'
                        }
                        tone={entry.status === 'aktif' ? 'teal' : 'amber'}
                      />
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#5A6B8A]">
                      {entry.content}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-[#5A6B8A]">
                        Kata kunci:{' '}
                        <span className="font-mono text-[#16233F]">
                          {(entry.keywords || []).slice(0, 5).join(', ') || '-'}
                        </span>
                      </span>

                      {entry.status === 'menunggu_persetujuan' ? (
                        canManageKb ? (
                          <button
                            type="button"
                            onClick={() => onApproveKnowledge(entry.id)}
                            className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#008F83] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#00776D]"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Setujui &amp; Aktifkan
                          </button>
                        ) : (
                          <span className="text-[11px] font-medium text-[#9A5B04]">
                            Menunggu aktivasi admin berizin
                          </span>
                        )
                      ) : canManageKb ? (
                        <button
                          type="button"
                          onClick={() => onDeactivateKnowledge(entry.id)}
                          className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E6EAF2] bg-white px-3 py-1 text-xs font-semibold text-[#5A6B8A] hover:border-[#B3261E] hover:text-[#B3261E]"
                        >
                          <PauseCircle className="h-3.5 w-3.5" />
                          Nonaktifkan
                        </button>
                      ) : null}
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Modal Tambah Entri Bank Pengetahuan */}
      <Modal
        open={kbModalOpen}
        onClose={() => setKbModalOpen(false)}
        title="Tambah Dokumen Bank Pengetahuan"
        subtitle="Entri baru otomatis disimpan berstatus Menunggu Persetujuan dan baru dibaca Ailsa setelah diaktifkan admin."
      >
        <form onSubmit={handleCreateKnowledgeEntry} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="kb-title"
                className="block text-xs font-semibold text-[#16233F]"
              >
                Judul Dokumen
              </label>
              <input
                id="kb-title"
                type="text"
                required
                value={kbTitle}
                onChange={(e) => setKbTitle(e.target.value)}
                placeholder={`Contoh: Biaya SPP ${safeBranchName} Tahun Ajaran Baru`}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="kb-category"
                className="block text-xs font-semibold text-[#16233F]"
              >
                Kategori
              </label>
              <select
                id="kb-category"
                value={kbCategory}
                onChange={(e) =>
                  setKbCategory(e.target.value as KnowledgeEntry['category'])
                }
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
              >
                {KB_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="kb-keywords"
              className="block text-xs font-semibold text-[#16233F]"
            >
              Kata Kunci (pisahkan dengan koma)
            </label>
            <input
              id="kb-keywords"
              type="text"
              value={kbKeywords}
              onChange={(e) => setKbKeywords(e.target.value)}
              placeholder="spp, playgroup, biaya, uang pangkal"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3 text-xs text-[#16233F] focus:border-[#173FAD] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="kb-content"
              className="block text-xs font-semibold text-[#16233F]"
            >
              Isi Informasi Resmi
            </label>
            <textarea
              id="kb-content"
              rows={4}
              required
              value={kbContent}
              onChange={(e) => setKbContent(e.target.value)}
              placeholder="Tuliskan fakta resmi, nominal biaya, jadwal, atau aturan sekolah secara jelas..."
              className="mt-1 w-full rounded-xl border border-[#D4DCEB] p-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
            />
          </div>

          {kbFormError && (
            <div
              role="alert"
              className="rounded-xl border border-[#F6C5C0] bg-[#FDECEA] p-3 text-xs text-[#B3261E]"
            >
              {kbFormError}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#E6EAF2] pt-4">
            <button
              type="button"
              onClick={() => setKbModalOpen(false)}
              className="btn-press min-h-[44px] rounded-xl border border-[#E6EAF2] px-4 text-xs font-semibold text-[#16233F]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-4 text-xs font-semibold text-white hover:bg-[#102C7A]"
            >
              <FilePlus2 className="h-4 w-4" />
              Simpan (Menunggu Persetujuan)
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Uji Webhook OpenWA */}
      <Modal
        open={webhookModalOpen}
        onClose={() => setWebhookModalOpen(false)}
        title="Uji Webhook OpenWA (/api/ailsa/webhook)"
        subtitle={`Kirim payload JSON masuk untuk ${safeBranchName} dan lihat respons Panel Proses dari server.`}
      >
        <form onSubmit={handleRunWebhookTest} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="wh-from"
                className="block text-xs font-semibold text-[#16233F]"
              >
                ID Pengirim WhatsApp (from)
              </label>
              <input
                id="wh-from"
                type="text"
                value={webhookFrom}
                onChange={(e) => setWebhookFrom(e.target.value)}
                placeholder="6281234567890@c.us"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3 font-mono text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="wh-name"
                className="block text-xs font-semibold text-[#16233F]"
              >
                Nama Profil WA (pushName)
              </label>
              <input
                id="wh-name"
                type="text"
                value={webhookPushName}
                onChange={(e) => setWebhookPushName(e.target.value)}
                placeholder="Nama calon wali murid"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3 text-xs"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="wh-body"
              className="block text-xs font-semibold text-[#16233F]"
            >
              Isi Pesan Masuk (body)
            </label>
            <textarea
              id="wh-body"
              rows={2}
              value={webhookBody}
              onChange={(e) => setWebhookBody(e.target.value)}
              placeholder={`Tanyakan biaya atau jadwal trial di ${safeBranchName}...`}
              className="mt-1 w-full rounded-xl border border-[#D4DCEB] p-3 text-sm"
            />
          </div>

          {webhookError && (
            <div
              role="alert"
              className="rounded-xl border border-[#F6C5C0] bg-[#FDECEA] p-3 text-xs text-[#B3261E]"
            >
              {webhookError}
            </div>
          )}

          {webhookResult && (
            <div>
              <p className="mb-1 text-xs font-semibold text-[#0E4D45]">
                Respons JSON Server:
              </p>
              <pre className="max-h-56 overflow-auto rounded-xl border border-[#E6EAF2] bg-[#FFF9F0] p-3 font-mono text-[11px] text-[#16233F]">
                {webhookResult}
              </pre>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#E6EAF2] pt-4">
            <button
              type="button"
              onClick={() => setWebhookModalOpen(false)}
              className="btn-press min-h-[44px] rounded-xl border border-[#E6EAF2] px-4 text-xs font-semibold text-[#16233F]"
            >
              Tutup
            </button>
            <button
              type="submit"
              disabled={webhookTesting}
              className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-4 text-xs font-semibold text-white hover:bg-[#102C7A] disabled:opacity-50"
            >
              {webhookTesting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Webhook className="h-4 w-4" />
              )}
              Kirim Payload ke /api/ailsa/webhook
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
