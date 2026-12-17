// lib/data-management/logic.js — honest logic + accuracy audit (Dec 17).
// Merlin's data-centre logic: each node is a PHONE-SIZED computational
// device (screenless compute cell, phone footprint), a million of them in
// a distributed mesh, and the facility is a treatment plant that cools
// and cleans at the same time (Merlin, Oct 30-31 2026). That is the
// BLUEPRINT. It is not built. Live Olympus infra today is Supabase
// (auth/database), Vercel (hosting, GitHub disconnected Dec 16 by
// Merlin's order, staged only) and Backblaze B2 (Fortress vault files).
export const NODE_LOGIC = {
  form: 'phone-sized screenless compute cell',
  footprint: 'about one phone footprint per node (design target, not built)',
  count: 1000000,
  mesh: 'distributed mesh, three tiers: intake / compute / output+storage, gossip routing, neighbours pick up a failed node\'s tasks',
  treatment: 'treatment plant that cools and cleans simultaneously: waste heat drives water purification, cleaned water cools the cells',
  status: 'blueprint',
};
export const LIVE_INFRA = [
  { name: 'Supabase', role: 'accounts, database, Fortress quotas', status: 'live' },
  { name: 'Vercel', role: 'site hosting (publishing disconnected Dec 16, staged GitHub-only)', status: 'live' },
  { name: 'Backblaze B2', role: 'Fortress vault file storage', status: 'live' },
  { name: 'This deck', role: 'simulation on this device only, no live telemetry', status: 'simulation' },
];
// Every headline claim on the page, audited. status: live | simulation |
// blueprint (designed, not built) | optimistic (blueprint math flagged).
export const DATA_CLAIMS = [
  { claim: 'Each node is a phone-sized computational device', status: 'blueprint', evidence: 'Merlin logic; page said screenless cells but never phone-sized until Dec 17 fix' },
  { claim: '1,000,000 compute cells in a distributed mesh', status: 'blueprint', evidence: 'design count, no facility exists' },
  { claim: 'Treatment plant cools and cleans simultaneously', status: 'blueprint', evidence: 'Merlin Oct 30-31 2026; hydro deck describes it, not built' },
  { claim: '3.0 exaflops total', status: 'optimistic', evidence: 'means 3 TFLOPS per phone-sized cell, above phone SoC class today' },
  { claim: '25 MW core / 27.5 MW facility / PUE 1.1', status: 'blueprint', evidence: '25 W per cell is phone-like; facility numbers are targets' },
  { claim: '>30 MW on-site VAWT + solar, net-zero, off-grid', status: 'blueprint', evidence: 'no generation built; live site runs on Vercel' },
  { claim: '1 exabyte storage (1M x 1 TB)', status: 'blueprint', evidence: 'arithmetic is consistent; hardware does not exist' },
  { claim: '16 GB RAM + 1 TB NVMe per cell', status: 'blueprint', evidence: 'phone-class spec target per node' },
  { claim: 'Tensegrity dome, Sturgeon County, -50C shield', status: 'blueprint', evidence: 'design location/envelope, not built' },
  { claim: 'Graphene filtration, potable output', status: 'blueprint', evidence: 'purification design, no plant, no water tested' },
  { claim: 'Synapse OS three-tier gossip mesh', status: 'blueprint', evidence: 'software design; live data is Supabase' },
  { claim: 'Node fault drill / LED states', status: 'simulation', evidence: 'tap simulation in browser, no real nodes' },
  { claim: 'Accounts + database', status: 'live', evidence: 'Supabase' },
  { claim: 'Hosting', status: 'live', evidence: 'Vercel, publishing disconnected Dec 16 staged-only' },
  { claim: 'Fortress vault files', status: 'live', evidence: 'Backblaze B2, Supabase quotas' },
];
export const RECOMMENDATION = 'Keep and repurpose: honest blueprint + roadmap for the phone-node treatment-plant centre, with live links to Fortress vault control; do not present as live infrastructure.';

export const ROADMAP = [
  { when: 'Live now', items: ['Accounts and database on Supabase', 'Site hosted on Vercel (publishing paused Dec 16, 2026 by Merlin, staged on GitHub)', 'Fortress vault files on Backblaze B2 with a real storage meter', 'Export your profile, storage and vault list from this page'] },
  { when: 'Building next', items: ['Cloud phone server (choice made, not bought yet)', 'Graphics wraps for this page (package in the bundle)', 'Account deletion done properly, with confirm and undo where possible'] },
  { when: 'Future', items: ['Phone-sized compute nodes in a distributed mesh', 'Data centres built as treatment plants that cool and clean at the same time', 'One million nodes, tensegrity dome, Synapse mesh software'] },
];
export const BACKUP_STATUS = {
  vault: 'Vault files live on Backblaze B2. That is storage, not a promise of a second backup copy.',
  database: 'Accounts and records live on Supabase.',
  lastBackup: null, // unknown — never invent a date
  note: 'No backup schedule is shown here because none is verified yet. When one is set up and checked, this page will say the real date.',
};
export function formatBytes(n) {
  const v = Math.max(0, Number(n) || 0);
  if (v < 1024) return `${v} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let x = v / 1024, i = 0;
  while (x >= 1024 && i < units.length - 1) { x /= 1024; i++; }
  return `${x >= 100 ? x.toFixed(0) : x.toFixed(1)} ${units[i]}`;
}
export function storagePercent(used, quota) {
  const q = Number(quota) || 0;
  if (q <= 0) return null;
  return Math.min(100, Math.max(0, ((Number(used) || 0) / q) * 100));
}
