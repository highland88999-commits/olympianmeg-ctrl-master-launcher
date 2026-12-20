'use client';

// Canonical button — plain circle orb (Circle Orb Controls Law:
// never a rectangle). 56px circle, short label inside, full wording
// in aria-label/title via props. Variants: primary (cyan), gold,
// ghost, danger. Long text belongs beneath the orb, not inside it.
const VARIANTS = {
  primary: 'bg-[#00f2ff] text-black hover:brightness-110 border border-transparent',
  gold: 'bg-[#ffd700] text-black hover:brightness-110 border border-transparent',
  ghost: 'bg-transparent text-zinc-200 border border-white/15 hover:border-white/35 hover:text-white',
  danger: 'bg-transparent text-[#ff003c] border border-[#ff003c]/40 hover:border-[#ff003c]',
};

export default function Button({ variant = 'ghost', className = '', children, ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex h-14 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-full p-1 text-center text-[0.65rem] font-bold uppercase leading-tight tracking-[0.04em] cursor-pointer transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.ghost} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
