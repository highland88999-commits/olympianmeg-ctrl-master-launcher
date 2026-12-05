// Route metadata (server component; renders children unchanged —
// metadata only, zero DOM/visual change).
import { routeMetadata, routeJsonLd } from '@/lib/seo';

export async function generateMetadata() {
  return routeMetadata('water-slide');
}

export default function SeoLayout({ children }) {
  const jsonLd = routeJsonLd('water-slide');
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
