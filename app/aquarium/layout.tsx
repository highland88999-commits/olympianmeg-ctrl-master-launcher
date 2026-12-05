import type { Metadata } from 'next';

export const metadata = {
  title: 'AQUARIUM | Multi-Node Console',
  description: 'Observatory video matrix terminal.',
  alternates: { canonical: `https://olympusverse.com/aquarium` },
  openGraph: {
    title: 'AQUARIUM | Multi-Node Console' + ' | NEXUS VORTEX',
    description: 'Observatory video matrix terminal.',
    url: `https://olympusverse.com/aquarium`,
    siteName: 'NEXUS VORTEX',
    type: 'website',
    locale: 'en_US',
    images: [{ url: 'https://olympusverse.com/images/aquarium/bg.webp' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AQUARIUM | Multi-Node Console' + ' | NEXUS VORTEX',
    description: 'Observatory video matrix terminal.',
    images: ['https://olympusverse.com/images/aquarium/bg.webp'],
  },
};

export default function AquariumLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="aquarium-wrapper">
      {children}
    </div>
  );
}


