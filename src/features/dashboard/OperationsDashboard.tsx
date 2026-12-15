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
  LayoutDashboard,
  LogOut,
  Monitor,
  Moon,
  Search,
  Settings,
  Sun,
  User as UserIcon,
  Wrench,
} from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from '../../lib/firebase.ts';
import { useApp, type ThemePreference } from '../../context/AppContext.tsx';
import { formatEgp } from '../../domain/booking.ts';
import {
  Alert,
  Button,
  CommandPalette,
  ConfirmDialog,
  CopyButton,
  DropdownMenu,
  EmptyState,
  Input,
  Label,
  Select,
  Separator,
  Sheet,
  Skeleton,
  StatCard,
  StatusBadge,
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

export const OperationsDashboard: React.FC = () => {
  const { locale, setLocale, theme, setTheme, t, navigate } = useApp();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [section, setSection] = useState<SectionId>('today');
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedRes, setSelectedRes] = useState<DashboardReservation | null>(null);
  const [cancelTarget, setCancelTarget] = useState<DashboardReservation | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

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
        const json = await res.json();
        setData(json);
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
      toast.success(`Request #${id} marked ${status}`);
      loadOverview();
    } else {
      toast.error('Could not update guest request');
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
      toast.success(`Logged ticket for Room #${ticketRoom}`);
      setTicketTitle('');
      loadOverview();
    } else {
      toast.error('Could not create maintenance ticket');
    }
  };

  const filteredReservations = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    if (!q) return data.reservations;
    return data.reservations.filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.guestName.toLowerCase().includes(q) ||
        r.guestLastName.toLowerCase().includes(q) ||
        r.guestPhone.toLowerCase().includes(q),
    );
  }, [data, search]);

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
      group: 'Screen',
      label: n.label,
      onSelect: () => setSection(n.id),
    }));
    if (data) {
      for (const r of data.reservations) {
        entries.push({
          id: `res-${r.code}`,
          group: 'Reservation',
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
          group: 'Room',
          label: `Room #${rm.number}`,
          hint: rm.status,
          onSelect: () => setSection('rooms'),
        });
      }
    }
    return entries;
  }, [data, t.dashboard.nav]);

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
        <header className="h-14 border-b border-border px-6 flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
            <ArrowLeft className="w-4 h-4" />
            <span>{t.brand.name}</span>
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
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row">
      {/* Operations Sidebar */}
      <aside className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-e border-border bg-card flex flex-col justify-between p-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="px-2">
              <ArrowLeft className="w-4 h-4" />
              <span>{t.brand.name}</span>
            </Button>
            <span className="text-[11px] text-brass font-medium">
              {data?.staffUser.role ?? 'STAFF'}
            </span>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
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

        <div className="hidden lg:flex items-center justify-between pt-4 border-t border-border gap-2">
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
      </aside>

      {/* Workspace Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 border-b border-border px-4 sm:px-6 flex items-center justify-between gap-4 bg-background/90">
          <h1 className="text-sm font-semibold text-foreground truncate">
            {navItems.find((i) => i.id === section)?.label}
          </h1>
          <div className="flex items-center gap-2 w-full max-w-md justify-end">
            <div className="flex-1 max-w-xs">
              <Input
                startIcon={<Search className="w-3.5 h-3.5" />}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  if (section === 'today') setSection('reservations');
                }}
                placeholder="Search code, surname, phone..."
                className="min-h-[38px] text-xs"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCmdOpen(true)}
              aria-label="Open command palette"
              className="hidden sm:inline-flex"
            >
              <Command className="w-3.5 h-3.5 text-brass" />
              <span className="ltr-digits">⌘K</span>
            </Button>
          </div>
        </header>

        <main className="p-4 sm:p-6 space-y-6 flex-1">
          {loading && !data ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-24" />
                ))}
              </div>
              <Skeleton className="h-44 w-full" />
            </div>
          ) : data ? (
            <>
              {section === 'today' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {[
                      ['Arrivals Today', data.kpis.arrivalsToday],
                      ['Departures', data.kpis.departuresToday],
                      ['In-House', data.kpis.inHouse],
                      ['Unassigned', data.kpis.unassigned],
                      ['Open Requests', data.kpis.openRequests],
                      ['Maintenance', data.kpis.openMaintenance],
                    ].map(([label, val]) => (
                      <StatCard key={String(label)} label={String(label)} value={val} />
                    ))}
                  </div>

                  {/* 14-day Occupancy Bar Strip */}
                  <div className="rounded-xl border border-border bg-card p-5 space-y-3">
                    <h2 className="text-sm font-semibold text-foreground">Next 14 Days Occupancy</h2>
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

              {section === 'reservations' &&
                (filteredReservations.length === 0 ? (
                  <EmptyState
                    icon={<ClipboardList className="w-6 h-6" />}
                    title="No matching reservations"
                    description="No guest bookings match your current search filter."
                    action={
                      search ? (
                        <Button variant="outline" size="sm" onClick={() => setSearch('')}>
                          Clear search
                        </Button>
                      ) : undefined
                    }
                  />
                ) : (
                  <div className="rounded-xl border border-border bg-card overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                        <tr>
                          <th className="p-3 text-start">Code</th>
                          <th className="p-3 text-start">Guest</th>
                          <th className="p-3 text-start">Dates</th>
                          <th className="p-3 text-start">Room Type</th>
                          <th className="p-3 text-start">Status</th>
                          <th className="p-3 text-start">Total</th>
                          <th className="p-3 text-end">Inspect</th>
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
                              <td className="p-3">{rt?.nameEn}</td>
                              <td className="p-3">
                                <StatusBadge label={r.status} tone={toneForStatus(r.status)} />
                              </td>
                              <td className="p-3 ltr-digits">
                                {r.totalMinor > 0 ? formatEgp(r.totalMinor) : r.paymentStatus}
                              </td>
                              <td className="p-3 text-end">
                                <Button variant="secondary" size="sm" onClick={() => setSelectedRes(r)}>
                                  Manage
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ))}

              {section === 'rates' && <RatesInventoryPanel data={data} onRefresh={loadOverview} />}
              {section === 'rooms' && <RoomsBoardPanel data={data} onRefresh={loadOverview} />}

              {section === 'requests' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 space-y-3">
                    <h2 className="text-sm font-semibold">Guest Requests Queue</h2>
                    {data.requests.length === 0 ? (
                      <EmptyState
                        icon={<ClipboardList className="w-5 h-5" />}
                        title="No guest requests in queue"
                        description="Breakfast orders and stay requests submitted in /app appear here."
                      />
                    ) : (
                      data.requests.map((req) => (
                        <div key={req.id} className="rounded-xl border border-border bg-card p-4 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs text-brass ltr-digits">
                              {req.reservationCode} · Room {req.roomNumber} · {req.type} (SLA {req.slaMinutes}m)
                            </p>
                            <p className="text-sm text-foreground mt-0.5">{req.details}</p>
                          </div>
                          <Select
                            ariaLabel={`Status for request ${req.id}`}
                            size="sm"
                            className="w-40"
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

                  <div className="lg:col-span-5 space-y-4">
                    <form onSubmit={createTicket} className="rounded-xl border border-border bg-card p-4 space-y-3">
                      <h2 className="text-sm font-semibold">Log Maintenance Ticket</h2>
                      <div className="grid grid-cols-2 gap-2">
                        <Select
                          ariaLabel="Room number"
                          size="sm"
                          value={ticketRoom}
                          onValueChange={setTicketRoom}
                          options={data.rooms.map((rm) => ({
                            value: rm.number,
                            label: `Room #${rm.number}`,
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
                        placeholder="Issue description..."
                        className="min-h-[38px] text-xs"
                      />
                      <Button type="submit" size="sm">
                        Create Ticket
                      </Button>
                    </form>

                    <div className="space-y-2">
                      {data.maintenance.length === 0 ? (
                        <EmptyState
                          icon={<Wrench className="w-5 h-5" />}
                          title="No open maintenance tickets"
                          description="All 8 rooms and building systems are currently clear."
                        />
                      ) : (
                        data.maintenance.map((m) => (
                          <div key={m.id} className="rounded-xl border border-border bg-card p-3 flex items-center justify-between gap-2 text-xs">
                            <div>
                              <span className="text-brass font-medium">#{m.roomNumber} · {m.category}</span>
                              <p className="text-foreground">{m.title}</p>
                            </div>
                            <StatusBadge label={m.status} tone={toneForStatus(m.status)} />
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {section === 'media' && <MediaChecklistPanel locale={locale} />}
              {section === 'reports' && <ReportsPanel data={data} />}
              {section === 'settings' && (
                <SettingsConflictsPanel data={data} locale={locale} onRefresh={loadOverview} />
              )}
            </>
          ) : null}
        </main>
      </div>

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
                <CopyButton value={selectedRes.code} label="Copy Code" copiedLabel="Code copied" />
                <CopyButton value={selectedRes.guestPhone} label="Copy Phone" copiedLabel="Phone copied" />
              </div>
              <p className="ltr-digits pt-1">Dates: {selectedRes.checkIn} → {selectedRes.checkOut}</p>
              <p>Payment: {selectedRes.paymentMethod} ({selectedRes.paymentStatus})</p>
              <p className="ltr-digits">Phone: {selectedRes.guestPhone}</p>
              {selectedRes.notes && <p className="text-muted-foreground">Notes: {selectedRes.notes}</p>}
            </div>

            <Separator />

            <div className="space-y-2">
              <Label>Assign Physical Room (4th floor)</Label>
              <Select
                ariaLabel="Assign physical room"
                size="sm"
                value={selectedRes.assignedRoomId ? String(selectedRes.assignedRoomId) : ''}
                onValueChange={(val) => {
                  const roomId = Number(val);
                  if (roomId) runReservationAction(selectedRes.code, 'ASSIGN_ROOM', roomId);
                }}
                options={[
                  { value: '', label: 'Unassigned' },
                  ...data.rooms.map((rm) => ({
                    value: String(rm.id),
                    label: `Room #${rm.number} (${rm.status})`,
                  })),
                ]}
              />
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" size="sm" onClick={() => runReservationAction(selectedRes.code, 'CONFIRM')}>
                Confirm
              </Button>
              <Button size="sm" onClick={() => runReservationAction(selectedRes.code, 'CHECK_IN')}>
                Check In
              </Button>
              <Button variant="secondary" size="sm" onClick={() => runReservationAction(selectedRes.code, 'CHECK_OUT')}>
                Check Out
              </Button>
              <Button variant="secondary" size="sm" onClick={() => runReservationAction(selectedRes.code, 'MARK_PAID')}>
                Mark Paid
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className="col-span-2"
                onClick={() => setCancelTarget(selectedRes)}
              >
                Cancel (Policy Fee Applied)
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
        confirmLabel="Yes, Cancel Reservation"
        cancelLabel="Keep Reservation"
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
