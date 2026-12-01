'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { LoginScreen } from '@/components/login-screen';
import { auth } from '@/lib/firebase-auth-client';
import type { DemoRole } from '@/lib/types';

function WorkspaceBootFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen items-center justify-center bg-[#FFF9F0] p-6"
    >
      <div className="flex items-center gap-3 rounded-2xl border border-[#E6EAF2] bg-white px-6 py-4 text-sm font-medium text-[#16233F]">
        <Loader2 className="h-5 w-5 animate-spin text-[#173FAD]" />
        <span>Memuat ruang kerja Balita Center...</span>
      </div>
    </div>
  );
}

const BalitaCenterApp = dynamic(
  () =>
    import('@/components/balita-center-app').then((m) => m.BalitaCenterApp),
  { ssr: false, loading: WorkspaceBootFallback }
);

export function BalitaCenterEntry() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [selectedDemoRole, setSelectedDemoRole] =
    useState<DemoRole>('kepala_sekolah');
  const [activeDemoRole, setActiveDemoRole] = useState<DemoRole | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthChecked(true);
    });
    return () => unsubscribe();
  }, []);

  if (!authChecked) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-screen items-center justify-center bg-[#FFF9F0] p-6"
      >
        <div className="flex items-center gap-3 rounded-2xl border border-[#E6EAF2] bg-white px-6 py-4 text-sm font-medium text-[#16233F]">
          <Loader2 className="h-5 w-5 animate-spin text-[#173FAD]" />
          <span>Memeriksa sesi autentikasi Balita Center...</span>
        </div>
      </div>
    );
  }

  if (!authUser && !activeDemoRole) {
    return (
      <LoginScreen
        selectedDemoRole={selectedDemoRole}
        onSelectDemoRole={setSelectedDemoRole}
        onEnterDemoMode={(role) => {
          setSelectedDemoRole(role);
          setActiveDemoRole(role);
        }}
      />
    );
  }

  return (
    <BalitaCenterApp
      initialDemoRole={activeDemoRole}
      onExitDemoToLogin={() => setActiveDemoRole(null)}
    />
  );
}
