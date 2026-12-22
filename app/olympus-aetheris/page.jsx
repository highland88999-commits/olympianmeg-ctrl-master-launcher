import RenewalWorldPage from '@/components/renewal/RenewalWorldPage';
import { CITIES, CONDITIONS } from './engine';

// /olympus-aetheris — legacy globe page converted (Merlin, Dec 22):
// fullscreen 3D installation-tracking world, Skyscraper ControlsCore
// template. The old boxed globe + rectangle search/panel are gone;
// its city registry and simulated conditions live on in the INFO
// orb. Honest: simulated telemetry, no physical units reporting yet.
const extraInfo = (
  <>
    <p style={{ margin: '6px 0' }}>
      <strong>Registry preserved:</strong> the old globe tracked {CITIES.length} city
      nodes for Aetheris deployment, each with simulated weather and a deploy charge
      game. That registry is the seed of this tracking world — every installed unit
      gets an identity, a place, a maintainer and a service due date. Simulated
      telemetry only; no physical units are reporting yet.
    </p>
    <p style={{ margin: '6px 0' }}>
      <strong>Simulated conditions:</strong> {CONDITIONS.map((c) => c.name).join(' · ')}
    </p>
    <p style={{ margin: '6px 0' }}><strong>City nodes ({CITIES.length}):</strong></p>
    <p style={{ margin: '4px 0' }}>{CITIES.map((c) => c.name).join(' · ')}</p>
  </>
);

export default function OlympusAetherisPage() {
  return (
    <RenewalWorldPage
      slug="installation-tracking"
      titleOverride="2 · INSTALLATION TRACKING"
      extraInfo={extraInfo}
      hideModule
    />
  );
}
