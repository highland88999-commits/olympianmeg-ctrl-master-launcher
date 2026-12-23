'use client';

// app/ontario/page.jsx — Ontario true-size mirror: REM register
// (48 verbatim + 396 official patches = 444) plotted on true-size
// landmass/terrain (1 unit = 1 metre), Layers 0–10 + Airports +
// REM connected, scale-to-fit zoom province to street, Map Node
// search / target-lock / zoom-flight (Merlin, Dec 23 2026).
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { ON_TRUE_SIZE } from '@/lib/ontario/true-size';

export default function OntarioPage() {
  return <TrueSizeProvincePage data={ON_TRUE_SIZE} />;
}
