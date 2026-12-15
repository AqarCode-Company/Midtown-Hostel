import React, { useEffect } from 'react';
import {
  CANONICAL_FACILITIES,
  CANONICAL_PROPERTY,
  CANONICAL_ROOM_TYPES,
  PLATFORM_REVIEWS,
} from '../content/canonical.ts';
import { useApp } from '../context/AppContext.tsx';

/**
 * Injects Hostel / LodgingBusiness JSON-LD with strictly single-platform
 * aggregateRating (Booking.com 8.2 / 1,175 as of 2026-12-15 — re-verify before go-live).
 */
export const JsonLdSchema: React.FC = () => {
  const { locale } = useApp();

  useEffect(() => {
    const booking = PLATFORM_REVIEWS[0]!;
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Hostel',
      name: locale === 'ar' ? CANONICAL_PROPERTY.nameAr : CANONICAL_PROPERTY.nameEn,
      address: {
        '@type': 'PostalAddress',
        streetAddress: CANONICAL_PROPERTY.streetEn,
        addressLocality: CANONICAL_PROPERTY.localityEn,
        addressRegion: CANONICAL_PROPERTY.regionEn,
        postalCode: CANONICAL_PROPERTY.postalCode,
        addressCountry: 'EG',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: CANONICAL_PROPERTY.coordinates.lat,
        longitude: CANONICAL_PROPERTY.coordinates.lng,
      },
      telephone: CANONICAL_PROPERTY.landline,
      checkinTime: CANONICAL_PROPERTY.checkInTime,
      checkoutTime: CANONICAL_PROPERTY.checkOutTime,
      numberOfRooms: CANONICAL_PROPERTY.totalRooms,
      amenityFeature: CANONICAL_FACILITIES.property.map((f) => ({
        '@type': 'LocationFeatureSpecification',
        name: f.en,
        value: true,
      })),
      sameAs: PLATFORM_REVIEWS.map((r) => r.url).concat([
        'https://www.hostelworld.com/hostels/p/317542/new-midtown/',
        'https://www.facebook.com/midtowncairohotel',
      ]),
      // Single named platform rating only (re-check before go-live — APPENDIX B-2)
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: booking.score,
        bestRating: booking.scale,
        reviewCount: booking.count.replaceAll(',', ''),
      },
      containsPlace: CANONICAL_ROOM_TYPES.map((rt) => ({
        '@type': 'HotelRoom',
        name: rt.nameEn,
        floorSize: {
          '@type': 'QuantitativeValue',
          value: rt.sizeM2,
          unitCode: 'MTK',
        },
        occupancy: {
          '@type': 'QuantitativeValue',
          maxValue: rt.sleeps,
        },
      })),
    };

    const existing = document.getElementById('nm-jsonld');
    const script = existing || document.createElement('script');
    script.id = 'nm-jsonld';
    script.setAttribute('type', 'application/ld+json');
    script.textContent = JSON.stringify(schema);
    if (!existing) {
      document.head.appendChild(script);
    }
  }, [locale]);

  return null;
};
