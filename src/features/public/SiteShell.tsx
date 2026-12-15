import React, { useEffect, useState } from 'react';
import {
  Globe,
  HelpCircle,
  LayoutDashboard,
  Menu,
  Monitor,
  Moon,
  Palette,
  Phone,
  Smartphone,
  Sun,
} from 'lucide-react';
import { CANONICAL_PROPERTY } from '../../content/canonical.ts';
import { useApp, type ThemePreference } from '../../context/AppContext.tsx';
import { BrandLogo } from '../../components/BrandLogo.tsx';
import { openCookieSettingsModal } from '../../components/CookieConsent.tsx';
import { PWAInstallButton } from '../../components/PwaControls.tsx';
import { Button, DropdownMenu, Separator, Sheet } from '../../components/ui/index.ts';

export const SiteShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { locale, setLocale, t, theme, setTheme, route, navigate } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor;

  const navItems = [
    { path: '/rooms', label: t.nav.rooms },
    { path: '/arrival', label: t.nav.arrival },
    { path: '/location', label: t.nav.location },
    { path: '/reviews', label: t.nav.reviews },
    { path: '/faq', label: t.nav.faq },
  ];

  const secondaryLinks = [
    { path: '/help', label: locale === 'ar' ? 'مركز المساعدة' : 'Help Center' },
    { path: '/facilities', label: t.nav.facilities },
    { path: '/gallery', label: locale === 'ar' ? 'معرض الصور' : 'Gallery' },
    { path: '/tours', label: t.nav.tours },
    { path: '/policies', label: t.nav.policies },
    { path: '/contact', label: t.nav.contact },
    { path: '/design', label: locale === 'ar' ? 'نظام التصميم' : 'Design System' },
  ];

  const languageItems = [
    {
      id: 'en',
      label: 'English',
      hint: 'LTR',
      active: locale === 'en',
      onSelect: () => setLocale('en'),
    },
    {
      id: 'ar',
      label: 'العربية',
      hint: 'RTL',
      active: locale === 'ar',
      onSelect: () => setLocale('ar'),
    },
  ];

  const themeItems = (['light', 'dark', 'system'] as ThemePreference[]).map((opt) => ({
    id: opt,
    label: t.theme[opt],
    icon:
      opt === 'light' ? (
        <Sun className="w-3.5 h-3.5" />
      ) : opt === 'dark' ? (
        <Moon className="w-3.5 h-3.5" />
      ) : (
        <Monitor className="w-3.5 h-3.5" />
      ),
    active: theme === opt,
    onSelect: () => setTheme(opt),
  }));

  const portalItems = [
    {
      id: 'dashboard',
      label: t.nav.staffConsole,
      hint: locale === 'ar' ? 'إدارة' : 'PMS',
      icon: <LayoutDashboard className="w-3.5 h-3.5 text-brass" aria-hidden="true" />,
      active: route === '/dashboard' || route.startsWith('/dashboard/'),
      onSelect: () => navigate('/dashboard'),
    },
    {
      id: 'guest-app',
      label: t.nav.guestApp,
      hint: 'PWA',
      icon: <Smartphone className="w-3.5 h-3.5 text-brass" aria-hidden="true" />,
      active: route === '/app' || route.startsWith('/app/'),
      onSelect: () => navigate('/app'),
    },
    {
      id: 'help',
      label: locale === 'ar' ? 'مركز المساعدة' : 'Help Center',
      icon: <HelpCircle className="w-3.5 h-3.5 text-brass" aria-hidden="true" />,
      active: route === '/help' || route.startsWith('/help/'),
      onSelect: () => navigate('/help'),
    },
    {
      id: 'design',
      label: locale === 'ar' ? 'نظام التصميم' : 'Design System',
      icon: <Palette className="w-3.5 h-3.5 text-brass" aria-hidden="true" />,
      active: route === '/design',
      onSelect: () => navigate('/design'),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Top Bar Contract: 3 zones (Brand — 5 nav links — Primary Action + DropdownMenu utilities) */}
      <header
        className={`sticky top-0 z-40 transition-colors duration-200 border-b ${
          scrolled
            ? 'bg-background/90 backdrop-blur-md border-border'
            : 'bg-background/95 border-transparent'
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md py-1"
          >
            <BrandLogo size="sm" />
          </button>

          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-5 xl:gap-6 text-sm font-medium text-muted-foreground"
          >
            {navItems.map((item) => {
              const active = route === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className={`whitespace-nowrap shrink-0 py-2 transition-colors hover:text-foreground border-b-2 ${
                    active ? 'text-foreground border-brass' : 'border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5">
              <DropdownMenu
                ariaLabel={locale === 'en' ? 'Select language' : 'اختر اللغة'}
                items={languageItems}
                trigger={
                  <Button variant="ghost" size="sm" type="button" className="min-h-[40px]">
                    <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{locale === 'en' ? 'EN' : 'العربية'}</span>
                  </Button>
                }
              />

              <DropdownMenu
                ariaLabel={t.theme.label}
                items={themeItems}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon"
                    type="button"
                    aria-label={`${t.theme.label}: ${t.theme[theme]}`}
                    className="min-h-[40px] min-w-[40px]"
                  >
                    <ThemeIcon className="w-4 h-4" aria-hidden="true" />
                  </Button>
                }
              />
              <DropdownMenu
                ariaLabel={locale === 'ar' ? 'بوابات الدخول' : 'Portals & Apps'}
                items={portalItems}
                trigger={
                  <Button variant="outline" size="sm" type="button" className="min-h-[40px]">
                    <LayoutDashboard className="w-3.5 h-3.5 text-brass shrink-0" aria-hidden="true" />
                    <span>{locale === 'ar' ? 'البوابات' : 'Portals'}</span>
                  </Button>
                }
              />
            </div>

            <Button onClick={() => navigate('/book')} className="min-h-[40px] px-3 sm:px-4 text-xs sm:text-sm">
              {t.nav.book}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden min-h-[40px] min-w-[40px]"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile navigation Sheet */}
      <Sheet
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        side="end"
        title={<BrandLogo size="sm" />}
        className="max-w-xs"
      >
        <div className="h-full flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-col gap-1">
              {[...navItems, ...secondaryLinks].map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate(item.path);
                  }}
                  className="min-h-[44px] px-3 rounded-lg text-start text-sm font-medium hover:bg-secondary transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <Separator />

            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                className="justify-start"
                onClick={() => {
                  setMobileOpen(false);
                  navigate('/app');
                }}
              >
                <Smartphone className="w-4 h-4 text-brass" aria-hidden="true" />
                <span>{t.nav.guestApp}</span>
              </Button>
              <Button
                variant="outline"
                className="justify-start"
                onClick={() => {
                  setMobileOpen(false);
                  navigate('/dashboard');
                }}
              >
                <LayoutDashboard className="w-4 h-4 text-brass" aria-hidden="true" />
                <span>{t.nav.staffConsole}</span>
              </Button>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex items-center justify-between gap-2">
            <DropdownMenu
              ariaLabel="Language"
              align="start"
              items={languageItems}
              trigger={
                <Button variant="secondary" size="sm" type="button">
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{locale === 'en' ? 'English' : 'العربية'}</span>
                </Button>
              }
            />
            <DropdownMenu
              ariaLabel={t.theme.label}
              align="end"
              items={themeItems}
              trigger={
                <Button variant="secondary" size="sm" type="button">
                  <ThemeIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.theme[theme]}</span>
                </Button>
              }
            />
          </div>
        </div>
      </Sheet>

      <main className="flex-1">{children}</main>

      {/* Quiet, grounded footer */}
      <footer className="border-t border-border bg-card/60 mt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-4 space-y-3">
              <BrandLogo size="md" />
              <p className="text-sm text-muted-foreground leading-relaxed">
                {locale === 'ar' ? CANONICAL_PROPERTY.addressAr : CANONICAL_PROPERTY.addressEn}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1 text-sm">
                <a
                  href={`https://wa.me/${CANONICAL_PROPERTY.whatsappDigits}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-foreground hover:text-brass underline-offset-4 hover:underline ltr-digits"
                >
                  <span>{t.common.whatsappBtn}: {CANONICAL_PROPERTY.whatsapp}</span>
                </a>
                <span className="text-muted-foreground" aria-hidden="true">·</span>
                <a
                  href={`tel:${CANONICAL_PROPERTY.landline.replaceAll(' ', '')}`}
                  className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground ltr-digits"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{CANONICAL_PROPERTY.landline}</span>
                </a>
              </div>
              <div className="pt-2">
                <PWAInstallButton />
              </div>
            </div>

            <div className="md:col-span-4 grid grid-cols-2 gap-4 text-sm">
              <div className="space-y-2">
                <p className="font-semibold text-foreground">
                  {locale === 'ar' ? 'الإقامة' : 'The Stay'}
                </p>
                <ul className="space-y-1.5 text-muted-foreground">
                  {navItems.map((n) => (
                    <li key={n.path}>
                      <button
                        type="button"
                        onClick={() => navigate(n.path)}
                        className="hover:text-foreground transition-colors"
                      >
                        {n.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2">
                <p className="font-semibold text-foreground">
                  {locale === 'ar' ? 'معلومات إضافية' : 'Details'}
                </p>
                <ul className="space-y-1.5 text-muted-foreground">
                  {secondaryLinks.map((n) => (
                    <li key={n.path}>
                      <button
                        type="button"
                        onClick={() => navigate(n.path)}
                        className="hover:text-foreground transition-colors"
                      >
                        {n.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="md:col-span-4 space-y-3">
              <p className="text-sm font-semibold text-foreground">
                {locale === 'ar' ? 'تطبيق الضيف وإدارة التشغيل' : 'Portals'}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => navigate('/app')}>
                  <Smartphone className="w-4 h-4 text-brass" aria-hidden="true" />
                  <span>{t.nav.guestApp}</span>
                </Button>
                <Button variant="outline" onClick={() => navigate('/dashboard')}>
                  <LayoutDashboard className="w-4 h-4 text-brass" aria-hidden="true" />
                  <span>{t.nav.staffConsole}</span>
                </Button>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {t.common.footerNote}
              </p>
              <div>
                <button
                  type="button"
                  onClick={openCookieSettingsModal}
                  className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors"
                >
                  {locale === 'ar' ? 'إعدادات ملفات الارتباط والخصوصية' : 'Cookie & privacy settings'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
