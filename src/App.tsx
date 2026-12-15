import React from 'react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { JsonLdSchema } from './components/JsonLdSchema.tsx';
import { OfflineIndicator } from './components/PwaControls.tsx';
import { Button, ToastProvider } from './components/ui/index.ts';
import { SiteShell } from './features/public/SiteShell.tsx';
import { HomePage } from './features/public/HomePage.tsx';
import { RoomsView } from './features/public/RoomsView.tsx';
import { BookingFlow } from './features/public/BookingFlow.tsx';
import { DesignSystemPage } from './features/public/DesignSystemPage.tsx';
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
    return <GuestApp />;
  }

  if (route === '/dashboard' || route.startsWith('/dashboard/')) {
    return <OperationsDashboard />;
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

  return <SiteShell>{page}</SiteShell>;
};

export default function App() {
  return (
    <AppProvider>
      <ToastProvider>
        <JsonLdSchema />
        <RouterView />
        <OfflineIndicator />
      </ToastProvider>
    </AppProvider>
  );
}
