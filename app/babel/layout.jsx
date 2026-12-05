export const metadata = {
  title: 'Babel — Tower of Pocket Universes',
  description: 'Climb the tower. Every floor is a pocket universe.',
  alternates: { canonical: `https://olympusverse.com/babel` },
  openGraph: {
    title: 'Babel — Tower of Pocket Universes' + ' | NEXUS VORTEX',
    description: 'Climb the tower. Every floor is a pocket universe.',
    url: `https://olympusverse.com/babel`,
    siteName: 'NEXUS VORTEX',
    type: 'website',
    locale: 'en_US',
    images: [{ url: 'https://olympusverse.com/og-image.png', width: 1200, height: 600 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Babel — Tower of Pocket Universes' + ' | NEXUS VORTEX',
    description: 'Climb the tower. Every floor is a pocket universe.',
    images: ['https://olympusverse.com/og-image.png'],
  },
};

export default function BabelLayout({ children }) {
  return <div className="fixed inset-0 bg-black overflow-hidden">{children}</div>;
}
