// Route metadata (server component; renders children unchanged —
// metadata only, zero DOM/visual change).
import { routeMetadata } from '@/lib/seo';

export async function generateMetadata() {
  return routeMetadata('to-infinity-and-beyond');
}

export default function SeoLayout({ children }) {
  return children;
}
