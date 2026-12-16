// Ghost form resolver (Merlin Dec 15 2026): killed creature's
// ACTUAL model goes to Land of the Dead as spectral version, not
// cone. Identity from soul model/name/kind/origin.
export function ghostFormForSoul(soul = {}) {
  const text = `${soul.model || ''} ${soul.name || ''} ${soul.kind || ''} ${soul.origin || ''}`.toLowerCase();
  if (/xenomorph|alien|drone|queen/.test(text)) return 'xenomorph';
  if (/predator|hunter/.test(text)) return 'predator';
  if (/demo-?bat|demobat|bat/.test(text)) return 'winged';
  if (/dragon|stormwing|aureline/.test(text)) return 'dragon';
  if (/dino|raptor|rex|triceratops|mosasaur|kraken/.test(text)) return 'quadruped';
  if (/zombie|walker/.test(text)) return 'zombie';
  if (/statue|medusa|petrif/.test(text)) return 'statue';
  if (/demogorgon/.test(text)) return 'demogorgon';
  if (soul.kind === 'boss') return 'boss';
  if (soul.kind === 'creature' || soul.kind === 'monster') return 'creature';
  return 'humanoid';
}
export function heavenAscendedPosition(index) {
  const a = (index % 24) * (Math.PI * 2 / 24);
  const r = 14 + Math.floor(index / 24) * 8;
  return { x: -160 + Math.cos(a) * r, z: -70 + Math.sin(a) * r };
}
