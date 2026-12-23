import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Analytics } from '@vercel/analytics/next';
import { Geist, Geist_Mono } from 'next/font/google';
import { ThemeProvider } from '@/components/ThemeProvider';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ChatWidget from '@/components/ChatWidget';
import AnalyticsConsent from '@/components/AnalyticsConsent';
import CommandMenu from '@/components/ui/CommandMenu';
import { themeInitScript } from '@/lib/theme';
import { OG_IMAGE, SITE_NAME, SITE_URL } from '@/lib/site';
import './globals.css';

const sans = Geist({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

const TITLE = 'Omar Amine | Frontend Engineer';
const DESCRIPTION =
  'Frontend engineer in Casablanca building fast, responsive web apps with React, Next.js, TypeScript and Tailwind CSS.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description:
    'Omar Amine is a frontend engineer in Casablanca building fast, responsive web apps with React, Next.js, TypeScript and Tailwind CSS. See projects, experience and get in touch.',
  alternates: { canonical: '/' },
  icons: { icon: { url: '/favicon.svg', type: 'image/svg+xml' } },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: 'Omar Amine, Frontend Engineer: React, Next.js, TypeScript, Tailwind CSS',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@OmarAMI03151544',
    title: TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
};

export const viewport: Viewport = {
  themeColor: '#081029',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The theme script adds the `dark` class before React hydrates
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      {/* Browser extensions such as ColorZilla add attributes to <body> before React loads */}
      <body suppressHydrationWarning>
        <ThemeProvider>
          <div className="min-h-screen flex flex-col">
            <Navbar />
            {/* Clip sideways overflow from slide-in animations so mobile can't scroll horizontally */}
            <main className="flex-1 overflow-x-clip">{children}</main>
            <Footer />
          </div>
          <ChatWidget />
          <CommandMenu />
          <AnalyticsConsent />
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
