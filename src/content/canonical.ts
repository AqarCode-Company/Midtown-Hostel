/**
 * Canonical facts for New Midtown (APPENDIX A), conflicts & chosen defaults (APPENDIX B),
 * image slot inventory (APPENDIX D), and pricing/claims constraints (APPENDIX E & F).
 *
 * Never invent facts, prices, emails, or star ratings. Unverified values remain TODO(owner).
 */

export type Locale = 'en' | 'ar';

export interface CanonicalProperty {
  nameEn: string;
  nameAr: string;
  googleNameNote: string; // B-1: Google Maps still displays "Midtown Hostel"
  categoryEn: string; // B-15: Boutique hostel & guesthouse, zero star rating
  categoryAr: string;
  addressEn: string; // B-12, B-25: 4th floor (5th European), Abdeen, Cairo 11613
  addressAr: string;
  postalCode: string; // B-6: 11613 (Trivago 00202 & Google 4280143 rejected)
  streetEn: string; // first line of the address, for structured data
  localityEn: string;
  regionEn: string;
  checkInTime: string; // mirrors the policy.checkIn setting default
  checkOutTime: string; // mirrors the policy.checkOut setting default
  coordinates: { lat: number; lng: number };
  landline: string;
  whatsapp: string;
  whatsappDigits: string;
  email: string | null; // B-18: TODO(owner) — no verified email published yet
  domainPending: string | null; // TODO(owner)
  legacyUrl: string;
  timezone: 'Africa/Cairo';
  baseCurrency: 'EGP';
  totalRooms: number;
}

export const CANONICAL_PROPERTY: CanonicalProperty = {
  nameEn: 'New Midtown',
  nameAr: 'نيو ميدتاون',
  googleNameNote: 'Midtown Hostel (legacy Google Maps listing — B-1)',
  categoryEn: 'Boutique Hostel & Guesthouse · 8 Rooms',
  categoryAr: 'هوستل وبيت ضيافة بوتيك · ٨ غرف',
  addressEn: '8 Gawad Housny St, 4th floor, Abdeen, Cairo 11613, Egypt',
  addressAr: '٨ شارع جواد حسني، الدور الرابع، عابدين، القاهرة ١١٦١٣',
  postalCode: '11613',
  streetEn: '8 Gawad Housny St, 4th floor',
  localityEn: 'Abdeen',
  regionEn: 'Cairo',
  checkInTime: '15:00',
  checkOutTime: '11:00',
  coordinates: { lat: 30.0474282, lng: 31.2429489 },
  landline: '+20 2 2390 0304',
  whatsapp: '+20 10 1709 2217',
  whatsappDigits: '201017092217',
  email: null, // TODO(owner) — unverified directory email excluded per B-18
  domainPending: null, // TODO(owner) — new owner domain before go-live
  legacyUrl: 'https://www.newmidtowncairo.com',
  timezone: 'Africa/Cairo',
  baseCurrency: 'EGP',
  totalRooms: 8,
};

export interface CanonicalRoomType {
  slug: string;
  roomNumber: string;
  nameEn: string;
  nameAr: string;
  sizeM2: number;
  sleeps: number;
  bedSetupEn: string;
  bedSetupAr: string;
  aliases: string[]; // B-8: Trip.com aliases stored internally only
  hasBalcony: boolean;
  hasCityView: boolean;
  featuresEn: string[];
  featuresAr: string[];
  notesEn: string;
  notesAr: string;
  priceFromUsd: number | null; // APPENDIX E: 17 USD only on Budget Single Room; null elsewhere
  sortOrder: number;
}

export const CANONICAL_ROOM_TYPES: CanonicalRoomType[] = [
  {
    slug: 'deluxe-single-room',
    roomNumber: '401',
    nameEn: 'Deluxe Single Room',
    nameAr: 'غرفة ديلوكس فردية',
    sizeM2: 25,
    sleeps: 1,
    bedSetupEn: '1 twin bed',
    bedSetupAr: 'سرير فردي',
    aliases: [],
    hasBalcony: true,
    hasCityView: true,
    featuresEn: ['Air conditioning', 'Private bathroom', 'Balcony & city view', 'Fireplace', 'Minibar', 'Microwave', 'Safe', 'Free WiFi'],
    featuresAr: ['تكييف', 'حمام خاص', 'بلكونة وإطلالة مدينة', 'مدفأة', 'ميني بار', 'ميكروويف', 'خزنة', 'واي فاي مجاني'],
    notesEn: 'Listed on property site with fireplace and city-view balcony.',
    notesAr: 'تضم مدفأة وبلكونة بإطلالة على وسط البلد.',
    priceFromUsd: null,
    sortOrder: 1,
  },
  {
    slug: 'deluxe-double-room-with-balcony',
    roomNumber: '402',
    nameEn: 'Deluxe Double Room with Balcony',
    nameAr: 'ديلوكس مزدوجة ببلكونة',
    sizeM2: 33,
    sleeps: 2,
    bedSetupEn: '2 queen beds', // B-7: Booking lists 2 queen; legacy site lists 2 single
    bedSetupAr: '٢ سرير كوين',
    aliases: ['Romantic Double Room'],
    hasBalcony: true,
    hasCityView: true,
    featuresEn: ['Air conditioning', 'Private bathroom', 'Private balcony', 'Minibar', 'Microwave', 'Safe', 'Privacy curtain & earplugs', 'Free WiFi'],
    featuresAr: ['تكييف', 'حمام خاص', 'بلكونة خاصة', 'ميني بار', 'ميكروويف', 'خزنة', 'ستارة خصوصية وسدادات أذن', 'واي فاي مجاني'],
    notesEn: 'Bed setup uses Booking canonical listing (2 queen; B-7 provisional).',
    notesAr: 'تجهيز الأسرّة حسب Booking (٢ كوين — مبدئي B-7).',
    priceFromUsd: null,
    sortOrder: 2,
  },
  {
    slug: 'triple-room-with-balcony',
    roomNumber: '403',
    nameEn: 'Triple Room with Balcony',
    nameAr: 'ثلاثية ببلكونة',
    sizeM2: 36,
    sleeps: 3,
    bedSetupEn: '1 twin + 1 queen bed',
    bedSetupAr: 'سرير فردي + سرير كوين',
    aliases: [],
    hasBalcony: true,
    hasCityView: true,
    featuresEn: ['Air conditioning', 'Private bathroom', 'Private balcony', 'Heating', 'Minibar', 'Safe', 'Free toiletries', 'Free WiFi'],
    featuresAr: ['تكييف', 'حمام خاص', 'بلكونة خاصة', 'تدفئة', 'ميني بار', 'خزنة', 'مستلزمات استحمام مجانية', 'واي فاي مجاني'],
    notesEn: 'Our largest room at 36 m², suited to small groups or families.',
    notesAr: 'أكبر غرف المكان بمساحة ٣٦ م²، مناسبة للعائلات أو المجموعات الصغيرة.',
    priceFromUsd: null,
    sortOrder: 3,
  },
  {
    slug: 'luxury-quadruple-room',
    roomNumber: '404',
    nameEn: 'Luxury Quadruple Room',
    nameAr: 'غرفة رباعية',
    sizeM2: 35,
    sleeps: 4,
    bedSetupEn: '4 twin beds',
    bedSetupAr: '٤ أسرّة فردية',
    aliases: [],
    hasBalcony: false,
    hasCityView: true,
    featuresEn: ['Air conditioning', 'Private bathroom', '4 individual beds', 'Heating', 'Minibar', 'Safe', 'Shared kitchen access', 'Free WiFi'],
    featuresAr: ['تكييف', 'حمام خاص', '٤ أسرّة فردية', 'تدفئة', 'ميني بار', 'خزنة', 'إمكانية استخدام المطبخ المشترك', 'واي فاي مجاني'],
    notesEn: '35 m² family or group room with four separate twin beds.',
    notesAr: 'غرفة بمساحة ٣٥ م² بأربعة أسرّة فردية مستقلة.',
    priceFromUsd: null,
    sortOrder: 4,
  },
  {
    slug: 'budget-single-room',
    roomNumber: '405',
    nameEn: 'Budget Single Room',
    nameAr: 'فردية اقتصادية',
    sizeM2: 25,
    sleeps: 1,
    bedSetupEn: '1 twin bed',
    bedSetupAr: 'سرير فردي',
    aliases: ['Economy Single Room'],
    hasBalcony: false,
    hasCityView: false,
    featuresEn: ['Air conditioning', 'Private bathroom', 'Telephone', 'Safe', 'Privacy curtain & earplugs', 'Free toiletries', 'Free WiFi'],
    featuresAr: ['تكييف', 'حمام خاص', 'تليفون', 'خزنة', 'ستارة خصوصية وسدادات أذن', 'مستلزمات استحمام مجانية', 'واي فاي مجاني'],
    notesEn: 'Lowest documented public rate starts from $17 USD (TripAdvisor / OTA listings, charged in EGP).',
    notesAr: 'أقل سعر موثق على المنصات يبدأ من ١٧ دولار (ويُحصّل بالجنيه المصري).',
    priceFromUsd: 17, // APPENDIX E & B-17: only documented priceFrom
    sortOrder: 5,
  },
  {
    slug: 'triple-room-with-city-view',
    roomNumber: '406',
    nameEn: 'Triple Room with City View',
    nameAr: 'ثلاثية بإطلالة مدينة',
    sizeM2: 30,
    sleeps: 3,
    bedSetupEn: '3 twin beds',
    bedSetupAr: '٣ أسرّة فردية',
    aliases: ['City Triple Room'],
    hasBalcony: false,
    hasCityView: true,
    featuresEn: ['Air conditioning', 'Private bathroom', 'City view', 'Minibar', 'Microwave', 'Safe', 'Heating', 'Free WiFi'],
    featuresAr: ['تكييف', 'حمام خاص', 'إطلالة مدينة', 'ميني بار', 'ميكروويف', 'خزنة', 'تدفئة', 'واي فاي مجاني'],
    notesEn: '30 m² overlooking downtown Abdeen streets.',
    notesAr: '٣٠ م² مطلة على شوارع وسط البلد في عابدين.',
    priceFromUsd: null,
    sortOrder: 6,
  },
  {
    slug: 'twin-room-with-city-view',
    roomNumber: '407',
    nameEn: 'Twin Room with City View',
    nameAr: 'مزدوجة بإطلالة مدينة',
    sizeM2: 30,
    sleeps: 2,
    bedSetupEn: '2 twin beds',
    bedSetupAr: '٢ سرير فردي',
    aliases: [],
    hasBalcony: false,
    hasCityView: true,
    featuresEn: ['Air conditioning', 'Private bathroom', 'City view', 'Minibar', 'Safe', 'Privacy curtain & earplugs', 'Shared kitchen access', 'Free WiFi'],
    featuresAr: ['تكييف', 'حمام خاص', 'إطلالة مدينة', 'ميني بار', 'خزنة', 'ستارة خصوصية وسدادات أذن', 'إمكانية استخدام المطبخ المشترك', 'واي فاي مجاني'],
    notesEn: '30 m² twin room facing Gawad Housny Street.',
    notesAr: 'غرفة مزدوجة ٣٠ م² مطلة على شارع جواد حسني.',
    priceFromUsd: null,
    sortOrder: 7,
  },
  {
    slug: 'twin-room-with-balcony',
    roomNumber: '408',
    nameEn: 'Twin Room with Balcony',
    nameAr: 'مزدوجة ببلكونة',
    sizeM2: 30,
    sleeps: 2,
    bedSetupEn: '2 twin beds (or 1 twin + 1 full)',
    bedSetupAr: '٢ سرير فردي (أو فردي + مزدوج)',
    aliases: [],
    hasBalcony: true,
    hasCityView: true,
    featuresEn: ['Air conditioning', 'Private bathroom', 'Private balcony', 'Minibar', 'Microwave', 'Safe', 'Heating', 'Free WiFi'],
    featuresAr: ['تكييف', 'حمام خاص', 'بلكونة خاصة', 'ميني بار', 'ميكروويف', 'خزنة', 'تدفئة', 'واي فاي مجاني'],
    notesEn: '30 m² twin setup opening onto a classic wooden-shuttered balcony.',
    notesAr: 'غرفة ٣٠ م² تفتح على بلكونة بشيش خشبي كلاسيكي.',
    priceFromUsd: null,
    sortOrder: 8,
  },
];

export interface PlatformReview {
  id: string;
  platform: string;
  score: string;
  scale: string;
  count: string;
  readAt: string;
  url: string;
  noteEn: string;
  noteAr: string;
  thinChannel: boolean; // B-14
}

export const PLATFORM_REVIEWS: PlatformReview[] = [
  {
    id: 'booking',
    platform: 'Booking.com',
    score: '8.2',
    scale: '10',
    count: '1,175',
    readAt: '2026-12-15',
    url: 'https://www.booking.com/hotel/eg/newmidtown.html',
    noteEn: 'Property listing score (Staff 9.2 · Location 8.9 · Value 8.7 · Cleanliness 8.2 · Comfort 8.2 · Facilities 8.0 · Free WiFi 7.5)',
    noteAr: 'تقييم صفحة الفندق (فريق العمل ٩.٢ · الموقع ٨.٩ · القيمة ٨.٧ · النظافة ٨.٢ · الراحة ٨.٢ · المرافق ٨.٠ · الواي فاي ٧.٥)',
    thinChannel: false,
  },
  {
    id: 'google',
    platform: 'Google Maps',
    score: '4.0',
    scale: '5',
    count: '395',
    readAt: '2026-12-15',
    url: 'https://www.google.com/maps/place/?q=place_id:ChIJvU-01r5AWBQR0LWrl26h0oo',
    noteEn: 'Listed under legacy name Midtown Hostel',
    noteAr: 'معروض بالاسم القديم Midtown Hostel',
    thinChannel: false,
  },
  {
    id: 'tripadvisor',
    platform: 'TripAdvisor',
    score: '3.9',
    scale: '5',
    count: '54',
    readAt: '2026-12-15',
    url: 'https://www.tripadvisor.com/Hotel_Review-g294201-d13497661-Reviews-New_Midtown-Cairo_Cairo_Governorate.html',
    noteEn: '#79 of 292 hotels in Cairo · Location sub-score 3.3',
    noteAr: 'الترتيب #٧٩ من ٢٩٢ في القاهرة · تقييم الموقع الفرعي ٣.٣',
    thinChannel: false,
  },
  {
    id: 'tripcom',
    platform: 'Trip.com',
    score: '5.5',
    scale: '10',
    count: '7',
    readAt: '2026-12-15',
    url: 'https://uk.trip.com/hotels/cairo-hotel-detail-47086864/new-midtown/',
    noteEn: 'Hidden by default (thin sample — B-14)',
    noteAr: 'مخفي افتراضيًا لقلة التقييمات (B-14)',
    thinChannel: true,
  },
  {
    id: 'expedia',
    platform: 'Expedia',
    score: '6.0',
    scale: '10',
    count: '—',
    readAt: '2026-12-15',
    url: 'https://www.expedia.com.tw/en/Cairo-Hotels-New-Midtown-Hotel.h90270277.Hotel-Information',
    noteEn: 'Hidden by default (B-14)',
    noteAr: 'مخفي افتراضيًا (B-14)',
    thinChannel: true,
  },
  {
    id: 'trivago',
    platform: 'Trivago',
    score: '8.2',
    scale: '10',
    count: '~1,500',
    readAt: '2026-12-15',
    url: 'https://www.trivago.com',
    noteEn: 'Aggregated OTA index, hidden by default (B-14)',
    noteAr: 'مؤشر مجمّع مخفي افتراضيًا (B-14)',
    thinChannel: true,
  },
];

export const BOOKING_CATEGORIES = [
  { key: 'staff', labelEn: 'Staff', labelAr: 'فريق العمل', score: '9.2' },
  { key: 'location', labelEn: 'Location', labelAr: 'الموقع', score: '8.9' },
  { key: 'value', labelEn: 'Value', labelAr: 'القيمة مقابل السعر', score: '8.7' },
  { key: 'cleanliness', labelEn: 'Cleanliness', labelAr: 'النظافة', score: '8.2' },
  { key: 'comfort', labelEn: 'Comfort', labelAr: 'الراحة', score: '8.2' },
  { key: 'facilities', labelEn: 'Facilities', labelAr: 'المرافق', score: '8.0' },
  { key: 'wifi', labelEn: 'Free WiFi', labelAr: 'واي فاي مجاني', score: '7.5' },
];

export interface DistanceItem {
  id: string;
  nameEn: string;
  nameAr: string;
  distanceEn: string;
  distanceAr: string;
  modeEn: string;
  modeAr: string;
}

// APPENDIX A & B-13: Tahrir is 1.1 km (never Hostelworld's 300 km typo)
export const CANONICAL_DISTANCES: DistanceItem[] = [
  { id: 'mohamed-naguib', nameEn: 'Mohamed Naguib Metro', nameAr: 'مترو محمد نجيب', distanceEn: '300 m', distanceAr: '٣٠٠ م', modeEn: 'Walk', modeAr: 'مشي' },
  { id: 'attaba', nameEn: 'Attaba Metro', nameAr: 'مترو العتبة', distanceEn: '870 m', distanceAr: '٨٧٠ م', modeEn: 'Walk', modeAr: 'مشي' },
  { id: 'tahrir', nameEn: 'Tahrir Square', nameAr: 'ميدان التحرير', distanceEn: '1.1 km', distanceAr: '١.١ كم', modeEn: 'Walk', modeAr: 'مشي' },
  { id: 'egyptian-museum', nameEn: 'Egyptian Museum', nameAr: 'المتحف المصري', distanceEn: '1.2 km', distanceAr: '١.٢ كم', modeEn: 'Walk', modeAr: 'مشي' },
  { id: 'ramses', nameEn: 'Ramses Station (Misr)', nameAr: 'محطة مصر (رمسيس)', distanceEn: '1.8 km', distanceAr: '١.٨ كم', modeEn: 'Taxi / Metro', modeAr: 'مترو / تاكسي' },
  { id: 'khan-el-khalili', nameEn: 'Khan el-Khalili', nameAr: 'خان الخليلي', distanceEn: '2.2 km', distanceAr: '٢.٢ كم', modeEn: 'Walk / Taxi', modeAr: 'مشي / تاكسي' },
  { id: 'al-azhar', nameEn: 'Al-Azhar Mosque', nameAr: 'جامع الأزهر', distanceEn: '2.3 km', distanceAr: '٢.٣ كم', modeEn: 'Taxi', modeAr: 'تاكسي' },
  { id: 'al-hussein', nameEn: 'Al-Hussein Square', nameAr: 'الحسين', distanceEn: '2.4 km', distanceAr: '٢.٤ كم', modeEn: 'Taxi', modeAr: 'تاكسي' },
  { id: 'cairo-airport', nameEn: 'Cairo International Airport', nameAr: 'مطار القاهرة الدولي', distanceEn: '18.5 km', distanceAr: '١٨.٥ كم', modeEn: 'Paid transfer', modeAr: 'نقل بمقابل' },
  { id: 'sphinx-airport', nameEn: 'Sphinx International Airport', nameAr: 'مطار سفنكس الدولي', distanceEn: '43 km', distanceAr: '٤٣ كم', modeEn: 'Paid transfer', modeAr: 'نقل بمقابل' },
];

export const CANONICAL_FACILITIES = {
  property: [
    { en: '24-hour reception', ar: 'استقبال ٢٤ ساعة' },
    { en: 'Breakfast included (4 styles)', ar: 'فطار متضمن (٤ اختيارات)' },
    { en: 'Free WiFi throughout property', ar: 'واي فاي مجاني في كل المكان' },
    { en: 'Original building lift (to 4th floor)', ar: 'أسانسير للدور الرابع' },
    { en: 'Shared kitchen', ar: 'مطبخ مشترك' },
    { en: 'Shared lounge & TV area', ar: 'صالة مشتركة وتلفزيون' },
    { en: 'Terrace', ar: 'تراس' },
    { en: 'Restaurant & snack bar', ar: 'مطعم وسناك بار' },
    { en: 'Room service & breakfast in room', ar: 'خدمة غرف وفطار في الغرفة' },
    { en: 'Tour desk (3 curated packages)', ar: 'مكتب تورز' },
    { en: 'Paid airport transfer (on request)', ar: 'نقل من المطار (بمقابل وبالطلب)' },
    { en: 'Private parking (reserve ahead)', ar: 'باركنج (بالحجز المسبق)' },
    { en: 'Luggage storage', ar: 'تخزين شنط' },
    { en: 'Daily housekeeping', ar: 'تنظيف يومي' },
    { en: 'Ironing service', ar: 'خدمة كي' },
    { en: 'Currency exchange', ar: 'صرف عملة' },
    { en: 'Soundproof rooms', ar: 'غرف عازلة للصوت' },
    { en: 'Family rooms', ar: 'غرف عائلية' },
    { en: 'Non-smoking property + designated area', ar: 'ممنوع التدخين في الغرف + منطقة مخصصة' },
    { en: '24-hour security, CCTV in common areas, smoke alarms & extinguishers', ar: 'أمن ٢٤ ساعة وكاميرات في المناطق المشتركة وإنذار وطفايات حريق' },
  ],
};

export interface TourPackage {
  id: string;
  slug: string;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  priceMinor: number | null; // APPENDIX A & E: DRAFT with null price until owner configures
  status: 'DRAFT' | 'PUBLISHED';
}

export const CANONICAL_TOURS: TourPackage[] = [
  {
    id: 'airport-transfer',
    slug: 'airport-transfer',
    titleEn: 'Cairo or Sphinx Airport Transfer',
    titleAr: 'توصيل من وإلى مطار القاهرة أو سفنكس',
    summaryEn: 'Direct private car pickup with driver meeting you outside arrivals. Send your flight number and landing time for a confirmed quote.',
    summaryAr: 'سيارة خاصة من باب الوصول بالمطار للفندق مباشرة. ابعتلنا رقم الرحلة وميعاد الوصول لتأكيد السعر.',
    priceMinor: null,
    status: 'DRAFT',
  },
  {
    id: 'giza-pyramids',
    slug: 'giza-pyramids',
    titleEn: 'Giza Pyramids & Sphinx Half-Day',
    titleAr: 'جولة أهرامات الجيزة وأبو الهول',
    summaryEn: 'Private driver and optional licensed guide arranged at reception — transparent rate quoted in advance with zero pressure.',
    summaryAr: 'سائق خاص مع إمكانية توفير مرشد سياحي معتمد من الاستقبال، بسعر واضح مسبقًا وبدون أي إلحاح.',
    priceMinor: null,
    status: 'DRAFT',
  },
  {
    id: 'cairo-full-day',
    slug: 'cairo-full-day',
    titleEn: 'Old Cairo, Citadel & Downtown Full Day',
    titleAr: 'يوم كامل: القاهرة الفاطمية والقلعة ووسط البلد',
    summaryEn: 'Custom route across Islamic Cairo, Coptic Cairo, and Khan el-Khalili tailored around your check-in or departure times.',
    summaryAr: 'جولة مخصصة بين القاهرة الإسلامية والقبطية وخان الخليلي متظبطة على مواعيد وصولك أو سفرك.',
    priceMinor: null,
    status: 'DRAFT',
  },
];

export interface MediaSlot {
  id: string;
  category: string;
  labelEn: string;
  labelAr: string;
  aspect: '16:9' | '4:3' | '3:4' | '3:2' | '1:1' | '21:9';
  requiredCount: number;
  src: string | null; // Only our 4 bespoke generated architectural visuals until owner photography shoot
  provisional: boolean;
  altEn: string;
  altAr: string;
}

// APPENDIX D: 24-slot media inventory (zero Booking/TripAdvisor/Expedia hotlinks)
export const MEDIA_SLOTS: MediaSlot[] = [
  {
    id: 'hero-facade',
    category: 'hero',
    labelEn: '1930s Building Facade (Golden Hour)',
    labelAr: 'واجهة العمارة وقت الغروب',
    aspect: '16:9',
    requiredCount: 2,
    src: '/src/assets/images/hero_cairo_facade_1797330428652.jpg',
    provisional: true,
    altEn: '1930s Belle Epoque limestone apartment facade in downtown Cairo Abdeen at golden hour',
    altAr: 'واجهة عمارة حجرية من ثلاثينيات القرن الماضي في عابدين بوسط البلد وقت الغروب',
  },
  {
    id: 'entrance-stairs-lift',
    category: 'entrance',
    labelEn: 'Street Entrance, 12 Steps & Vintage Lift',
    labelAr: 'باب الشارع، ١٢ درجة، والأسانسير القديم',
    aspect: '3:4',
    requiredCount: 3,
    src: '/src/assets/images/entrance_vintage_lift_1797330431688.jpg',
    provisional: true,
    altEn: 'Old downtown Cairo building hallway showing worn stone entrance steps, wall sconces, and vintage wrought-iron lift',
    altAr: 'مدخل العمارة القديم في وسط البلد يوضح درجات السلم الحجرية والإضاءة والأسانسير الحديدي الكلاسيكي',
  },
  {
    id: 'room-balcony-preview',
    category: 'room-2',
    labelEn: 'High-Ceiling Room with Wooden Balcony Shutters',
    labelAr: 'غرفة بسقف عالي وبلكونة خشبية',
    aspect: '4:3',
    requiredCount: 16,
    src: '/src/assets/images/room_balcony_light_1797330431267.jpg',
    provisional: true,
    altEn: 'Quiet high-ceiling guesthouse room in downtown Cairo with wooden balcony shutters and morning light',
    altAr: 'غرفة هادئة بسقف عالي في وسط البلد مع شيش خشبي للبلكونة وإضاءة صباحية',
  },
  {
    id: 'breakfast-tray',
    category: 'breakfast',
    labelEn: 'Included Breakfast on Balcony Table',
    labelAr: 'صينية الفطار على ترابيزة البلكونة',
    aspect: '4:3',
    requiredCount: 2,
    src: '/src/assets/images/breakfast_balcony_tray_1797330431839.jpg',
    provisional: true,
    altEn: 'Fresh Egyptian and continental breakfast served on a wooden tray beside a downtown Cairo balcony',
    altAr: 'فطار طازج متضمن بالخبز البلدي والبيض والجبن والشاي على ترابيزة بلكونة في وسط البلد',
  },
  {
    id: 'bathroom-natural-light',
    category: 'bathroom',
    labelEn: 'Private Bathroom (Natural Light)',
    labelAr: 'حمام خاص بإضاءة طبيعية',
    aspect: '4:3',
    requiredCount: 2,
    src: null,
    provisional: true,
    altEn: 'Private tiled bathroom with shower/tub and fresh towels — awaiting owner shoot',
    altAr: 'حمام خاص مجهز بمستلزمات الاستحمام — في انتظار جلسة التصوير',
  },
  {
    id: 'lounge-shared',
    category: 'lounge',
    labelEn: 'Shared Lounge & TV Area',
    labelAr: 'الصالة المشتركة ومنطقة التلفزيون',
    aspect: '3:2',
    requiredCount: 1,
    src: null,
    provisional: true,
    altEn: 'Common lounge seating area for guests — awaiting owner shoot',
    altAr: 'صالة الجلوس المشتركة للضيوف — في انتظار جلسة التصوير',
  },
  {
    id: 'kitchen-shared',
    category: 'kitchen',
    labelEn: 'Shared Kitchen',
    labelAr: 'المطبخ المشترك',
    aspect: '3:2',
    requiredCount: 1,
    src: null,
    provisional: true,
    altEn: 'Shared guest kitchen with microwave and kettle — awaiting owner shoot',
    altAr: 'المطبخ المشترك المتاح للضيوف — في انتظار جلسة التصوير',
  },
  {
    id: 'terrace-view',
    category: 'terrace',
    labelEn: 'Terrace',
    labelAr: 'التراس',
    aspect: '3:2',
    requiredCount: 1,
    src: null,
    provisional: true,
    altEn: 'Outdoor terrace area — awaiting owner shoot',
    altAr: 'التراس الخارجي — في انتظار جلسة التصوير',
  },
  {
    id: 'reception-desk',
    category: 'reception',
    labelEn: '24-Hour Reception & Team',
    labelAr: 'الاستقبال ٢٤ ساعة والفريق',
    aspect: '3:2',
    requiredCount: 2,
    src: null,
    provisional: true,
    altEn: '24-hour reception desk (written staff photo consent required) — awaiting owner shoot',
    altAr: 'مكتب الاستقبال ٢٤ ساعة (بموافقة كتابية من الفريق) — في انتظار التصوير',
  },
  {
    id: 'neighbourhood-street',
    category: 'neighbourhood',
    labelEn: 'Gawad Housny St & Mohamed Naguib Metro',
    labelAr: 'شارع جواد حسني ومترو محمد نجيب',
    aspect: '16:9',
    requiredCount: 3,
    src: null,
    provisional: true,
    altEn: 'Gawad Housny Street outside #8 next to the pharmacy and Mohamed Naguib metro entrance 300 m away',
    altAr: 'شارع جواد حسني أمام رقم ٨ بجانب الصيدلية ومدخل مترو محمد نجيب على بعد ٣٠٠ متر',
  },
];

export interface ConflictSettingSeed {
  key: string;
  value: unknown;
  provisional: boolean;
  conflictId: string | null;
  source: string;
}

// APPENDIX B: All 25 conflicts + Appendix E TODO(owner) settings surfaced in Dashboard Settings
export const INITIAL_SETTINGS: ConflictSettingSeed[] = [
  { key: 'brand.name', value: 'New Midtown', provisional: false, conflictId: 'B-1', source: 'Booking · Website · Trip.com · Expedia' },
  { key: 'brand.googleName', value: 'Midtown Hostel', provisional: true, conflictId: 'B-1', source: 'Google Maps (legacy NAP pending unification)' },
  { key: 'brand.category', value: 'Boutique Hostel & Guesthouse (0 stars)', provisional: true, conflictId: 'B-15', source: 'Booking · Hostelworld (rejected Expedia 3.5* & Trivago 4*)' },
  { key: 'reviews.bookingScore', value: { score: 8.2, count: 1175, readAt: '2026-12-15' }, provisional: true, conflictId: 'B-2', source: 'Booking hotel page (reviews page showed 8.6 / 868)' },
  { key: 'reviews.showThinChannels', value: false, provisional: true, conflictId: 'B-14', source: 'Trip.com (5.5/7) & Expedia (6.0) hidden by default' },
  { key: 'policy.checkIn', value: '15:00', provisional: true, conflictId: 'B-3', source: 'Property website (Booking 12:00, Hostelworld 12:00-23:00)' },
  { key: 'policy.checkOut', value: '11:00', provisional: true, conflictId: 'B-3', source: 'Property website (Booking 12:00, Hostelworld 11:30)' },
  { key: 'policy.childrenAllowed', value: true, provisional: true, conflictId: 'B-4', source: 'Booking allows all ages (Hostelworld says not allowed)' },
  { key: 'policy.petsAllowed', value: false, provisional: false, conflictId: null, source: 'Booking · Website' },
  { key: 'policy.freeCancelHours', value: 24, provisional: true, conflictId: 'B-11', source: 'Hostelworld 1 day before; late cancel = 1st night' },
  { key: 'extras.airportTransfer', value: 'PAID_ON_REQUEST', provisional: true, conflictId: 'B-5', source: 'Website + Booking (rejected TripAdvisor "free" claim)' },
  { key: 'property.postalCode', value: '11613', provisional: true, conflictId: 'B-6', source: 'Booking + Website (rejected 00202 & 4280143)' },
  { key: 'property.floorLabel', value: '4th floor (5th storey European counting) + lift', provisional: true, conflictId: 'B-12', source: 'Website + Guest reviews' },
  { key: 'property.distanceTahrirKm', value: 1.1, provisional: true, conflictId: 'B-13', source: 'Website + Trip.com (rejected Hostelworld 300 km typo)' },
  { key: 'claims.wifiSpeed', value: 'Free WiFi throughout property (no Mbps claim)', provisional: true, conflictId: 'B-10', source: 'Booking 7.5 score (rejected Expedia 50+ Mbps claim)' },
  { key: 'contact.email', value: 'TODO(owner)', provisional: true, conflictId: 'B-18', source: 'Unverified directory email excluded until owner confirms' },
  { key: 'contact.ownerDomain', value: 'TODO(owner)', provisional: true, conflictId: 'B-24', source: 'Owner domain + mandatory 301 non-www -> www' },
  { key: 'rates.taxPercent', value: 0, provisional: true, conflictId: 'APPENDIX-E', source: 'TODO(owner) — 0 until owner confirms tax/service %' },
  { key: 'rates.depositPercent', value: 30, provisional: true, conflictId: 'APPENDIX-A', source: 'Sheet plan 30% deposit at booking' },
  { key: 'rates.usdToEgp', value: 50, provisional: true, conflictId: 'APPENDIX-E', source: 'Owner-controlled display FX rate (charged in EGP)' },
  { key: 'promo.returnGuestCode', value: 'TODO(owner)', provisional: true, conflictId: 'APPENDIX-C', source: 'Post-checkout discount code for returning guests' },
  { key: 'i18n.locales', value: ['en', 'ar'], provisional: false, conflictId: 'B-16', source: 'EN default + full AR RTL (fr/de/es/it/el Phase 2 ready)' },
];

export const OWNER_ONBOARDING_TODOS = [
  { id: 'todo-email', labelEn: 'Confirm verified property email address (B-18)', labelAr: 'تأكيد الإيميل الرسمي للمكان (B-18)', settingKey: 'contact.email' },
  { id: 'todo-domain', labelEn: 'Confirm custom domain & SSL redirect (B-24)', labelAr: 'تحديد الدومين الجديد والتحويل الإجباري (B-24)', settingKey: 'contact.ownerDomain' },
  { id: 'todo-rates', labelEn: 'Set EGP nightly rates for all 8 room types (B-17)', labelAr: 'إدخال أسعار الليلة بالجنيه للـ٨ غرف (B-17)', settingKey: 'rates.usdToEgp' },
  { id: 'todo-taxes', labelEn: 'Confirm municipal taxes & service fee % (Appendix E)', labelAr: 'تحديد نسبة الضرايب والرسوم (ملحق E)', settingKey: 'rates.taxPercent' },
  { id: 'todo-checkin', labelEn: 'Confirm 15:00 check-in / 11:00 check-out vs 12:00 (B-3)', labelAr: 'تأكيد مواعيد الدخول ١٥:٠٠ والخروج ١١:٠٠ (B-3)', settingKey: 'policy.checkIn' },
  { id: 'todo-children', labelEn: 'Confirm children policy across Booking & Hostelworld (B-4)', labelAr: 'تأكيد سياسة الأطفال (B-4)', settingKey: 'policy.childrenAllowed' },
  { id: 'todo-photos', labelEn: 'Upload real photography for all 24 Appendix D slots (B-20)', labelAr: 'رفع الصور الحقيقية لـ٢٤ slot بعد جلسة التصوير (B-20)', settingKey: 'media.slots' },
  { id: 'todo-service', labelEn: 'Approve service promises: luggage help, 15m breakfast, 48h review reply', labelAr: 'اعتماد وعود الخدمة: مساعدة الشنط، الفطار في وقته، الرد خلال ٤٨ ساعة', settingKey: 'promo.returnGuestCode' },
];
