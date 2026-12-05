import type { Metadata } from 'next';

export const metadata = {
  title: 'SANCTUARY | THERAPY NODE',
  description: 'Gaze Chamber',
  alternates: { canonical: `https://olympusverse.com/sanctuary` },
  openGraph: {
    title: 'SANCTUARY | THERAPY NODE' + ' | NEXUS VORTEX',
    description: 'Gaze Chamber',
    url: `https://olympusverse.com/sanctuary`,
    siteName: 'NEXUS VORTEX',
    type: 'website',
    locale: 'en_US',
    images: [{ url: 'https://olympusverse.com/images/sanctuary/bg-ambient.webp' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SANCTUARY | THERAPY NODE' + ' | NEXUS VORTEX',
    description: 'Gaze Chamber',
    images: ['https://olympusverse.com/images/sanctuary/bg-ambient.webp'],
  },
};

export default function SanctuaryLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-screen h-dvh m-0 p-0 overflow-hidden bg-[#030305] font-mono">
      {children}
    </div>
  );
}


