import React, { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { CookieConsentBanner } from './components/CookieConsent.tsx';
import { JsonLdSchema } from './components/JsonLdSchema.tsx';
import { PageTransition } from './components/MotionPrimitives.tsx';
import { OfflineIndicator } from './components/PwaControls.tsx';
import { Button, ToastProvider } from './components/ui/index.ts';
import { SiteShell } from './features/public/SiteShell.tsx';
import { HomePage } from './features/public/HomePage.tsx';
import { RoomsView } from './features/public/RoomsView.tsx';
import { BookingFlow } from './features/public/BookingFlow.tsx';
import { DesignSystemPage } from './features/public/DesignSystemPage.tsx';
import { HelpCenterPage } from './features/public/HelpCenterPage.tsx';
import {
  ArrivalView,
  ContactView,
  FacilitiesView,
  FaqView,
  GalleryView,
  LocationView,
  PoliciesView,
  ReviewsView,
  ToursView,
} from './features/public/SubPages.tsx';
import { GuestApp } from './features/guest-app/GuestApp.tsx';
import { OperationsDashboard } from './features/dashboard/OperationsDashboard.tsx';

const RouterView: React.FC = () => {
  const { route, locale, navigate } = useApp();

  if (route === '/app' || route.startsWith('/app/')) {
    return (
      <PageTransition routeKey="guest-app">
        <GuestApp />
      </PageTransition>
    );
  }

  if (route === '/dashboard' || route.startsWith('/dashboard/')) {
    return (
      <PageTransition routeKey="dashboard">
        <OperationsDashboard />
      </PageTransition>
    );
  }

  let page: React.ReactNode;
  if (route === '/' || route === '') page = <HomePage />;
  else if (route === '/rooms' || route.startsWith('/rooms/')) page = <RoomsView />;
  else if (route === '/book' || route.startsWith('/book/')) page = <BookingFlow />;
  else if (route === '/arrival') page = <ArrivalView />;
  else if (route === '/facilities') page = <FacilitiesView />;
  else if (route === '/gallery') page = <GalleryView />;
  else if (route === '/location') page = <LocationView />;
  else if (route === '/reviews') page = <ReviewsView />;
  else if (route === '/tours') page = <ToursView />;
  else if (route === '/faq') page = <FaqView />;
  else if (route === '/contact') page = <ContactView />;
  else if (route === '/policies' || route.startsWith('/legal')) page = <PoliciesView />;
  else if (route === '/help' || route.startsWith('/help/')) page = <HelpCenterPage />;
  else if (route === '/design') page = <DesignSystemPage />;
  else {
    page = (
      <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
        <p className="text-xs text-brass ltr-digits">404</p>
        <h1 className="font-display text-4xl text-foreground">
          {locale === 'ar' ? 'الصفحة غير موجودة' : 'Page not found'}
        </h1>
        <Button onClick={() => navigate('/')}>
          {locale === 'ar' ? 'العودة للرئيسية' : 'Back to home'}
        </Button>
      </div>
    );
  }

  return (
    <SiteShell>
      <PageTransition routeKey={route || '/'}>{page}</PageTransition>
    </SiteShell>
  );
};

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <ToastProvider>
          <JsonLdSchema />
          {mapsQuotaExceeded && (
            <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
              <span>
                Google Maps Platform quota reached. If you are the app owner, visit{' '}
                <a
                  href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-semibold text-amber-950 hover:text-amber-800"
                >
                  maps developer site
                </a>{' '}
                for instructions to update your account.
              </span>
            </div>
          )}
          <RouterView />
          <CookieConsentBanner />
          <OfflineIndicator />
        </ToastProvider>
      </AppProvider>
    </MotionConfig>
  );
}
