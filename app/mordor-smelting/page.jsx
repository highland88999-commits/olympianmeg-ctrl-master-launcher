import RenewalWorldPage from '@/components/renewal/RenewalWorldPage';
import { HOTSPOTS, STAGES } from './scene';

// /mordor-smelting — legacy ARGUS observatory page converted
// (Merlin, Dec 22): fullscreen 3D world/experience, Skyscraper
// ControlsCore template, air purifiers on top as the filtration
// canopy over the remote smelting works. The old boxed panorama +
// rectangle controls are gone; its sites and pipeline live on in
// the INFO orb and as walkable landmarks in the world.
const extraInfo = (
  <>
    <p style={{ margin: '6px 0' }}>
      <strong>On top:</strong> the filtration canopy — a ring of air purifiers over the
      caldera captures the exhaust and pushes clean air out above the works. Nothing
      leaves raw.
    </p>
    <p style={{ margin: '6px 0' }}><strong>Sites:</strong></p>
    <ul style={{ margin: '6px 0', paddingLeft: 18 }}>
      {HOTSPOTS.map((h) => (
        <li key={h.id}><strong>{h.title}:</strong> {h.body}</li>
      ))}
    </ul>
    <p style={{ margin: '6px 0' }}>
      <strong>Pipeline:</strong> {STAGES.map((s) => `${s.label} — ${s.desc}`).join(' ')}
    </p>
  </>
);

export default function MordorSmeltingPage() {
  return (
    <RenewalWorldPage
      slug="mordor"
      titleOverride="6 · MORDOR SMELTING"
      extraInfo={extraInfo}
      hideModule
    />
  );
}
