'use client';

// app/quebec/page.jsx — Quebec true-size mirror: REM register
// (34 verbatim + 1,089 official patches = 1,123) plotted on
// true-size landmass/terrain (1 unit = 1 metre), Layers 0–10 +
// Airports + REM connected, scale-to-fit zoom province to
// street, Map Node search / target-lock / zoom-flight
// (Merlin, Dec 23 2026).
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/quebec.json (build-generated from
// lib/quebec/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function QuebecPage() {
  return <LazyTrueSizeProvincePage slug="quebec" />;
}
