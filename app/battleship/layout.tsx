import { routeJsonLd } from '@/lib/seo';
import type { Metadata } from "next";

export const metadata = {
  title: "Battleship",
  description: "WebGL 3D Neon Battleship - Powered by Olympus",
  alternates: { canonical: `https://olympusverse.com/battleship` },
  openGraph: {
    title: "Battleship" + ' | NEXUS VORTEX',
    description: "WebGL 3D Neon Battleship - Powered by Olympus",
    url: `https://olympusverse.com/battleship`,
    siteName: 'NEXUS VORTEX',
    type: 'website',
    locale: 'en_US',
    images: [{ url: 'https://olympusverse.com/images/battleship/battleship-bg.webp' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Battleship" + ' | NEXUS VORTEX',
    description: "WebGL 3D Neon Battleship - Powered by Olympus",
    images: ['https://olympusverse.com/images/battleship/battleship-bg.webp'],
  },
};

export default function BattleshipLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = routeJsonLd('battleship');
  return (
    <div className="w-screen h-dvh overflow-hidden bg-[#050505] text-white antialiased">
      {jsonLd ? (<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />) : null}
      {children}
    </div>
  );
}


