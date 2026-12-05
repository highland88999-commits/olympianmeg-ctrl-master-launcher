import { routeJsonLd } from '@/lib/seo';
export const metadata = {
  title: 'Wizards Chess',
  description: 'WebGL Wizards Chess — play in your browser',
  alternates: { canonical: `https://olympusverse.com/chess` },
  openGraph: {
    title: 'Wizards Chess' + ' | NEXUS VORTEX',
    description: 'WebGL Wizards Chess — play in your browser',
    url: `https://olympusverse.com/chess`,
    siteName: 'NEXUS VORTEX',
    type: 'website',
    locale: 'en_US',
    images: [{ url: 'https://olympusverse.com/images/chess/chess-bg.webp' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Wizards Chess' + ' | NEXUS VORTEX',
    description: 'WebGL Wizards Chess — play in your browser',
    images: ['https://olympusverse.com/images/chess/chess-bg.webp'],
  },
};

export default function ChessLayout({ children }) {
  const jsonLd = routeJsonLd('chess');
  return (
    <div className="w-screen h-dvh overflow-hidden bg-[#050505] text-white antialiased">
      {jsonLd ? (<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />) : null}
      {children}
    </div>
  );
}


