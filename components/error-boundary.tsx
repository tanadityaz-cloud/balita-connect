'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  detail: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      detail: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = 'Terjadi gangguan saat memproses data di Balita Center.';
    let detail = error.message || '';

    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.toLowerCase().includes('permission')) {
          message =
            'Akses ke basis data ditolak oleh aturan keamanan (Firestore Rules). Pastikan akun Google Anda sudah terverifikasi dan data memenuhi syarat wajib.';
        } else {
          message = 'Gagal menyinkronkan data dengan Cloud Firestore.';
        }
        detail = `${parsed.operationType || 'operasi'} · ${parsed.path || '-'} · ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }

    return {
      hasError: true,
      message,
      detail,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '', detail: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FFF9F0] p-6">
          <div
            role="alert"
            className="w-full max-w-lg rounded-[20px] border border-[#F6C5C0] bg-white p-7"
          >
            <div className="flex items-center gap-3 text-[#B3261E]">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDECEA]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-lg font-bold text-[#16233F]">
                  Sinkronisasi Terhenti Sementara
                </h1>
                <p className="text-xs text-[#5A6B8A]">
                  Perlindungan integritas data Balita Center aktif.
                </p>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#16233F]">
              {this.state.message}
            </p>

            {this.state.detail && (
              <p className="mt-3 rounded-xl bg-[#FFF9F0] p-3 font-mono text-xs text-[#5A6B8A] break-all">
                {this.state.detail}
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={this.handleReset}
                className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#102C7A]"
              >
                <RotateCcw className="h-4 w-4" />
                Coba Muat Ulang Tampilan
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
