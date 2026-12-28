'use client';

// app/upper-takutu-upper-essequibo/page.jsx — Upper Takutu-Upper Essequibo true-size world (Master World
// Venezuela+Guyana+Suriname+French Guiana, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/upper-takutu-upper-essequibo.json (build-generated from
// lib/upper-takutu-upper-essequibo/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function UpperTakutuUpperEssequiboPage() {
  return <LazyTrueSizeProvincePage slug="upper-takutu-upper-essequibo" />;
}
