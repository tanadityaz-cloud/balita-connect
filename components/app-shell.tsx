'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Baby,
  Bell,
  BookOpen,
  Building2,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Smartphone,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { cn, getInitials } from '@/lib/utils';
import type {
  Branch,
  Child,
  DemoRole,
  NavSectionId,
  NotificationItem,
} from '@/lib/types';

export interface NavItemConfig {
  id: NavSectionId;
  label: string;
  group:
    | 'Utama'
    | 'Akademik'
    | 'Operasional'
    | 'Keuangan & SDM'
    | 'Komunikasi'
    | 'Sistem';
  icon: React.ComponentType<{ className?: string }>;
  allowedRoles: DemoRole[];
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'dasbor',
    label: 'Dasbor',
    group: 'Utama',
    icon: LayoutDashboard,
    allowedRoles: ['owner', 'kepala_sekolah', 'guru', 'staf_keuangan'],
  },
  {
    id: 'daily-reports',
    label: 'Daily Reports',
    group: 'Akademik',
    icon: ClipboardList,
    allowedRoles: ['owner', 'kepala_sekolah', 'guru'],
  },
  {
    id: 'akademik',
    label: 'Akademik',
    group: 'Akademik',
    icon: BookOpen,
    allowedRoles: ['owner', 'kepala_sekolah', 'guru'],
  },
  {
    id: 'anak',
    label: 'Anak',
    group: 'Operasional',
    icon: Baby,
    allowedRoles: ['owner', 'kepala_sekolah', 'guru', 'staf_keuangan'],
  },
  {
    id: 'admission',
    label: 'Admission',
    group: 'Operasional',
    icon: UserPlus,
    allowedRoles: ['owner', 'kepala_sekolah'],
  },
  {
    id: 'keuangan',
    label: 'Keuangan',
    group: 'Keuangan & SDM',
    icon: Wallet,
    allowedRoles: ['owner', 'kepala_sekolah', 'staf_keuangan'],
  },
  {
    id: 'sdm',
    label: 'SDM',
    group: 'Keuangan & SDM',
    icon: Users,
    allowedRoles: ['owner', 'kepala_sekolah', 'staf_keuangan'],
  },
  {
    id: 'balita-connect',
    label: 'Balita Connect',
    group: 'Komunikasi',
    icon: Smartphone,
    allowedRoles: ['owner', 'kepala_sekolah', 'guru', 'orang_tua'],
  },
  {
    id: 'ailsa',
    label: 'Ailsa',
    group: 'Komunikasi',
    icon: MessageSquareText,
    allowedRoles: ['owner', 'kepala_sekolah'],
  },
  {
    id: 'pengaturan',
    label: 'Pengaturan',
    group: 'Sistem',
    icon: Settings,
    allowedRoles: ['owner', 'kepala_sekolah', 'guru', 'staf_keuangan'],
  },
];

export const ROLE_PERSONAS: Record<
  DemoRole,
  { label: string; userName: string; roleTitle: string; scopeNote: string }
> = {
  owner: {
    label: 'Owner',
    userName: 'Ibu Nadia Kartika',
    roleTitle: 'Owner · Semua Cabang',
    scopeNote: 'Konsolidasi 3 cabang',
  },
  kepala_sekolah: {
    label: 'Kepala Sekolah',
    userName: 'Ibu Rini Rahmawati',
    roleTitle: 'Kepala Sekolah',
    scopeNote: 'Review & operasional cabang',
  },
  guru: {
    label: 'Guru',
    userName: 'Ibu Sari Wulandari',
    roleTitle: 'Guru Playgroup & Toddler',
    scopeNote: 'Fokus kelas & Daily Reports',
  },
  staf_keuangan: {
    label: 'Staf Keuangan',
    userName: 'Bapak Dimas Prasetyo',
    roleTitle: 'Staf Keuangan',
    scopeNote: 'SPP, kwitansi & buku kas',
  },
  orang_tua: {
    label: 'Orang Tua',
    userName: 'Ibu Ratna Dewi',
    roleTitle: 'Wali Alya Putri Maharani',
    scopeNote: 'Portal Balita Connect',
  },
};

const GROUP_ORDER: NavItemConfig['group'][] = [
  'Utama',
  'Akademik',
  'Operasional',
  'Keuangan & SDM',
  'Komunikasi',
  'Sistem',
];

interface AppShellProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  demoRole: DemoRole;
  onChangeRole: (role: DemoRole) => void;
  branches: Branch[];
  activeBranchId: string;
  onChangeBranch: (branchId: string) => void;
  notifications: NotificationItem[];
  onClickNotification: (notif: NotificationItem) => void;
  onMarkAllRead: () => void;
  childrenList: Child[];
  onSelectChildFromSearch: (childId: string) => void;
  onLogoutToLogin: () => void;
  authUserEmail?: string;
  pageTitle: string;
  children: React.ReactNode;
}

export function AppShell({
  activeSection,
  onSelectSection,
  demoRole,
  onChangeRole,
  branches,
  activeBranchId,
  onChangeBranch,
  notifications,
  onClickNotification,
  onMarkAllRead,
  childrenList,
  onSelectChildFromSearch,
  onLogoutToLogin,
  authUserEmail,
  pageTitle,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tabletCollapsed, setTabletCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const persona = ROLE_PERSONAS[demoRole];
  const activeBranch =
    branches.find((b) => b.id === activeBranchId) || branches[0];
  const unreadCount = notifications.filter((n) => n.unread).length;

  const visibleNavItems = useMemo(
    () => NAV_ITEMS.filter((item) => item.allowedRoles.includes(demoRole)),
    [demoRole]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { modules: [], kids: [] };
    const modules = visibleNavItems.filter((item) =>
      item.label.toLowerCase().includes(q)
    );
    const kids =
      demoRole === 'orang_tua'
        ? []
        : childrenList
            .filter(
              (c) =>
                c.fullName.toLowerCase().includes(q) ||
                c.program.toLowerCase().includes(q) ||
                c.guardian.name.toLowerCase().includes(q)
            )
            .slice(0, 5);
    return { modules, kids };
  }, [searchQuery, visibleNavItems, childrenList, demoRole]);

  const handleNavClick = (section: NavSectionId) => {
    onSelectSection(section);
    setMobileMenuOpen(false);
  };

  const renderSidebarBody = (collapsed: boolean) => (
    <div className="flex h-full flex-col bg-[#102C7A] text-white">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between px-4">
        <button
          type="button"
          onClick={() =>
            handleNavClick(demoRole === 'orang_tua' ? 'balita-connect' : 'dasbor')
          }
          className="flex items-center gap-3 text-left focus-visible:outline-white"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#BCE9D7] font-display text-base font-extrabold text-[#102C7A]">
            B
          </span>
          {!collapsed && (
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
              Balita Center
            </span>
          )}
        </button>

        {/* Tablet collapse toggle */}
        <button
          type="button"
          onClick={() => setTabletCollapsed((v) => !v)}
          aria-label={collapsed ? 'Perluas sidebar' : 'Ringkas sidebar'}
          className="hidden md:inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg text-[#C7D6F5] hover:bg-white/10 hover:text-white"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav
        aria-label="Navigasi utama"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-3"
      >
        {GROUP_ORDER.map((group) => {
          const items = visibleNavItems.filter((i) => i.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group}>
              {!collapsed && (
                <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wide text-[#9BB2E6]">
                  {group}
                </p>
              )}
              <ul className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleNavClick(item.id)}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          'btn-press relative flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                          collapsed && 'justify-center px-2',
                          isActive
                            ? 'bg-white/12 font-semibold text-white'
                            : 'text-[#D6E1FA] hover:bg-white/8 hover:text-white'
                        )}
                      >
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r bg-[#008F83]"
                          />
                        )}
                        <Icon
                          className={cn(
                            'h-[18px] w-[18px] shrink-0',
                            isActive ? 'text-[#BCE9D7]' : 'text-[#A8BBE8]'
                          )}
                        />
                        {!collapsed && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Bottom Active Branch Card + Demo Role Switcher */}
      <div className="shrink-0 space-y-2.5 border-t border-white/10 p-3">
        {!collapsed ? (
          <>
            <div className="rounded-2xl bg-white/8 p-3">
              <div className="flex items-center gap-2 text-xs text-[#BCE9D7]">
                <Building2 className="h-3.5 w-3.5 shrink-0" />
                <span className="font-medium">
                  {demoRole === 'owner' && activeBranchId === 'all'
                    ? 'Semua Cabang (3)'
                    : activeBranch.shortName}
                </span>
              </div>
              <p className="mt-1 truncate text-xs text-[#C7D6F5]">
                {demoRole === 'owner' && activeBranchId === 'all'
                  ? 'Malang · Batu · Surabaya'
                  : activeBranch.activeYear}
              </p>
            </div>

            <div className="rounded-2xl bg-[#0B205B] p-3">
              <label
                htmlFor="demo-role-select"
                className="block text-[11px] font-semibold text-[#BCE9D7]"
              >
                Peran Demo Aktif
              </label>
              <div className="relative mt-1.5">
                <select
                  id="demo-role-select"
                  value={demoRole}
                  onChange={(e) => onChangeRole(e.target.value as DemoRole)}
                  className="w-full min-h-[40px] appearance-none rounded-xl border border-white/15 bg-white/10 py-2 pl-3 pr-8 text-xs font-semibold text-white focus:border-[#BCE9D7] focus:outline-none"
                >
                  <option value="owner" className="text-[#16233F]">
                    Owner (Konsolidasi)
                  </option>
                  <option value="kepala_sekolah" className="text-[#16233F]">
                    Kepala Sekolah
                  </option>
                  <option value="guru" className="text-[#16233F]">
                    Guru Kelas
                  </option>
                  <option value="staf_keuangan" className="text-[#16233F]">
                    Staf Keuangan
                  </option>
                  <option value="orang_tua" className="text-[#16233F]">
                    Orang Tua (Balita Connect)
                  </option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#BCE9D7]" />
              </div>
              <p className="mt-1.5 text-[11px] text-[#9BB2E6]">
                {persona.scopeNote}
              </p>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setTabletCollapsed(false)}
            title={`Peran: ${persona.label}`}
            className="flex h-11 w-full items-center justify-center rounded-xl bg-white/10 text-xs font-bold text-[#BCE9D7]"
          >
            {getInitials(persona.label)}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-[#FFF9F0]">
      {/* Desktop & Tablet Sidebar */}
      <aside
        className={cn(
          'hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:block transition-[width] duration-200',
          tabletCollapsed ? 'md:w-[76px] lg:w-[240px]' : 'md:w-[240px]'
        )}
      >
        <div className="hidden h-full lg:block">{renderSidebarBody(false)}</div>
        <div className="block h-full lg:hidden">
          {renderSidebarBody(tabletCollapsed)}
        </div>
      </aside>

      {/* Mobile Slide-Over Menu Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 md:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Menu Navigasi"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-[#16233F]/50"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex h-full w-[276px] max-w-[85vw] flex-col shadow-xl"
            >
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="absolute right-3 top-3 z-20 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white"
              >
                <X className="h-5 w-5" />
              </button>
              {renderSidebarBody(false)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col transition-[padding] duration-200',
          tabletCollapsed ? 'md:pl-[76px] lg:pl-[240px]' : 'md:pl-[240px]'
        )}
      >
        {/* Thin White Top Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#E6EAF2] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {/* Mobile labeled Menu button (tap target >= 44px) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm font-semibold text-[#16233F] md:hidden"
            >
              <Menu className="h-4 w-4 text-[#173FAD]" />
              <span>Menu</span>
            </button>

            <h1 className="truncate font-display text-lg font-bold text-[#16233F] sm:text-xl">
              {pageTitle}
            </h1>
          </div>

          {/* Right Controls: Global Search, Branch Picker, Notifications, User */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Global Search (hidden on very small phones, shown sm+) */}
            {demoRole !== 'orang_tua' && (
              <div className="relative hidden sm:block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6B8A]" />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  aria-label="Cari anak atau modul"
                  placeholder="Cari anak atau modul..."
                  className="h-10 w-44 rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/60 pl-9 pr-3 text-sm text-[#16233F] placeholder:text-[#5A6B8A] focus:border-[#173FAD] focus:bg-white focus:outline-none lg:w-64"
                />
                {searchOpen && searchQuery.trim().length > 0 && (
                  <div className="absolute right-0 top-12 z-40 w-80 rounded-2xl border border-[#E6EAF2] bg-white p-2 shadow-[0_14px_36px_rgba(22,35,63,0.12)]">
                    {searchResults.modules.length === 0 &&
                    searchResults.kids.length === 0 ? (
                      <p className="px-3 py-4 text-center text-xs text-[#5A6B8A]">
                        Tidak ada hasil untuk &ldquo;{searchQuery}&rdquo;.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {searchResults.modules.length > 0 && (
                          <div>
                            <p className="px-2.5 py-1 text-[11px] font-semibold text-[#5A6B8A]">
                              Modul
                            </p>
                            {searchResults.modules.map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                onMouseDown={() => {
                                  handleNavClick(m.id);
                                  setSearchQuery('');
                                }}
                                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-[#16233F] hover:bg-[#FFF9F0]"
                              >
                                <m.icon className="h-4 w-4 text-[#173FAD]" />
                                {m.label}
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResults.kids.length > 0 && (
                          <div>
                            <p className="px-2.5 py-1 text-[11px] font-semibold text-[#5A6B8A]">
                              Data Anak
                            </p>
                            {searchResults.kids.map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                onMouseDown={() => {
                                  onSelectChildFromSearch(c.id);
                                  setSearchQuery('');
                                }}
                                className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm hover:bg-[#FFF9F0]"
                              >
                                <span className="font-medium text-[#16233F]">
                                  {c.fullName}
                                </span>
                                <span className="text-xs text-[#5A6B8A]">
                                  {c.program}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Branch Switcher */}
            {demoRole !== 'orang_tua' && (
              <div className="relative hidden md:block">
                <label htmlFor="header-branch-select" className="sr-only">
                  Pilih cabang aktif
                </label>
                <select
                  id="header-branch-select"
                  value={activeBranchId}
                  onChange={(e) => onChangeBranch(e.target.value)}
                  className="h-10 appearance-none rounded-xl border border-[#E6EAF2] bg-white pl-3 pr-8 text-xs font-semibold text-[#16233F] hover:border-[#173FAD] focus:border-[#173FAD] focus:outline-none"
                >
                  {demoRole === 'owner' && (
                    <option value="all">Semua Cabang (3)</option>
                  )}
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.shortName}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A6B8A]" />
              </div>
            )}

            {/* Notification Bell (dot ONLY if unread real notifications exist) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setUserMenuOpen(false);
                }}
                aria-label={`Notifikasi (${unreadCount} belum dibaca)`}
                className="btn-press relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E6EAF2] bg-white text-[#16233F] hover:bg-[#FFF9F0]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#008F83]"
                  />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-13 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#E6EAF2] bg-white p-3 shadow-[0_14px_36px_rgba(22,35,63,0.14)]">
                  <div className="flex items-center justify-between border-b border-[#E6EAF2] pb-2.5">
                    <span className="font-display text-sm font-bold text-[#16233F]">
                      Notifikasi ({unreadCount})
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="text-xs font-semibold text-[#173FAD] hover:underline"
                      >
                        Tandai semua dibaca
                      </button>
                    )}
                  </div>
                  <div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[#5A6B8A]">
                        Tidak ada notifikasi saat ini.
                      </p>
                    ) : (
                      notifications.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onClickNotification(item);
                            setNotifOpen(false);
                          }}
                          className={cn(
                            'w-full rounded-xl p-2.5 text-left transition-colors hover:bg-[#FFF9F0]',
                            item.unread && 'bg-[#F4F8FD]'
                          )}
                        >
                          <p className="text-xs font-semibold text-[#16233F]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[#5A6B8A]">
                            {item.detail}
                          </p>
                          <p className="mt-1 text-[11px] text-[#5A6B8A]">
                            {item.time}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Avatar Initials & Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-label="Menu akun pengguna"
                className="btn-press flex min-h-[44px] items-center gap-2.5 rounded-xl border border-[#E6EAF2] bg-white py-1 pl-1.5 pr-3 hover:bg-[#FFF9F0]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#173FAD] font-display text-xs font-bold text-white">
                  {getInitials(persona.userName)}
                </span>
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-semibold leading-tight text-[#16233F]">
                    {persona.userName}
                  </p>
                  <p className="text-[11px] leading-tight text-[#5A6B8A]">
                    {persona.label}
                  </p>
                </div>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-13 z-40 w-60 rounded-2xl border border-[#E6EAF2] bg-white p-2 shadow-[0_14px_36px_rgba(22,35,63,0.14)]">
                  <div className="border-b border-[#E6EAF2] px-3 py-2.5">
                    <p className="text-sm font-semibold text-[#16233F]">
                      {persona.userName}
                    </p>
                    <p className="text-xs text-[#5A6B8A]">{persona.roleTitle}</p>
                    {authUserEmail && (
                      <p className="mt-1 truncate font-mono text-[11px] text-[#173FAD]">
                        {authUserEmail}
                      </p>
                    )}
                  </div>
                  <div className="mt-1 space-y-1">
                    {demoRole === 'orang_tua' && (
                      <button
                        type="button"
                        onClick={() => {
                          onChangeRole('kepala_sekolah');
                          setUserMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#173FAD] hover:bg-[#FFF9F0]"
                      >
                        Kembali ke Mode Staf
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onLogoutToLogin();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#B3261E] hover:bg-[#FDECEA]"
                    >
                      <LogOut className="h-4 w-4" />
                      Keluar Akun Google
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Canvas (Warm Cream) */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-[1280px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
