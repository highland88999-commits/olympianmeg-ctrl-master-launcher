'use client';

// app/northwest-territories/page.jsx — Northwest Territories true-size mirror
// (REM register on 1 unit = 1 metre terrain, scale-to-fit zoom).
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { NORTHWEST_TERRITORIES_TRUE_SIZE } from '@/lib/northwest-territories/true-size';

export default function Page() {
  return <TrueSizeProvincePage data={NORTHWEST_TERRITORIES_TRUE_SIZE} />;
}
