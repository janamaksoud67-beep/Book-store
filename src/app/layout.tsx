import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Sans_Arabic, Reem_Kufi } from 'next/font/google';
import { ToastProvider } from '@/shared/ui/Toast';
import { MotionRoot } from '@/shared/ui/MotionRoot';
import { ServiceWorker } from '@/shared/ui/ServiceWorker';
import { SITE } from '@/shared/config/site';
import { dirOf } from '@/shared/i18n/dict';
import { getLook } from '@/modules/site/server';
import './styles/base.css';
import './styles/shop.css';
import './styles/admin.css';
import './styles/experience.css';

/* Arabic-first typefaces: IBM Plex Sans Arabic for UI text (clear at small sizes, matching Latin),
   Reem Kufi for display headings and the brand. */
const sans = IBM_Plex_Sans_Arabic({ subsets: ['arabic', 'latin'], weight: ['400', '500', '600', '700'], variable: '--font-ui', display: 'swap' });
const display = Reem_Kufi({ subsets: ['arabic', 'latin'], weight: ['500', '600', '700'], variable: '--font-brand', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: 'فيحاء — منصة متاجر طرابلس', template: '%s · فيحاء' },
  description: 'فيحاء: منصة متاجر في طرابلس، لبنان — تصفّح المتاجر، اطلب مباشرة، واستلم بتوصيل سريع.',
  applicationName: 'فيحاء',
  appleWebApp: { capable: true, title: 'فيحاء', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
  openGraph: { type: 'website', siteName: 'فيحاء', locale: 'ar_LB' },
  icons: { icon: '/icons/icon.svg', apple: '/icons/apple-touch-icon.png' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#FAF6EF' }, { media: '(prefers-color-scheme: dark)', color: '#1F1915' }],
};

const REVEAL_BOOT = `(function(){var d=document.documentElement;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.setAttribute('data-rv','');setTimeout(function(){if(!window.__rv)d.removeAttribute('data-rv')},5000)})()`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const look = await getLook();
  return (
    <html lang={look.lang} dir={dirOf(look.lang)} data-theme={look.theme} data-site-theme={look.siteTheme.id} className={`${sans.variable} ${display.variable}`} suppressHydrationWarning>
      <head>
        {/* Live site theme (admin-managed). Colours are validated hex values. */}
        <style id="site-theme" dangerouslySetInnerHTML={{ __html: look.themeCss }} />
        {/* Enables staggered scroll reveals before first paint; static string, no user data. */}
        <script dangerouslySetInnerHTML={{ __html: REVEAL_BOOT }} />
      </head>
      <body suppressHydrationWarning>
        <ToastProvider>{children}</ToastProvider>
        <MotionRoot />
        <ServiceWorker />
      </body>
    </html>
  );
}
