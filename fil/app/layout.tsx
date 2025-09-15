
import type { Metadata, Viewport } from 'next';
import './globals.css';
import SplashScreen from '../components/SplashScreen';
import PWAInstaller from '../components/PWAInstaller';
import AppIconGenerator from '../components/AppIconGenerator';

export const metadata: Metadata = {
  title: 'ROX Distribution - نظام إدارة المبيعات',
  description: 'نظام متكامل لإدارة المبيعات والفواتير - شركة ROX للتوزيع',
  applicationName: 'ROX Distribution',
  authors: [{ name: 'ROX Distribution Team' }],
  generator: 'ROX Sales Management System',
  keywords: ['مبيعات', 'فواتير', 'إدارة', 'توزيع', 'ROX', 'sales', 'invoices', 'management'],
  referrer: 'origin-when-cross-origin',
  creator: 'ROX Distribution',
  publisher: 'ROX Distribution',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'ROX Distribution',
    startupImage: [
      {
        url: '/icons/splash-640x1136.png',
        media: '(device-width: 320px) and (device-height: 568px) and (-webkit-device-pixel-ratio: 2)',
      },
      {
        url: '/icons/splash-750x1334.png', 
        media: '(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2)',
      },
      {
        url: '/icons/splash-1242x2208.png',
        media: '(device-width: 414px) and (device-height: 736px) and (-webkit-device-pixel-ratio: 3)',
      },
    ],
  },
  openGraph: {
    type: 'website',
    locale: 'ar_SA',
    url: 'https://rox-distribution.app',
    siteName: 'ROX Distribution',
    title: 'ROX Distribution - نظام إدارة المبيعات',
    description: 'نظام متكامل لإدارة المبيعات والفواتير - شركة ROX للتوزيع',
    images: [
      {
        url: '/icons/icon-512x512.png',
        width: 512,
        height: 512,
        alt: 'ROX Distribution Logo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ROX Distribution - نظام إدارة المبيعات',
    description: 'نظام متكامل لإدارة المبيعات والفواتير',
    images: ['/icons/icon-512x512.png'],
  },
  icons: {
    icon: [
      { url: '/icons/icon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-96x96.png', sizes: '96x96', type: 'image/png' },
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/icon-152x152.png', sizes: '152x152', type: 'image/png' },
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/icons/icon-192x192.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#4F46E5' },
    { media: '(prefers-color-scheme: dark)', color: '#4F46E5' },
  ],
  colorScheme: 'light',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="ROX Distribution" />
        <meta name="application-name" content="ROX Distribution" />
        <meta name="msapplication-TileColor" content="#4F46E5" />
        <meta name="msapplication-TileImage" content="/icons/icon-144x144.png" />
        <meta name="msapplication-config" content="/browserconfig.xml" />
      </head>
      <body>
        <SplashScreen />
        {children}
        <PWAInstaller />
        <AppIconGenerator />
      </body>
    </html>
  );
}
