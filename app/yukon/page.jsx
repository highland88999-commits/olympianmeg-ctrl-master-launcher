'use client';

// app/yukon/page.jsx — Yukon true-size mirror
// (REM register on 1 unit = 1 metre terrain, scale-to-fit zoom).
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { YUKON_TRUE_SIZE } from '@/lib/yukon/true-size';

export default function Page() {
  return <TrueSizeProvincePage data={YUKON_TRUE_SIZE} />;
}
