'use client';

// app/new-brunswick/page.jsx — New Brunswick true-size mirror:
// REM register (54 verbatim + 24 official patches = 78, incl.
// Sackville historical entry; 77 official local governments)
// plotted on true-size landmass/terrain (1 unit = 1 metre),
// Layers 0–10 + Airports + REM connected, scale-to-fit zoom
// province to street, Map Node search / target-lock /
// zoom-flight (Merlin, Dec 23 2026).
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/new-brunswick.json (build-generated from
// lib/new-brunswick/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function NewBrunswickPage() {
  return <LazyTrueSizeProvincePage slug="new-brunswick" />;
}
