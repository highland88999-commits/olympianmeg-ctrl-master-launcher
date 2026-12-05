// Route metadata (server component; renders children unchanged —
// metadata only, zero DOM/visual change).
import { routeMetadata } from '@/lib/seo';

export async function generateMetadata({ params }) {
  return routeMetadata('communiverse/world/[id]', params);
}

export default function SeoLayout({ children }) {
  return children;
}
