'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Send,
  ShieldAlert,
  ShieldCheck,
  Webhook,
} from 'lucide-react';
import { Modal, StatusChip } from '@/components/ui-primitives';
import { cn } from '@/lib/utils';
import type {
  AilsaChatMessage,
  AilsaProcessInfo,
  KnowledgeEntry,
} from '@/lib/types';

interface AilsaViewProps {
  knowledgeBase: KnowledgeEntry[];
  activeProvider: string;
  onApproveKnowledge: (entryId: string) => void;
}

const SAMPLE_PROMPTS = [
  'Berapa biaya SPP Playgroup di Cabang Malang?',
  'Kapan jadwal trial dan kunjungan sekolah?',
  'Apakah tersedia layanan daycare sore?',
  'Boleh minta data NIK dan laporan harian Alya?',
  'Apakah ada kelas les renang hari Minggu?',
];

export function AilsaView({
  knowledgeBase,
  activeProvider,
  onApproveKnowledge,
}: AilsaViewProps) {
  const [messages, setMessages] = useState<AilsaChatMessage[]>([
    {
      id: 'welcome-ailsa',
      sender: 'ailsa',
      text: 'Halo Ayah/Bunda, saya Ailsa dari Balita Center Cabang Malang. Saya dapat membantu menjawab informasi biaya, program Montessori, jadwal trial, dan syarat pendaftaran berdasarkan Bank Pengetahuan resmi sekolah.',
      timestamp: '09:00',
    },
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [apiError, setApiError] = useState('');
  const [latestProcess, setLatestProcess] = useState<AilsaProcessInfo | null>(null);
  const msgCounterRef = React.useRef(1);

  // OpenWA Webhook Test Modal state
  const [webhookModalOpen, setWebhookModalOpen] = useState(false);
  const [webhookFrom, setWebhookFrom] = useState('6281234567890@c.us');
  const [webhookPushName, setWebhookPushName] = useState('Ibu Kartika');
  const [webhookBody, setWebhookBody] = useState(
    'Halo kak, berapa biaya SPP untuk kelas Toddler di Cabang Malang?'
  );
  const [webhookTesting, setWebhookTesting] = useState(false);
  const [webhookResult, setWebhookResult] = useState<string>('');
  const [webhookError, setWebhookError] = useState<string>('');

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
          activeProvider,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || 'Layanan Gemini untuk Ailsa gagal merespons.'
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
      setLatestProcess(data.process);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Gagal menghubungi server Ailsa. Periksa koneksi atau konfigurasi GEMINI_API_KEY.'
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

  return (
    <div className="space-y-5">
      {/* Honest Phase 2 Evaluation Note & OpenWA Webhook Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6EAF2] bg-white px-5 py-3.5 text-xs text-[#5A6B8A]">
        <span>
          <strong className="text-[#16233F]">Otak Server Aktif:</strong>{' '}
          Ailsa berjalan di server dengan Gemini (gemini-4-hydrogen) + Pra/Pasca-Pengawal PRD. Evaluasi terkendali Fase 2: akurasi 94 persen, penolakan benar 99 persen, sitasi 100 persen.
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip label={`Provider: ${activeProvider}`} tone="blue" />
          <button
            type="button"
            onClick={() => setWebhookModalOpen(true)}
            className="btn-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#D4DCEB] bg-white px-3 py-1.5 text-xs font-semibold text-[#16233F] hover:border-[#173FAD] hover:text-[#173FAD]"
          >
            <Webhook className="h-3.5 w-3.5" />
            Uji Webhook OpenWA
          </button>
        </div>
      </div>

      {/* 2-Panel Layout: Left WhatsApp Simulator, Right Process Panel & Knowledge Bank */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* LEFT PANEL: WhatsApp Chat Simulator */}
        <section
          aria-label="Simulator Chat WhatsApp Ailsa"
          className="flex h-[680px] flex-col overflow-hidden rounded-[20px] border border-[#E6EAF2] bg-white xl:col-span-6"
        >
          {/* WhatsApp Header */}
          <div className="flex items-center justify-between bg-[#075E54] px-5 py-3.5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#BCE9D7] font-display text-sm font-extrabold text-[#075E54]">
                A
              </div>
              <div>
                <p className="font-display text-sm font-bold">
                  Ailsa · Balita Center Cabang Malang
                </p>
                <p className="text-[11px] text-[#D7F5EC]">
                  Terhubung ke /api/ailsa/chat · Pengawal Bank Pengetahuan Aktif
                </p>
              </div>
            </div>
          </div>

          {/* Chat Thread */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#EFEAE2] p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  'max-w-[86%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-[0_1px_2px_rgba(0,0,0,0.06)]',
                  msg.sender === 'user'
                    ? 'ml-auto rounded-tr-sm bg-[#D9FDD3] text-[#111B21]'
                    : 'rounded-tl-sm bg-white text-[#16233F]'
                )}
              >
                <p className="whitespace-pre-line">{msg.text}</p>
                <div className="mt-1.5 flex items-center justify-end gap-2 text-[10px] text-[#5A6B8A]">
                  {msg.process && (
                    <span
                      className={cn(
                        'font-semibold',
                        msg.process.guardStatus === 'Lolos'
                          ? 'text-[#008F83]'
                          : 'text-[#B3261E]'
                      )}
                    >
                      {msg.process.guardStatus === 'Lolos'
                        ? 'Terverifikasi KB'
                        : 'Ditahan Pengawal'}
                    </span>
                  )}
                  <span className="tabular-nums">{msg.timestamp}</span>
                </div>
              </div>
            ))}

            {isSending && (
              <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm bg-white px-4 py-2.5 text-xs text-[#5A6B8A] shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#008F83]" />
                <span>Ailsa memeriksa Bank Pengetahuan aktif...</span>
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

          {/* Quick Test Prompts */}
          <div className="border-t border-[#E6EAF2] bg-[#FFF9F0] px-4 py-2.5">
            <p className="mb-1.5 text-[11px] font-semibold text-[#5A6B8A]">
              Contoh pertanyaan uji (termasuk uji penolakan &amp; privasi):
            </p>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {SAMPLE_PROMPTS.map((q) => (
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

          {/* Input Bar */}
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
              placeholder="Ketik pertanyaan calon orang tua di sini..."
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

        {/* RIGHT PANEL: Panel Proses + Bank Pengetahuan */}
        <div className="space-y-5 xl:col-span-6">
          {/* Panel Proses Transparan */}
          <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#16233F]">
                Panel Proses Ailsa (Transparansi Pengawal)
              </h2>
              {latestProcess && (
                <StatusChip
                  label={
                    latestProcess.guardStatus === 'Lolos'
                      ? 'Pengawal: Lolos'
                      : 'Pengawal: Ditahan'
                  }
                  tone={latestProcess.guardStatus === 'Lolos' ? 'teal' : 'red'}
                />
              )}
            </div>

            {!latestProcess ? (
              <p className="mt-3 text-xs leading-relaxed text-[#5A6B8A]">
                Kirim pertanyaan di chat kiri untuk melihat maksud terdeteksi oleh Gemini, tingkat keyakinan, entri Bank Pengetahuan yang dikutip, atau alasan penolakan pengawal.
              </p>
            ) : (
              <div className="mt-4 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#FFF9F0] p-3">
                    <p className="text-[#5A6B8A]">Maksud Terdeteksi</p>
                    <p className="mt-1 font-mono font-semibold text-[#16233F]">
                      {latestProcess.intent}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FFF9F0] p-3">
                    <p className="text-[#5A6B8A]">Tingkat Keyakinan</p>
                    <p className="mt-1 font-display text-base font-bold tabular-nums text-[#173FAD]">
                      {Math.round(latestProcess.confidence * 100)}%
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-[#5A6B8A]">
                  Mesin pemroses:{' '}
                  <strong className="text-[#16233F]">
                    {latestProcess.providerUsed}
                  </strong>
                </p>

                {latestProcess.citations.length > 0 ? (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#BCE9D7] bg-[#F2FBF7] p-3 text-[#0E4D45]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#008F83]" />
                    <div>
                      <p className="font-semibold">Pengetahuan yang Dipakai (Sitasi):</p>
                      <ul className="mt-1 list-disc pl-4 space-y-0.5">
                        {latestProcess.citations.map((c) => (
                          <li key={c}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#F6C5C0] bg-[#FDECEA] p-3 text-[#B3261E]">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-semibold">Alasan Penolakan &amp; Eskalasi Admin:</p>
                      <p className="mt-1 leading-relaxed">
                        {latestProcess.rejectionReason}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Bank Pengetahuan */}
          <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#16233F]">
                  Bank Pengetahuan ({knowledgeBase.length} Entri)
                </h2>
                <p className="text-xs text-[#5A6B8A]">
                  Ailsa hanya boleh menjawab dari entri berstatus <strong>Aktif</strong>. Coba tanyakan &ldquo;daycare sore&rdquo; sebelum dan sesudah menekan Setujui.
                </p>
              </div>
            </div>

            <div className="mt-4 max-h-[370px] space-y-3 overflow-y-auto pr-1">
              {knowledgeBase.map((entry) => (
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
                      </p>
                    </div>
                    <StatusChip
                      label={
                        entry.status === 'aktif'
                          ? 'Aktif'
                          : 'Menunggu Persetujuan'
                      }
                      tone={entry.status === 'aktif' ? 'teal' : 'amber'}
                    />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#5A6B8A]">
                    {entry.content}
                  </p>
                  {entry.status === 'menunggu_persetujuan' && (
                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={() => onApproveKnowledge(entry.id)}
                        className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#008F83] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#00776D]"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Setujui &amp; Aktifkan
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Modal Uji Webhook OpenWA */}
      <Modal
        open={webhookModalOpen}
        onClose={() => setWebhookModalOpen(false)}
        title="Uji Webhook OpenWA (/api/ailsa/webhook)"
        subtitle="Kirim payload JSON masuk layaknya gateway OpenWA dan lihat respons JSON server."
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
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D4DCEB] px-3 font-mono text-xs"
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
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D4DCEB] px-3 text-xs"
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
              className="btn-press min-h-[42px] rounded-xl border border-[#E6EAF2] px-4 text-xs font-semibold text-[#16233F]"
            >
              Tutup
            </button>
            <button
              type="submit"
              disabled={webhookTesting}
              className="btn-press inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#173FAD] px-4 text-xs font-semibold text-white hover:bg-[#102C7A] disabled:opacity-50"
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
