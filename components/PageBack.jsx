'use client';

// Shared back affordance — the placement language for "leave this page".
// Merlin's circle-orb law: a plain circle orb (the one OrbButton, with
// its shared back-to-hub face and the short label under the face inside
// the circle), never a rectangle pill. The full wording rides in
// aria-label + title. Falls back to the launcher hub (or the caller's
// href/fallback) when there is no history entry to go back to.
import { useRouter } from 'next/navigation';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';

// Long destinations shorten to the word that fits the orb; the full
// label is never lost (aria-label/title above).
const SHORT = {
  'back to the fortress': 'FORTRESS',
  'back to the launcher': 'LAUNCHER',
  'back to the hub': 'HUB',
  'go to the hub': 'HUB',
  'exit matrix': 'EXIT',
  '[ disconnect node ]': 'EXIT',
  'go sign in': 'SIGN IN',
};

function shortLabel(label) {
  const clean = String(label || 'Back').trim();
  const mapped = SHORT[clean.toLowerCase()];
  if (mapped) return mapped;
  const words = clean.replace(/[\[\]]/g, '').split(/\s+/).filter(Boolean);
  const word = (words.length > 1 ? words[words.length - 1] : words[0] || 'BACK').toUpperCase();
  return word.length > 8 ? word.slice(0, 8) : word;
}

export default function PageBack({ label = 'Back', href = undefined, fallback = undefined, accent = '#d4d4d8', style = undefined }) {
  const router = useRouter();
  const dest = href || fallback || '/';
  return (
    <OrbButton
      fn="back-to-hub"
      size={64}
      accent={accent}
      ariaLabel={label}
      title={label}
      style={{ position: 'relative', zIndex: 30, alignSelf: 'center', pointerEvents: 'auto', ...style }}
      onClick={() => {
        try {
          if (window.history.length > 1) router.back();
          else router.push(dest);
        } catch {
          router.push(dest);
        }
      }}
    >
      <OrbLabel>{shortLabel(label)}</OrbLabel>
    </OrbButton>
  );
}
