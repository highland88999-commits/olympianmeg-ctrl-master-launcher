// Route metadata (server component; renders children unchanged —
// metadata only, zero DOM/visual change).
import { routeMetadata, routeJsonLd } from '@/lib/seo';

export async function generateMetadata() {
  return routeMetadata('neon-racer');
}

export default function SeoLayout({ children }) {
  const jsonLd = routeJsonLd('neon-racer');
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
