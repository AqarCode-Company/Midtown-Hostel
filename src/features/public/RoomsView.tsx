import React, { useEffect, useMemo, useState } from 'react';
import { BedDouble, MessageCircle } from 'lucide-react';
import {
  CANONICAL_PROPERTY,
  CANONICAL_ROOM_TYPES,
  MEDIA_SLOTS,
  type CanonicalRoomType,
} from '../../content/canonical.ts';
import { useApp } from '../../context/AppContext.tsx';
import { ImageSlot } from '../../components/ImageSlot.tsx';
import { Reveal, StaggerGroup, StaggerItem } from '../../components/MotionPrimitives.tsx';
import { Button, Dialog, EmptyState, SegmentedTabs, Select } from '../../components/ui/index.ts';
import { formatEgp } from '../../domain/booking.ts';

interface LiveRateRow {
  slug: string;
  nightlyRatePiastres: number | null;
}

export const RoomsView: React.FC = () => {
  const { locale, t, navigate } = useApp();
  const [featureFilter, setFeatureFilter] = useState<'all' | 'balcony' | 'cityView'>('all');
  const [minGuests, setMinGuests] = useState<number>(1);
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [selectedRoom, setSelectedRoom] = useState<CanonicalRoomType | null>(null);
  const [liveRates, setLiveRates] = useState<LiveRateRow[]>([]);

  useEffect(() => {
    fetch('/api/v1/rooms')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.rooms) setLiveRates(d.rooms);
      })
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    return CANONICAL_ROOM_TYPES.filter((rt) => {
      if (rt.sleeps < minGuests) return false;
      if (featureFilter === 'balcony' && !rt.hasBalcony) return false;
      if (featureFilter === 'cityView' && !rt.hasCityView) return false;
      return true;
    }).sort((a, b) => (sortOrder === 'desc' ? b.sizeM2 - a.sizeM2 : a.sizeM2 - b.sizeM2));
  }, [featureFilter, minGuests, sortOrder]);

  const previewSlot = MEDIA_SLOTS.find((m) => m.id === 'room-balcony-preview')!;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <Reveal>
        <header className="space-y-3 border-b border-border pb-6">
          <h1 className="font-display text-4xl sm:text-5xl text-foreground">{t.rooms.heading}</h1>
          <p className="text-base text-muted-foreground max-w-2xl">{t.rooms.sub}</p>
          <p className="text-xs text-muted-foreground">{t.rooms.roomAmenitiesNote}</p>
        </header>
      </Reveal>

      {/* Filter & Sort Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedTabs
            value={featureFilter}
            onValueChange={setFeatureFilter}
            items={[
              { value: 'all', label: t.rooms.allFilter },
              { value: 'balcony', label: t.rooms.balconyFilter },
              { value: 'cityView', label: t.rooms.cityViewFilter },
            ]}
          />

          <Select
            ariaLabel={t.rooms.guestsLabel}
            size="sm"
            className="w-36 sm:w-40"
            value={String(minGuests)}
            onValueChange={(v) => setMinGuests(Number(v))}
            options={[1, 2, 3, 4].map((n) => ({
              value: String(n),
              label: `${t.rooms.guestsLabel}: ${n}+`,
            }))}
          />
        </div>

        <Select
          ariaLabel="Sort rooms by size"
          size="sm"
          className="w-full sm:w-56"
          value={sortOrder}
          onValueChange={(v) => setSortOrder(v as 'desc' | 'asc')}
          options={[
            { value: 'desc', label: t.rooms.sortSizeDesc },
            { value: 'asc', label: t.rooms.sortSizeAsc },
          ]}
        />
      </div>

      {/* Rooms Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<BedDouble className="w-7 h-7" />}
          title={locale === 'ar' ? 'لا توجد غرف مطابقة للفلتر الحالي' : 'No rooms match those filters'}
          description={
            locale === 'ar'
              ? 'جرّب تقليل عدد الضيوف أو عرض جميع الغرف الثماني.'
              : 'Try lowering the guest count or showing all 8 room types.'
          }
          action={
            <Button
              variant="outline"
              onClick={() => {
                setFeatureFilter('all');
                setMinGuests(1);
              }}
            >
              {locale === 'ar' ? 'إعادة ضبط الفلتر' : 'Reset filters'}
            </Button>
          }
        />
      ) : (
        <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((rt) => {
            const live = liveRates.find((r) => r.slug === rt.slug);
            const nightlyPiastres = live?.nightlyRatePiastres ?? null;
            const features = locale === 'ar' ? rt.featuresAr : rt.featuresEn;

            return (
              <StaggerItem key={rt.slug} className="h-full">
                <article
                  className="h-full rounded-xl border border-border bg-card overflow-hidden flex flex-col justify-between"
                >
                <div>
                  <ImageSlot
                    slot={{
                      ...previewSlot,
                      id: `room-${rt.sortOrder}`,
                      src: rt.hasBalcony ? previewSlot.src : null,
                      labelEn: rt.nameEn,
                      labelAr: rt.nameAr,
                    }}
                    className="rounded-none"
                  />
                  <div className="p-5 space-y-3">
                    <div className="text-xs text-muted-foreground flex items-center gap-2 ltr-digits">
                      <span>{rt.sizeM2} m²</span>
                      <span aria-hidden="true">·</span>
                      <span>{t.rooms.sleeps} {rt.sleeps}</span>
                      <span aria-hidden="true">·</span>
                      <span>{locale === 'ar' ? rt.bedSetupAr : rt.bedSetupEn}</span>
                    </div>
                    <h2 className="text-xl font-semibold text-foreground">
                      {locale === 'ar' ? rt.nameAr : rt.nameEn}
                    </h2>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {locale === 'ar' ? rt.notesAr : rt.notesEn}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {features.slice(0, 5).join(' · ')}
                    </p>
                  </div>
                </div>

                <div className="p-5 pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-foreground ltr-digits">
                      {nightlyPiastres ? (
                        <span>{formatEgp(nightlyPiastres)} {t.rooms.perNight}</span>
                      ) : rt.priceFromUsd ? (
                        <span>{t.rooms.fromUsd}</span>
                      ) : (
                        <span className="text-muted-foreground">{t.rooms.checkAvailability}</span>
                      )}
                    </div>
                    {rt.priceFromUsd && !nightlyPiastres && (
                      <p className="text-[11px] text-muted-foreground">{t.rooms.chargedInEgp}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => setSelectedRoom(rt)}>
                      {t.rooms.details}
                    </Button>
                    <Button size="sm" onClick={() => navigate(`/book?room=${rt.slug}`)}>
                      {t.rooms.bookRoom}
                    </Button>
                  </div>
                </div>
              </article>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      )}

      {/* Room Detail Dialog */}
      <Dialog
        open={!!selectedRoom}
        onOpenChange={(open) => {
          if (!open) setSelectedRoom(null);
        }}
        title={selectedRoom ? (locale === 'ar' ? selectedRoom.nameAr : selectedRoom.nameEn) : ''}
        description={
          selectedRoom
            ? `Room #${selectedRoom.roomNumber} · ${selectedRoom.sizeM2} m² · ${t.rooms.sleeps} ${selectedRoom.sleeps}`
            : undefined
        }
      >
        {selectedRoom && (
          <div className="space-y-5">
            <ImageSlot
              slot={{
                ...previewSlot,
                id: `room-${selectedRoom.sortOrder}-detail`,
                src: selectedRoom.hasBalcony ? previewSlot.src : null,
                labelEn: selectedRoom.nameEn,
                labelAr: selectedRoom.nameAr,
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="rounded-lg border border-border p-3">
                <span className="text-xs text-muted-foreground block">
                  {locale === 'ar' ? 'تجهيز الأسرّة' : 'Bed setup'}
                </span>
                <span className="font-medium text-foreground">
                  {locale === 'ar' ? selectedRoom.bedSetupAr : selectedRoom.bedSetupEn}
                </span>
              </div>
              <div className="rounded-lg border border-border p-3">
                <span className="text-xs text-muted-foreground block">
                  {locale === 'ar' ? 'المساحة والسعة' : 'Size & capacity'}
                </span>
                <span className="font-medium text-foreground ltr-digits">
                  {selectedRoom.sizeM2} m² · {t.rooms.sleeps} {selectedRoom.sleeps}
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2">
                {locale === 'ar' ? 'مرافق الغرفة الفعلية' : 'Verified room amenities'}
              </h3>
              <ul className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                {(locale === 'ar' ? selectedRoom.featuresAr : selectedRoom.featuresEn).map((f) => (
                  <li key={f}>· {f}</li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
              <a
                href={`https://wa.me/${CANONICAL_PROPERTY.whatsappDigits}?text=${encodeURIComponent(
                  `Hello New Midtown, I have a question about ${selectedRoom.nameEn}`,
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-border hover:bg-secondary text-sm font-medium"
              >
                <MessageCircle className="w-4 h-4 text-brass" />
                <span>{t.rooms.askWhatsapp}</span>
              </a>
              <Button
                onClick={() => {
                  const slug = selectedRoom.slug;
                  setSelectedRoom(null);
                  navigate(`/book?room=${slug}`);
                }}
              >
                {t.rooms.bookRoom}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
};
