export const metadata = {
  title: 'Olympus | Grand Multiverse Store',
  description: 'Original graphic apparel from the Olympus archive, plus an interactive tour of the solar system.',
  alternates: { canonical: `https://olympusverse.com/olympus` },
  openGraph: {
    title: 'Olympus | Grand Multiverse Store' + ' | NEXUS VORTEX',
    description: 'Original graphic apparel from the Olympus archive, plus an interactive tour of the solar system.',
    url: `https://olympusverse.com/olympus`,
    siteName: 'NEXUS VORTEX',
    type: 'website',
    locale: 'en_US',
    images: [{ url: 'https://olympusverse.com/images/olympus/bg.webp' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Olympus | Grand Multiverse Store' + ' | NEXUS VORTEX',
    description: 'Original graphic apparel from the Olympus archive, plus an interactive tour of the solar system.',
    images: ['https://olympusverse.com/images/olympus/bg.webp'],
  },
};

export default function OlympusLayout({ children }) {
  return <div className="min-h-dvh bg-[#01020a]">{children}</div>;
}
