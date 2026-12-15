import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Coffee,
  ExternalLink,
  Globe,
  HelpCircle,
  Home,
  Info,
  MapPin,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { CANONICAL_PROPERTY, CANONICAL_TOURS, MEDIA_SLOTS } from '../../content/canonical.ts';
import { useApp } from '../../context/AppContext.tsx';
import { ImageSlot } from '../../components/ImageSlot.tsx';
import { NewMidtownMap } from '../../components/NewMidtownMap.tsx';
import { ConnectivityPill, PWAInstallButton } from '../../components/PwaControls.tsx';
import {
  Alert,
  Button,
  CopyButton,
  DropdownMenu,
  EmptyState,
  Input,
  Label,
  Select,
  StatusBadge,
  TimePicker,
  toneForStatus,
  useToast,
} from '../../components/ui/index.ts';
import { formatEgp } from '../../domain/booking.ts';

interface StaySession {
  stay: {
    code: string;
    status: string;
    checkIn: string;
    checkOut: string;
    nights: number;
    guestName: string;
    guestLastName: string;
    totalMinor: number;
    paymentStatus: string;
  };
  roomType: {
    nameEn: string;
    nameAr: string;
    bedSetupEn: string;
    bedSetupAr: string;
    sizeM2: number;
  } | null;
  assignedRoomNumber: string | null;
  requests: Array<{
    id: number;
    type: string;
    status: string;
    details: string;
    slaMinutes: number;
    createdAt: string;
  }>;
}

const CACHE_KEY = 'nm-guest-stay-cache';

export const GuestApp: React.FC = () => {
  const { locale, setLocale, t, navigate } = useApp();
  const { toast } = useToast();

  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const [code, setCode] = useState(params?.get('code') || '');
  const [lastName, setLastName] = useState(params?.get('name') || '');
  const [session, setSession] = useState<StaySession | null>(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'stay' | 'arrival' | 'requests' | 'info'>('stay');

  // Breakfast pre-order state
  const [bfTime, setBfTime] = useState('08:30');
  const [bfStyle, setBfStyle] = useState(t.breakfast.options[0]!);
  const [bfNote, setBfNote] = useState('');
  const [quickType, setQuickType] = useState<'TOWELS' | 'LATE_CHECKOUT' | 'TRANSFER' | 'MAINTENANCE' | 'GENERAL'>('TOWELS');
  const [quickText, setQuickText] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);

  const languageItems = [
    { id: 'en', label: 'English', hint: 'LTR', active: locale === 'en', onSelect: () => setLocale('en') },
    { id: 'ar', label: 'العربية', hint: 'RTL', active: locale === 'ar', onSelect: () => setLocale('ar') },
  ];

  const unlockStay = async (targetCode: string, targetName: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/guest-app/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: targetCode.trim(), lastName: targetName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message || t.common.errorGeneric);
      } else {
        setSession(data);
        localStorage.setItem(CACHE_KEY, JSON.stringify(data));
        toast.success(locale === 'ar' ? `أهلاً بك، ${data.stay.guestName}` : `Welcome, ${data.stay.guestName}`);
      }
    } catch {
      setError(t.common.errorGeneric);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const c = params?.get('code');
    const n = params?.get('name');
    if (c && n) {
      unlockStay(c, n);
    }
  }, []);

  const submitRequest = async (
    type: 'BREAKFAST' | 'TOWELS' | 'LATE_CHECKOUT' | 'TRANSFER' | 'MAINTENANCE' | 'GENERAL',
    details: string,
  ) => {
    if (!session) return;
    setSubmittingReq(true);
    try {
      const res = await fetch('/api/v1/guest-app/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: session.stay.code,
          lastName: session.stay.guestLastName,
          type,
          details,
        }),
      });
      const data = await res.json();
      if (res.ok && data.request) {
        const updated = {
          ...session,
          requests: [data.request, ...session.requests],
        };
        setSession(updated);
        localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
        setBfNote('');
        setQuickText('');
        toast.success(
          locale === 'ar'
            ? 'تم إرسال الطلب إلى الاستقبال (متابعة خلال ١٥ دقيقة)'
            : 'Request sent to reception (15 min SLA)',
        );
      } else {
        toast.error(data?.error?.message || t.common.errorGeneric);
      }
    } finally {
      setSubmittingReq(false);
    }
  };

  const entranceSlot = MEDIA_SLOTS.find((m) => m.id === 'entrance-stairs-lift')!;

  if (!session) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <header className="h-14 border-b border-border px-4 flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{t.brand.name}</span>
          </Button>
          <div className="flex items-center gap-2">
            <ConnectivityPill />
            <PWAInstallButton compact />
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
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-brass">{t.guestApp.title}</p>
              <h1 className="font-display text-3xl text-foreground">{t.guestApp.lookupTitle}</h1>
              <p className="text-sm text-muted-foreground">{t.guestApp.lookupSub}</p>
            </div>

            {error && <Alert variant="destructive">{error}</Alert>}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                unlockStay(code, lastName);
              }}
              className="space-y-4"
            >
              <div>
                <Label htmlFor="ga-code">{t.booking.bookingCodeLabel}</Label>
                <Input
                  id="ga-code"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder={t.guestApp.codePlaceholder}
                  className="uppercase ltr-digits"
                />
              </div>
              <div>
                <Label htmlFor="ga-name">{t.booking.lastName}</Label>
                <Input
                  id="ga-name"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder={t.guestApp.surnamePlaceholder}
                />
              </div>
              <Button type="submit" size="lg" loading={loading} className="w-full">
                {loading ? t.common.loading : t.guestApp.unlockBtn}
              </Button>
            </form>

            <div className="pt-3 border-t border-border flex flex-col gap-2">
              <Button
                variant="link"
                className="justify-start text-xs"
                onClick={() => {
                  setCode('NM2026');
                  setLastName('Hassan');
                  unlockStay('NM2026', 'Hassan');
                }}
              >
                {t.guestApp.demoHint}
              </Button>
              <PWAInstallButton />
            </div>
          </div>
        </main>
      </div>
    );
  }

  const stay = session.stay;
  const daysUntilCheckIn = Math.ceil(
    (Date.parse(`${stay.checkIn}T15:00:00Z`) - Date.now()) / 86_400_000,
  );

  return (
    <div className="min-h-screen bg-background text-foreground pb-24 md:pb-10">
      {/* Compact Sticky App Header */}
      <header className="sticky top-0 z-30 h-14 border-b border-border bg-background/90 backdrop-blur-md px-3 sm:px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/')}
            aria-label="Back to website"
            className="min-h-[38px] min-w-[38px] shrink-0"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          </Button>
          <div className="truncate">
            <span className="text-sm font-semibold text-foreground">{t.brand.name}</span>
            <span className="hidden xs:inline text-xs text-muted-foreground ms-2 ltr-digits">{stay.code}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span className="hidden sm:inline-flex">
            <ConnectivityPill />
          </span>
          <PWAInstallButton compact />
          <DropdownMenu
            ariaLabel="Language"
            items={languageItems}
            trigger={
              <Button variant="secondary" size="sm" type="button" className="px-2.5">
                <Globe className="w-3.5 h-3.5" />
                <span>{locale === 'en' ? 'EN' : 'العربية'}</span>
              </Button>
            }
          />
          <Button
            variant="outline"
            size="sm"
            className="px-2.5"
            onClick={() => {
              localStorage.removeItem(CACHE_KEY);
              setSession(null);
            }}
          >
            {locale === 'ar' ? 'تبديل' : 'Switch'}
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Desktop Sidebar Nav */}
        <aside className="hidden md:block lg:col-span-3 space-y-2 md:sticky md:top-20 md:self-start">
          {(
            [
              ['stay', t.guestApp.tabs.stay, Home],
              ['arrival', t.guestApp.tabs.arrival, Compass],
              ['requests', t.guestApp.tabs.requests, Coffee],
              ['info', t.guestApp.tabs.info, Info],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`w-full min-h-[44px] px-4 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors ${
                tab === id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card border border-border text-foreground hover:bg-secondary'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </aside>

        {/* Main Content */}
        <main className="lg:col-span-9 space-y-6">
          {tab === 'stay' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-semibold text-brass ltr-digits">{stay.code}</span>
                      <CopyButton
                        value={stay.code}
                        label={locale === 'ar' ? 'نسخ' : 'Copy'}
                        copiedLabel={locale === 'ar' ? 'تم النسخ' : 'Copied'}
                      />
                      <StatusBadge label={stay.status} tone={toneForStatus(stay.status)} />
                    </div>
                    <h1 className="font-display text-3xl text-foreground mt-1.5">
                      {stay.guestName} {stay.guestLastName}
                    </h1>
                  </div>
                  <div className="text-end ltr-digits">
                    <span className="text-xs text-muted-foreground block">{t.guestApp.countdownPrefix}</span>
                    <span className="text-lg font-semibold text-foreground">
                      {daysUntilCheckIn > 0
                        ? locale === 'ar'
                          ? `بعد ${daysUntilCheckIn} يوم`
                          : `In ${daysUntilCheckIn} day(s)`
                        : stay.checkIn}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-border text-sm">
                  <div>
                    <span className="text-xs text-muted-foreground block">{t.hero.checkIn}</span>
                    <span className="font-medium ltr-digits">{stay.checkIn} (15:00)</span>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block">{t.hero.checkOut}</span>
                    <span className="font-medium ltr-digits">{stay.checkOut} (11:00)</span>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block">
                      {locale === 'ar' ? 'الأوضة' : 'Room'}
                    </span>
                    <span className="font-medium">
                      {session.roomType
                        ? locale === 'ar'
                          ? session.roomType.nameAr
                          : session.roomType.nameEn
                        : 'Assigned at reception'}
                      {session.assignedRoomNumber ? ` (#${session.assignedRoomNumber})` : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block">
                      {locale === 'ar' ? 'الحساب' : 'Balance'}
                    </span>
                    <span className="font-medium ltr-digits">
                      {stay.totalMinor > 0 ? formatEgp(stay.totalMinor) : stay.paymentStatus}
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap gap-3">
                  <Button onClick={() => setTab('arrival')}>
                    {locale === 'ar' ? 'تعليمات الوصول خطوة بخطوة' : 'Get arrival directions'}
                  </Button>
                  <Button variant="outline" onClick={() => setTab('requests')}>
                    {t.guestApp.orderBreakfastTitle}
                  </Button>
                </div>
              </div>

              {/* Post-checkout review card */}
              <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
                <div className="flex items-center gap-2 text-brass text-sm font-semibold">
                  <Sparkles className="w-4 h-4" />
                  <h2>{t.guestApp.reviewTitle}</h2>
                </div>
                <p className="text-sm text-muted-foreground">{t.guestApp.reviewBody}</p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <a
                    href="https://www.google.com/maps/place/?q=place_id:ChIJvU-01r5AWBQR0LWrl26h0oo"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg border border-border hover:bg-secondary text-xs font-medium"
                  >
                    <span>Google Maps</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href="https://www.tripadvisor.com/Hotel_Review-g294201-d13497661-Reviews-New_Midtown-Cairo_Cairo_Governorate.html"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg border border-border hover:bg-secondary text-xs font-medium"
                  >
                    <span>TripAdvisor</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {tab === 'arrival' && (
            <div className="rounded-2xl border border-border bg-card p-6 space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-medium text-brass">{t.arrival.kicker}</p>
                <h1 className="font-display text-3xl text-foreground">{t.arrival.h1}</h1>
                <p className="text-sm text-muted-foreground leading-relaxed">{t.arrival.body}</p>
              </div>
              <div className="max-w-xs">
                <ImageSlot slot={entranceSlot} />
              </div>
              <div className="space-y-3">
                {t.arrival.steps.map((s) => (
                  <div key={s.title} className="rounded-xl border border-border p-4 space-y-1">
                    <h2 className="text-sm font-semibold text-foreground">{s.title}</h2>
                    <p className="text-xs text-muted-foreground leading-relaxed">{s.detail}</p>
                  </div>
                ))}
              </div>
              <a
                href={`https://wa.me/${CANONICAL_PROPERTY.whatsappDigits}?text=${encodeURIComponent(
                  `${t.arrival.ctaMessage} (Code: ${stay.code})`,
                )}`}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-xl bg-primary text-primary-foreground text-sm font-medium"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t.arrival.ctaDoor}</span>
              </a>
            </div>
          )}

          {tab === 'requests' && (
            <div className="space-y-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitRequest('BREAKFAST', `${bfStyle} at ${bfTime}${bfNote ? ` — ${bfNote}` : ''}`);
                }}
                className="rounded-2xl border border-border bg-card p-6 space-y-4"
              >
                <h2 className="text-lg font-semibold text-foreground">{t.guestApp.orderBreakfastTitle}</h2>
                <p className="text-xs text-muted-foreground">{t.breakfast.body}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="bf-time">{t.guestApp.breakfastTimeLabel}</Label>
                    <TimePicker
                      id="bf-time"
                      value={bfTime}
                      onValueChange={setBfTime}
                      ariaLabel={t.guestApp.breakfastTimeLabel}
                      highlightLabel={
                        locale === 'ar' ? 'الإفطار اليومي ٠٨:٠٠ – ١٠:٠٠' : 'Daily breakfast 08:00 – 10:00'
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="bf-style">{t.guestApp.breakfastTypeLabel}</Label>
                    <Select
                      id="bf-style"
                      ariaLabel={t.guestApp.breakfastTypeLabel}
                      value={bfStyle}
                      onValueChange={setBfStyle}
                      options={t.breakfast.options.map((o) => ({ value: o, label: o }))}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="bf-note">{t.guestApp.dietaryLabel}</Label>
                  <Input
                    id="bf-note"
                    value={bfNote}
                    onChange={(e) => setBfNote(e.target.value)}
                  />
                </div>
                <Button type="submit" loading={submittingReq}>
                  {t.guestApp.submitRequestBtn}
                </Button>
              </form>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!quickText.trim()) return;
                  submitRequest(quickType, quickText);
                }}
                className="rounded-2xl border border-border bg-card p-6 space-y-4"
              >
                <h2 className="text-lg font-semibold text-foreground">{t.guestApp.quickRequestsTitle}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Select
                    ariaLabel={t.guestApp.quickRequestsTitle}
                    value={quickType}
                    onValueChange={(v) => setQuickType(v as typeof quickType)}
                    options={[
                      { value: 'TOWELS', label: locale === 'ar' ? 'مناشف / بطاطين إضافية' : 'Extra towels / blankets' },
                      { value: 'LATE_CHECKOUT', label: locale === 'ar' ? 'خروج متأخر' : 'Late check-out' },
                      { value: 'TRANSFER', label: locale === 'ar' ? 'نقل للمطار (بمقابل)' : 'Airport transfer (paid)' },
                      { value: 'MAINTENANCE', label: locale === 'ar' ? 'صيانة / واي فاي' : 'Maintenance / WiFi' },
                      { value: 'GENERAL', label: locale === 'ar' ? 'طلب آخر' : 'Other request' },
                    ]}
                  />
                  <div className="sm:col-span-2">
                    <Input
                      required
                      value={quickText}
                      onChange={(e) => setQuickText(e.target.value)}
                      placeholder={locale === 'ar' ? 'اكتب التفاصيل هنا...' : 'Add details...'}
                    />
                  </div>
                </div>
                <Button type="submit" variant="secondary" loading={submittingReq}>
                  {t.guestApp.submitRequestBtn}
                </Button>
              </form>

              <div className="space-y-3">
                {session.requests.length === 0 ? (
                  <EmptyState
                    icon={<Coffee className="w-6 h-6" />}
                    title={locale === 'ar' ? 'لا توجد طلبات حتى الآن' : 'No requests yet'}
                    description={
                      locale === 'ar'
                        ? 'يمكنك طلب الإفطار مسبقاً أو إرسال طلب للاستقبال في أي وقت.'
                        : 'Pre-order breakfast or send a quick request to reception anytime.'
                    }
                  />
                ) : (
                  session.requests.map((req) => (
                    <div key={req.id} className="rounded-xl border border-border bg-card p-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-xs text-brass ltr-digits">
                          {req.type} · {t.guestApp.slaLabel}: {req.slaMinutes}m
                        </p>
                        <p className="text-sm text-foreground mt-0.5">{req.details}</p>
                      </div>
                      <StatusBadge label={req.status} tone={toneForStatus(req.status)} />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'info' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
                <h2 className="text-lg font-semibold text-foreground">{t.guestApp.hotelInfoTitle}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="border-t border-border pt-3">
                    <span className="text-xs text-muted-foreground block">WiFi</span>
                    <span className="font-medium">
                      {locale === 'ar' ? 'واي فاي مجاني في كل المكان (اسأل الاستقبال عن كلمة السر)' : 'Free WiFi throughout property (ask reception for current key)'}
                    </span>
                  </div>
                  <div className="border-t border-border pt-3">
                    <span className="text-xs text-muted-foreground block">
                      {locale === 'ar' ? 'أقرب محطة مترو' : 'Nearest Metro'}
                    </span>
                    <span className="font-medium inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-brass" />
                      <span>{locale === 'ar' ? 'مترو محمد نجيب (٣٠٠ م)' : 'Mohamed Naguib Metro (300 m)'}</span>
                    </span>
                  </div>
                  <div className="border-t border-border pt-3 sm:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs text-muted-foreground block">
                        {locale === 'ar' ? 'العنوان والإحداثيات' : 'Address & GPS'}
                      </span>
                      <span className="font-medium block">
                        {locale === 'ar' ? CANONICAL_PROPERTY.addressAr : CANONICAL_PROPERTY.addressEn}
                      </span>
                      <span className="text-xs text-muted-foreground ltr-digits">
                        {CANONICAL_PROPERTY.coordinates.lat}, {CANONICAL_PROPERTY.coordinates.lng}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CopyButton
                        value={`${CANONICAL_PROPERTY.coordinates.lat}, ${CANONICAL_PROPERTY.coordinates.lng}`}
                        label={locale === 'ar' ? 'نسخ GPS' : 'Copy GPS'}
                        copiedLabel={locale === 'ar' ? 'تم النسخ' : 'Copied'}
                      />
                      <a
                        href={`https://wa.me/${CANONICAL_PROPERTY.whatsappDigits}?text=${encodeURIComponent(
                          `Hello New Midtown reception (Booking ${stay.code}).`,
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{t.common.whatsappBtn}</span>
                      </a>
                      <Button variant="outline" size="sm" onClick={() => navigate('/help')}>
                        <HelpCircle className="w-3.5 h-3.5 text-brass" />
                        <span>{locale === 'ar' ? 'مركز المساعدة' : 'Help Center'}</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              <NewMidtownMap compact />

              <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
                <h3 className="text-base font-semibold text-foreground">{t.tours.heading}</h3>
                {CANONICAL_TOURS.map((tour) => (
                  <div key={tour.id} className="border-t border-border pt-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {locale === 'ar' ? tour.titleAr : tour.titleEn}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {locale === 'ar' ? tour.summaryAr : tour.summaryEn}
                      </p>
                    </div>
                    <span className="text-xs text-brass whitespace-nowrap">{t.tours.priceOnRequest}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Guest app navigation"
        className="md:hidden fixed bottom-0 start-0 end-0 z-40 h-16 bg-card/95 backdrop-blur-md border-t border-border grid grid-cols-4 items-center"
      >
        {(
          [
            ['stay', t.guestApp.tabs.stay, Home],
            ['arrival', t.guestApp.tabs.arrival, Compass],
            ['requests', t.guestApp.tabs.requests, Coffee],
            ['info', t.guestApp.tabs.info, Info],
          ] as const
        ).map(([id, label, Icon]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`h-full flex flex-col items-center justify-center gap-1 ${
                active ? 'text-brass font-semibold' : 'text-muted-foreground'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-none">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
