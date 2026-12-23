'use client';

// app/new-brunswick/page.jsx — New Brunswick true-size mirror:
// REM register (54 verbatim + 24 official patches = 78, incl.
// Sackville historical entry; 77 official local governments)
// plotted on true-size landmass/terrain (1 unit = 1 metre),
// Layers 0–10 + Airports + REM connected, scale-to-fit zoom
// province to street, Map Node search / target-lock /
// zoom-flight (Merlin, Dec 23 2026).
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { NB_TRUE_SIZE } from '@/lib/new-brunswick/true-size';

export default function NewBrunswickPage() {
  return <TrueSizeProvincePage data={NB_TRUE_SIZE} />;
}
