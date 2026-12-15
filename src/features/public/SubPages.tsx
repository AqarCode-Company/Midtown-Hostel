import React, { useEffect, useState } from 'react';
import {
  ExternalLink,
  HelpCircle,
  MessageCircle,
  Phone,
  Search,
} from 'lucide-react';
import {
  BOOKING_CATEGORIES,
  CANONICAL_DISTANCES,
  CANONICAL_FACILITIES,
  CANONICAL_PROPERTY,
  CANONICAL_TOURS,
  MEDIA_SLOTS,
  PLATFORM_REVIEWS,
  type MediaSlot,
} from '../../content/canonical.ts';
import { useApp } from '../../context/AppContext.tsx';
import { ImageSlot } from '../../components/ImageSlot.tsx';
import { Reveal, StaggerGroup, StaggerItem } from '../../components/MotionPrimitives.tsx';
import { NewMidtownMap } from '../../components/NewMidtownMap.tsx';
import {
  Accordion,
  Alert,
  Button,
  CopyButton,
  Dialog,
  EmptyState,
  Input,
  Label,
  Select,
  Textarea,
  useToast,
} from '../../components/ui/index.ts';

export const ArrivalView: React.FC = () => {
  const { locale, t, navigate } = useApp();
  const entranceSlot = MEDIA_SLOTS.find((m) => m.id === 'entrance-stairs-lift')!;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <header className="space-y-3 border-b border-border pb-6">
        <p className="text-xs font-medium text-brass">{t.arrival.kicker}</p>
        <h1 className="font-display text-4xl sm:text-5xl text-foreground">{t.arrival.h1}</h1>
        <p className="text-base text-muted-foreground leading-relaxed max-w-3xl">{t.arrival.body}</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5">
          <ImageSlot slot={entranceSlot} priority />
        </div>

        <div className="lg:col-span-7 space-y-6">
          <h2 className="text-xl font-semibold text-foreground">{t.arrival.stepsHeading}</h2>
          <StaggerGroup className="space-y-4">
            {t.arrival.steps.map((s) => (
              <StaggerItem key={s.title}>
                <div className="rounded-xl border border-border bg-card p-5 space-y-1.5">
                  <h3 className="text-base font-semibold text-foreground">{s.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{s.detail}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>

          <div className="rounded-xl border border-brass/40 bg-card p-5 space-y-2">
            <h3 className="text-sm font-semibold text-brass">{t.arrival.honestNoteTitle}</h3>
            <p className="text-sm text-foreground leading-relaxed">{t.arrival.honestNoteBody}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href={`https://wa.me/${CANONICAL_PROPERTY.whatsappDigits}?text=${encodeURIComponent(t.arrival.ctaMessage)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t.arrival.ctaDoor}</span>
            </a>
            <a
              href={`tel:${CANONICAL_PROPERTY.landline.replaceAll(' ', '')}`}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border border-border hover:bg-secondary text-sm font-medium ltr-digits"
            >
              <Phone className="w-4 h-4 text-brass" />
              <span>{CANONICAL_PROPERTY.landline}</span>
            </a>
            <Button variant="outline" onClick={() => navigate('/help')}>
              <HelpCircle className="w-4 h-4 text-brass" aria-hidden="true" />
              <span>{locale === 'ar' ? 'مركز المساعدة وقائمة الوصول' : 'Help Center & Checklist'}</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const FacilitiesView: React.FC = () => {
  const { locale, t } = useApp();
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <h1 className="font-display text-4xl text-foreground">{t.nav.facilities}</h1>
        <p className="text-sm text-muted-foreground">
          {locale === 'ar'
            ? 'القائمة المعتمدة والمؤكدة من مرافق المكان — بدون أي ادعاءات مبالغ فيها.'
            : 'Verified property facilities from canonical records — no unverified claims.'}
        </p>
      </header>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {CANONICAL_FACILITIES.property.map((f) => (
          <li key={f.en} className="rounded-xl border border-border bg-card p-4 text-sm text-foreground">
            {locale === 'ar' ? f.ar : f.en}
          </li>
        ))}
      </ul>
    </div>
  );
};

export const GalleryView: React.FC = () => {
  const { locale } = useApp();
  const [lightbox, setLightbox] = useState<MediaSlot | null>(null);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <h1 className="font-display text-4xl text-foreground">
          {locale === 'ar' ? 'معرض الصور والـ Slots' : 'Property Gallery & Photo Slots'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {locale === 'ar'
            ? 'لا نستخدم أي صور منسوخة من مواقع الحجز. الأماكن المميزة بـ slot في انتظار جلسة التصوير الميدانية.'
            : 'Zero hotlinked OTA images. Unphotographed slots show transparent slot frames awaiting the owner photoshoot.'}
        </p>
      </header>

      <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {MEDIA_SLOTS.map((slot) => (
          <StaggerItem key={slot.id}>
            <button
              type="button"
              onClick={() => setLightbox(slot)}
              className="group w-full text-start space-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
            >
              <ImageSlot slot={slot} showSlotTag />
              <p className="text-sm font-medium text-foreground">
                {locale === 'ar' ? slot.labelAr : slot.labelEn}
              </p>
            </button>
          </StaggerItem>
        ))}
      </StaggerGroup>

      <Dialog
        open={!!lightbox}
        onOpenChange={(open) => {
          if (!open) setLightbox(null);
        }}
        maxWidthClass="max-w-3xl"
        title={lightbox ? (locale === 'ar' ? lightbox.labelAr : lightbox.labelEn) : ''}
        description={lightbox ? `Slot: ${lightbox.id} · ${lightbox.aspect}` : undefined}
      >
        {lightbox && (
          <div className="space-y-3">
            <ImageSlot slot={lightbox} />
            <p className="text-xs text-muted-foreground">
              {locale === 'ar' ? lightbox.altAr : lightbox.altEn}
            </p>
          </div>
        )}
      </Dialog>
    </div>
  );
};

export const LocationView: React.FC = () => {
  const { locale, t } = useApp();

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <Reveal>
        <header className="space-y-2 border-b border-border pb-6">
          <h1 className="font-display text-4xl text-foreground">{t.location.heading}</h1>
          <p className="text-sm text-muted-foreground ltr-digits">{t.location.sub}</p>
        </header>
      </Reveal>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <Reveal className="lg:col-span-6 space-y-4">
          <h2 className="text-xl font-semibold text-foreground">{t.location.distancesHeading}</h2>
          <div className="rounded-xl border border-border bg-card divide-y divide-border">
            {CANONICAL_DISTANCES.map((d) => (
              <div key={d.id} className="p-4 flex items-center justify-between text-sm">
                <div>
                  <span className="font-medium text-foreground block">
                    {locale === 'ar' ? d.nameAr : d.nameEn}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {locale === 'ar' ? d.modeAr : d.modeEn}
                  </span>
                </div>
                <span className="font-semibold text-foreground ltr-digits">
                  {locale === 'ar' ? d.distanceAr : d.distanceEn}
                </span>
              </div>
            ))}
          </div>
        </Reveal>

        <Reveal delay={0.08} className="lg:col-span-6 space-y-5">
          <NewMidtownMap showNearbyButton />

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${CANONICAL_PROPERTY.coordinates.lat},${CANONICAL_PROPERTY.coordinates.lng}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-border hover:bg-secondary text-sm font-medium"
            >
              <ExternalLink className="w-4 h-4 text-brass" />
              <span>{t.location.openMaps}</span>
            </a>
            <CopyButton
              size="md"
              value={`${CANONICAL_PROPERTY.coordinates.lat}, ${CANONICAL_PROPERTY.coordinates.lng}`}
              label={locale === 'ar' ? 'نسخ الإحداثيات' : 'Copy GPS'}
              copiedLabel={locale === 'ar' ? 'تم النسخ' : 'Copied'}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-card p-4 space-y-1">
              <h3 className="text-sm font-semibold text-foreground">{t.location.parkingTitle}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{t.location.parkingBody}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4 space-y-1">
              <h3 className="text-sm font-semibold text-foreground">{t.location.transferTitle}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{t.location.transferBody}</p>
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
};

export const ReviewsView: React.FC = () => {
  const { locale, t } = useApp();
  const [showThin, setShowThin] = useState(false);

  useEffect(() => {
    fetch('/api/v1/settings/public')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.showThinChannels === 'boolean') setShowThin(d.showThinChannels);
      })
      .catch(() => {});
  }, []);

  const list = PLATFORM_REVIEWS.filter((r) => showThin || !r.thinChannel);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <h1 className="font-display text-4xl text-foreground">{t.reviews.heading}</h1>
        <p className="text-sm text-muted-foreground max-w-2xl">{t.reviews.sub}</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {list.map((rev) => (
          <a
            key={rev.id}
            href={rev.url}
            target="_blank"
            rel="noreferrer"
            className="rounded-xl border border-border bg-card p-5 flex flex-col justify-between gap-4 hover:border-brass transition-colors"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">{rev.platform}</span>
                <ExternalLink className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="font-display text-3xl text-foreground ltr-digits">
                {rev.score}/{rev.scale}
              </div>
              <p className="text-xs text-muted-foreground ltr-digits">
                {rev.count} {t.reviews.reviewsCount} · {t.reviews.asOf} {rev.readAt}
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {locale === 'ar' ? rev.noteAr : rev.noteEn}
              </p>
            </div>
          </a>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <h2 className="text-lg font-semibold text-foreground">{t.reviews.bookingBreakdown}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {BOOKING_CATEGORIES.map((c) => (
            <div key={c.key} className="rounded-lg border border-border p-3">
              <span className="text-xs text-muted-foreground block">
                {locale === 'ar' ? c.labelAr : c.labelEn}
              </span>
              <span className="text-lg font-semibold ltr-digits">{c.score}</span>
            </div>
          ))}
        </div>
        <blockquote className="pt-4 border-t border-border text-sm text-foreground">
          {t.reviews.quoteText}
          <footer className="mt-1 text-xs text-muted-foreground">{t.reviews.quoteAuthor}</footer>
        </blockquote>
        <p className="text-xs text-muted-foreground">{t.reviews.noAveragingNote}</p>
      </div>
    </div>
  );
};

export const ToursView: React.FC = () => {
  const { locale, t } = useApp();
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <h1 className="font-display text-4xl text-foreground">{t.tours.heading}</h1>
        <p className="text-sm text-muted-foreground">{t.tours.sub}</p>
      </header>

      <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {CANONICAL_TOURS.map((tour) => (
          <StaggerItem key={tour.id} className="h-full">
            <div className="h-full rounded-xl border border-border bg-card p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <h2 className="text-lg font-semibold text-foreground">
                  {locale === 'ar' ? tour.titleAr : tour.titleEn}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {locale === 'ar' ? tour.summaryAr : tour.summaryEn}
                </p>
              </div>
              <div className="pt-4 border-t border-border flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-brass">{t.tours.priceOnRequest}</span>
                <a
                  href={`https://wa.me/${CANONICAL_PROPERTY.whatsappDigits}?text=${encodeURIComponent(
                    `Hello New Midtown, please quote: ${tour.titleEn}`,
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[36px] px-3 inline-flex items-center rounded-lg bg-secondary hover:bg-primary hover:text-primary-foreground text-xs font-medium transition-colors"
                >
                  {t.tours.askReception}
                </a>
              </div>
            </div>
          </StaggerItem>
        ))}
      </StaggerGroup>
    </div>
  );
};

export const FaqView: React.FC = () => {
  const { locale, t, navigate } = useApp();
  const [query, setQuery] = useState('');
  const filtered = t.faq.items.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
  });

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-4">
        <h1 className="font-display text-4xl text-foreground">{t.faq.heading}</h1>
        <Button variant="link" onClick={() => navigate('/help')} className="px-0">
          {locale === 'ar' ? 'مركز المساعدة وقائمة الاستعداد' : 'Open Help Center & Checklist'}
        </Button>
      </div>

      <Input
        startIcon={<Search className="w-4 h-4" />}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={locale === 'ar' ? 'ابحث في الأسئلة...' : 'Search FAQ questions...'}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<HelpCircle className="w-6 h-6" />}
          title={locale === 'ar' ? 'لا توجد أسئلة مطابقة' : 'No matching questions'}
          description={
            locale === 'ar'
              ? 'جرّب كلمة بحث أخرى أو تواصل مع الاستقبال.'
              : 'Try another search term or contact our 24h reception.'
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setQuery('')}>
                {locale === 'ar' ? 'مسح البحث' : 'Clear search'}
              </Button>
              <Button size="sm" onClick={() => navigate('/contact')}>
                {t.nav.contact}
              </Button>
            </div>
          }
        />
      ) : (
        <Accordion
          items={filtered.map((item, idx) => ({
            id: `faq-${idx}`,
            question: item.q,
            answer: item.a,
          }))}
        />
      )}
    </div>
  );
};

export const ContactView: React.FC = () => {
  const { locale, t, navigate } = useApp();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState<'GENERAL' | 'TRANSFER' | 'TOUR' | 'PARKING'>('GENERAL');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setSending(true);
    try {
      const res = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, topic, message }),
      });
      if (!res.ok) {
        setErr(t.common.errorGeneric);
        return;
      }
      setSent(true);
      toast.success(t.contact.sentOk);
      setName('');
      setPhone('');
      setMessage('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <h1 className="font-display text-4xl text-foreground">{t.contact.heading}</h1>
        <p className="text-sm text-muted-foreground">{t.contact.sub}</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <form onSubmit={onSubmit} className="md:col-span-7 rounded-xl border border-border bg-card p-6 space-y-4">
          {sent && <Alert variant="success">{t.contact.sentOk}</Alert>}
          {err && <Alert variant="destructive">{err}</Alert>}
          <div>
            <Label htmlFor="ct-name">{t.contact.nameLabel}</Label>
            <Input
              id="ct-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="ct-phone">{t.contact.phoneLabel}</Label>
            <Input
              id="ct-phone"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="ltr-digits"
            />
          </div>
          <div>
            <Label htmlFor="ct-topic">{t.contact.topicLabel}</Label>
            <Select
              id="ct-topic"
              ariaLabel={t.contact.topicLabel}
              value={topic}
              onValueChange={(v) => setTopic(v as typeof topic)}
              options={[
                { value: 'GENERAL', label: locale === 'ar' ? 'استفسار عام' : 'General' },
                { value: 'TRANSFER', label: locale === 'ar' ? 'توصيل من المطار' : 'Airport Transfer' },
                { value: 'TOUR', label: locale === 'ar' ? 'جولات سياحية' : 'Tours' },
                { value: 'PARKING', label: locale === 'ar' ? 'موقف سيارات' : 'Parking' },
              ]}
            />
          </div>
          <div>
            <Label htmlFor="ct-msg">{t.contact.messageLabel}</Label>
            <Textarea
              id="ct-msg"
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
          <Button type="submit" loading={sending}>
            {t.contact.sendBtn}
          </Button>
        </form>

        <div className="md:col-span-5 space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <a
              href={`https://wa.me/${CANONICAL_PROPERTY.whatsappDigits}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-brass ltr-digits"
            >
              <MessageCircle className="w-4 h-4 text-brass" />
              <span>{t.common.whatsappBtn}: {CANONICAL_PROPERTY.whatsapp}</span>
            </a>
            <a
              href={`tel:${CANONICAL_PROPERTY.landline.replaceAll(' ', '')}`}
              className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-brass ltr-digits"
            >
              <Phone className="w-4 h-4 text-brass" />
              <span>{CANONICAL_PROPERTY.landline}</span>
            </a>
            <p className="text-xs text-muted-foreground pt-2 border-t border-border">
              {t.contact.noEmailNote}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 space-y-2">
            <p className="text-xs font-medium text-brass">
              {locale === 'ar' ? 'هل تبحث عن العنوان أو الأسئلة؟' : 'Looking for GPS or instant answers?'}
            </p>
            <Button variant="outline" size="sm" onClick={() => navigate('/help')}>
              <HelpCircle className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
              <span>{locale === 'ar' ? 'افتح مركز المساعدة' : 'Visit Help Center'}</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const PoliciesView: React.FC = () => {
  const { t } = useApp();
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <h1 className="font-display text-4xl text-foreground border-b border-border pb-4">
        {t.policies.heading}
      </h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {t.policies.items.map((item) => (
          <div key={item.title} className="rounded-xl border border-border bg-card p-5 space-y-1.5">
            <h2 className="text-sm font-semibold text-foreground">{item.title}</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
