import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Cookie, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { EDITORIAL_EASE } from './MotionPrimitives.tsx';
import { Button, Dialog, Switch, useToast } from './ui/index.ts';

export interface CookiePreferences {
  essential: true;
  functional: boolean;
  mapsAndPrefs: boolean;
  updatedAt: string;
}

const CONSENT_STORAGE_KEY = 'nm-cookie-consent-v1';

export function readCookiePreferences(): CookiePreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookiePreferences>;
    if (typeof parsed.functional !== 'boolean' || typeof parsed.mapsAndPrefs !== 'boolean') {
      return null;
    }
    return {
      essential: true,
      functional: parsed.functional,
      mapsAndPrefs: parsed.mapsAndPrefs,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function openCookieSettingsModal() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('nm-open-cookie-settings'));
  }
}

export const CookieConsentBanner: React.FC = () => {
  const { locale, route } = useApp();
  const { toast } = useToast();
  const isAr = locale === 'ar';

  const [bannerOpen, setBannerOpen] = useState<boolean>(() => readCookiePreferences() === null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [functional, setFunctional] = useState<boolean>(
    () => readCookiePreferences()?.functional ?? true,
  );
  const [mapsAndPrefs, setMapsAndPrefs] = useState<boolean>(
    () => readCookiePreferences()?.mapsAndPrefs ?? true,
  );

  useEffect(() => {
    const handleOpen = () => {
      const current = readCookiePreferences();
      if (current) {
        setFunctional(current.functional);
        setMapsAndPrefs(current.mapsAndPrefs);
      }
      setDrawerOpen(true);
    };
    window.addEventListener('nm-open-cookie-settings', handleOpen);
    return () => window.removeEventListener('nm-open-cookie-settings', handleOpen);
  }, []);

  const persist = (nextFunctional: boolean, nextMaps: boolean, silent = false) => {
    const record: CookiePreferences = {
      essential: true,
      functional: nextFunctional,
      mapsAndPrefs: nextMaps,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // ignore storage failure
    }
    setFunctional(nextFunctional);
    setMapsAndPrefs(nextMaps);
    setBannerOpen(false);
    setDrawerOpen(false);
    if (!silent) {
      toast.success(
        isAr ? 'تم حفظ تفضيلات الخصوصية وملفات الارتباط' : 'Cookie preferences saved',
      );
    }
  };

  const isGuestMobileTabBar = route === '/app' || route.startsWith('/app/');
  const bottomOffsetClass = isGuestMobileTabBar ? 'bottom-20 md:bottom-5' : 'bottom-4 sm:bottom-5';

  return (
    <>
      <AnimatePresence>
        {bannerOpen && !drawerOpen && (
          <motion.aside
            key="cookie-consent-bar"
            role="region"
            aria-label={isAr ? 'إعدادات الخصوصية وملفات الارتباط' : 'Cookie consent banner'}
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
            className={`fixed ${bottomOffsetClass} inset-x-0 z-40 mx-auto w-[calc(100%-1.5rem)] max-w-2xl px-1 pointer-events-none`}
          >
            <div className="pointer-events-auto rounded-2xl border border-border bg-card/95 backdrop-blur-md text-card-foreground shadow-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-xs font-semibold text-brass">
                  <Cookie className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{isAr ? 'الخصوصية وملفات الارتباط' : 'Privacy & Preferences'}</span>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {isAr
                    ? 'نستخدم تخزينًا محليًا أساسيًا للحجز واللغة والمظهر، وتخزينًا اختياريًا للخرائط وحفظ تطبيق الضيف دون اتصال. بدون أي تتبع إعلاني.'
                    : 'We use essential storage for direct booking, language, and theme, plus optional storage for interactive maps and offline stay tools. Zero ad trackers.'}
                </p>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDrawerOpen(true)}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
                  <span>{isAr ? 'تخصيص' : 'Customize'}</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => persist(false, false)}
                >
                  {isAr ? 'الأساسية فقط' : 'Essential only'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => persist(true, true)}
                >
                  {isAr ? 'قبول الكل' : 'Accept all'}
                </Button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Customization Drawer Modal */}
      <Dialog
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        maxWidthClass="max-w-lg"
        title={isAr ? 'تخصيص إعدادات ملفات الارتباط' : 'Customize Cookie & Storage Preferences'}
        description={
          isAr
            ? 'تحكم في التخزين المحلي المستخدم على هذا الجهاز. لا نستخدم أي ملفات إعلانية.'
            : 'Manage local browser storage used on this device. No third-party advertising trackers are used.'
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-background/60 p-4 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                <span className="text-sm font-semibold text-foreground">
                  {isAr ? 'أساسية ومطلوبة دائمًا' : 'Strictly Essential'}
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {isAr
                  ? 'حفظ اللغة (العربية / الإنجليزية)، وضع الإضاءة، وحماية جلسات الحجز المباشر وإدارة الفندق.'
                  : 'Language (EN/AR RTL), theme preference, direct booking security, and staff session authentication.'}
              </p>
            </div>
            <span className="text-[11px] font-medium text-primary shrink-0 pt-1">
              {isAr ? 'نشط دائمًا' : 'Always active'}
            </span>
          </div>

          <div className="rounded-xl border border-border bg-background/60 p-4 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                {isAr ? 'تطبيق الضيف وقائمة الوصول دون إنترنت' : 'Guest Stay Cache & Pre-Arrival Checklist'}
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {isAr
                  ? 'حفظ تذكرة إقامتك وإحداثيات الوصول وقائمة الاستعداد لتعمل داخل /app حتى عند انقطاع الشبكة.'
                  : 'Stores your stay pass, arrival instructions, and readiness checklist inside /app so they remain readable offline.'}
              </p>
            </div>
            <Switch
              checked={functional}
              onCheckedChange={setFunctional}
              ariaLabel={isAr ? 'تفعيل تخزين تطبيق الضيف' : 'Toggle guest stay cache'}
            />
          </div>

          <div className="rounded-xl border border-border bg-background/60 p-4 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                {isAr ? 'خرائط Google التفاعلية وتفضيلات العرض' : 'Interactive Google Maps & Display Preferences'}
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {isAr
                  ? 'عرض خريطة وسط البلد التفاعلية ووضع القمر الصناعي وتصفح المعالم القريبة من الفندق.'
                  : 'Enables rich Google Maps Platform viewport controls, satellite switching, and nearby downtown discovery.'}
              </p>
            </div>
            <Switch
              checked={mapsAndPrefs}
              onCheckedChange={setMapsAndPrefs}
              ariaLabel={isAr ? 'تفعيل تفضيلات الخرائط' : 'Toggle interactive map preferences'}
            />
          </div>

          <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => persist(false, false)}
            >
              {isAr ? 'الأساسية فقط' : 'Essential only'}
            </Button>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => persist(functional, mapsAndPrefs)}
              >
                {isAr ? 'حفظ الاختيارات' : 'Save preferences'}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => persist(true, true)}
              >
                {isAr ? 'قبول الكل' : 'Accept all'}
              </Button>
            </div>
          </div>
        </div>
      </Dialog>
    </>
  );
};
