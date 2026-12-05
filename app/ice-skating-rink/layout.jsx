// Route metadata (server component; renders children unchanged —
// metadata only, zero DOM/visual change).
import { routeMetadata } from '@/lib/seo';

export async function generateMetadata() {
  return routeMetadata('ice-skating-rink');
}

export default function SeoLayout({ children }) {
  return children;
}
