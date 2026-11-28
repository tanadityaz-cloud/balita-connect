'use client';

import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { cn, getChildAvatarTone, getInitials } from '@/lib/utils';
import type { MontessoriArea } from '@/lib/types';

export type StatusTone =
  | 'neutral'
  | 'blue'
  | 'teal'
  | 'amber'
  | 'red'
  | 'sage';

const STATUS_STYLES: Record<StatusTone, string> = {
  neutral: 'bg-[#EEF2F7] text-[#33415C] border border-[#DCE3EE]',
  blue: 'bg-[#E8EEFC] text-[#173FAD] border border-[#CBD8F8]',
  teal: 'bg-[#E2F5F2] text-[#00695F] border border-[#B8E4DD]',
  sage: 'bg-[#DCF4EA] text-[#0F513E] border border-[#BCE9D7]',
  amber: 'bg-[#FEF3DC] text-[#92400E] border border-[#F5D89A]',
  red: 'bg-[#FDECEA] text-[#B3261E] border border-[#F6C5C0]',
};

export function StatusChip({
  label,
  tone = 'neutral',
  className,
}: {
  label: string;
  tone?: StatusTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[8px] px-2.5 py-1 text-xs font-semibold leading-none whitespace-nowrap shrink-0',
        STATUS_STYLES[tone],
        className
      )}
    >
      {label}
    </span>
  );
}

export function getReportStatusMeta(status: string): {
  label: string;
  tone: StatusTone;
} {
  switch (status) {
    case 'published':
      return { label: 'Terbit', tone: 'teal' };
    case 'menunggu_review':
      return { label: 'Menunggu Review', tone: 'amber' };
    case 'revisi':
      return { label: 'Revisi', tone: 'red' };
    default:
      return { label: 'Draft', tone: 'neutral' };
  }
}

export function getInvoiceStatusMeta(status: string): {
  label: string;
  tone: StatusTone;
} {
  switch (status) {
    case 'lunas':
      return { label: 'Lunas', tone: 'teal' };
    case 'terkonfirmasi':
      return { label: 'Terkonfirmasi', tone: 'blue' };
    case 'gagal':
      return { label: 'Gagal', tone: 'red' };
    default:
      return { label: 'Belum Lunas', tone: 'amber' };
  }
}

export function getAttendanceTone(status: string): StatusTone {
  if (status === 'Hadir') return 'sage';
  if (status === 'Izin') return 'blue';
  return 'amber';
}

export function ChildAvatar({
  name,
  seed,
  gender,
  size = 'md',
  className,
}: {
  name: string;
  seed?: string;
  gender?: 'L' | 'P';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const tone = getChildAvatarTone(seed || `${name}-${gender || ''}`);
  const sizeClass = {
    sm: 'h-9 w-9 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-14 w-14 text-base',
    xl: 'h-16 w-16 text-lg',
  }[size];

  return (
    <div
      aria-hidden="true"
      style={{ backgroundColor: tone.bg, color: tone.text }}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-2xl font-display font-bold tracking-tight select-none',
        sizeClass,
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
  size?: 'md' | 'lg';
}) {
  const resolvedMaxWidth =
    maxWidthClass || (size === 'lg' ? 'max-w-3xl' : 'max-w-2xl');
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            onClick={onClose}
            className="fixed inset-0 bg-[#16233F]/45 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              'relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-[20px] border border-[#E6EAF2] bg-white shadow-[0_24px_60px_rgba(22,35,63,0.18)]',
              resolvedMaxWidth
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E6EAF2] px-6 py-5">
              <div>
                <h2 className="font-display text-lg font-bold text-[#16233F] sm:text-xl">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-1 text-sm text-[#5A6B8A]">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup dialog"
                className="btn-press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E6EAF2] text-[#5A6B8A] hover:bg-[#FFF9F0] hover:text-[#16233F]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-6 py-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  action,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D3DCEB] bg-white px-6 py-12 text-center">
      {Icon ? (
        <div
          aria-hidden="true"
          className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF9F0] text-[#173FAD]"
        >
          <Icon className="h-6 w-6" />
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="mb-4 flex items-end gap-1.5 rounded-xl bg-[#FFF9F0] px-4 py-3"
        >
          <span className="h-3 w-3 rounded-[4px] bg-[#BCE9D7]" />
          <span className="h-5 w-3 rounded-[4px] bg-[#008F83]" />
          <span className="h-7 w-3 rounded-[4px] bg-[#173FAD]" />
        </div>
      )}
      <h3 className="font-display text-base font-bold text-[#16233F]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#5A6B8A]">{description}</p>
      {action ? (
        <div className="mt-5">{action}</div>
      ) : (
        actionLabel &&
        onAction && (
          <button
            type="button"
            onClick={onAction}
            className="btn-press mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#173FAD] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#102C7A]"
          >
            {actionLabel}
          </button>
        )
      )}
    </div>
  );
}

/**
 * Restrained geometric Montessori apparatus art (Pink Tower, Brown Stair, Knobbed Cylinders,
 * Number Rods, Globe) rendered as crisp SVG shapes rather than generic illustrations.
 */
export function MontessoriAreaVisual({ area }: { area: MontessoriArea }) {
  if (area === 'Sensorial') {
    // Pink Tower geometric stack
    return (
      <svg
        width="68"
        height="56"
        viewBox="0 0 68 56"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="6" y="42" width="56" height="10" rx="2.5" fill="#D47488" />
        <rect x="13" y="31" width="42" height="9" rx="2.5" fill="#DF8E9F" />
        <rect x="20" y="21" width="28" height="8" rx="2" fill="#EAA8B7" />
        <rect x="26" y="12" width="16" height="7" rx="2" fill="#F2C3CE" />
        <rect x="30" y="5" width="8" height="5" rx="1.5" fill="#F7DCE2" />
      </svg>
    );
  }
  if (area === 'Practical Life') {
    // Knobbed cylinders / pouring balance blocks
    return (
      <svg
        width="68"
        height="56"
        viewBox="0 0 68 56"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="4" y="36" width="60" height="14" rx="4" fill="#BCE9D7" />
        <rect x="11" y="20" width="8" height="16" rx="2" fill="#008F83" />
        <circle cx="15" cy="17" r="2.5" fill="#173FAD" />
        <rect x="25" y="15" width="10" height="21" rx="2" fill="#008F83" fillOpacity="0.82" />
        <circle cx="30" cy="12" r="2.5" fill="#173FAD" />
        <rect x="41" y="10" width="14" height="26" rx="2" fill="#008F83" fillOpacity="0.65" />
        <circle cx="48" cy="7" r="2.5" fill="#173FAD" />
      </svg>
    );
  }
  if (area === 'Bahasa') {
    // Sandpaper letters tablet geometry
    return (
      <svg
        width="68"
        height="56"
        viewBox="0 0 68 56"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="6" y="8" width="26" height="38" rx="5" fill="#DCE6FA" stroke="#173FAD" strokeWidth="1.5" />
        <path d="M14 33L19 19L24 33M15.8 28.5H22.2" stroke="#173FAD" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="36" y="12" width="26" height="38" rx="5" fill="#BCE9D7" stroke="#008F83" strokeWidth="1.5" />
        <path d="M44 37V24.5C44 24.5 46 22 48.5 22C51 22 52 24 52 26V37M52 26.5C52 24 53.5 22 55.5 22C57.5 22 58.5 24 58.5 26.5V37" stroke="#0E4D45" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (area === 'Matematika') {
    // Number rods (alternating blue & terracotta/teal segments)
    return (
      <svg
        width="68"
        height="56"
        viewBox="0 0 68 56"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="6" y="8" width="16" height="8" rx="2" fill="#173FAD" />
        <rect x="6" y="20" width="16" height="8" rx="2" fill="#173FAD" />
        <rect x="22" y="20" width="16" height="8" rx="2" fill="#008F83" />
        <rect x="6" y="32" width="16" height="8" rx="2" fill="#173FAD" />
        <rect x="22" y="32" width="16" height="8" rx="2" fill="#008F83" />
        <rect x="38" y="32" width="16" height="8" rx="2" fill="#173FAD" />
        <rect x="6" y="44" width="14" height="8" rx="2" fill="#173FAD" />
        <rect x="20" y="44" width="14" height="8" rx="2" fill="#008F83" />
        <rect x="34" y="44" width="14" height="8" rx="2" fill="#173FAD" />
        <rect x="48" y="44" width="14" height="8" rx="2" fill="#008F83" />
      </svg>
    );
  }
  // Budaya dan Alam — Sandpaper globe
  return (
    <svg
      width="68"
      height="56"
      viewBox="0 0 68 56"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="34" cy="24" r="17" fill="#DCE6FA" stroke="#173FAD" strokeWidth="1.6" />
      <path d="M24 18C27 16 32 17 34 21C36 25 31 29 27 28C23 27 21 20 24 18Z" fill="#008F83" />
      <path d="M39 14C43 15 47 19 46 24C45 28 41 30 39 27C37 24 36 16 39 14Z" fill="#008F83" fillOpacity="0.8" />
      <path d="M22 48H46" stroke="#8C6239" strokeWidth="3" strokeLinecap="round" />
      <path d="M34 41V48" stroke="#8C6239" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
