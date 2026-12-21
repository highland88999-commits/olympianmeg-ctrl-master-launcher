import { NexusHubPage } from '../page';

// Phase 3: hub as its own independent program at /hub — same hub
// functions as / today, plus TOWER return orb to hearth used.
export const metadata = { title: 'Olympus Hub' };

export default function HubPage({ searchParams }) {
  const from = searchParams?.from === 'crown' ? 'crown' : 'ground';
  return <NexusHubPage showTowerReturn returnFrom={from} />;
}
