'use client';

// Invite friends, earn when they buy — plain English (Merlin, Dec 19 2026).
// This page is the front door to the real invite system in /affiliates:
// same join, same link, same numbers, said in everyday words. Below that,
// the old "build this for my business" sketch stays, also in plain words:
// an example price, a simple money checker, and a form to ask us.
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { wrapPlate } from '@/lib/referral-system/wraps';
import {
  validateInquiry, buildInquiryRow, queueInquiry, queuedInquiryCount,
  buildInquiryMailto, INQUIRY_EMAIL,
} from './inquiry';

const CSS = `
.rs-root { min-height: 100dvh; background: #050a14 url(/images/referral-system/bg.webp) center/cover fixed;
  color: #fff; font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
.rs-wrap { max-width: 680px; margin: 0 auto; padding: 28px 16px 140px; display: flex; flex-direction: column; gap: 18px; box-sizing: border-box; }
.rs-plate { border: 1px solid rgba(255,217,122,0.35); border-radius: 18px; padding: 24px 20px;
  box-shadow: 0 10px 34px rgba(0,0,0,0.55); }
.rs-h1 { font-size: 2rem; line-height: 1.15; margin: 0 0 10px; font-weight: 900; color: #ffd97a; }
.rs-h2 { font-size: 1.3rem; margin: 0 0 10px; font-weight: 800; color: #ffd97a; }
.rs-sub { font-size: 1.02rem; line-height: 1.6; color: #e8f2ff; margin: 0; }
.rs-small { font-size: 0.88rem; line-height: 1.55; color: #b9c9dd; margin: 10px 0 0; }
.rs-steps { display: flex; flex-direction: column; gap: 14px; margin-top: 6px; }
.rs-step { display: flex; gap: 14px; align-items: flex-start; }
.rs-stepnum { flex: 0 0 38px; width: 38px; height: 38px; border-radius: 50%; border: 2px solid #ffd97a;
  color: #ffd97a; font-weight: 900; display: flex; align-items: center; justify-content: center; font-size: 1.05rem; }
.rs-step b { display: block; font-size: 1.02rem; margin-bottom: 2px; }
.rs-step p { margin: 0; color: #cfdff2; line-height: 1.55; font-size: 0.95rem; }
.rs-orbs { display: flex; flex-wrap: wrap; gap: 18px; justify-content: center; margin-top: 18px; }
.rs-orbwrap { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 84px; }
.rs-orb { width: 68px; height: 68px; border-radius: 50%; border: 2px solid #ffd97a; background: #0d1a2e;
  color: #ffd97a; font-size: 1.35rem; cursor: pointer; display: flex; align-items: center; justify-content: center;
  text-decoration: none; box-sizing: border-box; padding: 0; }
.rs-orb:active, .rs-orb:hover { background: #ffd97a; color: #141006; box-shadow: 0 0 22px rgba(255,217,122,0.65); }
.rs-orb:disabled { opacity: 0.45; cursor: default; }
.rs-orblabel { font-size: 0.78rem; color: #e8f2ff; text-align: center; line-height: 1.25; }
.rs-linkbox { background: #03070f; border: 1px solid rgba(125,211,252,0.5); border-radius: 12px;
  padding: 14px; font-size: 0.95rem; word-break: break-all; color: #c8fbff; margin-top: 12px; }
.rs-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 6px; }
.rs-stat { background: #03070f; border: 1px solid rgba(52,211,153,0.4); border-radius: 14px; padding: 16px 10px; text-align: center; }
.rs-stat b { display: block; font-size: 1.6rem; color: #6ee7b7; font-variant-numeric: tabular-nums; }
.rs-stat span { font-size: 0.82rem; color: #b9c9dd; }
.rs-bar { height: 12px; border-radius: 999px; background: #12233a; overflow: hidden; margin-top: 12px; }
.rs-barfill { height: 100%; background: #34d399; border-radius: 999px; }
.rs-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 14px; }
.rs-field label { display: block; font-size: 0.85rem; color: #cfdff2; margin-bottom: 6px; }
.rs-field input, .rs-field textarea { width: 100%; box-sizing: border-box; background: #03070f;
  border: 1px solid rgba(125,211,252,0.45); color: #fff; padding: 12px; border-radius: 10px;
  font-size: 1rem; outline: none; font-family: inherit; }
.rs-field textarea { min-height: 96px; resize: vertical; }
.rs-field input:focus, .rs-field textarea:focus { border-color: #ffd97a; }
.rs-err { color: #ff9a9a; font-size: 0.82rem; margin-top: 4px; }
.rs-price { font-size: 2.4rem; font-weight: 900; color: #fff; margin: 4px 0; }
.rs-price small { font-size: 1rem; color: #ffd97a; }
.rs-status { font-size: 0.95rem; line-height: 1.6; border-radius: 12px; padding: 14px; margin-top: 14px; }
.rs-status.sent { background: #06281c; border: 1px solid #34d399; color: #d1fae5; }
.rs-status.queued { background: #2a2006; border: 1px solid #fbbf24; color: #fef3c7; }
.rs-status a { color: #7dd3fc; }
.rs-toast { position: fixed; bottom: 110px; left: 50%; transform: translateX(-50%); z-index: 30;
  background: #ffd97a; color: #141006; font-weight: 800; padding: 12px 20px; border-radius: 999px;
  font-size: 0.92rem; max-width: 88vw; text-align: center; }
@media (max-width: 520px) { .rs-grid2 { grid-template-columns: 1fr; } .rs-h1 { font-size: 1.65rem; } }
`;

const money = (n) =>
  n.toLocaleString('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 });

function Orb({ icon, label, onClick, href, disabled }) {
  const inner = (
    <>
      {href ? (
        <Link className="rs-orb" href={href} aria-label={label}>{icon}</Link>
      ) : (
        <button type="button" className="rs-orb" onClick={onClick} disabled={disabled} aria-label={label}>{icon}</button>
      )}
      <span className="rs-orblabel">{label}</span>
    </>
  );
  return <div className="rs-orbwrap">{inner}</div>;
}

export default function ReferralSystemPage() {
  const [toast, setToast] = useState('');
  // Your invite link + numbers (the real system, same as /affiliates)
  const [me, setMe] = useState({ state: 'loading', data: null, error: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setMe((m) => ({ ...m, state: 'loading', error: '' }));
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) { setMe({ state: 'signed-out', data: null, error: '' }); return; }
      const r = await fetch('/api/affiliates/overview', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const d = await r.json().catch(() => null);
      if (!d || !d.ok) throw new Error((d && d.error) || 'We could not load your numbers. Please try again.');
      setMe({ state: 'ready', data: d, error: '' });
    } catch (e) {
      setMe({ state: 'error', data: null, error: e.message || 'We could not load your numbers.' });
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  const join = async () => {
    setBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) { setMe({ state: 'signed-out', data: null, error: '' }); return; }
      const r = await fetch('/api/affiliates/code', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const d = await r.json().catch(() => null);
      if (!d || !d.ok) throw new Error((d && d.error) || 'We could not make your link. Please try again.');
      setToast('Your link is ready — send it to your friends.');
      await load();
    } catch (e) {
      setMe({ state: 'error', data: null, error: e.message });
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    const link = me.data?.link;
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setToast('Link copied — paste it anywhere.');
    } catch {
      setToast('Copy was blocked — press and hold the link to copy it.');
    }
  };

  const shareLink = async () => {
    const link = me.data?.link;
    if (!link) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Join Olympus', text: 'Join me on Olympus', url: link });
        return;
      } catch { /* they closed the share sheet — copy instead */ }
    }
    copyLink();
  };

  // --- Money checker for your own business (numbers stay on this phone) ---
  const [avg, setAvg] = useState(85);
  const [reward, setReward] = useState(10);
  const [helpers, setHelpers] = useState(40);
  const [buyShare, setBuyShare] = useState(25);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem('referral-calc') || 'null');
      if (saved) {
        setAvg(saved.avg ?? 85); setReward(saved.reward ?? 10);
        setHelpers(saved.helpers ?? saved.referrers ?? 40);
        setBuyShare(saved.buyShare ?? saved.conv ?? 25);
      }
    } catch { /* fresh start */ }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('referral-calc', JSON.stringify({ avg, reward, helpers, buyShare }));
    } catch { /* storage unavailable */ }
  }, [avg, reward, helpers, buyShare]);

  const sales = helpers * (buyShare / 100);
  const payHelpers = sales * avg * (reward / 100);
  const salesMoney = sales * avg;
  const youKeep = salesMoney - payHelpers;

  const copyNumbers = async () => {
    const text =
      'Invite program — my numbers\n' +
      'Average sale: ' + money(avg) + '\n' +
      'Share I pay my helpers: ' + reward + '%\n' +
      'Helpers each month: ' + helpers + '\n' +
      'How many people buy: ' + buyShare + '%\n' +
      'I would pay my helpers: ' + money(payHelpers) + ' a month\n' +
      'Sales they bring in: ' + money(salesMoney) + ' a month\n' +
      'I keep: ' + money(youKeep) + ' a month\n';
    try {
      await navigator.clipboard.writeText(text);
      setToast('Numbers copied — paste them anywhere.');
    } catch {
      setToast('Copy was blocked by the browser.');
    }
  };

  // --- Ask us to build it --------------------------------------------------
  const [iqName, setIqName] = useState('');
  const [iqEmail, setIqEmail] = useState('');
  const [iqCompany, setIqCompany] = useState('');
  const [iqMessage, setIqMessage] = useState('');
  const [iqErrors, setIqErrors] = useState([]);
  const [iqState, setIqState] = useState('idle'); // idle | sending | sent | queued
  const [iqQueued, setIqQueued] = useState(0);

  useEffect(() => {
    try { setIqQueued(queuedInquiryCount(window.localStorage)); } catch { /* ignore */ }
  }, []);

  const sendInquiry = async (e) => {
    e.preventDefault();
    if (iqState === 'sending') return;
    const { valid, errors } = validateInquiry({
      name: iqName, email: iqEmail, company: iqCompany, message: iqMessage,
    });
    setIqErrors(errors);
    if (!valid) return;
    setIqState('sending');
    const row = buildInquiryRow({ name: iqName, email: iqEmail, company: iqCompany, message: iqMessage });
    try {
      const { error } = await supabase.from('referral_inquiries').insert([row]);
      if (error) throw error;
      setIqState('sent');
      setIqName(''); setIqEmail(''); setIqCompany(''); setIqMessage('');
    } catch {
      // It did not reach us — keep it on this phone and say so plainly.
      try { setIqQueued(queueInquiry(window.localStorage, row)); } catch { /* storage unavailable */ }
      setIqState('queued');
    }
  };

  const inquiryMailto = buildInquiryMailto({
    name: iqName || '—', email: iqEmail || '—', company: iqCompany, message: iqMessage || '—',
  });

  const d = me.data;

  return (
    <main className="rs-root">
      <style>{CSS}</style>
      <div className="rs-wrap">
        <section className="rs-plate" style={wrapPlate('hero-plate')}>
          <h1 className="rs-h1">Invite friends. Earn when they buy.</h1>
          <p className="rs-sub">
            You get your own link. Send it to your friends. When someone joins
            Olympus with your link and buys something, you earn money.
            That is the whole idea — no fees to join.
          </p>
        </section>

        <section className="rs-plate" style={wrapPlate('steps-plate')}>
          <h2 className="rs-h2">How it works</h2>
          <div className="rs-steps">
            <div className="rs-step">
              <div className="rs-stepnum">1</div>
              <div><b>Get your link</b>
                <p>Sign in and tap Join. Your link is made right away, free.</p></div>
            </div>
            <div className="rs-step">
              <div className="rs-stepnum">2</div>
              <div><b>Send it to friends</b>
                <p>Text it, post it, share it anywhere. Anyone who signs up with
                  your link is counted as yours from then on.</p></div>
            </div>
            <div className="rs-step">
              <div className="rs-stepnum">3</div>
              <div><b>Earn when they buy</b>
                <p>Every time they buy something in Olympus, you earn a share.
                  Not just the first time — every time.</p></div>
            </div>
          </div>
        </section>

        <section className="rs-plate" style={wrapPlate('your-link-plate')}>
          <h2 className="rs-h2">Your link</h2>
          {me.state === 'loading' && <p className="rs-sub">Loading your link…</p>}
          {me.state === 'signed-out' && (
            <>
              <p className="rs-sub">Sign in first, then you can get your link.</p>
              <div className="rs-orbs">
                <Orb icon="➜" label="Sign in" href="/?concourse=1" />
              </div>
            </>
          )}
          {me.state === 'error' && (
            <>
              <p className="rs-sub">{me.error}</p>
              <div className="rs-orbs">
                <Orb icon="↻" label="Try again" onClick={load} />
              </div>
            </>
          )}
          {me.state === 'ready' && d && !d.is_affiliate && (
            <>
              <p className="rs-sub">You do not have a link yet. Tap Join and we will make one for you.</p>
              <div className="rs-orbs">
                <Orb icon="＋" label={busy ? 'Making…' : 'Join'} onClick={join} disabled={busy} />
              </div>
            </>
          )}
          {me.state === 'ready' && d && d.is_affiliate && (
            <>
              <p className="rs-sub">This is your link. Send it to anyone you like.</p>
              <div className="rs-linkbox">{d.link}</div>
              <div className="rs-orbs">
                <Orb icon="⧉" label="Copy link" onClick={copyLink} />
                <Orb icon="➤" label="Share link" onClick={shareLink} />
                <Orb icon="$" label="Money page" href="/affiliates" />
              </div>
            </>
          )}
        </section>

        {me.state === 'ready' && d && d.is_affiliate && (
          <section className="rs-plate" style={wrapPlate('numbers-plate')}>
            <h2 className="rs-h2">Your numbers</h2>
            <div className="rs-stats">
              <div className="rs-stat"><b>{d.referred_count}</b><span>People who joined</span></div>
              <div className="rs-stat"><b>{d.sales_count ?? (d.commissions ? d.commissions.length : 0)}</b><span>Sales that paid you</span></div>
              <div className="rs-stat"><b>{d.balance_display}</b><span>You have earned</span></div>
              <div className="rs-stat"><b>{d.paid_display}</b><span>Paid to you so far</span></div>
            </div>
            <p className="rs-small">
              All together you have earned {d.lifetime_display}.
              {d.pending_count > 0 && ` ${d.pending_count} sale${d.pending_count === 1 ? '' : 's'} still being checked — not counted yet.`}
            </p>
            <div className="rs-bar" aria-hidden="true">
              <div className="rs-barfill" style={{ width: `${d.threshold.percent}%` }} />
            </div>
            <p className="rs-small">
              {d.threshold.reached
                ? `You have reached ${d.threshold.threshold_display} — you can be paid. Set up where the money goes on the Money page.`
                : `You need ${d.threshold.threshold_display} before you can be paid. You are ${d.threshold.percent}% of the way there.`}
            </p>
          </section>
        )}

        <section className="rs-plate" style={wrapPlate('earn-plate')}>
          <h2 className="rs-h2">What you earn</h2>
          <p className="rs-sub">
            You earn <b>10% of Olympus&apos;s cut</b> of each sale. In plain
            words: if Olympus keeps $10 on a sale, you get $1.
          </p>
          <p className="rs-small">
            The seller or artist always keeps their full share — your money
            only ever comes out of Olympus&apos;s part. On a few things Olympus
            takes no cut at all, and those pay nothing. You cannot earn money
            from your own buys.
          </p>
        </section>

        <section className="rs-plate" style={wrapPlate('paid-plate')}>
          <h2 className="rs-h2">Getting paid</h2>
          <p className="rs-sub">
            Your money adds up in your account and stays locked to you.
            The smallest payout is <b>$20</b>.
          </p>
          <p className="rs-small">
            Nothing is paid out on its own. When you reach $20, set up where
            the money goes on the Money page, and it is sent to your bank
            when payouts run.
          </p>
          <div className="rs-orbs">
            <Orb icon="$" label="Money page" href="/affiliates" />
          </div>
        </section>

        <section className="rs-plate" style={wrapPlate('levels-plate')}>
          <h2 className="rs-h2">No levels</h2>
          <p className="rs-sub">
            There are no levels to climb and no ranks to unlock. Everyone
            earns the same rate from day one, whether they bring one friend
            or a hundred.
          </p>
        </section>

        <section className="rs-plate" style={wrapPlate('business-plate')}>
          <h2 className="rs-h2">Want this for your own business?</h2>
          <p className="rs-sub">
            We can build the same kind of invite program for your shop or
            your audience — your look, your rewards, your people sharing
            your link.
          </p>
          <div className="rs-price">$3,500 <small>CAD, example price</small></div>
          <p className="rs-small">
            That is an example one-time price to give you an idea. Nothing on
            this page is for sale and there is no checkout — ask us below and
            we will give you a real price for your project.
          </p>
          <p className="rs-small"><b>Check the money first.</b> Put in your own numbers:</p>
          <div className="rs-grid2">
            <div className="rs-field">
              <label htmlFor="rs-avg">Average sale ($)</label>
              <input id="rs-avg" type="number" min="0" value={avg}
                onChange={(e) => setAvg(Math.max(0, Number(e.target.value) || 0))} />
            </div>
            <div className="rs-field">
              <label htmlFor="rs-reward">Share you pay your helpers (%)</label>
              <input id="rs-reward" type="number" min="0" max="100" value={reward}
                onChange={(e) => setReward(Math.min(100, Math.max(0, Number(e.target.value) || 0)))} />
            </div>
            <div className="rs-field">
              <label htmlFor="rs-helpers">Helpers sharing your link, each month</label>
              <input id="rs-helpers" type="number" min="0" value={helpers}
                onChange={(e) => setHelpers(Math.max(0, Number(e.target.value) || 0))} />
            </div>
            <div className="rs-field">
              <label htmlFor="rs-buy">How many people buy (%)</label>
              <input id="rs-buy" type="number" min="0" max="100" value={buyShare}
                onChange={(e) => setBuyShare(Math.min(100, Math.max(0, Number(e.target.value) || 0)))} />
            </div>
          </div>
          <div className="rs-stats" aria-live="polite">
            <div className="rs-stat"><b>{money(payHelpers)}</b><span>You pay your helpers, a month</span></div>
            <div className="rs-stat"><b>{money(salesMoney)}</b><span>Sales they bring in, a month</span></div>
            <div className="rs-stat"><b>{money(youKeep)}</b><span>You keep, a month</span></div>
          </div>
          <div className="rs-orbs">
            <Orb icon="⧉" label="Copy numbers" onClick={copyNumbers} />
          </div>
          <p className="rs-small">
            These are rough guesses to help you plan, not a promise. Your
            numbers stay on this phone — nothing is sent anywhere.
          </p>
        </section>

        <section className="rs-plate" style={wrapPlate('ask-plate')}>
          <h2 className="rs-h2">Ask us to build it</h2>
          <p className="rs-sub">Tell us about your project and we will come back with a real price.</p>
          {iqState === 'sent' ? (
            <div className="rs-status sent" role="status">
              Got it — thank you. We will reply to the email you gave us,
              usually within a couple of days.
            </div>
          ) : (
            <form onSubmit={sendInquiry} noValidate>
              <div className="rs-grid2">
                <div className="rs-field">
                  <label htmlFor="rs-iq-name">Your name</label>
                  <input id="rs-iq-name" type="text" value={iqName}
                    onChange={(e) => setIqName(e.target.value)} autoComplete="name" />
                  {iqErrors.includes('name') && <p className="rs-err">Please add your name.</p>}
                </div>
                <div className="rs-field">
                  <label htmlFor="rs-iq-email">Email</label>
                  <input id="rs-iq-email" type="email" value={iqEmail}
                    onChange={(e) => setIqEmail(e.target.value)} autoComplete="email" />
                  {iqErrors.includes('email') && <p className="rs-err">That email does not look right.</p>}
                </div>
              </div>
              <div className="rs-field" style={{ marginTop: 12 }}>
                <label htmlFor="rs-iq-company">Company (only if you have one)</label>
                <input id="rs-iq-company" type="text" value={iqCompany}
                  onChange={(e) => setIqCompany(e.target.value)} autoComplete="organization" />
              </div>
              <div className="rs-field" style={{ marginTop: 12 }}>
                <label htmlFor="rs-iq-message">What are you building?</label>
                <textarea id="rs-iq-message" value={iqMessage}
                  onChange={(e) => setIqMessage(e.target.value)}
                  placeholder="A few lines about your audience, what you sell, and what you want the invite program to do." />
                {iqErrors.includes('message') && <p className="rs-err">Add a line or two so we know what to price.</p>}
              </div>
              <div className="rs-orbs">
                <div className="rs-orbwrap">
                  <button type="submit" className="rs-orb" disabled={iqState === 'sending'} aria-label="Send">
                    {iqState === 'sending' ? '…' : '➤'}
                  </button>
                  <span className="rs-orblabel">{iqState === 'sending' ? 'Sending…' : 'Send'}</span>
                </div>
              </div>
              {iqState === 'queued' && (
                <div className="rs-status queued" role="status">
                  Saved on this device — it hasn&apos;t reached us yet, because
                  the inbox for this form is not live.
                  {iqQueued > 0 && ` (${iqQueued} saved.) `}
                  <a href={inquiryMailto}>Open it in your email app</a> to send
                  it to {INQUIRY_EMAIL} instead.
                </div>
              )}
              <p className="rs-small">Only this message is stored. The numbers above never leave this phone.</p>
            </form>
          )}
        </section>
      </div>
      {toast && <div className="rs-toast" role="status">{toast}</div>}
    </main>
  );
}
