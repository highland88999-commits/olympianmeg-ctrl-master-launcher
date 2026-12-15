import { routeMetadata } from '@/lib/seo';

export async function generateMetadata() {
  return routeMetadata('saber-forge');
}

export default function SaberForgeLayout({ children }) {
  return children;
}
