import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  ColorScheme,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Compass, ExternalLink, Loader2, MapPin, Navigation } from 'lucide-react';
import { CANONICAL_PROPERTY } from '../content/canonical.ts';
import { useApp } from '../context/AppContext.tsx';
import { Button, SegmentedTabs } from './ui/index.ts';

interface DiscoveredPlace {
  id: string;
  name: string;
  typeLabel: string;
  position: google.maps.LatLngLiteral;
}

interface NearbyMarkerProps {
  place: DiscoveredPlace;
  selected: boolean;
  onSelect: (place: DiscoveredPlace, marker: google.maps.marker.AdvancedMarkerElement) => void;
}

const NearbyPlaceMarker: React.FC<NearbyMarkerProps> = ({ place, selected, onSelect }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <AdvancedMarker
      ref={markerRef}
      position={place.position}
      title={place.name}
      zIndex={selected ? 500 : 100}
      onClick={() => {
        if (marker) onSelect(place, marker);
      }}
    >
      <Pin
        background={selected ? MAP_COLORS.terracotta : MAP_COLORS.brass}
        borderColor={MAP_COLORS.ink}
        glyphColor={MAP_COLORS.sand}
        scale={selected ? 1.05 : 0.88}
      />
    </AdvancedMarker>
  );
};

interface MapViewportProps {
  compact?: boolean;
  showNearbyButton?: boolean;
  mapType: 'roadmap' | 'hybrid';
  colorScheme: ColorScheme;
}

const MapViewportInner: React.FC<MapViewportProps> = ({
  compact = false,
  showNearbyButton = false,
  mapType,
  colorScheme,
}) => {
  const { locale, t } = useApp();
  const isAr = locale === 'ar';
  const apiStatus = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');
  const map = useMap();

  const [hotelMarkerRef, hotelMarker] = useAdvancedMarkerRef();
  const [showHotelInfo, setShowHotelInfo] = useState(!compact);

  const [nearbyPlaces, setNearbyPlaces] = useState<DiscoveredPlace[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState<string | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<{
    place: DiscoveredPlace;
    anchor: google.maps.marker.AdvancedMarkerElement;
  } | null>(null);

  const lastSearchKeyRef = useRef<string | null>(null);

  const handleLoadNearby = useCallback(async () => {
    if (!placesLib || nearbyLoading) return;
    const reqKey = `${locale}:abdeen-nearby`;
    if (lastSearchKeyRef.current === reqKey && nearbyPlaces.length > 0) {
      return;
    }

    setNearbyLoading(true);
    setNearbyError(null);
    try {
      const response = await placesLib.Place.searchNearby({
        fields: ['id', 'displayName', 'location', 'primaryTypeDisplayName'],
        locationRestriction: {
          center: CANONICAL_PROPERTY.coordinates,
          radius: 1200,
        },
        includedPrimaryTypes: ['subway_station', 'museum', 'tourist_attraction', 'cafe'],
        maxResultCount: 8,
        language: locale,
        region: 'EG',
      });

      lastSearchKeyRef.current = reqKey;

      const parsed: DiscoveredPlace[] = (response.places ?? [])
        .map((p) => {
          const loc = p.location;
          if (!loc) return null;
          return {
            id: p.id || `${loc.lat()}-${loc.lng()}`,
            name: p.displayName || (isAr ? 'معلم قريب' : 'Nearby landmark'),
            typeLabel: p.primaryTypeDisplayName || (isAr ? 'مكان قريب' : 'Point of interest'),
            position: { lat: loc.lat(), lng: loc.lng() },
          };
        })
        .filter((x): x is DiscoveredPlace => x !== null);

      setNearbyPlaces(parsed);
      if (parsed.length === 0) {
        setNearbyError(
          isAr ? 'لم يتم العثور على معالم ضمن النطاق المحدد.' : 'No nearby places returned in range.',
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes('429') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('OVER_QUERY_LIMIT')
      ) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      setNearbyError(
        isAr
          ? 'تعذر تحميل المعالم القريبة الآن.'
          : 'Unable to load nearby places right now. Please try again later.',
      );
    } finally {
      setNearbyLoading(false);
    }
  }, [isAr, locale, nearbyLoading, nearbyPlaces.length, placesLib]);

  const handleRecenter = () => {
    if (!map) return;
    map.panTo(CANONICAL_PROPERTY.coordinates);
    map.setZoom(compact ? 15 : 16);
    setSelectedPlace(null);
    setShowHotelInfo(true);
  };

  if (apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div
        className={`${
          compact ? 'h-64' : 'h-80 sm:h-96'
        } flex flex-col items-center justify-center p-6 text-center space-y-3 bg-muted/40`}
      >
        <MapPin className="w-7 h-7 text-brass" aria-hidden="true" />
        <p className="text-sm font-medium text-foreground">
          {isAr ? CANONICAL_PROPERTY.addressAr : CANONICAL_PROPERTY.addressEn}
        </p>
        <p className="text-xs text-muted-foreground">
          {isAr
            ? 'تعذر تحميل عرض الخريطة التفاعلية حاليًا — يمكنك فتح الموقع مباشرة في خرائط Google.'
            : 'Interactive map view is temporarily unavailable — open our pinned location directly in Google Maps.'}
        </p>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${CANONICAL_PROPERTY.coordinates.lat},${CANONICAL_PROPERTY.coordinates.lng}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90"
        >
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.location.openMaps}</span>
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      <div className={`relative w-full ${compact ? 'h-64 sm:h-72' : 'h-80 sm:h-96'} bg-muted/30`}>
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={CANONICAL_PROPERTY.coordinates}
          defaultZoom={compact ? 15 : 16}
          mapTypeId={mapType}
          colorScheme={colorScheme}
          gestureHandling="cooperative"
          mapTypeControl={false}
          streetViewControl={!compact}
          fullscreenControl={!compact}
          className="w-full h-full"
        >
          <AdvancedMarker
            ref={hotelMarkerRef}
            position={CANONICAL_PROPERTY.coordinates}
            title={t.brand.name}
            zIndex={1000}
            onClick={() => {
              setSelectedPlace(null);
              setShowHotelInfo((prev) => !prev);
            }}
          >
            <Pin
              background={MAP_COLORS.forest}
              borderColor={MAP_COLORS.brass}
              glyphColor={MAP_COLORS.sand}
              scale={1.15}
            />
          </AdvancedMarker>

          {showHotelInfo && hotelMarker && (
            <InfoWindow
              anchor={hotelMarker}
              onCloseClick={() => setShowHotelInfo(false)}
              maxWidth={260}
            >
              <div className="text-neutral-900 space-y-1 p-0.5 text-start" dir={isAr ? 'rtl' : 'ltr'}>
                <p className="font-semibold text-sm leading-tight">{t.brand.name}</p>
                <p className="text-xs text-neutral-600 leading-snug">
                  {isAr ? CANONICAL_PROPERTY.addressAr : CANONICAL_PROPERTY.addressEn}
                </p>
                <p className="text-[11px] text-amber-800 font-medium">
                  {isAr
                    ? 'الدور الرابع · ١٢ درجة + أسانسير قديم'
                    : '4th floor · 12 steps + vintage lift'}
                </p>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${CANONICAL_PROPERTY.coordinates.lat},${CANONICAL_PROPERTY.coordinates.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 underline pt-0.5"
                >
                  <span>{t.location.openMaps}</span>
                </a>
              </div>
            </InfoWindow>
          )}

          {nearbyPlaces.map((place) => (
            <NearbyPlaceMarker
              key={place.id}
              place={place}
              selected={selectedPlace?.place.id === place.id}
              onSelect={(p, marker) => {
                setShowHotelInfo(false);
                setSelectedPlace({ place: p, anchor: marker });
              }}
            />
          ))}

          {selectedPlace && (
            <InfoWindow
              anchor={selectedPlace.anchor}
              onCloseClick={() => setSelectedPlace(null)}
              maxWidth={240}
            >
              <div className="text-neutral-900 space-y-1 p-0.5 text-start" dir={isAr ? 'rtl' : 'ltr'}>
                <p className="font-semibold text-sm leading-tight">{selectedPlace.place.name}</p>
                <p className="text-xs text-neutral-600">{selectedPlace.place.typeLabel}</p>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>

        {apiStatus === APILoadingStatus.LOADING && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-card/50 backdrop-blur-xs">
            <Loader2 className="w-6 h-6 animate-spin text-brass" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Interactive controls bar underneath map */}
      <div className="border-t border-border bg-card px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={handleRecenter}>
            <Navigation className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
            <span>{isAr ? 'التركيز على نيو ميدتاون' : 'Center on New Midtown'}</span>
          </Button>

          {showNearbyButton && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={nearbyLoading}
              disabled={!placesLib}
              onClick={handleLoadNearby}
            >
              <Compass className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
              <span>
                {nearbyPlaces.length > 0
                  ? isAr
                    ? `معالم قريبة (${nearbyPlaces.length})`
                    : `Nearby highlights (${nearbyPlaces.length})`
                  : isAr
                    ? 'استكشاف المترو والمعالم القريبة'
                    : 'Discover nearby transit & spots'}
              </span>
            </Button>
          )}
        </div>

        <span className="text-[11px] text-muted-foreground ltr-digits">
          {CANONICAL_PROPERTY.coordinates.lat}, {CANONICAL_PROPERTY.coordinates.lng}
        </span>
      </div>

      {nearbyError && (
        <div className="border-t border-border bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
          {nearbyError}
        </div>
      )}

      {nearbyPlaces.length > 0 && (
        <div className="border-t border-border bg-card/60 px-4 py-3 flex flex-wrap gap-2">
          {nearbyPlaces.map((p) => {
            const active = selectedPlace?.place.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  if (map) {
                    map.panTo(p.position);
                    map.setZoom(16);
                  }
                }}
                className={`text-xs px-2.5 py-1.5 rounded-lg border transition-colors ${
                  active
                    ? 'border-brass bg-secondary text-foreground font-medium'
                    : 'border-border bg-background/70 text-muted-foreground hover:text-foreground'
                }`}
              >
                <span className="font-medium text-foreground">{p.name}</span>
                <span className="text-muted-foreground"> · {p.typeLabel}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export interface NewMidtownMapProps {
  compact?: boolean;
  showNearbyButton?: boolean;
  className?: string;
}

/**
 * The Maps API needs literal colours; it cannot read the CSS custom properties the
 * rest of the UI uses. These mirror the design tokens in index.css (--nm-ink,
 * --nm-brass, --nm-sand) plus the terracotta used for a selected pin, and are
 * defined once here so a palette change is a one-line edit.
 */
const MAP_COLORS = {
  ink: '#171512', // --nm-ink
  brass: '#8A6124', // --nm-brass
  sand: '#F5F2EC', // light end of --nm-sand
  forest: '#1E523F',
  terracotta: '#A44D31',
} as const;

export const NewMidtownMap: React.FC<NewMidtownMapProps> = ({
  compact = false,
  showNearbyButton = false,
  className = '',
}) => {
  const { locale, theme, t } = useApp();
  const isAr = locale === 'ar';
  const [mapType, setMapType] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isDark = theme === 'dark' || (theme === 'system' && systemDark);
  const colorScheme = isDark ? ColorScheme.DARK : ColorScheme.LIGHT;
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  return (
    <div className={`rounded-xl border border-border bg-card overflow-hidden ${className}`}>
      {/* Header Toolbar */}
      <div className="px-4 py-3 border-b border-border flex flex-wrap items-center justify-between gap-2 bg-card">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="w-4 h-4 text-brass shrink-0" aria-hidden="true" />
          <span className="text-xs font-medium text-foreground truncate">
            {isAr ? CANONICAL_PROPERTY.addressAr : CANONICAL_PROPERTY.addressEn}
          </span>
        </div>

        <SegmentedTabs
          value={mapType}
          onValueChange={setMapType}
          items={[
            { value: 'roadmap', label: isAr ? 'خريطة' : 'Map' },
            { value: 'hybrid', label: isAr ? 'قمر صناعي' : 'Satellite' },
          ]}
        />
      </div>

      {!apiKey ? (
        <div
          className={`${
            compact ? 'h-64' : 'h-80 sm:h-96'
          } flex flex-col items-center justify-center p-6 text-center space-y-3 bg-muted/40`}
        >
          <MapPin className="w-7 h-7 text-brass" aria-hidden="true" />
          <p className="text-sm font-medium text-foreground">
            {isAr ? CANONICAL_PROPERTY.addressAr : CANONICAL_PROPERTY.addressEn}
          </p>
          <p className="text-xs text-muted-foreground ltr-digits">
            {CANONICAL_PROPERTY.coordinates.lat}, {CANONICAL_PROPERTY.coordinates.lng}
          </p>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${CANONICAL_PROPERTY.coordinates.lat},${CANONICAL_PROPERTY.coordinates.lng}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.location.openMaps}</span>
          </a>
        </div>
      ) : (
        <APIProvider apiKey={apiKey} language={locale} region="EG" libraries={['marker', 'places']}>
          <MapViewportInner
            compact={compact}
            showNearbyButton={showNearbyButton}
            mapType={mapType}
            colorScheme={colorScheme}
          />
        </APIProvider>
      )}
    </div>
  );
};
