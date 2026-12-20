import { Geist, Geist_Mono, IBM_Plex_Sans_Arabic } from 'next/font/google';

// Geist for Latin text and all figures, its monospace for codes and instrument labels, and IBM Plex
// Sans Arabic for Arabic letters. The automatic fallback is off because it is Arial, which has
// Arabic letters of its own and would win over Plex for every Arabic word.
const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
  display: 'swap',
  adjustFontFallback: false,
});
const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  display: 'swap',
  adjustFontFallback: false,
});
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex-arabic',
  display: 'swap',
  adjustFontFallback: false,
});

export const fontClasses = `${geist.variable} ${geistMono.variable} ${plexArabic.variable}`;
