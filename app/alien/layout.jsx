import { routeMetadata } from '@/lib/seo';

export function generateMetadata() {
  return routeMetadata('alien');
}

export default function AlienLayout({ children }) {
  return children;
}
