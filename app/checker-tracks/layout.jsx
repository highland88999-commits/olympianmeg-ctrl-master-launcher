import { routeJsonLd } from '@/lib/seo';
export const metadata = {
  title: 'Checker Tracks | Olympus',
  description: 'Eleven neon checker tracks. Fast straights, slow twists. Free until February 25, 2027 — all 11 tracks free during the free window.',
  alternates: { canonical: `https://olympusverse.com/checker-tracks` },
  openGraph: {
    title: 'Checker Tracks | Olympus' + ' | NEXUS VORTEX',
    description: 'Eleven neon checker tracks. Fast straights, slow twists. Free until February 25, 2027 — all 11 tracks free during the free window.',
    url: `https://olympusverse.com/checker-tracks`,
    siteName: 'NEXUS VORTEX',
    type: 'website',
    locale: 'en_US',
    images: [{ url: 'https://olympusverse.com/og-image.png', width: 1200, height: 600 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Checker Tracks | Olympus' + ' | NEXUS VORTEX',
    description: 'Eleven neon checker tracks. Fast straights, slow twists. Free until February 25, 2027 — all 11 tracks free during the free window.',
    images: ['https://olympusverse.com/og-image.png'],
  },
};

export default function CheckerTracksLayout({ children }) {
  const jsonLd = routeJsonLd('checker-tracks');
  return <div className="min-h-screen bg-[#05050f] text-white">{jsonLd ? (<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />) : null}
      {children}</div>;
}
