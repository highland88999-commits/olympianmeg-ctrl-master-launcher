import { routeJsonLd } from '@/lib/seo';
import type { Metadata } from 'next';

export const metadata = {
  title: 'Cyberpunk Luge | Zeus Nexus',
  description: 'Neon Descent Engine.',
  alternates: { canonical: `https://olympusverse.com/luge` },
  openGraph: {
    title: 'Cyberpunk Luge | Zeus Nexus' + ' | NEXUS VORTEX',
    description: 'Neon Descent Engine.',
    url: `https://olympusverse.com/luge`,
    siteName: 'NEXUS VORTEX',
    type: 'website',
    locale: 'en_US',
    images: [{ url: 'https://olympusverse.com/images/luge/bg.webp' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Cyberpunk Luge | Zeus Nexus' + ' | NEXUS VORTEX',
    description: 'Neon Descent Engine.',
    images: ['https://olympusverse.com/images/luge/bg.webp'],
  },
};

export default function LugeLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = routeJsonLd('luge');
  return (
    <div className="w-screen h-dvh m-0 p-0 overflow-hidden bg-black font-mono">
      {jsonLd ? (<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />) : null}
      {children}
    </div>
  );
}


