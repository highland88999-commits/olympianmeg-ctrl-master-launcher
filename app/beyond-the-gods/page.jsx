import RenewalWorldPage from '@/components/renewal/RenewalWorldPage';

// /beyond-the-gods — Renewal part 8 at its own top-level route
// (Merlin, Dec 22): the rest of the list as fullscreen 3D worlds.
// Beyond the Gods had no legacy module — it is the future part, last
// in the chain after Atlantis — so this opens its design-space world
// directly. Honest: no physical spacecraft exist yet.
const extraInfo = (
  <p style={{ margin: '6px 0' }}>
    <strong>Future part, honestly:</strong> space-resource mining after Atlantis —
    stronger, replenishing materials and growing international economies. This world
    is the design space (launch ring, mining craft, asteroid rigs, return freight);
    the physical program comes last in the chain.
  </p>
);

export default function BeyondTheGodsPage() {
  return (
    <RenewalWorldPage
      slug="beyond-the-gods"
      titleOverride="8 · BEYOND THE GODS"
      extraInfo={extraInfo}
      hideModule
    />
  );
}
