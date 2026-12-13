// app/solar-suite/page.jsx
// Solar Suite Round 2 route: mounts the user-system scene for
// systems born on this device (plan §13 Round 2). Not the
// share-link route — that shape is open (plan §14 call 16) and
// lands with server storage in Round 3.
import SolarSystemPage from '@/components/solar/SolarSystemPage';

export const metadata = {
  title: 'Your Solar Systems — Olympus',
  description: 'View the solar systems you created and build on their planets.',
};

export default function SolarSuitePage() {
  return <SolarSystemPage />;
}
