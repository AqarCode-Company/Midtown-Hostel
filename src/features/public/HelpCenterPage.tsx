import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  ExternalLink,
  HelpCircle,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Smartphone,
} from 'lucide-react';
import { CANONICAL_DISTANCES, CANONICAL_PROPERTY } from '../../content/canonical.ts';
import { useApp } from '../../context/AppContext.tsx';
import { Reveal } from '../../components/MotionPrimitives.tsx';
import { NewMidtownMap } from '../../components/NewMidtownMap.tsx';
import {
  Accordion,
  Button,
  Card,
  Checkbox,
  CopyButton,
  EmptyState,
  Input,
  Progress,
  SegmentedTabs,
} from '../../components/ui/index.ts';

type HelpCategory = 'all' | 'arrival' | 'rooms' | 'booking' | 'transit';

interface HelpArticle {
  id: string;
  category: Exclude<HelpCategory, 'all'>;
  qEn: string;
  qAr: string;
  aEn: string;
  aAr: string;
}

const CHECKLIST_KEY = 'nm-arrival-checklist-v1';

export const HelpCenterPage: React.FC = () => {
  const { locale, t, navigate } = useApp();
  const isAr = locale === 'ar';
  const ArrowDir = isAr ? ArrowLeft : ArrowRight;

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<HelpCategory>('all');
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(CHECKLIST_KEY);
      return saved ? JSON.parse(saved) : ['checkin'];
    } catch {
      return ['checkin'];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checkedIds));
    } catch {
      // ignore quota errors
    }
  }, [checkedIds]);

  const checklistItems = useMemo(
    () => [
      {
        id: 'checkin',
        label: isAr
          ? 'تأكيد مواعيد الوصول: الدخول من ١٥:٠٠ والمغادرة حتى ١١:٠٠ (الاستقبال ٢٤ ساعة)'
          : 'Confirm arrival timing: check-in from 15:00, check-out by 11:00 (24h reception)',
      },
      {
        id: 'landmark',
        label: isAr
          ? 'حفظ علامة المدخل: رقم ٨ شارع جواد حسني بجوار الصيدلية، الدور الرابع (١٢ درجة سلم + أسانسير قديم)'
          : 'Save entrance landmark: 8 Gawad Housny St next to the pharmacy, 4th floor (12 steps + vintage lift)',
      },
      {
        id: 'luggage',
        label: isAr
          ? 'مراسلة واتساب قبل الوصول بـ١٠ دقايق لطلب مساعدة مجانية في حمل الشنط'
          : 'Message WhatsApp 10 minutes before arrival for free luggage assistance on the steps',
      },
      {
        id: 'code',
        label: isAr
          ? 'الاحتفاظ بكود الحجز واسم العائلة لفتح تطبيق الضيف (/app) وطلب الإفطار'
          : 'Keep booking code and surname handy to unlock the Guest App (/app) and breakfast pre-order',
      },
      {
        id: 'breakfast',
        label: isAr
          ? 'تجهيز اختيار الفطار المتضمن (كونتيننتال، إنجليزي كامل، نباتي، أو سفري مبكر)'
          : 'Decide breakfast preference (Continental, Full English, Vegetarian, or Early To-Go box)',
      },
    ],
    [isAr],
  );

  const articles: HelpArticle[] = useMemo(() => {
    const categorizer = (idx: number): Exclude<HelpCategory, 'all'> => {
      if ([0, 7, 10].includes(idx)) return 'booking';
      if ([2, 3, 4, 5].includes(idx)) return 'arrival';
      if ([1, 6, 8, 11].includes(idx)) return 'rooms';
      return 'transit';
    };
    const base = t.faq.items.map((item, idx) => ({
      id: `faq-help-${idx}`,
      category: categorizer(idx),
      qEn: item.q,
      qAr: item.q,
      aEn: item.a,
      aAr: item.a,
    }));

    const extra: HelpArticle[] = [
      {
        id: 'extra-guest-app',
        category: 'booking',
        qEn: 'How do I unlock the Guest Stay App (/app)?',
        qAr: 'إزاي أفتح تطبيق الضيف (/app)؟',
        aEn: 'Go to /app and enter your 6-character booking code plus your surname exactly as entered during booking (demo: NM2026 / Hassan).',
        aAr: 'افتح صفحة /app واكتب كود الحجز المكون من ٦ حروف مع اسم العائلة كما سجلته وقت الحجز (مثال تجريبي: NM2026 / Hassan).',
      },
      {
        id: 'extra-metro',
        category: 'transit',
        qEn: 'How do I reach the guesthouse by Cairo Metro?',
        qAr: 'إزاي أوصل بالمترو؟',
        aEn: 'Exit at Mohamed Naguib Metro station (~300 m walk) along Gawad Housny Street toward Abdeen Square, next to the street pharmacy.',
        aAr: 'انزل محطة مترو محمد نجيب (حوالي ٣٠٠ متر مشي) باتجاه شارع جواد حسني في عابدين، العمارة بجوار الصيدلية.',
      },
    ];

    return [...extra, ...base];
  }, [t.faq.items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((art) => {
      if (category !== 'all' && art.category !== category) return false;
      if (!q) return true;
      const question = isAr ? art.qAr : art.qEn;
      const answer = isAr ? art.aAr : art.aEn;
      return question.toLowerCase().includes(q) || answer.toLowerCase().includes(q);
    });
  }, [articles, category, query, isAr]);

  const toggleChecklist = (id: string) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <Reveal>
        <header className="space-y-3 border-b border-border pb-6">
          <p className="text-xs font-medium text-brass">
            {isAr ? 'دليل الإقامة · استقبال ٢٤ ساعة' : 'Guest Help & Pre-Arrival · 24h Reception'}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-foreground">
            {isAr ? 'مركز المساعدة والوصول' : 'Help & Concierge Center'}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl leading-relaxed">
            {isAr
              ? 'ابحث في الأسئلة الشائعة، احفظ العنوان والإحداثيات، واستعد لوصول سلس في قلب وسط البلد.'
              : 'Search answers, copy exact downtown coordinates and reception contacts, and prepare for a smooth 4th-floor arrival.'}
          </p>
        </header>
      </Reveal>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-brass">
              {isAr ? 'العنوان والإحداثيات' : 'Address & GPS Coordinates'}
            </p>
            <p className="text-sm font-medium text-foreground">
              {isAr ? CANONICAL_PROPERTY.addressAr : CANONICAL_PROPERTY.addressEn}
            </p>
            <p className="text-xs text-muted-foreground ltr-digits">
              {CANONICAL_PROPERTY.coordinates.lat}, {CANONICAL_PROPERTY.coordinates.lng}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton
              value={isAr ? CANONICAL_PROPERTY.addressAr : CANONICAL_PROPERTY.addressEn}
              label={isAr ? 'نسخ العنوان' : 'Copy address'}
              copiedLabel={isAr ? 'تم النسخ' : 'Copied'}
            />
            <CopyButton
              value={`${CANONICAL_PROPERTY.coordinates.lat}, ${CANONICAL_PROPERTY.coordinates.lng}`}
              label={isAr ? 'نسخ GPS' : 'Copy GPS'}
              copiedLabel={isAr ? 'تم النسخ' : 'Copied'}
            />
          </div>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-brass">
              {isAr ? 'الاستقبال المباشر (٢٤ ساعة)' : '24h Reception Desk'}
            </p>
            <p className="text-sm font-semibold text-foreground ltr-digits">{CANONICAL_PROPERTY.whatsapp}</p>
            <p className="text-xs text-muted-foreground ltr-digits">{CANONICAL_PROPERTY.landline}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`https://wa.me/${CANONICAL_PROPERTY.whatsappDigits}?text=${encodeURIComponent(t.arrival.ctaMessage)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.common.whatsappBtn}</span>
            </a>
            <a
              href={`tel:${CANONICAL_PROPERTY.landline.replaceAll(' ', '')}`}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-border hover:bg-secondary text-xs font-medium"
            >
              <Phone className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
              <span>{t.common.callLandline}</span>
            </a>
          </div>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-brass">
              {isAr ? 'روابط سريعة للإقامة' : 'Quick Stay Portals'}
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {isAr
                ? 'افتح إقامتك الحالية، راجع صور المدخل، أو تواصل مع الاستقبال.'
                : 'Manage an active stay, read the photo arrival guide, or log a reception note.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => navigate('/app')}>
              <Smartphone className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
              <span>{t.nav.guestApp}</span>
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate('/arrival')}>
              <Compass className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
              <span>{t.nav.arrival}</span>
            </Button>
          </div>
        </Card>
      </div>

      {/* Main Split: Searchable FAQ + Pre-arrival Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">
              {isAr ? 'ابحث في الإجابات الفورية' : 'Search Guest Answers'}
            </h2>
            <Input
              startIcon={<Search className="w-4 h-4" />}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isAr
                  ? 'ابحث عن: الفطار، المترو، الشنط، الإلغاء، الواي فاي...'
                  : 'Search: breakfast, metro, luggage, cancellation, WiFi...'
              }
            />
            <SegmentedTabs
              value={category}
              onValueChange={setCategory}
              items={[
                { value: 'all', label: isAr ? 'الكل' : 'All' },
                { value: 'arrival', label: isAr ? 'الوصول' : 'Arrival' },
                { value: 'rooms', label: isAr ? 'الغرف' : 'Rooms' },
                { value: 'booking', label: isAr ? 'الحجز والدفع' : 'Booking' },
                { value: 'transit', label: isAr ? 'المواصلات' : 'Transit' },
              ]}
            />
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<HelpCircle className="w-6 h-6" />}
              title={isAr ? 'لا توجد نتائج مطابقة' : 'No matching help articles'}
              description={
                isAr
                  ? 'جرّب كلمات بحث مختلفة أو راسل الاستقبال مباشرة.'
                  : 'Try another keyword or message reception directly via Contact or WhatsApp.'
              }
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setQuery('');
                    setCategory('all');
                  }}
                >
                  {isAr ? 'عرض كل الأسئلة' : 'Reset search'}
                </Button>
              }
            />
          ) : (
            <Accordion
              defaultOpenIndex={0}
              items={filtered.map((item) => ({
                id: item.id,
                question: isAr ? item.qAr : item.qEn,
                answer: isAr ? item.aAr : item.aEn,
              }))}
            />
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-foreground">
                {isAr ? 'قائمة الاستعداد قبل الوصول' : 'Pre-Arrival Readiness Checklist'}
              </h2>
              <span className="text-xs font-semibold text-brass ltr-digits">
                {checkedIds.length} / {checklistItems.length}
              </span>
            </div>
            <Progress value={checkedIds.length} max={checklistItems.length} />
            <div className="space-y-1 pt-1">
              {checklistItems.map((item) => (
                <Checkbox
                  key={item.id}
                  checked={checkedIds.includes(item.id)}
                  onCheckedChange={() => toggleChecklist(item.id)}
                  label={item.label}
                />
              ))}
            </div>
          </Card>

          <NewMidtownMap compact />

          <Card className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-brass">
              <MapPin className="w-4 h-4" aria-hidden="true" />
              <span>{isAr ? 'أقرب نقاط الوصول' : 'Nearest Transit Landmarks'}</span>
            </div>
            <div className="divide-y divide-border text-xs">
              {CANONICAL_DISTANCES.slice(0, 5).map((d) => (
                <div key={d.id} className="py-2 flex items-center justify-between gap-2">
                  <span className="text-foreground">{isAr ? d.nameAr : d.nameEn}</span>
                  <span className="text-muted-foreground ltr-digits">
                    {isAr ? d.distanceAr : d.distanceEn}
                  </span>
                </div>
              ))}
            </div>
            <div className="pt-2 flex flex-wrap gap-2">
              <Button variant="link" onClick={() => navigate('/contact')}>
                <span>{t.nav.contact}</span>
                <ArrowDir className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${CANONICAL_PROPERTY.coordinates.lat},${CANONICAL_PROPERTY.coordinates.lng}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-brass hover:underline underline-offset-4"
              >
                <span>{t.location.openMaps}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
