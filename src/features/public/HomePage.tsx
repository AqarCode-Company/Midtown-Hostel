import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import {
  BOOKING_CATEGORIES,
  CANONICAL_DISTANCES,
  CANONICAL_PROPERTY,
  CANONICAL_ROOM_TYPES,
  CANONICAL_TOURS,
  MEDIA_SLOTS,
  PLATFORM_REVIEWS,
} from '../../content/canonical.ts';
import { useApp } from '../../context/AppContext.tsx';
import { ImageSlot } from '../../components/ImageSlot.tsx';
import { Reveal, StaggerGroup, StaggerItem } from '../../components/MotionPrimitives.tsx';
import { NewMidtownMap } from '../../components/NewMidtownMap.tsx';
import { Accordion, Button, DateRangePicker, Label, NumberStepper } from '../../components/ui/index.ts';
import { formatEgp } from '../../domain/booking.ts';

interface LiveRoomSummary {
  slug: string;
  priceFromUsd: number | null;
  nightlyRatePiastres: number | null;
}

function defaultDates() {
  const now = new Date();
  const ci = new Date(now.getTime() + 86_400_000).toISOString().slice(0, 10);
  const co = new Date(now.getTime() + 3 * 86_400_000).toISOString().slice(0, 10);
  return { ci, co };
}

export const HomePage: React.FC = () => {
  const { locale, t, navigate } = useApp();
  const ArrowDir = locale === 'ar' ? ArrowLeft : ArrowRight;

  const initial = defaultDates();
  const [checkIn, setCheckIn] = useState(initial.ci);
  const [checkOut, setCheckOut] = useState(initial.co);
  const [adults, setAdults] = useState(2);
  const [children] = useState(0);
  const [liveRooms, setLiveRooms] = useState<LiveRoomSummary[]>([]);
  const [showThinChannels, setShowThinChannels] = useState(false);

  useEffect(() => {
    fetch('/api/v1/rooms')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.rooms) setLiveRooms(d.rooms);
      })
      .catch(() => {});

    fetch('/api/v1/settings/public')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.showThinChannels === 'boolean') {
          setShowThinChannels(d.showThinChannels);
        }
      })
      .catch(() => {});
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/book?from=${checkIn}&to=${checkOut}&adults=${adults}&children=${children}`);
  };

  const heroSlot = MEDIA_SLOTS.find((m) => m.id === 'hero-facade')!;
  const roomSlot = MEDIA_SLOTS.find((m) => m.id === 'room-balcony-preview')!;
  const entranceSlot = MEDIA_SLOTS.find((m) => m.id === 'entrance-stairs-lift')!;
  const breakfastSlot = MEDIA_SLOTS.find((m) => m.id === 'breakfast-tray')!;

  const visibleReviews = PLATFORM_REVIEWS.filter((r) => showThinChannels || !r.thinChannel);

  const nightsCount = Math.max(
    1,
    Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000) || 1,
  );

  return (
    <div className="space-y-20 pb-12">
      {/* Hero Section */}
      <section className="relative border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-between gap-6"
            >
              <div className="space-y-5">
                <p className="text-xs font-medium text-brass tracking-wide">
                  {locale === 'ar' ? CANONICAL_PROPERTY.categoryAr : CANONICAL_PROPERTY.categoryEn}
                  <span className="mx-2 text-muted-foreground" aria-hidden="true">·</span>
                  <span className="text-muted-foreground">
                    {locale === 'ar' ? 'عابدين، وسط البلد' : 'Abdeen, Downtown Cairo'}
                  </span>
                </p>

                <h1
                  className="font-display text-foreground leading-[1.08] tracking-tight"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
                >
                  {t.hero.h1}
                </h1>

                <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-xl">
                  {t.hero.sub}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Button size="lg" onClick={() => navigate('/book')}>
                    <span>{t.hero.ctaPrimary}</span>
                    <ArrowDir className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </Button>
                  <Button variant="outline" size="lg" onClick={() => navigate('/rooms')}>
                    <span>{t.hero.ctaSecondary}</span>
                  </Button>
                </div>
              </div>

              {/* Quick direct booking search bar */}
              <form
                onSubmit={handleSearch}
                className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-8">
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
                  </div>
                  <div className="sm:col-span-4">
                    <Label htmlFor="hero-ad">{t.hero.adults}</Label>
                    <NumberStepper
                      id="hero-ad"
                      ariaLabel={t.hero.adults}
                      value={adults}
                      onValueChange={setAdults}
                      min={1}
                      max={4}
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border/70">
                  <p className="text-xs text-muted-foreground ltr-digits">
                    {locale === 'ar'
                      ? `${nightsCount} ليلة · حجز مباشر بدون عمولة`
                      : `${nightsCount} ${nightsCount === 1 ? 'night' : 'nights'} · Direct rate, no OTA fees`}
                  </p>
                  <Button
                    type="submit"
                    className="w-full sm:w-auto px-6 min-h-[44px] bg-accent text-accent-foreground"
                  >
                    {t.hero.searchBtn}
                  </Button>
                </div>
              </form>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex"
            >
              <div className="w-full group">
                <ImageSlot slot={heroSlot} priority className="lg:h-full lg:min-h-[420px]" />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Why book directly strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
            <p className="text-xs font-medium text-brass mb-4">{t.directStrip.heading}</p>
            <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {t.directStrip.points.map((pt, idx) => (
                <StaggerItem key={pt} className="space-y-1">
                  <span className="text-xs text-muted-foreground ltr-digits">0{idx + 1}.</span>
                  <p className="text-sm font-medium text-foreground leading-snug">{pt}</p>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>
        </Reveal>
      </section>

      {/* Why here + Breakfast spotlight */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <h2 className="font-display text-3xl sm:text-4xl text-foreground">
                {t.whyHere.heading}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {t.whyHere.points.map((item, i) => (
                  <div key={item.title} className="border-t border-border pt-4 space-y-1.5">
                    <span className="text-xs text-brass ltr-digits">0{i + 1}</span>
                    <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.body}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <ImageSlot slot={breakfastSlot} />
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-foreground">{t.breakfast.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{t.breakfast.body}</p>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 8 Room Types Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1.5">
            <h2 className="font-display text-3xl sm:text-4xl text-foreground">{t.rooms.heading}</h2>
            <p className="text-sm text-muted-foreground max-w-2xl">{t.rooms.sub}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/rooms')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brass hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            <span>{t.rooms.allFilter}</span>
            <ArrowDir className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CANONICAL_ROOM_TYPES.map((rt) => {
            const live = liveRooms.find((l) => l.slug === rt.slug);
            const nightlyPiastres = live?.nightlyRatePiastres ?? null;
            return (
              <StaggerItem key={rt.slug} className="h-full">
                <article
                  className="h-full group rounded-xl border border-border bg-card overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                >
                <div>
                  <ImageSlot
                    slot={{
                      ...roomSlot,
                      id: `room-${rt.sortOrder}`,
                      src: rt.hasBalcony ? roomSlot.src : null,
                      labelEn: rt.nameEn,
                      labelAr: rt.nameAr,
                    }}
                    className="rounded-none"
                  />
                  <div className="p-4 space-y-2">
                    <div className="text-xs text-muted-foreground flex items-center gap-1.5 ltr-digits">
                      <span>{rt.sizeM2} m²</span>
                      <span aria-hidden="true">·</span>
                      <span>{t.rooms.sleeps} {rt.sleeps}</span>
                      {rt.hasBalcony && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{locale === 'ar' ? 'بلكونة' : 'Balcony'}</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-foreground leading-snug">
                      {locale === 'ar' ? rt.nameAr : rt.nameEn}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {locale === 'ar' ? rt.bedSetupAr : rt.bedSetupEn}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 border-t border-border/70 flex items-center justify-between gap-2">
                  <div className="text-xs font-medium text-foreground ltr-digits">
                    {nightlyPiastres ? (
                      <span>{formatEgp(nightlyPiastres)} {t.rooms.perNight}</span>
                    ) : rt.priceFromUsd ? (
                      <span>{t.rooms.fromUsd}</span>
                    ) : (
                      <span className="text-muted-foreground">{t.rooms.checkAvailability}</span>
                    )}
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => navigate(`/book?room=${rt.slug}`)}>
                    {t.rooms.bookRoom}
                  </Button>
                </div>
              </article>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </section>

      {/* Honest Arrival Guide Spotlight (addresses #1 guest complaint) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 max-w-sm mx-auto w-full">
            <ImageSlot slot={entranceSlot} />
          </div>
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-medium text-brass">{t.arrival.kicker}</p>
            <h2 className="font-display text-3xl sm:text-4xl text-foreground">{t.arrival.h1}</h2>
            <p className="text-base text-muted-foreground leading-relaxed">{t.arrival.body}</p>
            <p className="text-sm text-foreground/90 leading-relaxed">{t.arrival.honestNoteBody}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button onClick={() => navigate('/arrival')}>
                <span>{locale === 'ar' ? 'اقرأ دليل الوصول بالخطوات' : 'Read full arrival guide'}</span>
                <ArrowDir className="w-4 h-4" aria-hidden="true" />
              </Button>
              <a
                href={`https://wa.me/${CANONICAL_PROPERTY.whatsappDigits}?text=${encodeURIComponent(t.arrival.ctaMessage)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg border border-border hover:bg-secondary text-sm font-medium"
              >
                <MessageCircle className="w-4 h-4 text-brass" aria-hidden="true" />
                <span>{t.arrival.ctaDoor}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Independent Platform Reviews (never averaged!) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1.5">
            <h2 className="font-display text-3xl sm:text-4xl text-foreground">{t.reviews.heading}</h2>
            <p className="text-sm text-muted-foreground max-w-2xl">{t.reviews.sub}</p>
          </div>
          <Button variant="link" onClick={() => navigate('/reviews')}>
            <span>{t.nav.reviews}</span>
            <ArrowDir className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {visibleReviews.map((rev) => (
            <a
              key={rev.id}
              href={rev.url}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-border bg-card p-5 flex flex-col justify-between gap-4 hover:border-brass transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">{rev.platform}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                </div>
                <div className="flex items-baseline gap-2 ltr-digits">
                  <span className="font-display text-3xl text-foreground">
                    {rev.score}/{rev.scale}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    · {rev.count} {t.reviews.reviewsCount}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {locale === 'ar' ? rev.noteAr : rev.noteEn}
                </p>
              </div>
              <p className="text-[11px] text-muted-foreground ltr-digits">
                {t.reviews.asOf} {rev.readAt}
              </p>
            </a>
          ))}
        </div>

        {/* Booking category proof strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-2">
          {BOOKING_CATEGORIES.map((cat) => (
            <div key={cat.key} className="rounded-lg border border-border bg-card/60 p-3">
              <div className="text-xs text-muted-foreground">
                {locale === 'ar' ? cat.labelAr : cat.labelEn}
              </div>
              <div className="mt-1 text-lg font-semibold text-foreground ltr-digits">{cat.score}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Location & Tours Teaser */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <Reveal className="lg:col-span-6 rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-brass text-xs font-medium">
              <MapPin className="w-4 h-4" aria-hidden="true" />
              <span>{t.location.heading}</span>
            </div>
            <Button variant="link" size="sm" onClick={() => navigate('/location')}>
              <span>{locale === 'ar' ? 'الخريطة الكاملة' : 'Full map'}</span>
              <ArrowDir className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">{t.location.sub}</p>
          <NewMidtownMap compact />
          <div className="divide-y divide-border">
            {CANONICAL_DISTANCES.slice(0, 4).map((d) => (
              <div key={d.id} className="py-2 flex items-center justify-between text-sm">
                <span className="text-foreground">{locale === 'ar' ? d.nameAr : d.nameEn}</span>
                <span className="text-muted-foreground ltr-digits">
                  {locale === 'ar' ? d.distanceAr : d.distanceEn}
                </span>
              </div>
            ))}
          </div>
        </Reveal>

        <div className="lg:col-span-6 rounded-xl border border-border bg-card p-6 space-y-4">
          <h3 className="font-display text-2xl text-foreground">{t.tours.heading}</h3>
          <p className="text-sm text-muted-foreground">{t.tours.sub}</p>
          <div className="space-y-3">
            {CANONICAL_TOURS.map((tour) => (
              <div key={tour.id} className="rounded-lg border border-border/80 bg-background/60 p-4">
                <div className="flex items-start justify-between gap-3">
                  <h4 className="text-sm font-semibold text-foreground">
                    {locale === 'ar' ? tour.titleAr : tour.titleEn}
                  </h4>
                  <span className="text-xs text-brass whitespace-nowrap">
                    {t.tours.priceOnRequest}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                  {locale === 'ar' ? tour.summaryAr : tour.summaryEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Preview Accordion */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 className="font-display text-3xl text-foreground">{t.faq.heading}</h2>
          <Button variant="link" onClick={() => navigate('/faq')}>
            {locale === 'ar' ? 'كل الأسئلة (١٢)' : 'All 12 questions'}
          </Button>
        </div>
        <Accordion
          items={t.faq.items.slice(0, 6).map((item, idx) => ({
            id: `home-faq-${idx}`,
            question: item.q,
            answer: item.a,
          }))}
        />
      </section>

      {/* Final Direct Contact CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-border bg-card p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl text-foreground">{t.contact.heading}</h2>
            <p className="text-sm text-muted-foreground">{t.contact.sub}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={`https://wa.me/${CANONICAL_PROPERTY.whatsappDigits}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>{t.common.whatsappBtn}</span>
            </a>
            <a
              href={`tel:${CANONICAL_PROPERTY.landline.replaceAll(' ', '')}`}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg border border-border hover:bg-secondary text-sm font-medium ltr-digits"
            >
              <Phone className="w-4 h-4 text-brass" aria-hidden="true" />
              <span>{CANONICAL_PROPERTY.landline}</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
