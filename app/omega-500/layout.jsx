import { routeJsonLd } from '@/lib/seo';
export const metadata = {
  title: 'Omega 500 | Olympus',
  description: 'Nine cars. Twenty tracks. Five hundred miles.',
  alternates: { canonical: `https://olympusverse.com/omega-500` },
  openGraph: {
    title: 'Omega 500 | Olympus' + ' | NEXUS VORTEX',
    description: 'Nine cars. Twenty tracks. Five hundred miles.',
    url: `https://olympusverse.com/omega-500`,
    siteName: 'NEXUS VORTEX',
    type: 'website',
    locale: 'en_US',
    images: [{ url: 'https://olympusverse.com/og-image.png', width: 1200, height: 600 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Omega 500 | Olympus' + ' | NEXUS VORTEX',
    description: 'Nine cars. Twenty tracks. Five hundred miles.',
    images: ['https://olympusverse.com/og-image.png'],
  },
};

export default function Omega500Layout({ children }) {
  const jsonLd = routeJsonLd('omega-500');
  return <div className="min-h-screen bg-[#0a0a12] text-white">{jsonLd ? (<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />) : null}
      {children}</div>;
}
