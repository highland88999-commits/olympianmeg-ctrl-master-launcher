'use client';

// app/quebec/page.jsx — Quebec true-size mirror: REM register
// (34 verbatim + 1,089 official patches = 1,123) plotted on
// true-size landmass/terrain (1 unit = 1 metre), Layers 0–10 +
// Airports + REM connected, scale-to-fit zoom province to
// street, Map Node search / target-lock / zoom-flight
// (Merlin, Dec 23 2026).
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { QC_TRUE_SIZE } from '@/lib/quebec/true-size';

export default function QuebecPage() {
  return <TrueSizeProvincePage data={QC_TRUE_SIZE} />;
}
