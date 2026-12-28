'use client';

// app/sveti-andraz-v-slovenskih-goricah/page.jsx — Sveti Andraž v Slovenskih Goricah true-size world (Master World
// Europe Slovenia+Croatia+Bosnia+Serbia+Montenegro+Albania+North Macedonia, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/sveti-andraz-v-slovenskih-goricah.json (build-generated from
// lib/sveti-andraz-v-slovenskih-goricah/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function SvetiAndrazVSlovenskihGoricahPage() {
  return <LazyTrueSizeProvincePage slug="sveti-andraz-v-slovenskih-goricah" />;
}
