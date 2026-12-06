// app/privacy/layout.jsx — route metadata for /privacy (server component;
// renders children unchanged — metadata only, zero DOM/visual change).
// DRAFT (Dec 5, 2026) — ships only with Merlin's approval, with page.jsx.
import { routeMetadata } from '@/lib/seo';

export async function generateMetadata() {
  return routeMetadata('privacy');
}

export default function SeoLayout({ children }) {
  return children;
}
