export const metadata = {
  title: 'World Engine | 3D World Builder',
  description: 'Generate 3D worlds, characters, vehicles, weapons, weather, and objects with AI, and walk through them in a live 3D engine.',
  alternates: { canonical: `https://olympusverse.com/world-engine` },
  openGraph: {
    title: 'World Engine | 3D World Builder' + ' | NEXUS VORTEX',
    description: 'Generate 3D worlds, characters, vehicles, weapons, weather, and objects with AI, and walk through them in a live 3D engine.',
    url: `https://olympusverse.com/world-engine`,
    siteName: 'NEXUS VORTEX',
    type: 'website',
    locale: 'en_US',
    images: [{ url: 'https://olympusverse.com/images/world-engine/worldengine-bg.webp' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'World Engine | 3D World Builder' + ' | NEXUS VORTEX',
    description: 'Generate 3D worlds, characters, vehicles, weapons, weather, and objects with AI, and walk through them in a live 3D engine.',
    images: ['https://olympusverse.com/images/world-engine/worldengine-bg.webp'],
  },
};

export default function WorldEngineLayout({ children }) {
  return <div className="min-h-dvh bg-black text-white antialiased">{children}</div>;
}
