// Engagement gold ceiling — shared by every route that credits gold
// for time spent in a world. The ceiling is $1/day (1,000 gold at
// 1 gold = $0.001); every engagement credit must carry a reason that
// starts with 'engagement:' so the ledger can sum the day's total.
// The sum reads gold_ledger directly — the same rows gold_apply
// (supabase/gold.sql) sums for its cap check: this user's positive
// deltas with a reason starting 'engagement:', since the current
// UTC day began. A claim may only pay up to the day's remaining
// headroom — a full 1,000-gold claim is blocked by ANY engagement
// gold already credited that UTC day, so routes must claim
// min(accrued, headroom), never the accrued amount blindly.
export async function engagementHeadroomToday(userId, db, capLimit) {
  const dayStart = `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`;
  const { data, error } = await db
    .from('gold_ledger')
    .select('delta')
    .eq('user_id', userId)
    .like('reason', 'engagement:%')
    .gte('created_at', dayStart);
  if (error) throw error;
  const spent = (data || []).reduce(
    (sum, row) => sum + Math.max(0, Number(row.delta) || 0),
    0
  );
  return Math.max(0, capLimit - spent);
}
