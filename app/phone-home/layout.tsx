import type { Metadata, Viewport } from 'next';

export const metadata = {
  title: 'Silver Glass Comms',
  description: 'P2P WebRTC Audio & Message Terminal',
  alternates: { canonical: `https://olympusverse.com/phone-home` },
  openGraph: {
    title: 'Silver Glass Comms' + ' | NEXUS VORTEX',
    description: 'P2P WebRTC Audio & Message Terminal',
    url: `https://olympusverse.com/phone-home`,
    siteName: 'NEXUS VORTEX',
    type: 'website',
    locale: 'en_US',
    images: [{ url: 'https://olympusverse.com/images/phone-home/bg-still.webp' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Silver Glass Comms' + ' | NEXUS VORTEX',
    description: 'P2P WebRTC Audio & Message Terminal',
    images: ['https://olympusverse.com/images/phone-home/bg-still.webp'],
  },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'SGC',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#000000',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="antialiased w-screen h-dvh overflow-hidden bg-black text-slate-200">
      {children}
    </div>
  );
}


