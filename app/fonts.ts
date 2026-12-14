// Self-hosted fonts (Dec 14, 2026 restore fix).
//
// Was next/font/google (Inter / Orbitron / Rajdhani, latin). The Google
// loader fetches fonts.googleapis.com at BUILD time and crashed two
// Vercel production builds of main head a7c4a602 ("Cannot read
// properties of null (reading '1')" in app/alexandria/artifact).
// Same families, weights, latin subset, display swap — now local
// woff2 under app/fonts/, so builds never touch the network for fonts.
import localFont from 'next/font/local';

export const inter = localFont({
  src: './fonts/inter-100-900.woff2',
  weight: '100 900',
  display: 'swap',
});

export const orbitron = localFont({
  src: './fonts/orbitron-400-700.woff2',
  weight: '400 700',
  display: 'swap',
  variable: '--font-orbitron',
});

export const rajdhani = localFont({
  src: [
    { path: './fonts/rajdhani-400.woff2', weight: '400', style: 'normal' },
    { path: './fonts/rajdhani-600.woff2', weight: '600', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-rajdhani',
});
