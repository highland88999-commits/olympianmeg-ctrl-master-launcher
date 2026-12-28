'use client';

// app/british-columbia/page.jsx — British Columbia Layer 0+1:
// REM register (115 verbatim + 46 official patches = 161) plotted
// on true-size landmass/terrain (1 unit = 1 metre) with
// scale-to-fit zoom province->street and Map Node search /
// target-lock / zoom-flight (Merlin, Dec 22-23 2026). This true
// version overwrites the compressed/cluttered BC route; the
// /british-columbia-true alias renders the same world.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/british-columbia.json (build-generated from
// lib/british-columbia/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function BritishColumbiaPage() {
  return <LazyTrueSizeProvincePage slug="british-columbia" />;
}
