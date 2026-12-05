import type { Metadata } from 'next';
import './human-ai.css';

export const metadata = {
  title: 'HUMAN AI | OMEGA x OLYMPUS',
  description: 'A universal digital assistant with real-time global awareness.',
  alternates: { canonical: `https://olympusverse.com/human-ai` },
  openGraph: {
    title: 'HUMAN AI | OMEGA x OLYMPUS' + ' | NEXUS VORTEX',
    description: 'A universal digital assistant with real-time global awareness.',
    url: `https://olympusverse.com/human-ai`,
    siteName: 'NEXUS VORTEX',
    type: 'website',
    locale: 'en_US',
    images: [{ url: 'https://olympusverse.com/images/human-ai/bg.webp' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HUMAN AI | OMEGA x OLYMPUS' + ' | NEXUS VORTEX',
    description: 'A universal digital assistant with real-time global awareness.',
    images: ['https://olympusverse.com/images/human-ai/bg.webp'],
  },
};

export default function HumanAILayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="human-ai-wrapper">
      {children}
    </div>
  );
}


