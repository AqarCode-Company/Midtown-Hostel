import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowLeft,
  BarChart3,
  BedDouble,
  CalendarDays,
  Camera,
  ClipboardList,
  Command,
  DollarSign,
  Globe,
  Inbox,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Smartphone,
  Sun,
  User as UserIcon,
  Wrench,
} from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from '../../lib/firebase.ts';
import { useApp, type ThemePreference } from '../../context/AppContext.tsx';
import { formatEgp } from '../../domain/booking.ts';
import { ConnectivityPill, PWAInstallButton } from '../../components/PwaControls.tsx';
import {
  Alert,
  Button,
  CommandPalette,
  ConfirmDialog,
  CopyButton,
  DateRangePicker,
  Dialog,
  DropdownMenu,
  EmptyState,
  Input,
  Label,
  NumberStepper,
  SegmentedTabs,
  Select,
  Separator,
  Sheet,
  Skeleton,
  StatCard,
  StatusBadge,
  Switch,
  toneForStatus,
  useToast,
  type CommandEntry,
} from '../../components/ui/index.ts';
import type { DashboardOverview, DashboardReservation } from './types.ts';
import {
  CalendarPanel,
  RatesInventoryPanel,
  RoomsBoardPanel,
} from './CalendarRatesPanels.tsx';
import {
  MediaChecklistPanel,
  ReportsPanel,
  SettingsConflictsPanel,
} from './SettingsReportsPanels.tsx';

type SectionId =
  | 'today'
  | 'calendar'
  | 'reservations'
  | 'rates'
  | 'rooms'
  | 'requests'
  | 'media'
  | 'reports'
  | 'settings';

function addDaysIso(iso: string, days: number): string {
  const dt = new Date(`${iso}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export const OperationsDashboard: React.FC = () => {
  const { locale, setLocale, theme, setTheme, t, navigate } = useApp();
  const { toast } = useToast();
  const isAr = locale === 'ar';

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [section, setSection] = useState<SectionId>('today');
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [resStatusFilter, setResStatusFilter] = useState<'ALL' | 'CONFIRMED' | 'HELD' | 'CHECKED_IN' | 'CANCELLED'>('ALL');
  const [selectedRes, setSelectedRes] = useState<DashboardReservation | null>(null);
  const [cancelTarget, setCancelTarget] = useState<DashboardReservation | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  // Walk-in / phone reservation modal state
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInSaving, setWalkInSaving] = useState(false);
  const [walkInRoomSlug, setWalkInRoomSlug] = useState('');
  const [walkInCheckIn, setWalkInCheckIn] = useState(() => new Date().toISOString().slice(0, 10));
  const [walkInCheckOut, setWalkInCheckOut] = useState(() =>
    addDaysIso(new Date().toISOString().slice(0, 10), 1),
  );
  const [walkInAdults, setWalkInAdults] = useState(1);
  const [walkInFirstName, setWalkInFirstName] = useState('');
  const [walkInLastName, setWalkInLastName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInPayment, setWalkInPayment] = useState<'CASH_ON_ARRIVAL' | 'CARD_AT_PROPERTY' | 'PAYMOB'>('CASH_ON_ARRIVAL');
  const [walkInNotes, setWalkInNotes] = useState('');
  const [walkInAutoConfirm, setWalkInAutoConfirm] = useState(true);

  // Maintenance ticket form
  const [ticketRoom, setTicketRoom] = useState('401');
  const [ticketCat, setTicketCat] = useState<'WIFI' | 'PLUMBING' | 'AC' | 'LIFT' | 'ELECTRICAL' | 'OTHER'>('WIFI');
  const [ticketTitle, setTicketTitle] = useState('');

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
  }, []);

  const loadOverview = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      const res = await authFetch('/api/v1/dashboard/overview');
      if (res.ok) {
        const json: DashboardOverview = await res.json();
        setData(json);
        if (!walkInRoomSlug && json.roomTypes[0]) {
          setWalkInRoomSlug(json.roomTypes[0].slug);
        }
        if (json.today) {
          setWalkInCheckIn((prev) => (prev < json.today ? json.today : prev));
          setWalkInCheckOut((prev) => (prev <= json.today ? addDaysIso(json.today, 1) : prev));
        }
      } else {
        const err = await res.json().catch(() => null);
        setAuthError(err?.error?.message || 'Could not load dashboard.');
      }
    } catch {
      setAuthError('Failed to connect to operations API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && user) {
      loadOverview();
    }
  }, [authReady, user]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in cancelled.');
    }
  };

  const runReservationAction = async (
    code: string,
    action: 'CONFIRM' | 'CHECK_IN' | 'CHECK_OUT' | 'CANCEL' | 'ASSIGN_ROOM' | 'MARK_PAID',
    assignedRoomId?: number,
  ) => {
    const res = await authFetch(`/api/v1/dashboard/reservations/${encodeURIComponent(code)}/action`, {
      method: 'POST',
      body: JSON.stringify({ action, assignedRoomId, reason: `Dashboard ${action}` }),
    });
    if (res.ok) {
      toast.success(`${code}: ${action.replace('_', ' ')}`);
      setSelectedRes(null);
      loadOverview();
    } else {
      toast.error(`Failed to run ${action} on ${code}`);
    }
  };

  const updateRequestStatus = async (id: number, status: 'NEW' | 'IN_PROGRESS' | 'DONE') => {
    const res = await authFetch(`/api/v1/dashboard/requests/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast.success(isAr ? `تم تحديث حالة الطلب #${id}` : `Request #${id} marked ${status}`);
      loadOverview();
    } else {
      toast.error(isAr ? 'تعذر تحديث طلب الضيف' : 'Could not update guest request');
    }
  };

  const updateMaintenanceStatus = async (id: number, status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED') => {
    const res = await authFetch(`/api/v1/dashboard/maintenance/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast.success(isAr ? `تم تحديث تذكرة الصيانة #${id}` : `Maintenance #${id} marked ${status}`);
      loadOverview();
    } else {
      toast.error(isAr ? 'تعذر تحديث تذكرة الصيانة' : 'Could not update maintenance ticket');
    }
  };

  const createTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketTitle.trim()) return;
    const res = await authFetch('/api/v1/dashboard/maintenance', {
      method: 'POST',
      body: JSON.stringify({
        roomNumber: ticketRoom,
        category: ticketCat,
        severity: 'MEDIUM',
        title: ticketTitle,
      }),
    });
    if (res.ok) {
      toast.success(isAr ? `تم تسجيل بلاغ صيانة لغرفة #${ticketRoom}` : `Logged ticket for Room #${ticketRoom}`);
      setTicketTitle('');
      loadOverview();
    } else {
      toast.error(isAr ? 'تعذر إنشاء تذكرة الصيانة' : 'Could not create maintenance ticket');
    }
  };

  const handleCreateWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetSlug = walkInRoomSlug || data?.roomTypes[0]?.slug || '';
    if (!targetSlug || !walkInFirstName.trim() || !walkInLastName.trim() || !walkInPhone.trim()) {
      return;
    }
    setWalkInSaving(true);
    try {
      const holdRes = await authFetch('/api/v1/reservations', {
        method: 'POST',
        body: JSON.stringify({
          roomTypeSlug: targetSlug,
          checkIn: walkInCheckIn,
          checkOut: walkInCheckOut,
          adults: walkInAdults,
          children: 0,
          guestName: walkInFirstName.trim(),
          guestLastName: walkInLastName.trim(),
          guestPhone: walkInPhone.trim(),
          guestLocale: locale,
          paymentMethod: walkInPayment,
          notes: walkInNotes.trim() || 'Desk walk-in / phone reservation',
        }),
      });
      const holdJson = await holdRes.json().catch(() => null);
      if (!holdRes.ok || !holdJson?.reservation) {
        toast.error(holdJson?.error?.message || (isAr ? 'لا توجد إتاحة للتواريخ المختارة' : 'Could not create reservation.'));
        return;
      }

      const created: DashboardReservation = holdJson.reservation;
      if (walkInAutoConfirm) {
        await authFetch(`/api/v1/reservations/${encodeURIComponent(created.code)}/confirm`, {
          method: 'POST',
          body: JSON.stringify({
            idempotencyKey: `walkin-${created.code}-${Date.now()}`,
            provider: walkInPayment,
          }),
        });
      }

      toast.success(
        isAr ? `تم إنشاء الحجز بنجاح: ${created.code}` : `Reservation created: ${created.code}`,
      );
      setWalkInOpen(false);
      setWalkInFirstName('');
      setWalkInLastName('');
      setWalkInPhone('');
      setWalkInNotes('');
      await loadOverview();
      setSection('reservations');
    } finally {
      setWalkInSaving(false);
    }
  };

  const filteredReservations = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.reservations.filter((r) => {
      if (resStatusFilter !== 'ALL' && r.status !== resStatusFilter) return false;
      if (!q) return true;
      return (
        r.code.toLowerCase().includes(q) ||
        r.guestName.toLowerCase().includes(q) ||
        r.guestLastName.toLowerCase().includes(q) ||
        r.guestPhone.toLowerCase().includes(q)
      );
    });
  }, [data, search, resStatusFilter]);

  const todayQueues = useMemo(() => {
    if (!data) return { arrivals: [], departures: [] };
    const active = data.reservations.filter((r) => r.status !== 'CANCELLED' && r.status !== 'NO_SHOW');
    const arrivals = active.filter(
      (r) => r.checkIn === data.today || (!r.assignedRoomId && r.status === 'CONFIRMED'),
    );
    const departures = active.filter(
      (r) => r.status === 'CHECKED_IN' || (r.checkOut === data.today && r.status !== 'CHECKED_OUT'),
    );
    return { arrivals, departures };
  }, [data]);

  const navItems: Array<{ id: SectionId; label: string; Icon: React.ElementType }> = [
    { id: 'today', label: t.dashboard.nav.today, Icon: LayoutDashboard },
    { id: 'calendar', label: t.dashboard.nav.calendar, Icon: CalendarDays },
    { id: 'reservations', label: t.dashboard.nav.reservations, Icon: ClipboardList },
    { id: 'rates', label: t.dashboard.nav.rates, Icon: DollarSign },
    { id: 'rooms', label: t.dashboard.nav.rooms, Icon: BedDouble },
    { id: 'requests', label: t.dashboard.nav.requests, Icon: Wrench },
    { id: 'media', label: t.dashboard.nav.media, Icon: Camera },
    { id: 'reports', label: t.dashboard.nav.reports, Icon: BarChart3 },
    { id: 'settings', label: t.dashboard.nav.settings, Icon: Settings },
  ];

  const commandEntries: CommandEntry[] = useMemo(() => {
    const entries: CommandEntry[] = navItems.map((n) => ({
      id: `sec-${n.id}`,
      group: isAr ? 'الشاشة' : 'Screen',
      label: n.label,
      onSelect: () => setSection(n.id),
    }));
    entries.push({
      id: 'act-walkin',
      group: isAr ? 'إجراء' : 'Action',
      label: isAr ? 'تسجيل حجز جديد (هاتف / حضور مباشر)' : 'New walk-in or phone reservation',
      onSelect: () => setWalkInOpen(true),
    });
    if (data) {
      for (const r of data.reservations) {
        entries.push({
          id: `res-${r.code}`,
          group: isAr ? 'حجز' : 'Reservation',
          label: `${r.code} — ${r.guestName} ${r.guestLastName}`,
          hint: `${r.checkIn} · ${r.status}`,
          onSelect: () => {
            setSection('reservations');
            setSelectedRes(r);
          },
        });
      }
      for (const rm of data.rooms) {
        entries.push({
          id: `room-${rm.number}`,
          group: isAr ? 'غرفة' : 'Room',
          label: `${isAr ? 'غرفة' : 'Room'} #${rm.number}`,
          hint: rm.status,
          onSelect: () => setSection('rooms'),
        });
      }
    }
    return entries;
  }, [data, isAr, t.dashboard.nav]);

  const languageItems = [
    { id: 'en', label: 'English', hint: 'LTR', active: locale === 'en', onSelect: () => setLocale('en') },
    { id: 'ar', label: 'العربية', hint: 'RTL', active: locale === 'ar', onSelect: () => setLocale('ar') },
  ];

  const accountMenuItems = [
    ...(['light', 'dark', 'system'] as ThemePreference[]).map((opt) => ({
      id: `theme-${opt}`,
      label: `${t.theme.label}: ${t.theme[opt]}`,
      icon:
        opt === 'light' ? (
          <Sun className="w-3.5 h-3.5" />
        ) : opt === 'dark' ? (
          <Moon className="w-3.5 h-3.5" />
        ) : (
          <Monitor className="w-3.5 h-3.5" />
        ),
      active: theme === opt,
      onSelect: () => setTheme(opt),
    })),
    {
      id: 'guest-pwa',
      label: t.nav.guestApp,
      icon: <Smartphone className="w-3.5 h-3.5 text-brass" />,
      onSelect: () => navigate('/app'),
    },
    {
      id: 'sign-out',
      label: t.dashboard.signOutBtn,
      icon: <LogOut className="w-3.5 h-3.5" />,
      destructive: true,
      onSelect: () => logOut(),
    },
  ];

  if (!authReady) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-3">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <header className="h-14 border-b border-border px-4 sm:px-6 flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{t.brand.name}</span>
          </Button>
          <div className="flex items-center gap-2">
            <ConnectivityPill />
            <PWAInstallButton compact />
            <Button variant="ghost" size="sm" onClick={() => navigate('/app')} className="hidden sm:inline-flex">
              <Smartphone className="w-3.5 h-3.5 text-brass" />
              <span>{t.nav.guestApp}</span>
            </Button>
            <DropdownMenu
              ariaLabel="Language"
              items={languageItems}
              trigger={
                <Button variant="secondary" size="sm" type="button">
                  <Globe className="w-3.5 h-3.5" />
                  <span>{locale === 'en' ? 'English' : 'العربية'}</span>
                </Button>
              }
            />
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 space-y-5">
            <p className="text-xs font-medium text-brass">{t.dashboard.title}</p>
            <h1 className="font-display text-3xl text-foreground">{t.dashboard.signInTitle}</h1>
            <p className="text-sm text-muted-foreground leading-relaxed">{t.dashboard.signInSub}</p>
            {authError && <Alert variant="destructive">{authError}</Alert>}
            <Button size="lg" onClick={handleSignIn} className="w-full">
              {t.dashboard.signInBtn}
            </Button>
            <div className="pt-3 border-t border-border flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <button
                type="button"
                onClick={() => navigate('/app')}
                className="hover:text-foreground underline underline-offset-4 cursor-pointer"
              >
                {t.nav.guestApp}
              </button>
              <button
                type="button"
                onClick={() => navigate('/help')}
                className="hover:text-foreground underline underline-offset-4 cursor-pointer"
              >
                {isAr ? 'مركز المساعدة' : 'Help Center'}
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row">
      {/* Operations Sidebar */}
      <aside className="sticky top-0 z-30 lg:h-screen lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-e border-border bg-card/95 backdrop-blur-md lg:bg-card flex flex-col justify-between p-4 lg:overflow-hidden">
        <div className="flex flex-col gap-4 lg:min-h-0 lg:flex-1">
          <div className="flex items-center justify-between gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="px-2">
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
              <span>{t.brand.name}</span>
            </Button>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-brass font-medium">
                {data?.staffUser.role ?? 'STAFF'}
              </span>
              <div className="flex lg:hidden items-center gap-1">
                <PWAInstallButton compact />
                <DropdownMenu
                  ariaLabel="Language"
                  align="end"
                  items={languageItems}
                  trigger={
                    <Button variant="secondary" size="sm" type="button" className="min-h-[34px] px-2">
                      <Globe className="w-3.5 h-3.5" />
                      <span>{locale === 'en' ? 'EN' : 'AR'}</span>
                    </Button>
                  }
                />
                <DropdownMenu
                  ariaLabel="Staff preferences and account"
                  align="end"
                  items={accountMenuItems}
                  trigger={
                    <Button variant="outline" size="icon" type="button" aria-label="Account & theme" className="min-h-[34px] min-w-[34px]">
                      <UserIcon className="w-3.5 h-3.5 text-brass" />
                    </Button>
                  }
                />
              </div>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto lg:flex-1 lg:min-h-0 pb-2 lg:pb-0 scroll-area">
            {navItems.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                className={`min-h-[40px] px-3 rounded-lg flex items-center gap-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  section === id
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden lg:flex flex-col gap-3 pt-4 border-t border-border">
          <div className="flex items-center justify-between gap-2">
            <ConnectivityPill />
            <PWAInstallButton compact />
          </div>
          <div className="flex items-center justify-between gap-2">
            <DropdownMenu
              ariaLabel="Language"
              align="start"
              items={languageItems}
              trigger={
                <Button variant="secondary" size="sm" type="button">
                  <Globe className="w-3.5 h-3.5" />
                  <span>{locale === 'en' ? 'EN' : 'AR'}</span>
                </Button>
              }
            />
            <DropdownMenu
              ariaLabel="Staff preferences and account"
              align="start"
              items={accountMenuItems}
              trigger={
                <Button variant="outline" size="sm" type="button">
                  <UserIcon className="w-3.5 h-3.5 text-brass" />
                  <span className="truncate max-w-[110px]">
                    {data?.staffUser.name ?? user.displayName ?? 'Staff'}
                  </span>
                </Button>
              }
            />
          </div>
        </div>
      </aside>

      {/* Workspace Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:sticky lg:top-0 lg:z-20 h-14 border-b border-border px-4 sm:px-6 flex items-center justify-between gap-3 bg-background/90 backdrop-blur-md">
          <h1 className="text-sm font-semibold text-foreground truncate">
            {navItems.find((i) => i.id === section)?.label}
          </h1>
          <div className="flex items-center gap-2 flex-1 max-w-xl justify-end">
            <div className="flex-1 max-w-xs">
              <Input
                startIcon={<Search className="w-3.5 h-3.5" />}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  if (section === 'today') setSection('reservations');
                }}
                placeholder={isAr ? 'بحث بالكود، اللقب، الهاتف...' : 'Search code, surname, phone...'}
                className="min-h-[38px] text-xs"
              />
            </div>
            <Button size="sm" onClick={() => setWalkInOpen(true)} className="shrink-0">
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{isAr ? 'حجز جديد' : 'Walk-in'}</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={loadOverview}
              aria-label={isAr ? 'تحديث البيانات' : 'Refresh dashboard'}
              className="min-h-[36px] min-w-[36px] shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-brass' : ''}`} />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCmdOpen(true)}
              aria-label="Open command palette"
              className="hidden sm:inline-flex shrink-0"
            >
              <Command className="w-3.5 h-3.5 text-brass" />
              <span className="ltr-digits">⌘K</span>
            </Button>
          </div>
        </header>

        <main className="p-4 sm:p-6 space-y-6 flex-1">
          {loading && !data ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
                {Array.from({ length: 7 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-24" />
                ))}
              </div>
              <Skeleton className="h-44 w-full" />
            </div>
          ) : data ? (
            <>
              {section === 'today' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                    {(
                      [
                        [isAr ? 'الوصول اليوم' : 'Arrivals Today', data.kpis.arrivalsToday],
                        [isAr ? 'المغادرة' : 'Departures', data.kpis.departuresToday],
                        [isAr ? 'نزلاء حاليون' : 'In-House', data.kpis.inHouse],
                        [isAr ? 'غير مُعيّنة' : 'Unassigned', data.kpis.unassigned],
                        [isAr ? 'طلبات مفتوحة' : 'Open Requests', data.kpis.openRequests],
                        [isAr ? 'صيانة' : 'Maintenance', data.kpis.openMaintenance],
                        [isAr ? 'استفسارات' : 'Inquiries', data.contacts?.length ?? 0],
                      ] as const
                    ).map(([label, val]) => (
                      <StatCard key={label} label={label} value={val} />
                    ))}
                  </div>

                  {/* 14-day Occupancy Bar Strip */}
                  <div className="rounded-xl border border-border bg-card p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-foreground">
                        {isAr ? 'إشغال الـ ١٤ يوماً القادمة (٨ غرف)' : 'Next 14 Days Occupancy (8 Rooms)'}
                      </h2>
                      <span className="text-xs text-brass ltr-digits">
                        {data.today} · {data.occupancy14[0]?.occupied ?? 0}/{data.occupancy14[0]?.capacity ?? 8}
                      </span>
                    </div>
                    <div className="grid grid-cols-7 sm:grid-cols-14 gap-2 items-end h-28 pt-2">
                      {data.occupancy14.map((d) => (
                        <div key={d.date} className="flex flex-col items-center gap-1 h-full justify-end">
                          <span className="text-[10px] text-muted-foreground ltr-digits">{d.pct}%</span>
                          <div className="w-full bg-muted rounded-sm h-16 flex items-end overflow-hidden">
                            <div
                              className="w-full bg-primary transition-all"
                              style={{ height: `${Math.max(4, d.pct)}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-muted-foreground ltr-digits">
                            {d.date.slice(8)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Today's Action Queues */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-foreground">
                          {isAr ? 'الوصول وتعيين الغرف' : 'Arrivals & Unassigned'}
                        </h3>
                        <span className="text-xs text-brass ltr-digits">{todayQueues.arrivals.length}</span>
                      </div>
                      {todayQueues.arrivals.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          {isAr ? 'لا توجد حالات وصول معلقة اليوم.' : 'All arrivals & room assignments are clear.'}
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {todayQueues.arrivals.slice(0, 5).map((r) => (
                            <div key={r.id} className="rounded-lg border border-border/80 p-2.5 flex items-center justify-between gap-2 text-xs">
                              <div className="min-w-0">
                                <p className="font-medium text-foreground truncate">
                                  <span className="text-brass ltr-digits me-1.5">{r.code}</span>
                                  {r.guestName} {r.guestLastName}
                                </p>
                                <p className="text-[11px] text-muted-foreground ltr-digits">
                                  {r.checkIn} → {r.checkOut} · {r.assignedRoomId ? 'Assigned' : 'Unassigned'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {r.status === 'CONFIRMED' && r.checkIn === data.today && (
                                  <Button size="sm" onClick={() => runReservationAction(r.code, 'CHECK_IN')}>
                                    {isAr ? 'دخول' : 'In'}
                                  </Button>
                                )}
                                <Button variant="secondary" size="sm" onClick={() => setSelectedRes(r)}>
                                  {isAr ? 'إدارة' : 'Manage'}
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-foreground">
                          {isAr ? 'المقيمون والمغادرة' : 'In-House & Departures'}
                        </h3>
                        <span className="text-xs text-brass ltr-digits">{todayQueues.departures.length}</span>
                      </div>
                      {todayQueues.departures.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          {isAr ? 'لا توجد مغادرات مسجلة الآن.' : 'No active in-house or departing stays.'}
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {todayQueues.departures.slice(0, 5).map((r) => (
                            <div key={r.id} className="rounded-lg border border-border/80 p-2.5 flex items-center justify-between gap-2 text-xs">
                              <div className="min-w-0">
                                <p className="font-medium text-foreground truncate">
                                  <span className="text-brass ltr-digits me-1.5">{r.code}</span>
                                  {r.guestName} {r.guestLastName}
                                </p>
                                <p className="text-[11px] text-muted-foreground ltr-digits">
                                  Out: {r.checkOut} · {r.paymentStatus}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {r.status === 'CHECKED_IN' && (
                                  <Button variant="outline" size="sm" onClick={() => runReservationAction(r.code, 'CHECK_OUT')}>
                                    {isAr ? 'خروج' : 'Out'}
                                  </Button>
                                )}
                                <Button variant="secondary" size="sm" onClick={() => setSelectedRes(r)}>
                                  {isAr ? 'إدارة' : 'Manage'}
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-foreground">
                          {isAr ? 'أحدث الطلبات والاستفسارات' : 'Open Requests & Inquiries'}
                        </h3>
                        <Button variant="link" size="sm" onClick={() => setSection('requests')}>
                          {isAr ? 'عرض الكل' : 'View all'}
                        </Button>
                      </div>
                      <div className="space-y-2 text-xs">
                        {data.requests.filter((q) => q.status !== 'DONE').slice(0, 3).map((q) => (
                          <div key={`q-${q.id}`} className="rounded-lg border border-border/80 p-2.5">
                            <span className="text-brass font-medium ltr-digits">
                              {q.reservationCode} · #{q.roomNumber} · {q.type}
                            </span>
                            <p className="text-foreground truncate mt-0.5">{q.details}</p>
                          </div>
                        ))}
                        {(data.contacts ?? []).slice(0, 2).map((c) => (
                          <div key={`c-${c.id}`} className="rounded-lg border border-border/80 p-2.5">
                            <span className="text-primary font-medium">
                              {isAr ? 'رسالة تواصل' : 'Inquiry'} · {c.topic} — {c.name}
                            </span>
                            <p className="text-muted-foreground truncate mt-0.5">{c.message}</p>
                          </div>
                        ))}
                        {data.requests.filter((q) => q.status !== 'DONE').length === 0 &&
                          (data.contacts?.length ?? 0) === 0 && (
                            <p className="text-muted-foreground">
                              {isAr ? 'لا توجد طلبات أو رسائل مفتوحة.' : 'No pending requests or contact inquiries.'}
                            </p>
                          )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {section === 'calendar' && (
                <CalendarPanel
                  data={data}
                  locale={locale}
                  onRefresh={loadOverview}
                  onSelectReservation={setSelectedRes}
                />
              )}

              {section === 'reservations' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <SegmentedTabs
                      value={resStatusFilter}
                      onValueChange={setResStatusFilter}
                      items={[
                        { value: 'ALL', label: `${isAr ? 'الكل' : 'All'} (${data.reservations.length})` },
                        { value: 'CONFIRMED', label: isAr ? 'مؤكد' : 'Confirmed' },
                        { value: 'HELD', label: isAr ? 'معلق' : 'Held' },
                        { value: 'CHECKED_IN', label: isAr ? 'مقيم' : 'Checked In' },
                        { value: 'CANCELLED', label: isAr ? 'ملغي' : 'Cancelled' },
                      ]}
                    />
                    <span className="text-xs text-muted-foreground ltr-digits">
                      {filteredReservations.length} {isAr ? 'نتيجة' : 'shown'}
                    </span>
                  </div>

                  {filteredReservations.length === 0 ? (
                    <EmptyState
                      icon={<ClipboardList className="w-6 h-6" />}
                      title={isAr ? 'لا توجد حجوزات مطابقة' : 'No matching reservations'}
                      description={
                        isAr
                          ? 'لا توجد حجوزات تطابق البحث أو التصنيف المحدد.'
                          : 'No guest bookings match your current search or status filter.'
                      }
                      action={
                        search || resStatusFilter !== 'ALL' ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSearch('');
                              setResStatusFilter('ALL');
                            }}
                          >
                            {isAr ? 'إعادة ضبط الفلتر' : 'Reset filters'}
                          </Button>
                        ) : undefined
                      }
                    />
                  ) : (
                    <div className="rounded-xl border border-border bg-card overflow-x-auto scroll-area">
                      <table className="w-full text-xs">
                        <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                          <tr>
                            <th className="p-3 text-start">{isAr ? 'الكود' : 'Code'}</th>
                            <th className="p-3 text-start">{isAr ? 'الضيف' : 'Guest'}</th>
                            <th className="p-3 text-start">{isAr ? 'التواريخ' : 'Dates'}</th>
                            <th className="p-3 text-start">{isAr ? 'الغرفة' : 'Room Type'}</th>
                            <th className="p-3 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                            <th className="p-3 text-start">{isAr ? 'الإجمالي' : 'Total'}</th>
                            <th className="p-3 text-end">{isAr ? 'إجراء' : 'Inspect'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {filteredReservations.map((r) => {
                            const rt = data.roomTypes.find((x) => x.id === r.roomTypeId);
                            return (
                              <tr key={r.id} className="hover:bg-muted/20">
                                <td className="p-3 font-semibold ltr-digits">{r.code}</td>
                                <td className="p-3">
                                  {r.guestName} {r.guestLastName}
                                  <span className="block text-[11px] text-muted-foreground ltr-digits">
                                    {r.guestPhone}
                                  </span>
                                </td>
                                <td className="p-3 ltr-digits">
                                  {r.checkIn} → {r.checkOut} ({r.nights}n)
                                </td>
                                <td className="p-3">{isAr ? rt?.nameAr : rt?.nameEn}</td>
                                <td className="p-3">
                                  <StatusBadge label={r.status} tone={toneForStatus(r.status)} />
                                </td>
                                <td className="p-3 ltr-digits">
                                  {r.totalMinor > 0 ? formatEgp(r.totalMinor) : r.paymentStatus}
                                </td>
                                <td className="p-3 text-end">
                                  <Button variant="secondary" size="sm" onClick={() => setSelectedRes(r)}>
                                    {isAr ? 'إدارة' : 'Manage'}
                                  </Button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {section === 'rates' && (
                <RatesInventoryPanel data={data} locale={locale} onRefresh={loadOverview} />
              )}
              {section === 'rooms' && (
                <RoomsBoardPanel data={data} locale={locale} onRefresh={loadOverview} />
              )}

              {section === 'requests' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-6 space-y-6">
                    <div className="space-y-3">
                      <h2 className="text-sm font-semibold">
                        {isAr ? 'قائمة طلبات الضيوف (Guest App)' : 'Guest Requests Queue'}
                      </h2>
                      {data.requests.length === 0 ? (
                        <EmptyState
                          icon={<ClipboardList className="w-5 h-5" />}
                          title={isAr ? 'لا توجد طلبات ضيوف' : 'No guest requests in queue'}
                          description={
                            isAr
                              ? 'طلبات الإفطار والاستقبال المرسلة من /app تظهر هنا.'
                              : 'Breakfast orders and stay requests submitted in /app appear here.'
                          }
                        />
                      ) : (
                        data.requests.map((req) => (
                          <div key={req.id} className="rounded-xl border border-border bg-card p-4 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-xs text-brass ltr-digits">
                                {req.reservationCode} · Room {req.roomNumber} · {req.type} (SLA {req.slaMinutes}m)
                              </p>
                              <p className="text-sm text-foreground mt-0.5">{req.details}</p>
                            </div>
                            <Select
                              ariaLabel={`Status for request ${req.id}`}
                              size="sm"
                              className="w-40 shrink-0"
                              value={req.status}
                              onValueChange={(val) =>
                                updateRequestStatus(req.id, val as 'NEW' | 'IN_PROGRESS' | 'DONE')
                              }
                              options={[
                                { value: 'NEW', label: 'NEW' },
                                { value: 'IN_PROGRESS', label: 'IN_PROGRESS' },
                                { value: 'DONE', label: 'DONE' },
                              ]}
                            />
                          </div>
                        ))
                      )}
                    </div>

                    <div className="space-y-3">
                      <h2 className="text-sm font-semibold">
                        {isAr ? 'رسائل واستفسارات الموقع (/contact)' : 'Website Contact Inquiries (/contact)'}
                      </h2>
                      {!data.contacts || data.contacts.length === 0 ? (
                        <EmptyState
                          icon={<Inbox className="w-5 h-5" />}
                          title={isAr ? 'لا توجد رسائل تواصل بعد' : 'No website inquiries yet'}
                          description={
                            isAr
                              ? 'الرسائل المرسلة عبر نموذج التواصل تظهر هنا للمتابعة.'
                              : 'Messages submitted from the public Contact page appear here.'
                          }
                        />
                      ) : (
                        data.contacts.map((c) => {
                          const waDigits = c.phone.replace(/[^0-9]/g, '');
                          return (
                            <div key={c.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-semibold text-foreground">{c.name}</span>
                                  <StatusBadge label={c.topic} tone="brass" />
                                </div>
                                <span className="text-[11px] text-muted-foreground ltr-digits">
                                  {c.createdAt.slice(0, 16)}
                                </span>
                              </div>
                              <p className="text-xs text-foreground leading-relaxed">{c.message}</p>
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <CopyButton
                                  value={c.phone}
                                  label={c.phone}
                                  copiedLabel={isAr ? 'تم النسخ' : 'Copied'}
                                />
                                {waDigits.length >= 6 && (
                                  <a
                                    href={`https://wa.me/${waDigits}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 min-h-[32px] px-2.5 rounded-lg border border-border hover:bg-secondary text-xs font-medium text-foreground"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5 text-brass" />
                                    <span>{isAr ? 'رد واتساب' : 'Reply WhatsApp'}</span>
                                  </a>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-6 space-y-4">
                    <form onSubmit={createTicket} className="rounded-xl border border-border bg-card p-4 space-y-3">
                      <h2 className="text-sm font-semibold">
                        {isAr ? 'تسجيل بلاغ صيانة' : 'Log Maintenance Ticket'}
                      </h2>
                      <div className="grid grid-cols-2 gap-2">
                        <Select
                          ariaLabel="Room number"
                          size="sm"
                          value={ticketRoom}
                          onValueChange={setTicketRoom}
                          options={data.rooms.map((rm) => ({
                            value: rm.number,
                            label: `${isAr ? 'غرفة' : 'Room'} #${rm.number}`,
                          }))}
                        />
                        <Select
                          ariaLabel="Maintenance category"
                          size="sm"
                          value={ticketCat}
                          onValueChange={(v) => setTicketCat(v as typeof ticketCat)}
                          options={[
                            { value: 'WIFI', label: 'WIFI' },
                            { value: 'PLUMBING', label: 'PLUMBING' },
                            { value: 'AC', label: 'AC' },
                            { value: 'LIFT', label: 'LIFT' },
                            { value: 'ELECTRICAL', label: 'ELECTRICAL' },
                            { value: 'OTHER', label: 'OTHER' },
                          ]}
                        />
                      </div>
                      <Input
                        required
                        value={ticketTitle}
                        onChange={(e) => setTicketTitle(e.target.value)}
                        placeholder={isAr ? 'وصف العطل...' : 'Issue description...'}
                        className="min-h-[38px] text-xs"
                      />
                      <Button type="submit" size="sm">
                        {isAr ? 'إنشاء التذكرة' : 'Create Ticket'}
                      </Button>
                    </form>

                    <div className="space-y-2">
                      {data.maintenance.length === 0 ? (
                        <EmptyState
                          icon={<Wrench className="w-5 h-5" />}
                          title={isAr ? 'لا توجد بلاغات صيانة مفتوحة' : 'No open maintenance tickets'}
                          description={
                            isAr
                              ? 'جميع الغرف الثماني والأنظمة تعمل بشكل طبيعي.'
                              : 'All 8 rooms and building systems are currently clear.'
                          }
                        />
                      ) : (
                        data.maintenance.map((m) => (
                          <div key={m.id} className="rounded-xl border border-border bg-card p-3 flex items-center justify-between gap-3 text-xs">
                            <div className="min-w-0">
                              <span className="text-brass font-medium">#{m.roomNumber} · {m.category}</span>
                              <p className="text-foreground mt-0.5">{m.title}</p>
                            </div>
                            <Select
                              ariaLabel={`Maintenance status for ticket ${m.id}`}
                              size="sm"
                              className="w-36 shrink-0"
                              value={m.status}
                              onValueChange={(val) =>
                                updateMaintenanceStatus(m.id, val as 'OPEN' | 'IN_PROGRESS' | 'RESOLVED')
                              }
                              options={[
                                { value: 'OPEN', label: 'OPEN' },
                                { value: 'IN_PROGRESS', label: 'IN_PROGRESS' },
                                { value: 'RESOLVED', label: 'RESOLVED' },
                              ]}
                            />
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {section === 'media' && <MediaChecklistPanel locale={locale} />}
              {section === 'reports' && <ReportsPanel data={data} locale={locale} />}
              {section === 'settings' && (
                <SettingsConflictsPanel data={data} locale={locale} onRefresh={loadOverview} />
              )}
            </>
          ) : null}
        </main>
      </div>

      {/* New Walk-In / Phone Reservation Modal */}
      <Dialog
        open={walkInOpen && !!data}
        onOpenChange={setWalkInOpen}
        maxWidthClass="max-w-lg"
        title={isAr ? 'حجز استقبال مباشر / هاتف' : 'New Walk-In / Phone Reservation'}
        description={
          isAr
            ? 'تسجيل حجز مباشر من مكتب الاستقبال مع فحص الإتاحة الفعلي.'
            : 'Create a direct desk reservation backed by live 8-room availability.'
        }
      >
        {data && (
          <form onSubmit={handleCreateWalkIn} className="space-y-4">
            <div>
              <Label htmlFor="wi-room">{isAr ? 'نوع الغرفة' : 'Room Type'}</Label>
              <Select
                id="wi-room"
                ariaLabel="Walk-in room type"
                value={walkInRoomSlug || data.roomTypes[0]?.slug || ''}
                onValueChange={setWalkInRoomSlug}
                options={data.roomTypes.map((rt) => ({
                  value: rt.slug,
                  label: `${isAr ? rt.nameAr : rt.nameEn} (${rt.nightlyRatePiastres ? formatEgp(rt.nightlyRatePiastres) : 'EGP'})`,
                }))}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-8">
                <DateRangePicker
                  checkIn={walkInCheckIn}
                  checkOut={walkInCheckOut}
                  minDate={data.today}
                  locale={locale}
                  checkInLabel={isAr ? 'الوصول' : 'Check-in'}
                  checkOutLabel={isAr ? 'المغادرة' : 'Check-out'}
                  onChange={({ checkIn: ci, checkOut: co }) => {
                    setWalkInCheckIn(ci);
                    setWalkInCheckOut(co);
                  }}
                />
              </div>
              <div className="sm:col-span-4">
                <Label htmlFor="wi-adults">{isAr ? 'البالغون' : 'Adults'}</Label>
                <NumberStepper
                  id="wi-adults"
                  ariaLabel="Walk-in adults"
                  value={walkInAdults}
                  onValueChange={setWalkInAdults}
                  min={1}
                  max={4}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="wi-fn">{isAr ? 'الاسم الأول' : 'First Name'}</Label>
                <Input
                  id="wi-fn"
                  required
                  value={walkInFirstName}
                  onChange={(e) => setWalkInFirstName(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="wi-ln">{isAr ? 'اسم العائلة' : 'Last Name'}</Label>
                <Input
                  id="wi-ln"
                  required
                  value={walkInLastName}
                  onChange={(e) => setWalkInLastName(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="wi-phone">{isAr ? 'رقم الهاتف / واتساب' : 'Phone / WhatsApp'}</Label>
                <Input
                  id="wi-phone"
                  required
                  value={walkInPhone}
                  onChange={(e) => setWalkInPhone(e.target.value)}
                  className="ltr-digits"
                  placeholder="+20 10..."
                />
              </div>
              <div>
                <Label htmlFor="wi-pay">{isAr ? 'طريقة الدفع' : 'Payment Method'}</Label>
                <Select
                  id="wi-pay"
                  ariaLabel="Payment method"
                  value={walkInPayment}
                  onValueChange={(v) => setWalkInPayment(v as typeof walkInPayment)}
                  options={[
                    { value: 'CASH_ON_ARRIVAL', label: isAr ? 'نقداً عند الوصول' : 'Cash on arrival' },
                    { value: 'CARD_AT_PROPERTY', label: isAr ? 'بطاقة في المكان' : 'Card at property' },
                    { value: 'PAYMOB', label: 'Paymob' },
                  ]}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="wi-notes">{isAr ? 'ملاحظات' : 'Desk Notes'}</Label>
              <Input
                id="wi-notes"
                value={walkInNotes}
                onChange={(e) => setWalkInNotes(e.target.value)}
                placeholder={isAr ? 'مثال: وصول متأخر أو طلب غرف متجاورة' : 'e.g. Late flight or lift assistance'}
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border gap-3">
              <Switch
                checked={walkInAutoConfirm}
                onCheckedChange={setWalkInAutoConfirm}
                label={isAr ? 'تأكيد فوري' : 'Confirm immediately'}
              />
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" onClick={() => setWalkInOpen(false)}>
                  {isAr ? 'إلغاء' : 'Cancel'}
                </Button>
                <Button type="submit" loading={walkInSaving}>
                  {isAr ? 'حفظ الحجز' : 'Save Reservation'}
                </Button>
              </div>
            </div>
          </form>
        )}
      </Dialog>

      {/* Reservation Detail Sheet */}
      <Sheet
        open={!!(selectedRes && data)}
        onOpenChange={(open) => {
          if (!open) setSelectedRes(null);
        }}
        title={
          selectedRes ? (
            <div>
              <span className="text-xs text-brass ltr-digits block">{selectedRes.code}</span>
              <h2 className="text-lg font-semibold text-foreground">
                {selectedRes.guestName} {selectedRes.guestLastName}
              </h2>
            </div>
          ) : null
        }
      >
        {selectedRes && data && (
          <div className="space-y-5">
            <div className="space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label={selectedRes.status} tone={toneForStatus(selectedRes.status)} />
                <CopyButton value={selectedRes.code} label={isAr ? 'نسخ الكود' : 'Copy Code'} copiedLabel={isAr ? 'تم النسخ' : 'Code copied'} />
                <CopyButton value={selectedRes.guestPhone} label={isAr ? 'نسخ الهاتف' : 'Copy Phone'} copiedLabel={isAr ? 'تم النسخ' : 'Phone copied'} />
              </div>
              <p className="ltr-digits pt-1">Dates: {selectedRes.checkIn} → {selectedRes.checkOut}</p>
              <p>Payment: {selectedRes.paymentMethod} ({selectedRes.paymentStatus})</p>
              <p className="ltr-digits">Phone: {selectedRes.guestPhone}</p>
              {selectedRes.notes && <p className="text-muted-foreground">Notes: {selectedRes.notes}</p>}
            </div>

            <Separator />

            <div className="space-y-2">
              <Label>{isAr ? 'تعيين غرفة فعلية (الدور الرابع)' : 'Assign Physical Room (4th floor)'}</Label>
              <Select
                ariaLabel="Assign physical room"
                size="sm"
                value={selectedRes.assignedRoomId ? String(selectedRes.assignedRoomId) : ''}
                onValueChange={(val) => {
                  const roomId = Number(val);
                  if (roomId) runReservationAction(selectedRes.code, 'ASSIGN_ROOM', roomId);
                }}
                options={[
                  { value: '', label: isAr ? 'غير معينة' : 'Unassigned' },
                  ...data.rooms.map((rm) => ({
                    value: String(rm.id),
                    label: `${isAr ? 'غرفة' : 'Room'} #${rm.number} (${rm.status})`,
                  })),
                ]}
              />
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" size="sm" onClick={() => runReservationAction(selectedRes.code, 'CONFIRM')}>
                {isAr ? 'تأكيد' : 'Confirm'}
              </Button>
              <Button size="sm" onClick={() => runReservationAction(selectedRes.code, 'CHECK_IN')}>
                {isAr ? 'تسجيل دخول' : 'Check In'}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => runReservationAction(selectedRes.code, 'CHECK_OUT')}>
                {isAr ? 'تسجيل خروج' : 'Check Out'}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => runReservationAction(selectedRes.code, 'MARK_PAID')}>
                {isAr ? 'تحديد كمدفوع' : 'Mark Paid'}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className="col-span-2"
                onClick={() => setCancelTarget(selectedRes)}
              >
                {isAr ? 'إلغاء الحجز (تطبيق السياسة)' : 'Cancel (Policy Fee Applied)'}
              </Button>
            </div>
          </div>
        )}
      </Sheet>

      <ConfirmDialog
        open={!!cancelTarget}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        destructive
        loading={cancelling}
        title={cancelTarget ? `Cancel reservation ${cancelTarget.code}?` : 'Cancel reservation?'}
        description={
          cancelTarget
            ? `Cancelling ${cancelTarget.guestName} ${cancelTarget.guestLastName}'s stay (${cancelTarget.checkIn} → ${cancelTarget.checkOut}) will release room inventory and record cancellation policy action.`
            : ''
        }
        confirmLabel={isAr ? 'نعم، إلغاء الحجز' : 'Yes, Cancel Reservation'}
        cancelLabel={isAr ? 'الإبقاء على الحجز' : 'Keep Reservation'}
        onConfirm={async () => {
          if (!cancelTarget) return;
          setCancelling(true);
          try {
            await runReservationAction(cancelTarget.code, 'CANCEL');
            setCancelTarget(null);
          } finally {
            setCancelling(false);
          }
        }}
      />

      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} entries={commandEntries} />
    </div>
  );
};
