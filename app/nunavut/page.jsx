'use client';

// app/nunavut/page.jsx — Nunavut true-size mirror
// (REM register on 1 unit = 1 metre terrain, scale-to-fit zoom).
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { NUNAVUT_TRUE_SIZE } from '@/lib/nunavut/true-size';

export default function Page() {
  return <TrueSizeProvincePage data={NUNAVUT_TRUE_SIZE} />;
}
