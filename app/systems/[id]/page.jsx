// app/systems/[id]/page.jsx
// Solar Suite Round 3 share-link route (plan §9; call 16
// proposal: namespaced /systems/<id>?at=<x,y,z>, never a bare
// catch-all). Opening the link loads the system from the server
// by its ID and arrives like fast travel — parked at the edge.
import SharedSystemPage from '@/components/solar/SharedSystemPage';

export const metadata = {
  title: 'A Solar System — Olympus',
  description: 'Visit a solar system someone created in Olympus.',
};

export default function SharedSystemRoute({ params }) {
  const systemId = decodeURIComponent((params && params.id) || '');
  return <SharedSystemPage systemId={systemId} />;
}
