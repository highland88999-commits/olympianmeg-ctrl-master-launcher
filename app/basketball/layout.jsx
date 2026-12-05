import { routeJsonLd } from '@/lib/seo';
export const metadata = {
  title: 'Streetball | Full-Court Shootout',
  description: 'A full-court, two-hoop mobile basketball shootout. Drag to aim, let go to shoot.',
  alternates: { canonical: `https://olympusverse.com/basketball` },
  openGraph: {
    title: 'Streetball | Full-Court Shootout' + ' | NEXUS VORTEX',
    description: 'A full-court, two-hoop mobile basketball shootout. Drag to aim, let go to shoot.',
    url: `https://olympusverse.com/basketball`,
    siteName: 'NEXUS VORTEX',
    type: 'website',
    locale: 'en_US',
    images: [{ url: 'https://olympusverse.com/images/basketball/basketball-bg.webp' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Streetball | Full-Court Shootout' + ' | NEXUS VORTEX',
    description: 'A full-court, two-hoop mobile basketball shootout. Drag to aim, let go to shoot.',
    images: ['https://olympusverse.com/images/basketball/basketball-bg.webp'],
  },
};

export const viewport = {
  themeColor: '#04060c',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function BasketballLayout({ children }) {
  const jsonLd = routeJsonLd('basketball');
  return (
    <div className="w-screen h-dvh overflow-hidden bg-[#04060c] text-white antialiased">
      {jsonLd ? (<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />) : null}
      {children}
    </div>
  );
}
