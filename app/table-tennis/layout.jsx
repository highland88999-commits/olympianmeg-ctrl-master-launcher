// Route metadata (server component; renders children unchanged —
// metadata only, zero DOM/visual change).
import { routeMetadata, routeJsonLd } from '@/lib/seo';

export async function generateMetadata() {
  return routeMetadata('table-tennis');
}

export default function SeoLayout({ children }) {
  const jsonLd = routeJsonLd('table-tennis');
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
