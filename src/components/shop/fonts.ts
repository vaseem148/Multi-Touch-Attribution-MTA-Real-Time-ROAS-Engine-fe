import { Marcellus, Reem_Kufi } from 'next/font/google';

// The shop's own voice: two inscriptional faces for its name and headings. Everything else keeps the
// text fonts of the app.
const latin = Marcellus({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-marcellus',
  display: 'swap',
  adjustFontFallback: false,
});
const arabic = Reem_Kufi({
  subsets: ['arabic'],
  variable: '--font-reem-kufi',
  display: 'swap',
  adjustFontFallback: false,
});

export const shopFonts = `${latin.variable} ${arabic.variable}`;
