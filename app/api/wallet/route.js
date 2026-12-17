// app/api/wallet/route.js
// GET /api/wallet — the signed-in user's wallet summary + recent activity.
// Auth: Bearer <supabase access_token>. Users see ONLY their own wallet.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient, requireUser } from '@/lib/wallet/server';
import { getOrCreateWallet, availableCents } from '@/lib/wallet/ledger';
import { getLockInfo } from '@/lib/wallet/lock';
import { getOrCreateCreditBalance } from '@/lib/billboards/credit';
import { getBalance } from '@/lib/economy/ledger';
import { getAetherBalance } from '@/lib/economy/aether';
import { getSoulBalance } from '@/lib/economy/souls';
import { loadRefineryRow } from '@/lib/economy/refinery';

export const GET = apiGuard(async function GET(req) {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The wallet service is not connected yet.');
  const user = await requireUser(req, admin);

  const wallet = await getOrCreateWallet(admin, user.id);
  const lock = await getLockInfo(admin, new Date());
  const { data: recent } = await admin
    .from('wallet_transactions')
    .select('id, kind, amount_cents, program, reason, balance_after_cents, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(10);

  // CAD credit for services (billboard ads) — a SEPARATE balance from
  // the earnings wallet above and from gold/aether. Missing tables
  // answer ready:false (the wallet shows "being set up"), never an error.
  let credit = { balance_cents: 0, currency: 'cad', ready: false, reason: 'Wallet credit is being set up — your CAD balance will show here once it is ready.' };
  try {
    const row = await getOrCreateCreditBalance(admin, user.id);
    credit = { balance_cents: Math.round(Number(row.balance_cents) || 0), currency: 'cad', ready: true, reason: null };
  } catch {
    credit = { balance_cents: 0, currency: 'cad', ready: false, reason: 'Wallet credit is being set up — your CAD balance will show here once it is ready.' };
  }

  // Every in-game currency, read from the SAME ledgers the profile
  // backpack header reads (Merlin, Dec 15, 2026: the wallet showed
  // $0.00 while his pack showed 90 gold / 18 aether because this
  // route never read them). Display only — nothing moves. Each
  // source is best-effort: unread = null (page shows —), never a
  // fake zero; zero only when the ledger says zero.
  const currencies = { gold: null, aether: null, souls: null, bars: null };
  // Plain-words reason beside every dash (Dec 17, 2026): a null
  // balance says WHY it could not be read, never a bare dash
  // and never a fake zero.
  const currencyReasons = { gold: null, aether: null, souls: null, bars: null };
  try { currencies.gold = await getBalance(user.id, admin); } catch { currencyReasons.gold = 'Gold ledger could not be read just now.'; }
  try { currencies.aether = await getAetherBalance(user.id, admin); } catch { currencyReasons.aether = 'Aether ledger could not be read just now.'; }
  try { currencies.souls = (await getSoulBalance(user.id, admin)).balance; } catch { currencyReasons.souls = 'Souls ledger could not be read just now.'; }
  try {
    const row = await loadRefineryRow(user.id, admin);
    if (row && row.game_state) {
      currencies.bars = Math.max(0, Math.floor(Number(row.game_state.bars) || 0));
    } else {
      // No refinery save yet = no bars refined yet. That is a
      // real zero the ledger can stand behind, not a dash.
      currencies.bars = 0;
    }
  } catch { currencyReasons.bars = 'Refinery bars could not be read just now.'; }

  return Response.json({
    ok: true,
    currencies,
    currency_reasons: currencyReasons,
    wallet: {
      balance_cents: wallet.balance_cents,
      held_cents: wallet.held_cents,
      available_cents: availableCents(wallet),
      currency: wallet.currency,
      payout_destination_set: !!String(wallet.payout_destination || '').trim(),
    },
    credit,
    lock,
    recent: recent || [],
  });
});
