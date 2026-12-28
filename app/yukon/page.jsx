'use client';

// app/yukon/page.jsx — Yukon true-size mirror
// (REM register on 1 unit = 1 metre terrain, scale-to-fit zoom).
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/yukon.json (build-generated from
// lib/yukon/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function Page() {
  return <LazyTrueSizeProvincePage slug="yukon" />;
}
