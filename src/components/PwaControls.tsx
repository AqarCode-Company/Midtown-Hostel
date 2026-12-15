import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Download, ShieldCheck, Smartphone, Wifi, WifiOff } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { Button, Dialog, StatusBadge, useToast } from './ui/index.ts';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [swReady, setSwReady] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (reg) setSwReady(true);
      }).catch(() => {});
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    swReady,
    install,
  };
}

export const PWAInstallButton: React.FC<{
  className?: string;
  compact?: boolean;
}> = ({ className = '', compact = false }) => {
  const { locale, t, navigate } = useApp();
  const { toast } = useToast();
  const { isInstallable, isInstalled, isIOS, swReady, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const isAr = locale === 'ar';

  if (isInstalled) {
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs text-primary font-medium ${className}`}>
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{isAr ? 'مثبّت كتطبيق' : 'Installed PWA'}</span>
      </span>
    );
  }

  const handleAction = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        toast.success(
          isAr ? 'تم تثبيت تطبيق نيو ميدتاون بنجاح' : 'New Midtown web app installed',
        );
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        type="button"
        onClick={handleAction}
        className={className}
      >
        <Download className="w-3.5 h-3.5 shrink-0 text-brass" aria-hidden="true" />
        <span>{compact ? (isAr ? 'تثبيت' : 'Install') : t.guestApp.installBtn}</span>
      </Button>

      <Dialog
        open={showGuide}
        onOpenChange={setShowGuide}
        maxWidthClass="max-w-md"
        title={isAr ? 'تثبيت تطبيق الويب (PWA)' : 'Install New Midtown Web App'}
        description={
          isAr
            ? 'يعمل التطبيق دون اتصال لتصفح كود الحجز، خريطة الوصول، والغرف.'
            : 'Works offline for your stay pass, arrival steps, room guide, and quick breakfast orders.'
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-background/60 p-3.5 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-foreground font-medium">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <span>{isAr ? 'جاهزية العمل دون إنترنت' : 'Offline Service Worker'}</span>
            </div>
            <StatusBadge
              label={swReady ? (isAr ? 'نشط وجاهز' : 'Active & Ready') : (isAr ? 'مُفعّل' : 'Configured')}
              tone="success"
            />
          </div>

          {isIOS ? (
            <div className="space-y-2 text-sm text-muted-foreground leading-relaxed">
              <p className="font-medium text-foreground">
                {isAr ? 'خطوات التثبيت على iPhone / iPad (Safari):' : 'On iPhone / iPad (Safari):'}
              </p>
              <ol className="list-decimal ps-5 space-y-1 text-xs sm:text-sm">
                <li>
                  {isAr
                    ? 'اضغط على أيقونة المشاركة (Share) في شريط Safari بالأسفل.'
                    : 'Tap the Share icon in the Safari toolbar.'}
                </li>
                <li>
                  {isAr
                    ? 'اختر "إضافة إلى الشاشة الرئيسية" (Add to Home Screen) ثم "إضافة".'
                    : 'Scroll down and tap "Add to Home Screen", then tap Add.'}
                </li>
              </ol>
            </div>
          ) : (
            <div className="space-y-2 text-sm text-muted-foreground leading-relaxed">
              <p className="font-medium text-foreground">
                {isAr ? 'التثبيت على الكمبيوتر أو Android:' : 'On Chrome, Edge, or Android:'}
              </p>
              <ol className="list-decimal ps-5 space-y-1 text-xs sm:text-sm">
                <li>
                  {isAr
                    ? 'في شريط العنوان أعلى المتصفح، اضغط على أيقونة تثبيت التطبيق (أو من قائمة المتصفح ⋮ اختر "تثبيت التطبيق").'
                    : 'Click the Install App icon in your browser address bar, or open menu ⋮ → "Install New Midtown".'}
                </li>
                <li>
                  {isAr
                    ? 'ملاحظة: نافذة المعاينة المضمّنة قد تخفي إشعار المتصفح التلقائي — افتح الرابط في نافذة جديدة للتثبيت المباشر.'
                    : 'Note: embedded preview frames can suppress automatic browser install prompts — open in a full tab to install directly.'}
                </li>
              </ol>
            </div>
          )}

          <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setShowGuide(false);
                navigate('/app');
              }}
            >
              <Smartphone className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
              <span>{t.nav.guestApp}</span>
            </Button>
            <Button type="button" size="sm" onClick={() => setShowGuide(false)}>
              {isAr ? 'حسناً' : 'Done'}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const { locale, t } = useApp();
  const { toast } = useToast();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    const on = () => {
      setIsOnline(true);
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        toast.success(
          locale === 'ar' ? 'تمت استعادة الاتصال بالإنترنت' : 'Connection restored',
        );
      }
    };
    const off = () => {
      wasOfflineRef.current = true;
      setIsOnline(false);
    };
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, [locale, toast]);

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          key="offline-banner"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          role="status"
          aria-live="polite"
          className="fixed bottom-4 start-4 z-50 flex items-center gap-2 rounded-xl border border-border bg-accent px-4 py-2.5 text-xs font-medium text-accent-foreground shadow-lg"
        >
          <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.guestApp.offlineBanner}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const ConnectivityPill: React.FC = () => {
  const { locale } = useApp();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
      {isOnline ? (
        <Wifi className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
      ) : (
        <WifiOff className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
      )}
      <span>
        {isOnline
          ? locale === 'ar'
            ? 'متصل'
            : 'Online'
          : locale === 'ar'
            ? 'دون اتصال'
            : 'Offline'}
      </span>
    </span>
  );
};
