import type { Metadata } from "next";

export const metadata = {
  title: "CERBERUS | Global Network Node",
  description: "Universal Panning Environment & Web Proxy Workspace",
  alternates: { canonical: `https://olympusverse.com/cerberus` },
  openGraph: {
    title: "CERBERUS | Global Network Node" + ' | NEXUS VORTEX',
    description: "Universal Panning Environment & Web Proxy Workspace",
    url: `https://olympusverse.com/cerberus`,
    siteName: 'NEXUS VORTEX',
    type: 'website',
    locale: 'en_US',
    images: [{ url: 'https://olympusverse.com/images/cerberus/bg.webp' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: "CERBERUS | Global Network Node" + ' | NEXUS VORTEX',
    description: "Universal Panning Environment & Web Proxy Workspace",
    images: ['https://olympusverse.com/images/cerberus/bg.webp'],
  },
};

export default function CerberusLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="w-screen h-dvh overflow-hidden bg-[#050505] text-white antialiased overscroll-none font-bitcount">
      {children}
    </div>
  );
}


