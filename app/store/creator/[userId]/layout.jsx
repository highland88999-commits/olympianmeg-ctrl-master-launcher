// Route metadata (server component; renders children unchanged —
// metadata only, zero DOM/visual change).
import { routeMetadata } from '@/lib/seo';

export async function generateMetadata({ params }) {
  return routeMetadata('store/creator/[userId]', params);
}

export default function SeoLayout({ children }) {
  return children;
}
