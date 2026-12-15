import type { Locale } from './canonical.ts';

export interface Dictionary {
  brand: {
    name: string;
    shortTag: string;
    address: string;
  };
  nav: {
    rooms: string;
    arrival: string;
    facilities: string;
    location: string;
    faq: string;
    book: string;
    guestApp: string;
    staffConsole: string;
    reviews: string;
    tours: string;
    contact: string;
    policies: string;
  };
  theme: {
    label: string;
    light: string;
    dark: string;
    system: string;
  };
  hero: {
    h1: string;
    sub: string;
    ctaPrimary: string;
    ctaSecondary: string;
    checkIn: string;
    checkOut: string;
    adults: string;
    children: string;
    searchBtn: string;
  };
  directStrip: {
    heading: string;
    points: string[];
  };
  whyHere: {
    heading: string;
    points: Array<{ title: string; body: string }>;
  };
  rooms: {
    heading: string;
    sub: string;
    allFilter: string;
    balconyFilter: string;
    cityViewFilter: string;
    guestsLabel: string;
    sortSizeDesc: string;
    sortSizeAsc: string;
    sleeps: string;
    checkAvailability: string;
    fromUsd: string;
    perNight: string;
    chargedInEgp: string;
    bookRoom: string;
    askWhatsapp: string;
    details: string;
    roomAmenitiesNote: string;
  };
  arrival: {
    kicker: string;
    h1: string;
    body: string;
    stepsHeading: string;
    steps: Array<{ title: string; detail: string }>;
    honestNoteTitle: string;
    honestNoteBody: string;
    ctaDoor: string;
    ctaMessage: string;
  };
  breakfast: {
    title: string;
    body: string;
    options: string[];
  };
  booking: {
    title: string;
    steps: [string, string, string, string];
    continueBtn: string;
    backBtn: string;
    selectRoom: string;
    noRateConfigured: string;
    guestDetails: string;
    firstName: string;
    lastName: string;
    phone: string;
    emailOptional: string;
    country: string;
    notes: string;
    extrasHeading: string;
    extraTransfer: string;
    extraLateCheckout: string;
    extraBreakfastEarly: string;
    paymentMethod: string;
    paymobLabel: string;
    cashLabel: string;
    cardPropertyLabel: string;
    breakdownTitle: string;
    nightsLabel: string;
    extrasLabel: string;
    taxesLabel: string;
    taxesUnconfigured: string;
    totalLabel: string;
    depositLabel: string;
    confirmBtn: string;
    confirmedTitle: string;
    bookingCodeLabel: string;
    holdNotice: string;
    downloadIcs: string;
    openGuestApp: string;
    whatHappensNext: string[];
  };
  reviews: {
    heading: string;
    sub: string;
    reviewsCount: string;
    asOf: string;
    bookingBreakdown: string;
    quoteText: string;
    quoteAuthor: string;
    noAveragingNote: string;
  };
  location: {
    heading: string;
    sub: string;
    distancesHeading: string;
    parkingTitle: string;
    parkingBody: string;
    transferTitle: string;
    transferBody: string;
    openMaps: string;
  };
  tours: {
    heading: string;
    sub: string;
    priceOnRequest: string;
    askReception: string;
  };
  faq: {
    heading: string;
    items: Array<{ q: string; a: string }>;
  };
  contact: {
    heading: string;
    sub: string;
    nameLabel: string;
    phoneLabel: string;
    topicLabel: string;
    messageLabel: string;
    sendBtn: string;
    sentOk: string;
    noEmailNote: string;
  };
  policies: {
    heading: string;
    items: Array<{ title: string; value: string }>;
  };
  guestApp: {
    title: string;
    lookupTitle: string;
    lookupSub: string;
    codePlaceholder: string;
    surnamePlaceholder: string;
    unlockBtn: string;
    demoHint: string;
    tabs: { stay: string; arrival: string; requests: string; info: string };
    countdownPrefix: string;
    orderBreakfastTitle: string;
    breakfastTimeLabel: string;
    breakfastTypeLabel: string;
    dietaryLabel: string;
    submitRequestBtn: string;
    quickRequestsTitle: string;
    slaLabel: string;
    hotelInfoTitle: string;
    reviewTitle: string;
    reviewBody: string;
    installBtn: string;
    offlineBanner: string;
  };
  dashboard: {
    title: string;
    signInTitle: string;
    signInSub: string;
    signInBtn: string;
    signOutBtn: string;
    nav: {
      today: string;
      calendar: string;
      reservations: string;
      rates: string;
      rooms: string;
      requests: string;
      media: string;
      reports: string;
      settings: string;
    };
  };
  common: {
    loading: string;
    errorGeneric: string;
    whatsappBtn: string;
    callLandline: string;
    footerNote: string;
  };
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  en: {
    brand: {
      name: 'New Midtown',
      shortTag: '8 Gawad Housny St, 4th floor · Abdeen, Cairo',
      address: '8 Gawad Housny St, 4th floor, Abdeen, Cairo 11613, Egypt',
    },
    nav: {
      rooms: 'Rooms',
      arrival: 'Arrival Guide',
      facilities: 'Facilities',
      location: 'Location',
      faq: 'FAQ',
      book: 'Book Stay',
      guestApp: 'Guest App',
      staffConsole: 'Operations',
      reviews: 'Reviews',
      tours: 'Tours',
      contact: 'Contact',
      policies: 'Policies',
    },
    theme: {
      label: 'Theme',
      light: 'Light',
      dark: 'Dark',
      system: 'System',
    },
    hero: {
      h1: 'A quiet room on a loud street, four floors above downtown Cairo',
      sub: 'Eight rooms, some with private balconies, breakfast included, and a team that answers when you call. Book directly with us and keep the commission out of your bill.',
      ctaPrimary: 'Book your stay',
      ctaSecondary: 'See the rooms',
      checkIn: 'Check-in',
      checkOut: 'Check-out',
      adults: 'Adults',
      children: 'Children',
      searchBtn: 'Check availability',
    },
    directStrip: {
      heading: 'Why book directly with us',
      points: [
        'Best rate we can give',
        'Free cancellation up to 24 hours before arrival',
        'WhatsApp confirmation in minutes',
        'Your money goes to the people who clean your room',
      ],
    },
    whyHere: {
      heading: 'What staying here actually feels like',
      points: [
        {
          title: 'Staff 9.2 on Booking',
          body: '"Great staff, they organized our trip to the pyramids... this is a bargain hotel" — Christopher, Booking.',
        },
        {
          title: 'Location, honestly',
          body: '300 m from Mohamed Naguib metro, 1.1 km from Tahrir Square. The street is busy and dim at night; we tell you exactly how to arrive, with photos, before you get here.',
        },
        {
          title: 'Breakfast included',
          body: 'Continental, full English, vegetarian, or to go. We take a pre-order the night before so it arrives when you asked for it.',
        },
        {
          title: '8 rooms only',
          body: 'Fourth floor of a 1930s downtown building. You are not a room number in a 300-key hotel.',
        },
      ],
    },
    rooms: {
      heading: 'Eight rooms, clearly described',
      sub: 'Every room has air conditioning, a private bathroom, a safe, minibar, microwave, and free WiFi. Floor plans range from 25 m² to 36 m².',
      allFilter: 'All 8 rooms',
      balconyFilter: 'With balcony',
      cityViewFilter: 'City view',
      guestsLabel: 'Guests',
      sortSizeDesc: 'Largest first',
      sortSizeAsc: 'Smallest first',
      sleeps: 'Sleeps',
      checkAvailability: 'Check availability',
      fromUsd: 'From $17 USD',
      perNight: '/ night',
      chargedInEgp: 'Charged in EGP at property FX rate',
      bookRoom: 'Select & Book',
      askWhatsapp: 'Ask on WhatsApp',
      details: 'Room details',
      roomAmenitiesNote: 'Includes privacy curtain & earplugs · Shared kitchen accessible · No television inside bedrooms',
    },
    arrival: {
      kicker: 'Arrival Guide · Read before you land',
      h1: 'How to find us, without surprises',
      body: 'Our door is on the fourth floor of an old downtown building, and the street door is easy to miss. From the street: look for the number 8 next to the pharmacy; walk in and take the stairs or the lift to the fourth floor (fifth storey, European counting).',
      stepsHeading: 'Step-by-step from Gawad Housny Street',
      steps: [
        {
          title: '01. Find #8 next to the pharmacy',
          detail: '8 Gawad Housny St is 300 m from Mohamed Naguib Metro. Look for the entrance archway right beside the street pharmacy.',
        },
        {
          title: '02. Twelve entrance steps (no handrail)',
          detail: 'Inside the street door there are 12 stone steps without a handrail, and lighting is dim late at night. Watch your footing or call us before stepping in.',
        },
        {
          title: '03. Original lift or stairs to the 4th floor',
          detail: 'The building lift is original to the building: it works, it is small, and it is slow. Press 4 (5th storey by European counting).',
        },
        {
          title: '04. Free luggage help at any hour',
          detail: 'Reception is staffed 24 hours. Message us on WhatsApp when you are 10 minutes away and someone will come down to carry your bags free of charge.',
        },
      ],
      honestNoteTitle: 'Why we share these building notes up front',
      honestNoteBody: 'The entrance has 12 steps with no handrail and dim night lighting, and the vintage lift is small and slow. Knowing this before arriving—plus messaging us 10 minutes ahead for free luggage help—turns a confusing downtown arrival into a smooth one.',
      ctaDoor: 'I am at the door (WhatsApp)',
      ctaMessage: 'Hello New Midtown, I am arriving at 8 Gawad Housny St now and need assistance at the entrance.',
    },
    breakfast: {
      title: 'Breakfast is included',
      body: 'Continental, full English, vegetarian, or to go. Pre-order the night before and tell us the time: if it is late, tell us and we will fix it that morning.',
      options: ['Continental', 'Full English', 'Vegetarian', 'To go (early box)'],
    },
    booking: {
      title: 'Direct Booking',
      steps: ['Dates & Guests', 'Room & Rate', 'Details & Extras', 'Confirm & Pay'],
      continueBtn: 'Continue',
      backBtn: 'Back',
      selectRoom: 'Choose room',
      noRateConfigured: 'Direct EGP rate pending owner setup — request quote or hold below',
      guestDetails: 'Guest details',
      firstName: 'First name',
      lastName: 'Surname (used for Guest App access)',
      phone: 'WhatsApp / Mobile phone',
      emailOptional: 'Email (optional)',
      country: 'Country',
      notes: 'Arrival time or special notes',
      extrasHeading: 'Optional add-ons',
      extraTransfer: 'Airport transfer (paid, confirmed by WhatsApp)',
      extraLateCheckout: 'Late check-out request (subject to availability)',
      extraBreakfastEarly: 'Early breakfast-to-go box',
      paymentMethod: 'Payment method',
      paymobLabel: 'Online card / wallet (Paymob · 30% deposit)',
      cashLabel: 'Pay cash on arrival (EGP / card at desk)',
      cardPropertyLabel: 'Card at property (Visa / Mastercard / Maestro / JCB)',
      breakdownTitle: 'Price breakdown',
      nightsLabel: 'nights',
      extrasLabel: 'Extras',
      taxesLabel: 'Taxes & fees',
      taxesUnconfigured: 'Confirmed at checkout (0% currently configured)',
      totalLabel: 'Total',
      depositLabel: '30% booking deposit',
      confirmBtn: 'Complete reservation',
      confirmedTitle: 'Reservation confirmed',
      bookingCodeLabel: 'Booking code',
      holdNotice: 'Room inventory is protected with a 15-minute reservation hold during checkout.',
      downloadIcs: 'Add to calendar (.ics)',
      openGuestApp: 'Open Guest App (PWA)',
      whatHappensNext: [
        'Save your booking code and surname to unlock the Guest App anytime.',
        'Check-in starts at 15:00; reception is staffed 24 hours.',
        'Message us on WhatsApp 10 minutes before arrival for free luggage help at the 12 entrance steps.',
      ],
    },
    reviews: {
      heading: 'Independent platform ratings',
      sub: 'We display each platform separately with its exact review count and verification date—never averaged or rounded together.',
      reviewsCount: 'reviews',
      asOf: 'Verified as of',
      bookingBreakdown: 'Booking.com category breakdown',
      quoteText: '"Great staff, they organized our trip to the pyramids... this is a bargain hotel"',
      quoteAuthor: 'Christopher · Booking.com',
      noAveragingNote: 'Ratings are never blended across platforms. Thin-sample channels (Trip.com, Expedia) remain hidden unless enabled in Settings.',
    },
    location: {
      heading: 'Abdeen, Downtown Cairo',
      sub: '30.0474282, 31.2429489 · Real measured distances from 8 Gawad Housny St.',
      distancesHeading: 'Measured distances',
      parkingTitle: 'Private parking',
      parkingBody: 'Private parking is available nearby; message us before arrival so we can hold a space.',
      transferTitle: 'Airport transfer',
      transferBody: 'Paid transfer on request from Cairo International (18.5 km) or Sphinx Airport (43 km). Send your flight number for a quote.',
      openMaps: 'Open coordinates in Google Maps',
    },
    tours: {
      heading: 'Desk tours & airport transfers',
      sub: 'Three curated packages arranged by our reception team—never pushed or upsold.',
      priceOnRequest: 'Price confirmed on request',
      askReception: 'Request via WhatsApp',
    },
    faq: {
      heading: 'Frequently asked questions',
      items: [
        { q: 'What time is check-in and check-out?', a: 'Check-in from 15:00, check-out by 11:00. Tell us if you arrive late; reception is staffed 24 hours.' },
        { q: 'Is breakfast included?', a: 'Yes, continental, full English, vegetarian or to go.' },
        { q: 'How far is Tahrir Square?', a: '1.1 km. Mohamed Naguib metro is 300 m away.' },
        { q: 'Do you have an airport transfer?', a: 'Yes, on request and for an extra charge. Send your flight number and arrival time and we will quote you.' },
        { q: 'Is there a lift?', a: 'Yes, an original lift to the fourth floor. There are 12 steps at the street entrance; we help with luggage if you message us.' },
        { q: 'Do you have parking?', a: 'Private parking is available; ask us before you arrive so we can hold a place.' },
        { q: 'Are children allowed?', a: 'Yes, all ages are welcome.' },
        { q: 'Can I pay by card?', a: 'Cash at the property, or Visa, Mastercard, Maestro and JCB. Online payment is available when you book here.' },
        { q: 'Is there a kitchen?', a: 'Yes, a shared kitchen and a shared lounge.' },
        { q: 'Do you run tours?', a: 'Yes, three packages (airport, pyramids, full day). Prices are confirmed at booking, and we will never push you to buy one.' },
        { q: 'What is your cancellation policy?', a: 'Free up to 24 hours before arrival; after that the first night is charged.' },
        { q: 'Is the WiFi fast?', a: 'It is free everywhere in the building. If it is slow during your stay, tell reception and we will move you or fix it.' },
      ],
    },
    contact: {
      heading: 'Talk directly with reception',
      sub: 'Available 24 hours on WhatsApp or landline. Direct contact keeps commissions out of your stay.',
      nameLabel: 'Your name',
      phoneLabel: 'Phone or WhatsApp',
      topicLabel: 'Topic',
      messageLabel: 'Message',
      sendBtn: 'Send message to reception',
      sentOk: 'Message logged at reception. For urgent arrival help, tap WhatsApp below.',
      noEmailNote: 'Direct email address is pending owner verification (B-18). Use this form, WhatsApp, or landline.',
    },
    policies: {
      heading: 'House Policies',
      items: [
        { title: 'Check-in & Check-out', value: 'Check-in from 15:00 · Check-out by 11:00 (24h reception)' },
        { title: 'Cancellation', value: 'Free cancellation up to 24 hours before arrival; first night charged afterwards' },
        { title: 'Children', value: 'All ages welcome (B-4 provisional default)' },
        { title: 'Pets', value: 'Pets are not allowed' },
        { title: 'Smoking', value: 'Non-smoking rooms & indoor spaces; designated smoking area available' },
        { title: 'Payment methods', value: 'Cash on arrival, Visa, Mastercard, Maestro, JCB, or online via Paymob' },
      ],
    },
    guestApp: {
      title: 'Guest Companion',
      lookupTitle: 'Open your stay',
      lookupSub: 'Enter your 6-character booking code and surname from your confirmation message.',
      codePlaceholder: 'e.g. NM2026',
      surnamePlaceholder: 'e.g. Hassan',
      unlockBtn: 'Open my stay',
      demoHint: 'Try demo stay: code NM2026, surname Hassan',
      tabs: { stay: 'My Stay', arrival: 'Arrival', requests: 'Requests', info: 'Info' },
      countdownPrefix: 'Check-in',
      orderBreakfastTitle: 'Pre-order included breakfast',
      breakfastTimeLabel: 'Morning delivery time',
      breakfastTypeLabel: 'Breakfast style',
      dietaryLabel: 'Dietary notes',
      submitRequestBtn: 'Send to reception',
      quickRequestsTitle: 'Other requests',
      slaLabel: 'Target response',
      hotelInfoTitle: 'Property info & local tips',
      reviewTitle: 'How was your stay?',
      reviewBody: 'After check-out, leave an honest review directly on Google Maps or TripAdvisor.',
      installBtn: 'Install Guest App',
      offlineBanner: 'Offline mode — Arrival guide & cached stay info remain available.',
    },
    dashboard: {
      title: 'Operations Console',
      signInTitle: 'Staff sign-in required',
      signInSub: 'Sign in with your authorized Google account to manage reservations, rates, requests, and property settings.',
      signInBtn: 'Sign in with Google',
      signOutBtn: 'Sign out',
      nav: {
        today: 'Today',
        calendar: 'Calendar',
        reservations: 'Reservations',
        rates: 'Rates & Inventory',
        rooms: 'Rooms',
        requests: 'Requests & Maintenance',
        media: 'Media Slots (24)',
        reports: 'Reports',
        settings: 'Settings & B-1..25',
      },
    },
    common: {
      loading: 'Loading...',
      errorGeneric: 'Something went wrong. Please try again.',
      whatsappBtn: 'WhatsApp',
      callLandline: 'Call Landline',
      footerNote: 'New Midtown · 8 Gawad Housny St, 4th floor, Abdeen, Cairo 11613 · Independent direct site',
    },
  },
  ar: {
    brand: {
      name: 'نيو ميدتاون',
      shortTag: '٨ شارع جواد حسني، الدور الرابع · عابدين، القاهرة',
      address: '٨ شارع جواد حسني، الدور الرابع، عابدين، القاهرة ١١٦١٣',
    },
    nav: {
      rooms: 'الأوض',
      arrival: 'إزاي توصلنا',
      facilities: 'المرافق',
      location: 'الموقع',
      faq: 'أسئلة شائعة',
      book: 'احجز إقامتك',
      guestApp: 'تطبيق الضيف',
      staffConsole: 'إدارة الفندق',
      reviews: 'التقييمات',
      tours: 'الجولات',
      contact: 'تواصل معنا',
      policies: 'السياسات',
    },
    theme: {
      label: 'المظهر',
      light: 'فاتح',
      dark: 'داكن',
      system: 'تلقائي',
    },
    hero: {
      h1: 'أوضة هادية في وسط البلد',
      sub: 'تمن أوض، بلكونات، فطار متضمن، وناس بترد عليك لما تحتاج. احجز من هنا مباشرة بدل ما تدفع عمولة لموقع تاني.',
      ctaPrimary: 'احجز إقامتك',
      ctaSecondary: 'شوف الأوض',
      checkIn: 'تاريخ الوصول',
      checkOut: 'تاريخ المغادرة',
      adults: 'البالغين',
      children: 'الأطفال',
      searchBtn: 'تحقق من التوافر',
    },
    directStrip: {
      heading: 'ليه تحجز مباشرة من هنا',
      points: [
        'أحسن سعر نقدر نقدمه',
        'إلغاء مجاني لحد ٢٤ ساعة قبل الوصول',
        'تأكيد على واتساب في دقايق',
        'فلوسك بتروح للناس اللي بتنضف أوضتك',
      ],
    },
    whyHere: {
      heading: 'ليه الضيوف بيختاروا المكان ده',
      points: [
        {
          title: 'فريق بيقيّم ٩.٢ على Booking',
          body: '«فريق عمل رائع، نظموا لنا رحلة للأهرامات... فندق بقيمة ممتازة» — كريستوفر، Booking.',
        },
        {
          title: 'موقع وسط البلد بصراحة',
          body: 'على ٣٠٠ متر من مترو محمد نجيب و١.١ كم من ميدان التحرير. الشارع زحمة ونوره هادي بالليل؛ بنشرحلك الطريق بالصور قبل ما توصل.',
        },
        {
          title: 'فطار متضمن في معاده',
          body: 'كونتيننتال أو إنجليزي كامل أو نباتي أو سفري. بتطلبه قبلها بيوم وبيوصلك في الوقت اللي حددته.',
        },
        {
          title: '٨ أوض بس',
          body: 'في الدور الرابع من عمارة قديمة في عابدين. إنت مش مجرد رقم أوضة في فندق من ٣٠٠ غرفة.',
        },
      ],
    },
    rooms: {
      heading: 'تمن أوض بوصف واضح وصريح',
      sub: 'كل أوضة فيها تكييف، حمام خاص، خزنة، ميني بار، ميكروويف، وواي فاي مجاني. المساحات من ٢٥ م² لحد ٣٦ م².',
      allFilter: 'كل الأوض (٨)',
      balconyFilter: 'ببلكونة',
      cityViewFilter: 'إطلالة مدينة',
      guestsLabel: 'الأفراد',
      sortSizeDesc: 'الأكبر مساحة',
      sortSizeAsc: 'الأصغر مساحة',
      sleeps: 'تسع حتى',
      checkAvailability: 'تحقق من التوافر',
      fromUsd: 'من $17 دولار',
      perNight: '/ ليلة',
      chargedInEgp: 'التحصيل بالجنيه المصري وفق سعر الصرف المعتمد',
      bookRoom: 'اختار واحجز',
      askWhatsapp: 'اسأل على واتساب',
      details: 'تفاصيل الأوضة',
      roomAmenitiesNote: 'تشمل ستارة خصوصية وسدادات أذن · مطبخ مشترك متاح · مفيش تليفزيون جوه الأوض',
    },
    arrival: {
      kicker: 'دليل الوصول · اقرأه قبل ما تتحرك',
      h1: 'إزاي توصلنا من غير مفاجآت',
      body: 'بابنا في الدور الرابع في عمارة قديمة في وسط البلد، وباب الشارع سهل إنه يتوه منك. من الشارع: دوّر على رقم ٨ جنب الصيدلية، ادخل واطلع السلالم أو الأسانسير للدور الرابع (الطابق الخامس بالعدّ الأوروبي).',
      stepsHeading: 'خطوة بخطوة من شارع جواد حسني',
      steps: [
        {
          title: '٠١. دوّر على رقم ٨ جنب الصيدلية',
          detail: 'العمارة على بعد ٣٠٠ متر من مترو محمد نجيب. مدخل العمارة لازق في الصيدلية على شارع جواد حسني.',
        },
        {
          title: '٠٢. المدخل فيه ١٢ درجة من غير درابزين',
          detail: 'أول ما تدخل باب الشارع هتلاقي ١٢ درجة سلم من غير درابزين والنور ضعيف بالليل. خد بالك أو كلمنا قبل ما تدخل.',
        },
        {
          title: '٠٣. أسانسير العمارة القديم للدور الرابع',
          detail: 'الأسانسير قديم من أيام العمارة: شغال، صغير، وبطيء. اضغط الدور ٤ (الطابق الخامس بالعدّ الأوروبي).',
        },
        {
          title: '٠٤. مساعدة مجانية في الشنط ٢٤ ساعة',
          detail: 'لو جاي بشنط تقيلة، ابعتلنا على واتساب قبلها بعشر دقايق وحد ينزل يساعدك يشيلها، ومن غير أي فلوس.',
        },
      ],
      honestNoteTitle: 'ليه بنحكيلك تفاصيل العمارة قبل ما تيجي',
      honestNoteBody: 'المدخل فيه ١٢ درجة من غير درابزين وإضاءة ليلية هادية، والأسانسير قديم وبطيء. معرفتك بالكلام ده مسبقًا وتواصلك معانا قبلها بـ١٠ دقايق بيخلوا وصولك سلس ومن غير مفاجآت.',
      ctaDoor: 'أنا على الباب (واتساب)',
      ctaMessage: 'أهلاً نيو ميدتاون، أنا وصلت قدام رقم ٨ شارع جواد حسني ومحتاج مساعدة عند المدخل.',
    },
    breakfast: {
      title: 'الفطار متضمن في الإقامة',
      body: 'كونتيننتال، إنجليزي كامل، نباتي، أو سفري. اطلبه من الليلة اللي قبلها وحدد الساعة. لو اتأخر، قولنا ونصلحه في نفس الصباح.',
      options: ['كونتيننتال', 'إنجليزي كامل', 'نباتي', 'سفري (للخروج بدري)'],
    },
    booking: {
      title: 'الحجز المباشر',
      steps: ['التواريخ والأفراد', 'اختيار الأوضة', 'البيانات والإضافات', 'التأكيد والدفع'],
      continueBtn: 'التالي',
      backBtn: 'رجوع',
      selectRoom: 'اختار الأوضة',
      noRateConfigured: 'السعر المباشر بالجنيه بيتأكد من الاستقبال — تقدر تحجز مبدئيًا أو تسألنا',
      guestDetails: 'بيانات الضيف',
      firstName: 'الاسم الأول',
      lastName: 'اسم العائلة (مطلوب لفتح تطبيق الضيف)',
      phone: 'رقم الموبايل / واتساب',
      emailOptional: 'الإيميل (اختياري)',
      country: 'البلد',
      notes: 'وقت الوصول المتوقع أو ملاحظات',
      extrasHeading: 'إضافات اختيارية',
      extraTransfer: 'توصيل من المطار (بمقابل، بيتأكد على واتساب)',
      extraLateCheckout: 'مغادرة متأخرة (حسب التوافر)',
      extraBreakfastEarly: 'تجهيز علبة فطار سفري مبكر',
      paymentMethod: 'طريقة الدفع',
      paymobLabel: 'دفع أونلاين بالبطاقة أو المحفظة (Paymob · عربون ٣٠٪)',
      cashLabel: 'كاش عند الوصول',
      cardPropertyLabel: 'بطاقة في الاستقبال (فيزا / ماستركارد / مايسترو / JCB)',
      breakdownTitle: 'ملخص التكلفة',
      nightsLabel: 'ليالي',
      extrasLabel: 'الإضافات',
      taxesLabel: 'الضرايب والرسوم',
      taxesUnconfigured: 'تتأكد عند الدفع (٠٪ مضبوط حاليًا)',
      totalLabel: 'الإجمالي',
      depositLabel: 'عربون ٣٠٪ عند الحجز',
      confirmBtn: 'تأكيد الحجز',
      confirmedTitle: 'تم تأكيد حجزك',
      bookingCodeLabel: 'كود الحجز',
      holdNotice: 'يتم حجز الأوضة مؤقتًا لمدة ١٥ دقيقة أثناء إتمام خطواتك لمنع أي حجز مزدوج.',
      downloadIcs: 'أضف للتقويم (.ics)',
      openGuestApp: 'افتح تطبيق الضيف',
      whatHappensNext: [
        'احتفظ بكود الحجز واسم العائلة لفتح تطبيق الضيف في أي وقت.',
        'ميعاد الدخول من ١٥:٠٠ والاستقبال شغال ٢٤ ساعة.',
        'ابعتلنا على واتساب قبل وصولك بـ١٠ دقايق لمساعدتك في الشنط عند الـ١٢ درجة.',
      ],
    },
    reviews: {
      heading: 'تقييمات المنصات المستقلة',
      sub: 'بنعرض كل منصة لوحدها برقمها وعدد تقييماتها وتاريخ القراءة، وممنوع تمامًا دمج الأرقام أو تقريبها.',
      reviewsCount: 'تقييم',
      asOf: 'تاريخ القراءة',
      bookingBreakdown: 'تفاصيل تقييم Booking.com',
      quoteText: '«فريق عمل ممتاز، نظموا لنا رحلة الأهرامات... مكان بقيمة حقيقية مقابل السعر»',
      quoteAuthor: 'كريستوفر · Booking.com',
      noAveragingNote: 'لا يتم دمج التقييمات أبدًا. المنصات ذات التقييمات القليلة (Trip.com وExpedia) مخفية افتراضيًا.',
    },
    location: {
      heading: 'عابدين، وسط البلد — القاهرة',
      sub: 'إحداثيات 30.0474282, 31.2429489 · مسافات مقاسة بالأرقام من ٨ شارع جواد حسني.',
      distancesHeading: 'المسافات المقاسة',
      parkingTitle: 'باركنج خاص',
      parkingBody: 'يتوفر ركن سيارات خاص بالطلب؛ قولنا قبل ما توصل عشان نحجزلك مكان.',
      transferTitle: 'النقل من المطار',
      transferBody: 'خدمة توصيل بمقابل من مطار القاهرة (١٨.٥ كم) أو مطار سفنكس (٤٣ كم). ابعت رقم الرحلة لمعرفة السعر.',
      openMaps: 'افتح الإحداثيات على خرائط جوجل',
    },
    tours: {
      heading: 'باقات الجولات والنقل',
      sub: 'تلات باقات بينظمها الاستقبال — أسعارها بتتأكد عند الطلب من غير أي ضغط عليك.',
      priceOnRequest: 'السعر عند الطلب',
      askReception: 'اسأل على واتساب',
    },
    faq: {
      heading: 'الأسئلة الشائعة',
      items: [
        { q: 'مواعيد الدخول والخروج إيه؟', a: 'الدخول من ١٥:٠٠ والخروج حتى ١١:٠٠. لو هتوصل متأخر بلغنا، الاستقبال شغال ٢٤ ساعة.' },
        { q: 'هل الفطار متضمن؟', a: 'أيوه، فطار كونتيننتال أو إنجليزي كامل أو نباتي أو سفري.' },
        { q: 'ميدان التحرير يبعد قد إيه؟', a: '١.١ كم، ومحطة مترو محمد نجيب على بعد ٣٠٠ متر.' },
        { q: 'في توصيل من المطار؟', a: 'أيوه، بمقابل وبالطلب. ابعتلنا رقم الرحلة وميعاد الوصول وهنبعتلك التكلفة.' },
        { q: 'هل في أسانسير؟', a: 'أيوه، أسانسير قديم بيوصل للدور الرابع. مدخل العمارة فيه ١٢ درجة سلم، وبننزل نساعدك في الشنط لما تكلمنا.' },
        { q: 'هل في باركنج؟', a: 'يتوفر باركنج خاص بالطلب المسبق قبل الوصول.' },
        { q: 'هل الأطفال مسموح بيهم؟', a: 'أيوه، كل الأعمار مسموح بيها.' },
        { q: 'أقدر أدفع بالفيزا؟', a: 'تقدر تدفع كاش عند الوصول أو فيزا وماستركارد ومايسترو وJCB، وكمان متاح الدفع أونلاين وقت الحجز.' },
        { q: 'في مطبخ متاح؟', a: 'أيوه، في مطبخ مشترك وصالة مشتركة للضيوف.' },
        { q: 'بتنظموا رحلات سياحية؟', a: 'أيوه، تلات باقات (المطار، الأهرامات، يوم كامل) بتتأكد أسعارها عند الحجز ومن غير أي إلحاح.' },
        { q: 'إيه سياسة الإلغاء؟', a: 'الإلغاء مجاني لحد ٢٤ ساعة قبل الوصول، وبعد كده بيتخصم أول ليلة.' },
        { q: 'الواي فاي شغال كويس؟', a: 'الواي فاي مجاني في كل المكان. لو واجهت بطء في أوضتك بلغ الاستقبال وهنحلها أو ننقللك.' },
      ],
    },
    contact: {
      heading: 'كلم الاستقبال مباشرة',
      sub: 'الاستقبال متاح ٢٤ ساعة على واتساب أو الأرضي.',
      nameLabel: 'الاسم',
      phoneLabel: 'رقم الموبايل أو واتساب',
      topicLabel: 'الموضوع',
      messageLabel: 'الرسالة',
      sendBtn: 'ابعت للاستقبال',
      sentOk: 'رسالتك وصلت للاستقبال. للمساعدة الفورية عند الوصول اضغط واتساب.',
      noEmailNote: 'الإيميل الرسمي قيد التأكيد من المالك (B-18). استخدم الفورم أو واتساب أو التليفون الأرضي.',
    },
    policies: {
      heading: 'سياسات المكان',
      items: [
        { title: 'الدخول والخروج', value: 'الدخول من ١٥:٠٠ · الخروج حتى ١١:٠٠ (استقبال ٢٤ ساعة)' },
        { title: 'الإلغاء', value: 'مجاني لحد ٢٤ ساعة قبل الوصول، وبعدها أول ليلة' },
        { title: 'الأطفال', value: 'كل الأعمار مسموح بها (افتراضي مبدئي B-4)' },
        { title: 'الحيوانات الأليفة', value: 'غير مسموح باصطحاب الحيوانات' },
        { title: 'التدخين', value: 'ممنوع في الغرف والأماكن المغلقة، وتوجد منطقة مخصصة للتدخين' },
        { title: 'الدفع', value: 'كاش عند الوصول أو فيزا / ماستركارد / مايسترو / JCB أو أونلاين عبر Paymob' },
      ],
    },
    guestApp: {
      title: 'تطبيق الضيف',
      lookupTitle: 'افتح إقامتك',
      lookupSub: 'اكتب كود الحجز واسم العائلة اللي وصلوك في رسالة التأكيد.',
      codePlaceholder: 'مثال: NM2026',
      surnamePlaceholder: 'مثال: Hassan',
      unlockBtn: 'دخول للإقامة',
      demoHint: 'حجز تجريبي جاهز: الكود NM2026 واسم العائلة Hassan',
      tabs: { stay: 'إقامتي', arrival: 'الوصول', requests: 'طلباتي', info: 'معلومات' },
      countdownPrefix: 'ميعاد الدخول',
      orderBreakfastTitle: 'اطلب الفطار المتضمن مسبقًا',
      breakfastTimeLabel: 'الساعة المطلوبة',
      breakfastTypeLabel: 'نوع الفطار',
      dietaryLabel: 'ملاحظات الأكل',
      submitRequestBtn: 'ابعت للاستقبال',
      quickRequestsTitle: 'طلبات أثناء الإقامة',
      slaLabel: 'الاستجابة المتوقعة',
      hotelInfoTitle: 'معلومات المكان والنصايح',
      reviewTitle: 'إقامتك كانت عاملة إزاي؟',
      reviewBody: 'بعد الخروج، شارك تقييمك الصادق مباشرة على خرائط جوجل أو TripAdvisor.',
      installBtn: 'تثبيت التطبيق',
      offlineBanner: 'وضع الأوفلاين — دليل الوصول وبيانات حجزك المحفوظة شغالين.',
    },
    dashboard: {
      title: 'لوحة التشغيل',
      signInTitle: 'تسجيل دخول فريق العمل',
      signInSub: 'سجّل بحساب جوجل المعتمد لإدارة الحجوزات والأسعار والطلبات وإعدادات الفندق.',
      signInBtn: 'دخول بحساب Google',
      signOutBtn: 'تسجيل خروج',
      nav: {
        today: 'اليوم',
        calendar: 'التقويم',
        reservations: 'الحجوزات',
        rates: 'الأسعار والتوافر',
        rooms: 'الغرف والنظافة',
        requests: 'الطلبات والصيانة',
        media: 'مكتبة الصور (٢٤)',
        reports: 'التقارير',
        settings: 'الإعدادات والتعارضات',
      },
    },
    common: {
      loading: 'جاري التحميل...',
      errorGeneric: 'حصلت مشكلة، جرب تاني.',
      whatsappBtn: 'واتساب',
      callLandline: 'اتصل بالأرضي',
      footerNote: 'نيو ميدتاون · ٨ شارع جواد حسني، الدور الرابع، عابدين، القاهرة ١١٦١٣',
    },
  },
};
