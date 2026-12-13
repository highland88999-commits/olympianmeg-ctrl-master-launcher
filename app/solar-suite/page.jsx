// app/solar-suite/page.jsx
// Solar Suite systems page: mounts the user-system scene for
// your systems (device cache + account copy, Round 3 sync).
// The share-link route is /systems/<id>?at=<x,y,z> (call 16).
import SolarSystemPage from '@/components/solar/SolarSystemPage';

export const metadata = {
  title: 'Your Solar Systems — Olympus',
  description: 'View the solar systems you created and build on their planets.',
};

export default function SolarSuitePage() {
  return <SolarSystemPage />;
}
