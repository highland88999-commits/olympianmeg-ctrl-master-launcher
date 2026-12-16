// Route metadata (server component; renders children unchanged).
// TODO(coordinator): add a 'trampoline' entry to the SEO route table
// when this round pushes — routeMetadata falls back safely until then.
import { routeMetadata } from '@/lib/seo';

export async function generateMetadata() {
  return routeMetadata('trampoline');
}

export default function SeoLayout({ children }) {
  return children;
}
