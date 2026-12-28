'use client';

// app/mato-grosso-do-sul/page.jsx — Mato Grosso do Sul true-size world (Master World
// Brazil, Dec 27 2026, all states):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/mato-grosso-do-sul.json (build-generated from
// lib/mato-grosso-do-sul/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function MatoGrossoDoSulPage() {
  return <LazyTrueSizeProvincePage slug="mato-grosso-do-sul" />;
}
