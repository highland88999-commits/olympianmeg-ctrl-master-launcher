// lib/wallet/admin-errors.js
// Plain-words queue errors (Merlin, Dec 19 2026): the admin page
// showed "Something went wrong" because apiGuard flattened every
// failure. Map the real cause to honest words + status.
export function queueError(err) {
  const msg = String((err && err.message) || err || '');
  const status = Number(err && err.status) || 0;
  if (status === 401 || /sign in|session has expired/i.test(msg))
    return { status: 401, error: 'Sign in with your Merlin account to see the payout queue.' };
  if (status === 403 || /only merlin/i.test(msg))
    return { status: 403, error: 'This queue is Merlin-only. You are signed in with a different account.' };
  if (/does not exist|relation .*wallet_withdrawals|42P01/i.test(msg))
    return { status: 503, error: 'The withdrawals table is not set up yet, so the queue cannot load. No money has moved.' };
  if (/not connected|missing .*key|service/i.test(msg))
    return { status: 503, error: 'The wallet service is not connected yet, so the queue cannot load.' };
  return { status: 500, error: 'The payout queue could not load just now. Nothing was released. Try again.' };
}
