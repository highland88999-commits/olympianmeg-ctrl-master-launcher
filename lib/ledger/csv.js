// lib/ledger/csv.js
// Pure CSV rendering for unified-ledger rows — no I/O, no DOM.
// Server-only; never import from client components.
//
// The header row matches the public.unified_ledger columns exactly
// (see supabase/ledger.sql), so a CSV export round-trips the table.
// Values are RFC-4180 quoted whenever they contain a comma, quote,
// or newline; null/undefined render as empty strings.

export const LEDGER_CSV_COLUMNS = [
  'id',
  'created_at',
  'user_id',
  'surface',
  'kind',
  'gross_cents',
  'stripe_fee_cents',
  'platform_fee_cents',
  'seller_net_cents',
  'printful_cost_cents',
  'olympus_cost_cents',
  'currency',
  'processor',
  'processor_reference',
  'reverses_reference',
  'status',
  'meta',
];

function cell(value) {
  if (value === null || value === undefined) return '';
  let s;
  if (typeof value === 'object') {
    try {
      s = JSON.stringify(value);
    } catch {
      s = String(value);
    }
  } else {
    s = String(value);
  }
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

/** Render ledger rows as CSV text (header + one row per entry). */
export function ledgerToCsv(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const lines = [LEDGER_CSV_COLUMNS.join(',')];
  for (const row of list) {
    lines.push(LEDGER_CSV_COLUMNS.map((col) => cell(row?.[col])).join(','));
  }
  return lines.join('\n') + '\n';
}
