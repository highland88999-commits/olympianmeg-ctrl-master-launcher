// components/sentinels/SentinelEmblem.jsx — the Sentinels emblem.
//
// The mark of the order, everywhere: the program page, the hub entry, and
// the Blade Runner world's gate (the WORLD part wears this component — or
// the 'sentinels-emblem' catalog asset — on the gate; this part touches
// nothing in app/blade-runner/).
//
// The graphic is a black circle with a gold omega on red with stars. It is
// shown inside a circular frame with a gold ring, so the red corners fall
// away and the black circle + gold omega read as the mark itself.
import { SENTINELS_PROGRAM, SENTINELS_GOLD } from '@/lib/sentinels/program';

export default function SentinelEmblem({ size = 120, ring = true, label = 'Sentinels emblem' }) {
  const frameStyle = {
    width: size,
    height: size,
    borderRadius: '50%',
    overflow: 'hidden',
    flexShrink: 0,
    border: ring ? `3px solid ${SENTINELS_GOLD}` : 'none',
    boxShadow: ring ? `0 0 24px rgba(212, 175, 55, 0.35)` : 'none',
    backgroundColor: '#0a0a0a',
  };
  const imgStyle = {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  };
  return (
    <div style={frameStyle} role="img" aria-label={label}>
      <img src={SENTINELS_PROGRAM.emblemPath} alt={label} style={imgStyle} draggable={false} />
    </div>
  );
}
