'use client';

// app/british-columbia/page.jsx — British Columbia Layer 0+1:
// REM register (115 verbatim + 46 official patches = 161) plotted
// on true-size landmass/terrain (1 unit = 1 metre) with
// scale-to-fit zoom province->street and Map Node search /
// target-lock / zoom-flight (Merlin, Dec 22-23 2026). This true
// version overwrites the compressed/cluttered BC route; the
// /british-columbia-true alias renders the same world.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BC_TRUE_SIZE } from '@/lib/british-columbia/true-size';

export default function BritishColumbiaPage() {
  return <TrueSizeProvincePage data={BC_TRUE_SIZE} />;
}
