import { routeMetadata } from '@/lib/seo';

export function generateMetadata() {
  return routeMetadata('predator');
}

export default function PredatorLayout({ children }) {
  return children;
}
