'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Award,
  Baby,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  Building2,
  Calendar,
  CalendarCheck2,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Compass,
  FileSignature,
  FileText,
  GraduationCap,
  HeartHandshake,
  Inbox,
  LayoutDashboard,
  Layers,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  TrendingUp,
  UserCog,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  canAccessSection,
  canViewAllBranches,
  hasPermission,
  isSuperAdminEmail,
  PERMISSIONS,
  ROLE_ORDER,
  ROLE_PERMISSIONS,
  ROLE_SPECS,
} from '@/lib/rbac';
import { cn, getInitials } from '@/lib/utils';
import type {
  Branch,
  Child,
  DemoRole,
  NavSectionId,
  NotificationItem,
  ProgramLevel,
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
}

export const NAV_ITEMS: NavItemConfig[] = [
  // Utama
  { id: 'dasbor', label: 'Dasbor', group: 'Utama', icon: LayoutDashboard },
  { id: 'portal-guru', label: 'Portal Guru', group: 'Utama', icon: GraduationCap },
  { id: 'laporan', label: 'Laporan', group: 'Utama', icon: BarChart3 },
  { id: 'investor', label: 'Investor', group: 'Utama', icon: TrendingUp },

  // Akademik
  { id: 'daily-reports', label: 'Daily Reports', group: 'Akademik', icon: ClipboardList },
  { id: 'akademik', label: 'Akademik', group: 'Akademik', icon: BookOpen },
  { id: 'bahan-ajar', label: 'Bahan Ajar', group: 'Akademik', icon: Layers },
  { id: 'anekdotal', label: 'Anekdotal', group: 'Akademik', icon: FileText },
  { id: 'minat-bakat', label: 'Minat & Bakat', group: 'Akademik', icon: Compass },
  { id: 'skrining', label: 'Skrining', group: 'Akademik', icon: ClipboardCheck },
  { id: 'rapor', label: 'Rapor', group: 'Akademik', icon: Award },
  { id: 'refleksi', label: 'Refleksi', group: 'Akademik', icon: BookOpenCheck },
  { id: 'papan-poin', label: 'Papan Poin', group: 'Akademik', icon: HeartHandshake },

  // Operasional
  { id: 'anak', label: 'Anak', group: 'Operasional', icon: Baby },
  { id: 'absensi', label: 'Absensi', group: 'Operasional', icon: CalendarCheck2 },
  { id: 'admission', label: 'Admission', group: 'Operasional', icon: UserPlus },
  { id: 'kalender', label: 'Kalender', group: 'Operasional', icon: CalendarDays },
  { id: 'event', label: 'Event', group: 'Operasional', icon: Calendar },

  // Keuangan & SDM
  { id: 'keuangan', label: 'Keuangan', group: 'Keuangan & SDM', icon: Wallet },
  { id: 'sdm', label: 'SDM', group: 'Keuangan & SDM', icon: Users },

  // Komunikasi
  { id: 'balita-connect', label: 'Balita Connect', group: 'Komunikasi', icon: Smartphone },
  { id: 'komunikasi', label: 'Komunikasi', group: 'Komunikasi', icon: MessageCircle },
  { id: 'surat', label: 'Surat', group: 'Komunikasi', icon: FileSignature },
  { id: 'peraturan', label: 'Peraturan', group: 'Komunikasi', icon: BookMarked },
  { id: 'masukan', label: 'Masukan', group: 'Komunikasi', icon: Inbox },
  { id: 'ailsa', label: 'Ailsa', group: 'Komunikasi', icon: MessageSquareText },

  // Sistem
  { id: 'cabang', label: 'Cabang', group: 'Sistem', icon: Building2 },
  { id: 'pengguna', label: 'Pengguna', group: 'Sistem', icon: UserCog },
  { id: 'audit', label: 'Audit', group: 'Sistem', icon: ShieldCheck },
  { id: 'pengaturan', label: 'Pengaturan', group: 'Sistem', icon: Settings },
];

export const ROLE_PERSONAS = ROLE_SPECS;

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
  demoMode: boolean;
  demoRole: DemoRole;
  onChangeRole: (role: DemoRole) => void;
  onExitDemoMode?: () => void;
  assignedClasses?: ProgramLevel[];
  operationalAccountName?: string;
  branches: Branch[];
  activeBranchId: string;
  onChangeBranch: (branchId: string) => void;
  notifications: NotificationItem[];
  onClickNotification: (notif: NotificationItem) => void;
  onMarkAllRead: () => void;
  childrenList: Child[];
  parentChildLabel?: string;
  onSelectChildFromSearch: (childId: string) => void;
  onLogoutToLogin: () => void;
  authUserEmail?: string;
  authUserDisplayName?: string;
  pageTitle: string;
  children: React.ReactNode;
}

export function AppShell({
  activeSection,
  onSelectSection,
  demoMode,
  demoRole,
  onChangeRole,
  onExitDemoMode,
  assignedClasses = [],
  operationalAccountName,
  branches,
  activeBranchId,
  onChangeBranch,
  notifications,
  onClickNotification,
  onMarkAllRead,
  childrenList,
  parentChildLabel,
  onSelectChildFromSearch,
  onLogoutToLogin,
  authUserEmail,
  authUserDisplayName,
  pageTitle,
  children,
}: AppShellProps) {
  const isVerifiedSuperAdmin = isSuperAdminEmail(authUserEmail);
  const effectiveAccountName = demoMode
    ? isVerifiedSuperAdmin && demoRole === 'super_admin'
      ? authUserDisplayName || 'Super Admin'
      : ROLE_SPECS[demoRole].userName
    : operationalAccountName || authUserDisplayName || ROLE_SPECS[demoRole].userName;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tabletCollapsed, setTabletCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const persona = ROLE_SPECS[demoRole];
  const isParent = persona.isParentLocked;
  const allowMultiBranch = canViewAllBranches(demoRole);
  const canViewChildren = hasPermission(demoRole, PERMISSIONS.CHILDREN_VIEW);
  const activePermCount = ROLE_PERMISSIONS[demoRole].length;

  const activeBranch =
    branches.find((b) => b.id === activeBranchId) || branches[0];

  const visibleNavItems = useMemo(
    () => NAV_ITEMS.filter((item) => canAccessSection(demoRole, item.id)),
    [demoRole]
  );

  // Only surface notifications targeting modules this role is allowed to access
  const visibleNotifications = useMemo(
    () => notifications.filter((n) => canAccessSection(demoRole, n.targetSection)),
    [notifications, demoRole]
  );
  const unreadCount = visibleNotifications.filter((n) => n.unread).length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || isParent) return { modules: [], kids: [] };
    const modules = visibleNavItems.filter((item) =>
      item.label.toLowerCase().includes(q)
    );
    const kids = canViewChildren
      ? childrenList
          .filter(
            (c) =>
              (activeBranchId === 'all' || c.branchId === activeBranchId) &&
              (c.fullName.toLowerCase().includes(q) ||
                c.program.toLowerCase().includes(q) ||
                c.guardian.name.toLowerCase().includes(q))
          )
          .slice(0, 5)
      : [];
    return { modules, kids };
  }, [searchQuery, visibleNavItems, childrenList, isParent, canViewChildren, activeBranchId]);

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
          onClick={() => handleNavClick(persona.defaultSection)}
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

      {/* Grouped Navigation — strictly filtered by RBAC permissions */}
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

        {!collapsed && isParent && (
          <div className="mx-1 rounded-xl border border-white/15 bg-white/8 p-3 text-xs text-[#D6E1FA]">
            <div className="flex items-center gap-1.5 font-semibold text-[#BCE9D7]">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              <span>Isolasi Data Anak</span>
            </div>
            <p className="mt-1 leading-relaxed text-[11px] text-[#C7D6F5]">
              {parentChildLabel
                ? `Akses Orang Tua terkunci khusus untuk ${parentChildLabel}.`
                : 'Belum ada data anak terhubung pada mode operasional saat ini.'}
            </p>
          </div>
        )}
      </nav>

      {/* Bottom Active Branch Card + 10-Role Switcher */}
      <div className="shrink-0 space-y-2.5 border-t border-white/10 p-3">
        {!collapsed ? (
          <>
            <div className="rounded-2xl bg-white/8 p-3">
              <div className="flex items-center gap-2 text-xs text-[#BCE9D7]">
                <Building2 className="h-3.5 w-3.5 shrink-0" />
                <span className="font-medium">
                  {branches.length === 0
                    ? 'Belum ada cabang'
                    : allowMultiBranch && activeBranchId === 'all'
                    ? `Semua Cabang (${branches.length})`
                    : activeBranch?.shortName || 'Belum ada cabang'}
                </span>
              </div>
              <p className="mt-1 truncate text-xs text-[#C7D6F5]">
                {branches.length === 0
                  ? 'Tambahkan cabang di menu Cabang'
                  : allowMultiBranch && activeBranchId === 'all'
                  ? branches.map((b) => b.city).join(' · ')
                  : activeBranch?.activeYear || '2026/2027'}
              </p>
            </div>

            {demoMode ? (
              <div className="rounded-2xl border border-[#E5B84B]/40 bg-[#0B205B] p-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="demo-role-select"
                    className="block text-[11px] font-semibold text-[#FDE68A]"
                  >
                    Peran Contoh (Mode Demo)
                  </label>
                  <span className="font-mono text-[10px] text-[#9BB2E6]">
                    {activePermCount}/23 izin
                  </span>
                </div>
                <div className="relative mt-1.5">
                  <select
                    id="demo-role-select"
                    value={demoRole}
                    onChange={(e) => onChangeRole(e.target.value as DemoRole)}
                    className="w-full min-h-[40px] appearance-none rounded-xl border border-white/15 bg-white/10 py-2 pl-3 pr-8 text-xs font-semibold text-white focus:border-[#BCE9D7] focus:outline-none"
                  >
                    {ROLE_ORDER.map((roleKey) => {
                      const spec = ROLE_SPECS[roleKey];
                      const count = ROLE_PERMISSIONS[roleKey].length;
                      return (
                        <option
                          key={roleKey}
                          value={roleKey}
                          className="text-[#16233F]"
                        >
                          {spec.label} ({count} izin)
                        </option>
                      );
                    })}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#BCE9D7]" />
                </div>
                <p className="mt-1.5 text-[11px] text-[#9BB2E6]">
                  {persona.scopeNote}
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-white/10 bg-[#0B205B] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#BCE9D7]">
                    <Lock className="h-3 w-3 shrink-0" />
                    Peran Akun Operasional
                  </span>
                  <span className="font-mono text-[10px] text-[#9BB2E6]">
                    {activePermCount}/23 izin
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-white">
                  {persona.label}
                </p>
                {demoRole === 'guru' && (
                  <p className="mt-1 text-[11px] font-medium text-[#BCE9D7]">
                    Kelas ampu:{' '}
                    {assignedClasses.length > 0
                      ? assignedClasses.join(', ')
                      : 'Belum ditetapkan'}
                  </p>
                )}
                <p className="mt-1 text-[11px] text-[#9BB2E6]">
                  Ditetapkan oleh admin sekolah (tidak bisa diubah sendiri).
                </p>
              </div>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={() => setTabletCollapsed(false)}
            title={`Peran: ${persona.label} (${activePermCount} izin)`}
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
        {/* Sticky Top Stack: Permanent Mode Demo Banner + Thin White Top Header */}
        <div className="sticky top-0 z-20">
          {demoMode && (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5B84B] bg-[#FFF4D6] px-4 py-2 text-xs font-semibold text-[#5C3A00] sm:px-6 lg:px-8"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                <span>MODE DEMO — data contoh, bukan data operasional</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {canAccessSection(demoRole, 'pengaturan') && activeSection !== 'pengaturan' && (
                  <button
                    type="button"
                    onClick={() => handleNavClick('pengaturan')}
                    className="rounded-lg border border-[#D99B26] bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-[#5C3A00] hover:bg-white"
                  >
                    Kelola di Pengaturan
                  </button>
                )}
                {onExitDemoMode && (
                  <button
                    type="button"
                    onClick={onExitDemoMode}
                    className="rounded-lg border border-[#B45309] bg-[#B45309] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#92400E]"
                  >
                    Keluar Mode Demo
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Thin White Top Header */}
          <header className="flex h-16 items-center justify-between gap-3 border-b border-[#E6EAF2] bg-white px-4 sm:px-6 lg:px-8">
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
            {/* Global Search (hidden for Orang Tua) */}
            {!isParent && (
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
                  placeholder={canViewChildren ? 'Cari anak atau modul...' : 'Cari modul...'}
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
                              Modul Diizinkan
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

            {/* Branch Switcher (hidden for Orang Tua) */}
            {!isParent && (
              <div className="relative hidden md:block">
                <label htmlFor="header-branch-select" className="sr-only">
                  Pilih cabang aktif
                </label>
                <select
                  id="header-branch-select"
                  value={activeBranchId}
                  onChange={(e) => onChangeBranch(e.target.value)}
                  disabled={branches.length === 0 || (!demoMode && !allowMultiBranch)}
                  className="h-10 appearance-none rounded-xl border border-[#E6EAF2] bg-white pl-3 pr-8 text-xs font-semibold text-[#16233F] hover:border-[#173FAD] focus:border-[#173FAD] focus:outline-none disabled:opacity-70"
                >
                  {branches.length === 0 ? (
                    <option value="all">Belum ada cabang</option>
                  ) : (
                    <>
                      {allowMultiBranch && (
                        <option value="all">Semua Cabang ({branches.length})</option>
                      )}
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.shortName}
                        </option>
                      ))}
                    </>
                  )}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A6B8A]" />
              </div>
            )}

            {/* Notification Bell */}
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
                    {visibleNotifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[#5A6B8A]">
                        Tidak ada notifikasi untuk peran {persona.label} saat ini.
                      </p>
                    ) : (
                      visibleNotifications.map((item) => (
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
                  {getInitials(effectiveAccountName)}
                </span>
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-semibold leading-tight text-[#16233F]">
                    {effectiveAccountName}
                  </p>
                  <p className="text-[11px] leading-tight text-[#5A6B8A]">
                    {persona.label}
                  </p>
                </div>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-13 z-40 w-64 rounded-2xl border border-[#E6EAF2] bg-white p-2 shadow-[0_14px_36px_rgba(22,35,63,0.14)]">
                  <div className="border-b border-[#E6EAF2] px-3 py-2.5">
                    <p className="text-sm font-semibold text-[#16233F]">
                      {effectiveAccountName}
                    </p>
                    <p className="text-xs text-[#5A6B8A]">{persona.roleTitle}</p>
                    <p className="mt-1 font-mono text-[11px] text-[#008F83]">
                      {activePermCount}/23 izin RBAC aktif
                    </p>
                    {authUserEmail && (
                      <p className="mt-1 truncate font-mono text-[11px] text-[#173FAD]">
                        {authUserEmail}
                      </p>
                    )}
                    {!demoMode && isVerifiedSuperAdmin && (
                      <span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-[#E8F8F4] px-2 py-0.5 text-[10px] font-semibold text-[#00695F]">
                        <ShieldCheck className="h-3 w-3" />
                        Akun Super Admin Terverifikasi
                      </span>
                    )}
                  </div>
                  <div className="mt-1 space-y-1">
                    {demoMode && isParent && (
                      <button
                        type="button"
                        onClick={() => {
                          onChangeRole(
                            isVerifiedSuperAdmin ? 'super_admin' : 'kepala_sekolah'
                          );
                          setUserMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#173FAD] hover:bg-[#FFF9F0]"
                      >
                        {isVerifiedSuperAdmin
                          ? 'Kembali ke Peran Contoh (Super Admin)'
                          : 'Kembali ke Peran Contoh (Kepala Sekolah)'}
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
                      {demoMode && !authUserEmail
                        ? 'Keluar Mode Demo'
                        : 'Keluar Akun Google'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>
        </div>

        {/* Main Content Canvas (Warm Cream) */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-[1280px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
