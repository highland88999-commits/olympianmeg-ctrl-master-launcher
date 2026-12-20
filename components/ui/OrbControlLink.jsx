import Link from 'next/link';

// OrbControlLink — a plain circle orb with its full label beneath it
// (Merlin's circle-orb law: controls are circle orbs, never
// rectangles). For panel/header navigation where the whole wording
// must stay readable — dashboard/satellite back links — as opposed to
// the in-world OrbButton, whose short label rides inside the circle.
// The link itself is the column (orb + label), so both are tappable.
export default function OrbControlLink({ href, label, glyph = '\u2190', accent = '#7dd3fc', className = '' }) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className={`flex w-[88px] shrink-0 flex-col items-center gap-1 ${className}`}
    >
      <span
        aria-hidden="true"
        className="flex h-14 w-14 items-center justify-center rounded-full border-2 bg-black/55 text-xl"
        style={{ borderColor: accent, color: accent }}
      >
        {glyph}
      </span>
      <span className="text-center text-[11px] font-bold leading-tight text-zinc-100">{label}</span>
    </Link>
  );
}
