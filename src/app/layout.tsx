import type { Metadata, Viewport } from 'next';
import { Outfit, Inter, Instrument_Serif } from 'next/font/google';
import './globals.css';
import { AppProviders } from '@/components/providers/AppProviders';
import { PromoBanner } from '@/components/layout/PromoBanner';
import { WeatherBar } from '@/components/layout/WeatherBar';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  title: "Miguel's Landscaping | St. Cloud, Lake Nona & Greater Orlando",
  description:
    'Nearly 20 years of Central Florida landscaping craftsmanship. St. Augustine & Zoysia lawn care, storm-ready palm trimming, and instant trilingual quotes in St. Cloud, Lake Nona, Kissimmee, and Orlando.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icons/icon.svg',
    apple: '/icons/icon.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#1B5E20',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const localBusinessSchema = {
    '@context': 'https://schema.org',
    '@type': 'LandscapingBusiness',
    name: "Miguel's Landscaping Company",
    url: baseUrl,
    telephone: '+1-407-555-0194',
    foundingDate: '2006',
    priceRange: '$$',
    areaServed: [
      'St. Cloud, FL',
      'Lake Nona, FL',
      'Kissimmee, FL',
      'Harmony, FL',
      'Narcoossee, FL',
      'Hunters Creek, FL',
      'Winter Park, FL',
    ],
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'St. Cloud',
      addressRegion: 'FL',
      postalCode: '34769',
      addressCountry: 'US',
    },
    availableLanguage: ['English', 'Spanish', 'Portuguese'],
  };

  return (
    <html
      lang="en"
      data-theme="alabaster"
      className={`${outfit.variable} ${inter.variable} ${instrumentSerif.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }}
        />
        <AppProviders>
          <PromoBanner />
          <WeatherBar />
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </AppProviders>
      </body>
    </html>
  );
}
