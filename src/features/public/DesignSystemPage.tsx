import React, { useState } from 'react';
import { Calendar, Globe, Info, Monitor, Moon, Search, Sparkles, Sun } from 'lucide-react';
import { useApp, type ThemePreference } from '../../context/AppContext.tsx';
import {
  Accordion,
  Alert,
  Button,
  Card,
  Checkbox,
  CommandPalette,
  ConfirmDialog,
  CopyButton,
  DatePicker,
  DateRangePicker,
  Dialog,
  DropdownMenu,
  EmptyState,
  Input,
  Label,
  NumberStepper,
  Progress,
  RadioOption,
  SegmentedTabs,
  Select,
  Separator,
  Sheet,
  Skeleton,
  StatCard,
  StatusBadge,
  Stepper,
  Switch,
  Textarea,
  TimePicker,
  Tooltip,
  toneForStatus,
  useToast,
} from '../../components/ui/index.ts';

export const DesignSystemPage: React.FC = () => {
  const { locale, setLocale, theme, setTheme, navigate } = useApp();
  const { toast } = useToast();

  const [roomFilter, setRoomFilter] = useState<'all' | 'balcony' | 'city'>('all');
  const [selectedRoom, setSelectedRoom] = useState('triple-balcony');
  const [guestName, setGuestName] = useState('');
  const [guestNotes, setGuestNotes] = useState('');
  const [airportPickup, setAirportPickup] = useState(true);
  const [payMethod, setPayMethod] = useState<'cash' | 'card' | 'paymob'>('cash');
  const [thinChannels, setThinChannels] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  const [singleDate, setSingleDate] = useState('2026-12-20');
  const [range, setRange] = useState({ checkIn: '2026-12-20', checkOut: '2026-12-23' });
  const [bfTime, setBfTime] = useState('08:30');
  const [adults, setAdults] = useState(2);
  const [demoStep, setDemoStep] = useState(3);

  const isAr = locale === 'ar';

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <header className="space-y-2 border-b border-border pb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-brass">
            {isAr ? 'نظام التصميم والمكونات القابلة لإعادة الاستخدام' : 'Design System & Reusable Components'}
          </p>
          <h1 className="font-display text-4xl text-foreground">
            {isAr ? 'مكتبة واجهة نيو ميدتاون' : 'New Midtown UI Kit'}
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            {isAr
              ? 'مكونات تفاعلية موحدة تدعم العربية (RTL) والإنجليزية والوضع النهاري والليلي عبر كامل الموقع وتطبيق الضيف ولوحة التشغيل.'
              : 'Accessible, keyboard-navigable, RTL-first UI primitives shared across the public booking site, Guest PWA, and Staff Operations Console.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCmdOpen(true)}>
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isAr ? 'لوحة الأوامر (⌘K)' : 'Command Palette (⌘K)'}</span>
          </Button>
          <Button size="sm" onClick={() => toast.success(isAr ? 'تم اختبار التنبيه بنجاح' : 'Toast notification works!')}>
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isAr ? 'اختبار التنبيه' : 'Trigger Toast'}</span>
          </Button>
        </div>
      </header>

      {/* Buttons */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">{isAr ? 'الأزرار' : 'Buttons'}</h2>
        <Card className="p-6 flex flex-wrap items-center gap-3">
          <Button variant="primary">{isAr ? 'احجز الآن' : 'Primary Action'}</Button>
          <Button variant="secondary">{isAr ? 'ثانوي' : 'Secondary'}</Button>
          <Button variant="outline">{isAr ? 'إطار' : 'Outline'}</Button>
          <Button variant="ghost">{isAr ? 'شفاف' : 'Ghost'}</Button>
          <Button variant="destructive">{isAr ? 'إلغاء' : 'Destructive'}</Button>
          <Button variant="link">{isAr ? 'رابط نصي' : 'Link Button'}</Button>
          <Button loading>{isAr ? 'جارٍ الحفظ' : 'Loading'}</Button>
        </Card>
      </section>

      {/* DropdownMenu & Select */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">
          {isAr ? 'القوائم المنسدلة والاختيارات' : 'DropdownMenu & Custom Select'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-6 space-y-4">
            <Label>{isAr ? 'اختيار نوع الغرفة (Select بلوحة المفاتيح)' : 'Custom Select (Keyboard + ARIA Listbox)'}</Label>
            <Select
              value={selectedRoom}
              onValueChange={setSelectedRoom}
              ariaLabel="Select room type"
              options={[
                { value: 'budget-single', label: isAr ? 'غرفة فردية اقتصادية' : 'Budget Single Room', hint: '16 m² · Sleeps 1 · From $17' },
                { value: 'standard-double', label: isAr ? 'غرفة مزدوجة قياسية' : 'Standard Double Room', hint: '18 m² · Sleeps 2' },
                { value: 'triple-balcony', label: isAr ? 'غرفة ثلاثية ببلكونة' : 'Triple Room with Balcony', hint: '25 m² · Sleeps 3 · Balcony' },
                { value: 'quad-balcony', label: isAr ? 'غرفة رباعية ببلكونة' : 'Quadruple Room with Balcony', hint: '35 m² · Sleeps 4 · Largest' },
              ]}
            />
          </Card>

          <Card className="p-6 space-y-4">
            <Label>{isAr ? 'قوائم الأدوات (DropdownMenu)' : 'Action & Utility Menus (DropdownMenu)'}</Label>
            <div className="flex flex-wrap items-center gap-3">
              <DropdownMenu
                ariaLabel="Language menu"
                align="start"
                trigger={
                  <Button variant="outline" size="sm" type="button">
                    <Globe className="w-3.5 h-3.5 text-brass" />
                    <span>{locale === 'en' ? 'English' : 'العربية'}</span>
                  </Button>
                }
                items={[
                  { id: 'en', label: 'English', hint: 'LTR layout', active: locale === 'en', onSelect: () => setLocale('en') },
                  { id: 'ar', label: 'العربية', hint: 'RTL layout', active: locale === 'ar', onSelect: () => setLocale('ar') },
                ]}
              />

              <DropdownMenu
                ariaLabel="Theme menu"
                align="start"
                trigger={
                  <Button variant="outline" size="sm" type="button">
                    {theme === 'light' ? <Sun className="w-3.5 h-3.5 text-brass" /> : theme === 'dark' ? <Moon className="w-3.5 h-3.5 text-brass" /> : <Monitor className="w-3.5 h-3.5 text-brass" />}
                    <span>{theme}</span>
                  </Button>
                }
                items={(['light', 'dark', 'system'] as ThemePreference[]).map((opt) => ({
                  id: opt,
                  label: opt === 'light' ? (isAr ? 'فاتح' : 'Light') : opt === 'dark' ? (isAr ? 'داكن' : 'Dark') : (isAr ? 'النظام' : 'System'),
                  icon: opt === 'light' ? <Sun className="w-3.5 h-3.5" /> : opt === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Monitor className="w-3.5 h-3.5" />,
                  active: theme === opt,
                  onSelect: () => setTheme(opt),
                }))}
              />
            </div>
          </Card>
        </div>
      </section>

      {/* Form Controls */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">{isAr ? 'حقول الإدخال والاختيار' : 'Form Controls'}</h2>
        <Card className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="ds-input">{isAr ? 'اسم الضيف' : 'Guest Name (Input with startIcon)'}</Label>
              <Input
                id="ds-input"
                startIcon={<Search className="w-4 h-4" />}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder={isAr ? 'مثال: حسن' : 'e.g. Hassan'}
              />
            </div>
            <div>
              <Label htmlFor="ds-textarea">{isAr ? 'ملاحظات الوصول' : 'Arrival Notes (Textarea)'}</Label>
              <Textarea
                id="ds-textarea"
                rows={3}
                value={guestNotes}
                onChange={(e) => setGuestNotes(e.target.value)}
                placeholder={isAr ? 'وقت الوصول المتوقع...' : 'Estimated arrival time...'}
              />
            </div>
            <Checkbox
              id="ds-chk"
              checked={airportPickup}
              onCheckedChange={setAirportPickup}
              label={isAr ? 'طلب توصيل من مطار القاهرة (بمقابل)' : 'Request paid Cairo Airport pickup'}
            />
            <div>
              <Switch
                id="ds-sw"
                checked={thinChannels}
                onCheckedChange={setThinChannels}
                label={isAr ? 'إظهار المنصات ذات التقييمات المحدودة' : 'Show channels with <10 reviews'}
              />
            </div>
          </div>

          <div className="space-y-3" role="radiogroup" aria-label="Payment method demo">
            <Label>{isAr ? 'طريقة الدفع (RadioOption)' : 'Payment Method (RadioOption)'}</Label>
            <RadioOption
              name="ds-pay"
              checked={payMethod === 'cash'}
              onSelect={() => setPayMethod('cash')}
              label={isAr ? 'الدفع نقداً عند الوصول' : 'Cash on arrival (EGP / USD)'}
              description={isAr ? 'ادفع في مكتب الاستقبال عند الوصول' : 'Pay directly at the 4th-floor desk'}
            />
            <RadioOption
              name="ds-pay"
              checked={payMethod === 'card'}
              onSelect={() => setPayMethod('card')}
              label={isAr ? 'بطاقة بنكية عند الوصول' : 'Card at property'}
              description={isAr ? 'فيزا / ماستركارد عند تسجيل الوصول' : 'Visa or Mastercard accepted on check-in'}
            />
            <RadioOption
              name="ds-pay"
              checked={payMethod === 'paymob'}
              onSelect={() => setPayMethod('paymob')}
              label={isAr ? 'دفع مقدم عبر Paymob (٢٥٪)' : 'Online 25% deposit (Paymob)'}
              description={isAr ? 'معدل مستضاف يعتمد على سعر الصرف المعتمد' : 'Hosted EGP checkout once rates are configured'}
            />
          </div>
        </Card>
      </section>

      {/* Tabs, Overlays, Alerts, Progress, Accordion */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">
          {isAr ? 'التبويبات والنوافذ والتنبيهات' : 'Tabs, Overlays, Alerts & Feedback'}
        </h2>
        <Card className="p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <SegmentedTabs
              value={roomFilter}
              onValueChange={setRoomFilter}
              items={[
                { value: 'all', label: isAr ? 'كل الغرف' : 'All rooms' },
                { value: 'balcony', label: isAr ? 'ببلكونة' : 'Balcony' },
                { value: 'city', label: isAr ? 'إطلالة على المدينة' : 'City view' },
              ]}
            />
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setDialogOpen(true)}>
                {isAr ? 'فتح Dialog' : 'Open Dialog'}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setSheetOpen(true)}>
                {isAr ? 'فتح Sheet' : 'Open Sheet'}
              </Button>
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Alert variant="info" title={isAr ? 'ملاحظة المصعد' : '4th-floor lift note'}>
              {isAr ? 'أول ١٠ درجات ثم مصعد قديم إلى الطابق الرابع.' : '10 steps to a vintage lift serving the 4th floor.'}
            </Alert>
            <Alert variant="success" title={isAr ? 'حجز مؤكد' : 'Direct confirmation'}>
              {isAr ? 'دعم عبر واتساب قبل وأثناء الإقامة.' : 'Direct WhatsApp arrival help from the desk.'}
            </Alert>
            <Alert variant="destructive" title={isAr ? 'انتبه للسياسة' : 'Quiet hours'}>
              {isAr ? 'ساعات الهدوء من ١١ مساءً إلى ٧ صباحاً.' : 'Quiet hours observed from 23:00 to 07:00.'}
            </Alert>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground ltr-digits">
              <span>{isAr ? 'تقدم توثيق الصور الميدانية' : 'Appendix D Photo Documentation Progress'}</span>
              <span>4 / 24</span>
            </div>
            <Progress value={4} max={24} />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>

          <Accordion
            items={[
              {
                id: 'acc-1',
                question: isAr ? 'أين يقع المدخل؟' : 'Where is the building entrance?',
                answer: isAr
                  ? '٨ شارع جواد حسني، عابدين — عمارة وسط البلد الكلاسيكية، الطابق الرابع.'
                  : '8 Gawad Housny St, Abdeen — historic Downtown Cairo building, 4th floor.',
              },
              {
                id: 'acc-2',
                question: isAr ? 'ما هي مواعيد الإفطار؟' : 'When is breakfast served?',
                answer: isAr
                  ? 'يومياً من ٠٨:٠٠ حتى ١٠:٠٠ صباحاً مع إمكانية الطلب المسبق في تطبيق الضيف.'
                  : 'Served daily 08:00–10:00, with pre-order trays available in the Guest App.',
              },
            ]}
          />
        </Card>
      </section>

      {/* Date, Time & Hospitality Controls */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">
          {isAr ? 'محددات التواريخ والأوقات ومكونات الضيافة' : 'Date, Time & Hospitality Controls'}
        </h2>

        <Card className="p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-5">
              <Label>{isAr ? 'نطاق الإقامة (DateRangePicker)' : 'Stay Range (DateRangePicker)'}</Label>
              <DateRangePicker
                checkIn={range.checkIn}
                checkOut={range.checkOut}
                onChange={setRange}
                locale={locale}
              />
            </div>
            <div className="lg:col-span-3">
              <Label>{isAr ? 'تاريخ مفرد (DatePicker)' : 'Single Date (DatePicker)'}</Label>
              <DatePicker value={singleDate} onValueChange={setSingleDate} locale={locale} />
            </div>
            <div className="lg:col-span-2">
              <Label>{isAr ? 'موعد الإفطار (TimePicker)' : 'Time Slot (TimePicker)'}</Label>
              <TimePicker
                value={bfTime}
                onValueChange={setBfTime}
                highlightLabel={isAr ? 'الإفطار ٠٨:٠٠ – ١٠:٠٠' : 'Breakfast 08:00 – 10:00'}
              />
            </div>
            <div className="lg:col-span-2">
              <Label>{isAr ? 'عدد الضيوف (Stepper)' : 'Adults (NumberStepper)'}</Label>
              <NumberStepper value={adults} onValueChange={setAdults} min={1} max={4} />
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>{isAr ? 'شريط مراحل الحجز التفاعلي (Stepper)' : 'Interactive Booking Stepper'}</Label>
            <Stepper
              steps={
                isAr
                  ? ['التواريخ', 'اختيار الغرفة', 'بيانات الضيف', 'تأكيد الحجز']
                  : ['Stay Dates', 'Select Room', 'Guest Details', 'Confirmed']
              }
              currentStep={demoStep}
              onStepSelect={setDemoStep}
            />
          </div>

          <Separator />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard label={isAr ? 'وصول اليوم' : 'Arrivals Today'} value={3} hint="4th floor desk" />
            <StatCard label={isAr ? 'الغرف المتاحة' : 'Total Rooms'} value={8} hint="Rooms #401–#408" />
            <StatCard label={isAr ? 'متوسط الإشغال' : '14-Day Avg Occupancy'} value="78%" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-4">
              <StatusBadge label="CONFIRMED" tone={toneForStatus('CONFIRMED')} />
              <StatusBadge label="HOLD" tone={toneForStatus('HOLD')} />
              <StatusBadge label="CHECKED_IN" tone={toneForStatus('CHECKED_IN')} />
              <StatusBadge label="CANCELLED" tone={toneForStatus('CANCELLED')} />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <CopyButton value="NM2026" label={isAr ? 'نسخ NM2026' : 'Copy NM2026'} />
              <Tooltip content={isAr ? 'طابق ٤ — ١٠ درجات ثم مصعد قديم' : '10 steps then vintage lift to 4th floor'}>
                <Button variant="outline" size="sm" type="button">
                  <Info className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
                  <span>{isAr ? 'تلميح المصعد' : 'Hover Tooltip'}</span>
                </Button>
              </Tooltip>
              <Button variant="destructive" size="sm" onClick={() => setConfirmOpen(true)}>
                {isAr ? 'حوار التأكيد (ConfirmDialog)' : 'ConfirmDialog'}
              </Button>
            </div>
          </div>

          <EmptyState
            icon={<Calendar className="w-6 h-6" />}
            title={isAr ? 'لا توجد حجوزات مطابقة (EmptyState)' : 'No matching stays (EmptyState)'}
            description={
              isAr
                ? 'مكون الحالة الفارغة يُعرض في الجداول والقوائم عند عدم وجود نتائج.'
                : 'Shared empty-state card rendered across tables, queues, and room search results.'
            }
            action={
              <Button variant="outline" size="sm" onClick={() => navigate('/book')}>
                {isAr ? 'جرّب صفحة الحجز' : 'Try /book'}
              </Button>
            }
          />
        </Card>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        destructive
        title={isAr ? 'تأكيد إلغاء الحجز التجريبي؟' : 'Cancel sample reservation?'}
        description={
          isAr
            ? 'هذا حوار تأكيد يُستخدم قبل تنفيذ الإجراءات الحساسة في لوحة التشغيل.'
            : 'Guard modal used before irreversible cancellations in the Staff Operations Console.'
        }
        confirmLabel={isAr ? 'تأكيد الإلغاء' : 'Confirm Cancel'}
        cancelLabel={isAr ? 'تراجع' : 'Keep'}
        onConfirm={() => {
          setConfirmOpen(false);
          toast.info(isAr ? 'تم اختبار حوار التأكيد' : 'Confirmed action executed');
        }}
      />

      <Dialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={isAr ? 'معاينة النافذة المنبثقة (Dialog)' : 'Dialog Preview'}
        description={isAr ? 'تغلق بزر ESC أو بالضغط خارجها' : 'Closes on Escape key or backdrop click'}
      >
        <p className="text-sm text-muted-foreground">
          {isAr
            ? 'هذا المكون مستخدم في تفاصيل الغرف ومعرض الصور وخطوات التثبيت.'
            : 'Used across room details, gallery lightbox, and installation instructions.'}
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDialogOpen(false)}>
            {isAr ? 'إغلاق' : 'Close'}
          </Button>
          <Button onClick={() => { setDialogOpen(false); toast.info(isAr ? 'تم تأكيد الإجراء' : 'Confirmed'); }}>
            {isAr ? 'تأكيد' : 'Confirm'}
          </Button>
        </div>
      </Dialog>

      <Sheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title={<span className="font-semibold text-foreground">{isAr ? 'لوحة جانبية (Sheet)' : 'RTL-Aware Sheet Drawer'}</span>}
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {isAr
              ? 'ينفتح تلقائياً من الاتجاه المنطقي الصحيح في العربية والإنجليزية.'
              : 'Automatically docks at logical end-edge in both LTR English and RTL Arabic.'}
          </p>
          <Button className="w-full" onClick={() => { setSheetOpen(false); navigate('/rooms'); }}>
            {isAr ? 'استعراض الغرف' : 'Browse Rooms'}
          </Button>
        </div>
      </Sheet>

      <CommandPalette
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        entries={[
          { id: 'rooms', group: 'Public', label: 'Rooms & Suites (8)', onSelect: () => navigate('/rooms') },
          { id: 'book', group: 'Public', label: 'Book Direct', onSelect: () => navigate('/book') },
          { id: 'arrival', group: 'Public', label: 'Honest Arrival Guide', onSelect: () => navigate('/arrival') },
          { id: 'help', group: 'Public', label: 'Help & Concierge Center (/help)', onSelect: () => navigate('/help') },
          { id: 'app', group: 'Portal', label: 'Guest Stay PWA (/app)', onSelect: () => navigate('/app') },
          { id: 'dash', group: 'Portal', label: 'Staff Operations Console (/dashboard)', onSelect: () => navigate('/dashboard') },
        ]}
      />
    </div>
  );
};
