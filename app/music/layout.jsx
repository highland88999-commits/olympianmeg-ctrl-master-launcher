// app/music/layout.jsx — MERGED (push-all-4, Dec 5 2026): the SEO
// round's route metadata (title/description via routeMetadata('music')
// + JSON-LD script) AND the PWA round's /music manifest + Apple touch
// icon + appleWebApp title. The PWA fields ride inside
// generateMetadata's return — there is no second `metadata` export
// (Next forbids both). /music owns its own manifest so an installed
// Music app opens on /music (not the hub). The site-wide manifest
// (start_url "/") still serves the rest of the site. No service worker:
// iOS does not need one for Add to Home Screen.
import { routeMetadata, routeJsonLd } from '@/lib/seo';

export async function generateMetadata() {
  return {
    ...routeMetadata('music'),
    manifest: '/music-manifest.webmanifest',
    icons: {
      apple: [
        { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
      ],
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title: 'Music',
    },
  };
}

export default function SeoLayout({ children }) {
  const jsonLd = routeJsonLd('music');
  return (
    <>
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      ) : null}
      {children}
    </>
  );
}
