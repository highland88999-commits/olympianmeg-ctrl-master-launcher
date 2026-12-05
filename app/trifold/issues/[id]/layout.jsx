// Route metadata (server component; renders children unchanged —
// metadata only, zero DOM/visual change).
import { routeMetadata } from '@/lib/seo';

export async function generateMetadata({ params }) {
  return routeMetadata('trifold/issues/[id]', params);
}

export default function SeoLayout({ children }) {
  return children;
}
