import { routeMetadata } from '@/lib/seo';

export function generateMetadata() {
  return routeMetadata('alien-predator');
}

export default function AlienPredatorLayout({ children }) {
  return children;
}
