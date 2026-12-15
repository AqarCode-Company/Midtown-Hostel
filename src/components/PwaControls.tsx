import React, { useEffect, useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { Button, Dialog } from './ui/index.ts';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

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
    install,
  };
}

export const PWAInstallButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { locale, t } = useApp();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <Button onClick={install} className={className}>
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{t.guestApp.installBtn}</span>
      </Button>
    );
  }

  if (isIOS) {
    return (
      <>
        <Button variant="outline" onClick={() => setShowIOSGuide(true)} className={className}>
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.guestApp.installBtn}</span>
        </Button>

        <Dialog
          open={showIOSGuide}
          onOpenChange={setShowIOSGuide}
          maxWidthClass="max-w-sm"
          title={locale === 'ar' ? 'تثبيت على iPhone / iPad' : 'Install on iPhone / iPad'}
        >
          <p className="text-sm text-muted-foreground leading-relaxed">
            {locale === 'ar'
              ? '١. اضغط على زر المشاركة (Share) في شريط Safari. ٢. اختر إضافة للشاشة الرئيسية (Add to Home Screen).'
              : '1. Tap the Share button in Safari. 2. Scroll down and tap Add to Home Screen.'}
          </p>
        </Dialog>
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const { t } = useApp();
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

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 start-4 z-50 flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-medium text-accent-foreground shadow-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>{t.guestApp.offlineBanner}</span>
    </div>
  );
};
