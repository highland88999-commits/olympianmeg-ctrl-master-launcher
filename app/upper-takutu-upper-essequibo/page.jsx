'use client';

// app/upper-takutu-upper-essequibo/page.jsx — Upper Takutu-Upper Essequibo true-size world (Master World
// Venezuela+Guyana+Suriname+French Guiana, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GYUT_TRUE_SIZE } from '@/lib/upper-takutu-upper-essequibo/true-size';

export default function UpperTakutuUpperEssequiboPage() {
  return <TrueSizeProvincePage data={GYUT_TRUE_SIZE} />;
}
