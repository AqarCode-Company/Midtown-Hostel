import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Lock, MessageCircle, Smartphone } from 'lucide-react';
import { CANONICAL_PROPERTY } from '../../content/canonical.ts';
import { useApp } from '../../context/AppContext.tsx';
import {
  Alert,
  Button,
  Checkbox,
  CopyButton,
  DateRangePicker,
  Input,
  Label,
  NumberStepper,
  RadioOption,
  Skeleton,
  Stepper,
  Textarea,
  useToast,
} from '../../components/ui/index.ts';
import { formatEgp } from '../../domain/booking.ts';

interface AvailabilityItem {
  roomType: {
    id: number;
    slug: string;
    nameEn: string;
    nameAr: string;
    sizeM2: number;
    sleeps: number;
    bedSetupEn: string;
    bedSetupAr: string;
    priceFromUsd: number | null;
    nightlyRatePiastres: number | null;
  };
  fitsGuests: boolean;
  nights: number;
  available: boolean;
  rateConfigured: boolean;
  totalMinor: number;
  depositMinor: number;
  taxPiastres: number;
}

interface ConfirmedReservation {
  code: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guestName: string;
  guestLastName: string;
  totalMinor: number;
  depositMinor: number;
  paymentMethod: string;
  paymentStatus: string;
}

function getQueryParam(key: string, fallback = ''): string {
  if (typeof window === 'undefined') return fallback;
  return new URLSearchParams(window.location.search).get(key) || fallback;
}

export const BookingFlow: React.FC = () => {
  const { locale, t, navigate } = useApp();
  const { toast } = useToast();

  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const threeDays = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);

  const [step, setStep] = useState<number>(() => (getQueryParam('room') ? 2 : 1));
  const [checkIn, setCheckIn] = useState(() => getQueryParam('from', tomorrow));
  const [checkOut, setCheckOut] = useState(() => getQueryParam('to', threeDays));
  const [adults, setAdults] = useState(() => Number(getQueryParam('adults', '2')) || 2);
  const [children, setChildren] = useState(() => Number(getQueryParam('children', '0')) || 0);
  const [selectedSlug, setSelectedSlug] = useState(() => getQueryParam('room', ''));

  const [availability, setAvailability] = useState<AvailabilityItem[]>([]);
  const [loadingAvail, setLoadingAvail] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Guest form state
  const [guestName, setGuestName] = useState('');
  const [guestLastName, setGuestLastName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestCountry, setGuestCountry] = useState('');
  const [notes, setNotes] = useState('');
  const [extras, setExtras] = useState<Array<'airport_transfer' | 'late_checkout' | 'breakfast_early'>>([]);
  const [paymentMethod, setPaymentMethod] = useState<'XPAY' | 'CASH_ON_ARRIVAL' | 'CARD_AT_PROPERTY'>('CASH_ON_ARRIVAL');

  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<ConfirmedReservation | null>(null);
  const [returnInfo, setReturnInfo] = useState<
    { code: string; status: string; paymentStatus: string; cancelled: boolean } | null
  >(null);

  const loadAvailability = async () => {
    setLoadingAvail(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/v1/availability?from=${encodeURIComponent(checkIn)}&to=${encodeURIComponent(checkOut)}&adults=${adults}&children=${children}`,
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message || t.common.errorGeneric);
        setAvailability([]);
      } else {
        setAvailability(data.results || []);
      }
    } catch {
      setErrorMsg(t.common.errorGeneric);
    } finally {
      setLoadingAvail(false);
    }
  };

  useEffect(() => {
    if (step === 2) {
      loadAvailability();
    }
  }, [step, checkIn, checkOut, adults, children]);

  /**
   * Coming back from the hosted card checkout. The guest lands on
   * /book?code=...&paid=1 (or &cancelled=1) with no page state, so without this
   * the only screen a paying guest sees is a blank booking form. The webhook can
   * land a moment after the redirect, so a held booking is re-checked briefly.
   */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const paid = params.get('paid');
    const cancelled = params.get('cancelled');
    const sessionId = params.get('session_id');
    // The session id proves this browser is the one that paid; without it the
    // status endpoint refuses, so there is nothing to show here.
    if (!code || !sessionId || (!paid && !cancelled)) return;
    let stopped = false;

    const load = async (attempt: number) => {
      try {
        const res = await fetch(
          `/api/v1/reservations/${encodeURIComponent(code)}/payment-status?session_id=${encodeURIComponent(sessionId)}`,
        );
        const data = await res.json().catch(() => null);
        if (stopped) return;
        if (res.ok && data) {
          setReturnInfo({ code, status: data.status, paymentStatus: data.paymentStatus, cancelled: Boolean(cancelled) });
          const waiting = data.status === 'HELD' && data.paymentStatus === 'UNPAID' && !cancelled;
          if (waiting && attempt < 6) setTimeout(() => load(attempt + 1), 2500);
          return;
        }
        if (attempt < 3) setTimeout(() => load(attempt + 1), 2000);
        else setReturnInfo({ code, status: 'UNKNOWN', paymentStatus: 'UNKNOWN', cancelled: Boolean(cancelled) });
      } catch {
        if (!stopped) setReturnInfo({ code, status: 'UNKNOWN', paymentStatus: 'UNKNOWN', cancelled: Boolean(cancelled) });
      }
    };
    load(0);
    return () => {
      stopped = true;
    };
  }, []);

  const selectedRoomItem = availability.find((a) => a.roomType.slug === selectedSlug);

  const toggleExtra = (key: 'airport_transfer' | 'late_checkout' | 'breakfast_early') => {
    setExtras((prev) => (prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]));
  };

  const handleConfirmReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlug) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const idemKey = `hold-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const holdRes = await fetch('/api/v1/reservations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idemKey,
        },
        body: JSON.stringify({
          roomTypeSlug: selectedSlug,
          checkIn,
          checkOut,
          adults,
          children,
          guestName,
          guestLastName,
          guestPhone,
          guestEmail,
          guestCountry,
          guestLocale: locale,
          extras,
          paymentMethod,
          notes,
        }),
      });
      const holdData = await holdRes.json();
      if (!holdRes.ok) {
        setErrorMsg(holdData?.error?.message || t.common.errorGeneric);
        setSubmitting(false);
        return;
      }

      const code = holdData.reservation.code;

      if (paymentMethod === 'XPAY') {
        // Card payment: the hold stays HELD until XPay's signed webhook confirms
        // it, so the guest is handed to XPay's hosted page instead of being
        // confirmed here.
        const checkoutRes = await fetch('/api/v1/payments/xpay/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reservationCode: code }),
        });
        const checkoutData = await checkoutRes.json().catch(() => null);
        if (!checkoutRes.ok || !checkoutData?.url) {
          setErrorMsg(checkoutData?.error?.message || t.common.errorGeneric);
          setSubmitting(false);
          return;
        }
        window.location.href = checkoutData.url as string;
        return;
      }

      const confirmRes = await fetch(`/api/v1/reservations/${encodeURIComponent(code)}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: `pay-${code}-${Date.now()}`,
          provider: paymentMethod,
        }),
      });
      const confirmData = await confirmRes.json();
      if (!confirmRes.ok) {
        setErrorMsg(confirmData?.error?.message || t.common.errorGeneric);
        setSubmitting(false);
        return;
      }

      setConfirmed(confirmData.reservation);
      toast.success(`${t.booking.confirmedTitle} (${confirmData.reservation.code})`);
      setStep(4);
    } catch {
      setErrorMsg(t.common.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  if (returnInfo) {
    const isPaid = returnInfo.paymentStatus === 'DEPOSIT_PAID' || returnInfo.paymentStatus === 'PAID';
    const isWaiting = !returnInfo.cancelled && !isPaid && returnInfo.status === 'HELD';
    const heading = returnInfo.cancelled
      ? locale === 'ar'
        ? 'لم يكتمل الدفع'
        : 'Payment not completed'
      : isPaid
        ? locale === 'ar'
          ? 'تم استلام الدفعة'
          : 'Payment received'
        : isWaiting
          ? locale === 'ar'
            ? 'بنأكد الدفعة مع البنك'
            : 'Confirming your payment'
          : locale === 'ar'
            ? 'حالة الحجز'
            : 'Booking status';

    const body = returnInfo.cancelled
      ? locale === 'ar'
        ? 'الحجز محفوظ مؤقتًا ولم يتم خصم أي مبلغ. تقدر تدفع تاني أو تختار الدفع عند الوصول.'
        : 'Your booking is still held and nothing was charged. You can try the card again, or choose to pay at the property.'
      : isPaid
        ? locale === 'ar'
          ? 'الحجز مؤكد والدفعة وصلت. هتلاقي التفاصيل في تطبيق الضيف بنفس الكود واسم العائلة.'
          : 'Your booking is confirmed and the payment has landed. You can open the Guest App with this code and your surname for the full details.'
        : isWaiting
          ? locale === 'ar'
            ? 'البنك لسه بيأكد العملية، وده بياخد لحظات. الصفحة بتتحدث لوحدها.'
            : 'The bank is still confirming the payment, which usually takes a moment. This page updates by itself.'
          : locale === 'ar'
            ? 'مقدرناش نقرأ حالة الحجز دلوقتي. الكود اللي تحت هو المرجع بتاعك.'
            : 'We could not read the booking status just now. The code below is your reference.';

    return (
      <div className="mx-auto max-w-xl px-4 sm:px-6 lg:px-8 py-16 space-y-6">
        <div className="rounded-xl border border-border bg-surface p-8 space-y-4 text-center">
          <div className="flex justify-center">
            {isPaid ? (
              <CheckCircle2 className="h-10 w-10 text-emerald-500" aria-hidden="true" />
            ) : (
              <Calendar className="h-10 w-10 text-brass" aria-hidden="true" />
            )}
          </div>
          <h1 className="font-display text-3xl text-foreground">{heading}</h1>
          <p className="text-sm text-muted-foreground">{body}</p>
          <div className="flex items-center justify-center gap-3">
            <span className="font-mono text-lg text-foreground ltr-digits">{returnInfo.code}</span>
            <CopyButton value={returnInfo.code} />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              onClick={() =>
                navigate(
                  `/app?code=${encodeURIComponent(returnInfo.code)}`,
                )
              }
            >
              {locale === 'ar' ? 'تطبيق الضيف' : 'Guest App'}
            </Button>
            <Button variant="secondary" onClick={() => navigate('/book')}>
              {locale === 'ar' ? 'حجز جديد' : 'New booking'}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <h1 className="font-display text-3xl sm:text-4xl text-foreground">{t.booking.title}</h1>
        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
          <span>{t.booking.holdNotice}</span>
        </p>
      </header>

      {/* Progress Stepper */}
      <Stepper
        steps={t.booking.steps}
        currentStep={step}
        onStepSelect={(n) => {
          if (n < step && step < 4) setStep(n);
        }}
      />

      {errorMsg && <Alert variant="destructive">{errorMsg}</Alert>}

      {/* Step 1: Dates & Guests */}
      {step === 1 && (
        <div className="rounded-xl border border-border bg-card p-6 space-y-6">
          <div className="space-y-4">
            <DateRangePicker
              checkIn={checkIn}
              checkOut={checkOut}
              locale={locale}
              checkInLabel={t.hero.checkIn}
              checkOutLabel={t.hero.checkOut}
              onChange={({ checkIn: ci, checkOut: co }) => {
                setCheckIn(ci);
                setCheckOut(co);
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="bk-ad">{t.hero.adults}</Label>
                <NumberStepper
                  id="bk-ad"
                  ariaLabel={t.hero.adults}
                  value={adults}
                  onValueChange={setAdults}
                  min={1}
                  max={4}
                />
              </div>
              <div>
                <Label htmlFor="bk-ch">{t.hero.children}</Label>
                <NumberStepper
                  id="bk-ch"
                  ariaLabel={t.hero.children}
                  value={children}
                  onValueChange={setChildren}
                  min={0}
                  max={3}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border/70">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span>{locale === 'ar' ? 'لديك حجز مسبق؟' : 'Already booked?'}</span>
              <Button variant="link" size="sm" onClick={() => navigate('/app')} className="px-0 min-h-[28px] text-xs">
                {t.nav.guestApp}
              </Button>
              <span aria-hidden="true">·</span>
              <Button variant="link" size="sm" onClick={() => navigate('/help')} className="px-0 min-h-[28px] text-xs">
                {locale === 'ar' ? 'مركز المساعدة' : 'Help Center'}
              </Button>
            </div>
            <Button onClick={() => setStep(2)} className="w-full sm:w-auto">
              {t.booking.continueBtn}
            </Button>
          </div>
        </div>
      )}

      {/* Step 2: Room & Rate Selection */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground ltr-digits">
              {checkIn} → {checkOut} · {adults + children} {t.rooms.guestsLabel}
            </p>
            <Button variant="link" onClick={() => setStep(1)}>
              {t.booking.backBtn}
            </Button>
          </div>

          {loadingAvail ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : (
            <div className="space-y-3">
              {availability.map((item) => {
                const rt = item.roomType;
                const disabled = !item.available || !item.fitsGuests;
                const isSelected = selectedSlug === rt.slug;
                return (
                  <div
                    key={rt.slug}
                    className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                      isSelected ? 'border-brass bg-card' : 'border-border bg-card/70'
                    } ${disabled ? 'opacity-55' : ''}`}
                  >
                    <div className="space-y-1">
                      <h2 className="text-base font-semibold text-foreground">
                        {locale === 'ar' ? rt.nameAr : rt.nameEn}
                      </h2>
                      <p className="text-xs text-muted-foreground ltr-digits">
                        {rt.sizeM2} m² · {t.rooms.sleeps} {rt.sleeps} ·{' '}
                        {locale === 'ar' ? rt.bedSetupAr : rt.bedSetupEn}
                      </p>
                      {!item.fitsGuests && (
                        <p className="text-xs text-destructive">
                          {locale === 'ar' ? 'عدد الأفراد أكبر من سعة الأوضة' : 'Exceeds room occupancy'}
                        </p>
                      )}
                      {!item.available && item.fitsGuests && (
                        <p className="text-xs text-destructive">
                          {locale === 'ar' ? 'محجوزة في التواريخ المختارة' : 'Sold out for selected dates'}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-4">
                      <div className="text-start sm:text-end">
                        {item.rateConfigured ? (
                          <div className="text-sm font-semibold text-foreground ltr-digits">
                            {formatEgp(item.totalMinor)}
                          </div>
                        ) : rt.priceFromUsd ? (
                          <div className="text-sm font-semibold text-foreground ltr-digits">
                            {t.rooms.fromUsd}
                          </div>
                        ) : (
                          <div className="text-xs text-muted-foreground max-w-[190px]">
                            {t.booking.noRateConfigured}
                          </div>
                        )}
                      </div>

                      <Button
                        disabled={disabled}
                        onClick={() => {
                          setSelectedSlug(rt.slug);
                          setStep(3);
                        }}
                      >
                        {t.booking.selectRoom}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Step 3: Guest Details, Extras & Payment */}
      {step === 3 && (
        <form onSubmit={handleConfirmReservation} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-xl border border-border bg-card p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">{t.booking.guestDetails}</h2>
              <Button variant="link" onClick={() => setStep(2)}>
                {t.booking.backBtn}
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="g-fn">{t.booking.firstName} *</Label>
                <Input
                  id="g-fn"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="g-ln">{t.booking.lastName} *</Label>
                <Input
                  id="g-ln"
                  required
                  value={guestLastName}
                  onChange={(e) => setGuestLastName(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="g-ph">{t.booking.phone} *</Label>
                <Input
                  id="g-ph"
                  required
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="+20..."
                  className="ltr-digits"
                />
              </div>
              <div>
                <Label htmlFor="g-em">{t.booking.emailOptional}</Label>
                <Input
                  id="g-em"
                  type="email"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="g-ct">{t.booking.country}</Label>
                <Input
                  id="g-ct"
                  value={guestCountry}
                  onChange={(e) => setGuestCountry(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="g-nt">{t.booking.notes}</Label>
              <Textarea
                id="g-nt"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="space-y-1 pt-2 border-t border-border">
              <p className="text-sm font-medium text-foreground mb-1">{t.booking.extrasHeading}</p>
              {(
                [
                  ['airport_transfer', t.booking.extraTransfer],
                  ['late_checkout', t.booking.extraLateCheckout],
                  ['breakfast_early', t.booking.extraBreakfastEarly],
                ] as const
              ).map(([key, label]) => (
                <Checkbox
                  key={key}
                  checked={extras.includes(key)}
                  onCheckedChange={() => toggleExtra(key)}
                  label={label}
                />
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-border" role="radiogroup" aria-label={t.booking.paymentMethod}>
              <p className="text-sm font-medium text-foreground">{t.booking.paymentMethod}</p>
              {(
                [
                  ['CASH_ON_ARRIVAL', t.booking.cashLabel],
                  ['CARD_AT_PROPERTY', t.booking.cardPropertyLabel],
                  ['XPAY', t.booking.xpayLabel],
                ] as const
              ).map(([val, label]) => (
                <RadioOption
                  key={val}
                  name="paymentMethod"
                  checked={paymentMethod === val}
                  onSelect={() => setPaymentMethod(val)}
                  label={label}
                />
              ))}
            </div>
          </div>

          {/* Sticky Breakdown */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-border bg-card p-6 space-y-4 sticky top-24">
              <h3 className="text-base font-semibold text-foreground">{t.booking.breakdownTitle}</h3>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">
                    {locale === 'ar' ? 'التواريخ' : 'Dates'}
                  </span>
                  <span className="font-medium ltr-digits text-end">
                    {checkIn} → {checkOut}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">
                    {locale === 'ar' ? 'الضيوف' : 'Guests'}
                  </span>
                  <span className="ltr-digits">
                    {adults + children} {t.rooms.guestsLabel}
                  </span>
                </div>
                <div className="flex justify-between gap-2 pt-2 border-t border-border/70">
                  <span className="text-muted-foreground">
                    {selectedRoomItem
                      ? locale === 'ar'
                        ? selectedRoomItem.roomType.nameAr
                        : selectedRoomItem.roomType.nameEn
                      : selectedSlug}
                  </span>
                  <span className="ltr-digits shrink-0">
                    {selectedRoomItem?.nights ?? 0} {t.booking.nightsLabel}
                  </span>
                </div>
                {extras.length > 0 && (
                  <div className="space-y-1 pt-1 text-xs">
                    <span className="text-muted-foreground block">{t.booking.extrasHeading}</span>
                    {extras.map((ex) => {
                      const label =
                        ex === 'airport_transfer'
                          ? t.booking.extraTransfer
                          : ex === 'late_checkout'
                          ? t.booking.extraLateCheckout
                          : t.booking.extraBreakfastEarly;
                      return (
                        <div key={ex} className="text-foreground/90">
                          · {label}
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">{t.booking.taxesLabel}</span>
                  <span className="text-xs text-muted-foreground text-end max-w-[180px]">
                    {selectedRoomItem?.taxPiastres
                      ? formatEgp(selectedRoomItem.taxPiastres)
                      : t.booking.taxesUnconfigured}
                  </span>
                </div>
                <div className="pt-3 border-t border-border flex justify-between font-semibold">
                  <span>{t.booking.totalLabel}</span>
                  <span className="ltr-digits">
                    {selectedRoomItem?.rateConfigured
                      ? formatEgp(selectedRoomItem.totalMinor)
                      : t.rooms.checkAvailability}
                  </span>
                </div>
                {paymentMethod === 'XPAY' && selectedRoomItem?.rateConfigured && (
                  <div className="flex justify-between text-xs text-brass">
                    <span>{t.booking.depositLabel}</span>
                    <span className="ltr-digits">{formatEgp(selectedRoomItem.depositMinor)}</span>
                  </div>
                )}
              </div>

              <Button type="submit" size="lg" loading={submitting} className="w-full">
                {submitting ? t.common.loading : t.booking.confirmBtn}
              </Button>
            </div>
          </div>
        </form>
      )}

      {/* Step 4: Confirmed */}
      {step === 4 && confirmed && (
        <div className="rounded-2xl border border-border bg-card p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-primary">
              <CheckCircle2 className="w-7 h-7 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="font-display text-3xl text-foreground">{t.booking.confirmedTitle}</h2>
                <p className="text-sm text-muted-foreground ltr-digits">
                  {t.booking.bookingCodeLabel}: <strong className="text-foreground">{confirmed.code}</strong> · {confirmed.checkIn} → {confirmed.checkOut}
                </p>
              </div>
            </div>
            <CopyButton
              value={confirmed.code}
              label={locale === 'ar' ? 'نسخ كود الحجز' : 'Copy code'}
              copiedLabel={locale === 'ar' ? 'تم النسخ' : 'Copied'}
            />
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            {t.booking.whatHappensNext.map((item) => (
              <p key={item} className="text-sm text-muted-foreground">· {item}</p>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button
              onClick={() =>
                navigate(`/app?code=${encodeURIComponent(confirmed.code)}&name=${encodeURIComponent(confirmed.guestLastName)}`)
              }
            >
              <Smartphone className="w-4 h-4" aria-hidden="true" />
              <span>{t.booking.openGuestApp}</span>
            </Button>

            <a
              href={`/api/v1/reservations/${encodeURIComponent(confirmed.code)}/ics?lastName=${encodeURIComponent(confirmed.guestLastName)}`}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-border hover:bg-secondary text-sm font-medium"
            >
              <Calendar className="w-4 h-4 text-brass" aria-hidden="true" />
              <span>{t.booking.downloadIcs}</span>
            </a>

            <a
              href={`https://wa.me/${CANONICAL_PROPERTY.whatsappDigits}?text=${encodeURIComponent(
                `Hello New Midtown, confirming booking ${confirmed.code} (${confirmed.guestName} ${confirmed.guestLastName}, ${confirmed.checkIn} to ${confirmed.checkOut}).`,
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-border hover:bg-secondary text-sm font-medium"
            >
              <MessageCircle className="w-4 h-4 text-brass" aria-hidden="true" />
              <span>{t.common.whatsappBtn}</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
