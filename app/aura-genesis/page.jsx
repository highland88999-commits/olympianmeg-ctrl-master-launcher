import RenewalWorldPage from '@/components/renewal/RenewalWorldPage';

// /aura-genesis — Renewal part 4 at its own top-level route (Merlin,
// Dec 22): the rest of the list as fullscreen 3D worlds. Aura
// Genesis had no legacy module route — only the original prototype
// link — so this opens its factory + test-loop world directly.
// Honest: prototype only, energy numbers do not close yet.
const extraInfo = (
  <p style={{ margin: '6px 0' }}>
    <strong>Prototype, honestly:</strong> solar skin, wind-streaming tunnels, ram-air
    turbines and compressed-air drive, no combustion engine — built on the factory
    line beside the purifiers. The archive energy numbers do not close yet; a bench
    pneumatic loop with a full energy balance is the next physical step, not another
    render.
  </p>
);

export default function AuraGenesisPage() {
  return (
    <RenewalWorldPage
      slug="aura-genesis"
      titleOverride="4 · AURA GENESIS"
      extraInfo={extraInfo}
      hideModule
    />
  );
}
