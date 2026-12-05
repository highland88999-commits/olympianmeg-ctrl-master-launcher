// Route metadata (server component; renders children unchanged —
// metadata only, zero DOM/visual change).
import { routeMetadata } from '@/lib/seo';

export async function generateMetadata() {
  return routeMetadata('statue-of-liberty');
}

export default function SeoLayout({ children }) {
  return children;
}
