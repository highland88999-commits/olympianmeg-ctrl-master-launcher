// app/request-billboard/page.jsx — "Request a Billboard" (Merlin,
// Dec 19 2026 perfect round). Plain English, circle orbs with labels
// beneath, opaque wrap plates (no ghost double text), fields clear
// of the master portal orb, preferred number fully visible.
//
// Prices: shared rotating face $10 CAD/month; whole billboard solo
// (non-shared) $100 CAD/month for new requests (Merlin Dec 19 2026,
// up from $25). Existing solo subscriptions keep their sign-up
// price — grandfathered in lib/billboards/pricing.js
// renewalPriceForPlan. Million-user override $50/$200 unchanged.
// Graphic size matches the tall billboard face today: 1264×2733 px
// (lib/billboards/creative-fit.js); preview frame uses that shape.
//
// Flow, honestly: send request → Merlin reviews → approved → start
// subscription from wallet credit → ad staged for Merlin to send
// live. Nothing publishes on its own.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import LoadWalletCard from '@/components/billboards/LoadWalletCard';
import PriceNoticePopup from '@/components/billboards/PriceNoticePopup';
import { SIZE_NOTICE, checkCreativeFit, fitRejectMessage, probeCreativeDimensions } from '@/lib/billboards/creative-fit';
import { requestBillboardWrapStyle } from '@/lib/billboards/wraps';
import { adSurfaceInventory, checkSurfaceCreativeFit } from '@/lib/billboards/ad-surfaces';

const BASE = { rotating: 1000, solo: 10000 };
const MILLION = { rotating: 5000, solo: 20000 };

function fmt(cents) {
  return `$${(cents / 100).toFixed(2)} CAD`;
}

function statusLabel(s) {
  if (s === 'pending') return 'Merlin is reviewing it';
  if (s === 'approved') return 'Approved — start it below';
  if (s === 'rejected') return 'Not approved';
  if (s === 'subscribed') return 'Running';
  return s;
}

const plate = {
  border: '1px solid #2a3352', borderRadius: 16, padding: '1.1rem',
  marginBottom: '1.1rem', backgroundColor: '#0d1226',
};
const field = {
  width: '100%', boxSizing: 'border-box', padding: '0.75rem', borderRadius: 10,
  border: '1px solid #2a3352', backgroundColor: '#0b0e1a', color: '#e8e6df', fontSize: '1rem',
};
const label = { display: 'block', fontWeight: 700, margin: '0 0 0.35rem', color: '#e8e6df' };
const hint = { color: '#aab2c8', fontSize: '0.85rem', lineHeight: 1.5, margin: '0.35rem 0 0' };

function Orb({ text, caption, onClick, disabled, tone = '#38bdf8', wrapId, type = 'button' }) {
  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 84 }}>
      <button
        type={type} onClick={onClick} disabled={disabled} aria-label={caption}
        style={{
          width: 64, height: 64, borderRadius: '50%', border: `2px solid ${tone}`,
          backgroundColor: '#0b0e1a', color: '#fff', fontWeight: 800, fontSize: '0.72rem',
          cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.45 : 1,
          ...(wrapId ? requestBillboardWrapStyle(wrapId, 'linear-gradient(180deg, rgba(5,8,18,0.45), rgba(5,8,18,0.72))') : {}),
        }}
      >
        {text}
      </button>
      <span style={{ fontSize: '0.72rem', color: '#c9d2e8', textAlign: 'center', lineHeight: 1.25 }}>{caption}</span>
    </span>
  );
}

export default function RequestBillboardPage() {
  const [signedIn, setSignedIn] = useState(null);
  const [requests, setRequests] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [credit, setCredit] = useState(null);
  const [holdings, setHoldings] = useState([]);
  const [priceState, setPriceState] = useState(null);
  const [priceNotice, setPriceNotice] = useState(null);
  const [notReady, setNotReady] = useState(false);
  const [formNotice, setFormNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [popupBusy, setPopupBusy] = useState(false);
  const [shortfall, setShortfall] = useState(null);

  const [file, setFile] = useState(null);
  const [fileDims, setFileDims] = useState(null);
  const [creativeUrl, setCreativeUrl] = useState('');
  const [creativeType, setCreativeType] = useState('');
  const [company, setCompany] = useState('');
  const [link, setLink] = useState('');
  const [plan, setPlan] = useState('rotating');
  const [preferred, setPreferred] = useState('');
  const fileRef = useRef(null);

  const token = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  }, []);

  const load = useCallback(async () => {
    const t = await token();
    setSignedIn(Boolean(t));
    if (!t) return;
    const headers = { authorization: `Bearer ${t}` };
    try {
      const mine = await (await fetch('/api/billboard-requests/mine', { headers })).json();
      if (mine.error === 'not_ready') { setNotReady(true); return; }
      setRequests(mine.requests || []);
    } catch { /* keep page usable */ }
    try {
      const sub = await (await fetch('/api/billboard-requests/subscription', { headers })).json();
      setSubscriptions(sub.subscriptions || []);
      setCredit(sub.credit || null);
      setHoldings(sub.holdings || []);
      setPriceState(sub.priceState || null);
      setPriceNotice(sub.priceNotice || null);
    } catch { /* keep page usable */ }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  async function pickFile(f) {
    setFile(f);
    setFileDims(null);
    setCreativeUrl('');
    setCreativeType('');
    if (!f) return;
    try {
      const dims = await probeCreativeDimensions(f);
      setFileDims(dims);
      const fit = checkCreativeFit(dims.width, dims.height);
      const surfaceFit = checkSurfaceCreativeFit(dims.width, dims.height);
      setFormNotice(fit.ok
        ? `Good size: ${dims.width}×${dims.height} px fits the billboard face. Tap Upload.`
        : surfaceFit.ok
          ? `Good size: ${dims.width}×${dims.height} px fits the ${surfaceFit.surface.name} surface. Tap Upload, and name that surface in your company line.`
          : fitRejectMessage(dims.width, dims.height, fit));
    } catch (e) {
      setFormNotice(e.message || 'Could not read that file.');
    }
  }

  async function uploadCreative() {
    if (!file) return;
    setBusy(true);
    setFormNotice('');
    try {
      const dims = fileDims || await probeCreativeDimensions(file);
      const fit = checkCreativeFit(dims.width, dims.height);
      const surfaceFit = checkSurfaceCreativeFit(dims.width, dims.height);
      if (!fit.ok && !surfaceFit.ok) throw new Error(fitRejectMessage(dims.width, dims.height, fit));
      const t = await token();
      const r = await fetch('/api/billboard-requests/upload-url', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${t}` },
        body: JSON.stringify({ fileName: file.name, contentType: file.type, fileSize: file.size }),
      });
      const j = await r.json();
      if (!r.ok || !j.uploadUrl) throw new Error(j.error || 'Could not start the upload.');
      const put = await fetch(j.uploadUrl, { method: 'PUT', headers: { 'content-type': file.type }, body: file });
      if (!put.ok) throw new Error('Upload failed. Try a smaller file.');
      setCreativeUrl(j.publicUrl);
      setCreativeType(j.creativeType);
      setFormNotice('Uploaded. Check the preview — that is the exact billboard shape — then fill in the rest.');
    } catch (e) {
      setFormNotice(e.message || 'Upload failed.');
    }
    setBusy(false);
  }

  async function submitRequest(e) {
    e.preventDefault();
    setBusy(true);
    setFormNotice('');
    setShortfall(null);
    try {
      const t = await token();
      const r = await fetch('/api/billboard-requests/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${t}` },
        body: JSON.stringify({
          companyName: company,
          linkUrl: link,
          creativeType,
          creativeUrl,
          plan,
          preferredNumber: preferred === '' ? null : Number(preferred),
        }),
      });
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error(j.error || 'Could not send.');
      setFormNotice('Sent. Merlin reviews every request before anything goes live.');
      setCompany('');
      setLink('');
      setPreferred('');
      setFile(null);
      setFileDims(null);
      setCreativeUrl('');
      setCreativeType('');
      load();
    } catch (err) {
      setFormNotice(err.message || 'Could not send.');
    }
    setBusy(false);
  }

  async function activate(requestId) {
    setBusy(true);
    setFormNotice('');
    setShortfall(null);
    try {
      const t = await token();
      const r = await fetch('/api/billboard-requests/subscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${t}` },
        body: JSON.stringify({ requestId }),
      });
      const j = await r.json();
      if (!r.ok || !j.ok) {
        if (j.needTopUp) setShortfall(j);
        throw new Error(j.error || 'Could not start it.');
      }
      setFormNotice(j.queuePending
        ? 'Running — Merlin will wire it to the billboard directly (the manager queue is still being set up).'
        : 'Running — your ad is ready for Merlin to send live.');
      load();
    } catch (err) {
      setFormNotice(err.message || 'Could not start it.');
    }
    setBusy(false);
  }

  async function resume(subId) {
    setBusy(true);
    setFormNotice('');
    try {
      const t = await token();
      const r = await fetch('/api/billboard-requests/resume', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${t}` },
        body: JSON.stringify({ subscriptionId: subId }),
      });
      const j = await r.json();
      if (!r.ok || !j.ok) {
        if (j.needTopUp) setShortfall(j);
        throw new Error(j.error || 'Could not restart it.');
      }
      setFormNotice('Restarted — your ad is live again at your sign-up price.');
      load();
    } catch (err) {
      setFormNotice(err.message || 'Could not restart it.');
    }
    setBusy(false);
  }

  async function cancelOne(subId) {
    setBusy(true);
    setFormNotice('');
    try {
      const t = await token();
      const r = await fetch('/api/billboard-requests/cancel', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${t}` },
        body: JSON.stringify({ subscriptionId: subId }),
      });
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error(j.error || 'Could not cancel.');
      setFormNotice('Cancelled — that ad stops showing and will not renew.');
      load();
    } catch (err) {
      setFormNotice(err.message || 'Could not cancel.');
    }
    setBusy(false);
  }

  async function keepAds() {
    setPopupBusy(true);
    try {
      const t = await token();
      await fetch('/api/billboard-requests/acknowledge-notice', {
        method: 'POST',
        headers: { authorization: `Bearer ${t}` },
      });
      setPriceNotice(null);
    } finally {
      setPopupBusy(false);
    }
  }

  async function cancelAll() {
    setPopupBusy(true);
    try {
      const t = await token();
      const r = await fetch('/api/billboard-requests/cancel', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${t}` },
        body: JSON.stringify({ all: true }),
      });
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error(j.error || 'Could not cancel.');
      setPriceNotice(null);
      setFormNotice('All billboard ads cancelled — nothing will renew at the new price.');
      load();
    } catch (err) {
      setFormNotice(err.message || 'Could not cancel.');
    } finally {
      setPopupBusy(false);
    }
  }

  const livePrices = priceState?.tier === 'million' ? MILLION : BASE;
  const showUpcoming = Boolean(priceState?.noticeThresholdReached) && priceState?.tier !== 'million';
  const canSend = !busy && creativeUrl && company.trim() && link.trim();

  const planCard = (id, title, price, blurb, wrapId) => (
    <button
      type="button" onClick={() => setPlan(id)} aria-pressed={plan === id}
      style={{
        flex: '1 1 150px', textAlign: 'left', borderRadius: 14, padding: '0.9rem',
        border: plan === id ? '3px solid #fbbf24' : '1px solid #2a3352',
        backgroundColor: '#0b0e1a', color: '#e8e6df', cursor: 'pointer',
        ...requestBillboardWrapStyle(wrapId),
      }}
    >
      <span style={{ display: 'block', fontWeight: 800, fontSize: '1rem' }}>{title}</span>
      <span style={{ display: 'block', fontWeight: 800, color: '#fbbf24', margin: '0.25rem 0' }}>
        {fmt(price)} / month
      </span>
      <span style={{ display: 'block', fontSize: '0.85rem', lineHeight: 1.45, color: '#d7deef' }}>{blurb}</span>
      <span style={{ display: 'block', marginTop: '0.45rem', fontWeight: 700, fontSize: '0.8rem' }}>
        {plan === id ? '● Picked' : '○ Tap to pick'}
      </span>
    </button>
  );

  return (
    <main style={{
      maxWidth: 720, margin: '0 auto', color: '#e8e6df', minHeight: '100dvh',
      padding: '1.2rem 1.2rem 7rem', backgroundColor: '#070b16',
      ...requestBillboardWrapStyle('request-billboard-backdrop',
        'linear-gradient(180deg, rgba(7,11,22,0.94), rgba(7,11,22,0.97))'),
    }}>
      <header style={{ ...plate, paddingRight: '6.5rem', ...requestBillboardWrapStyle('request-billboard-banner') }}>
        <h1 style={{ fontSize: '1.6rem', margin: '0 0 0.4rem' }}>Put your ad on a billboard</h1>
        <p style={{ lineHeight: 1.55, margin: 0, color: '#d7deef' }}>
          Upload your picture or video, name your company, and paste the link the
          billboard should open when tapped. Merlin reviews every request first —
          nothing goes live without his okay.
        </p>
      </header>

      <section style={{ ...plate, ...requestBillboardWrapStyle('rb-steps-plate') }}>
        <h2 style={{ margin: '0 0 0.6rem', fontSize: '1.1rem' }}>How it works</h2>
        <ol style={{ margin: 0, paddingLeft: '1.3rem', lineHeight: 1.65 }}>
          <li>Send your ad below.</li>
          <li>Merlin reviews it and picks your billboard.</li>
          <li>Start it from wallet credit — it renews monthly until you cancel.</li>
        </ol>
        <p style={hint}>
          One billboard per tower per advertiser (up to 24 across Olympus, never two on
          the same tower). Billboard money feeds the ecosystem, its users, and
          everything Olympus builds.
          {holdings.length > 0 && (
            <> You hold: {holdings.map((h) => `${h.satelliteName} (billboard ${h.billboardNumber})`).join(', ')}.</>
          )}
        </p>
      </section>

      <section style={{ ...plate, ...requestBillboardWrapStyle('rb-steps-plate') }}>
        <h2 style={{ margin: '0 0 0.6rem', fontSize: '1.1rem' }}>Omega Tower ad surfaces</h2>
        <p style={{ lineHeight: 1.55, margin: 0, color: '#d7deef' }}>
          Beyond the tower billboards, these surfaces are open for advertiser
          requests — Merlin reviews and prices each one before anything runs.
          Unsold panels show Olympus house creative in-world.
        </p>
        <ul style={{ margin: '0.6rem 0 0', paddingLeft: '1.3rem', lineHeight: 1.65 }}>
          {adSurfaceInventory().filter((x) => x.kind !== 'floor-band').map((x) => (
            <li key={x.id}>{x.name} — graphic {x.creative.widthPx}×{x.creative.heightPx} px{x.optIn ? ' (wearers opt in)' : ''}</li>
          ))}
          <li>Every tower floor&apos;s upper wall band (100 floors, per floor) — graphic 2560×560 px</li>
        </ul>
        <p style={hint}>To request one, send your creative below and name the surface in your company line, or message Merlin — pricing is confirmed with you before any charge.</p>
      </section>

      {showUpcoming && (
        <p style={{ ...plate, borderColor: '#fbbf24', color: '#fde68a', lineHeight: 1.55, ...requestBillboardWrapStyle('rb-notice-plate') }}>
          Coming change: at 1,000,000 registered users, prices become $50 CAD/month
          shared and $200 CAD/month solo. Advertisers are told in advance and can
          cancel before the change.
        </p>
      )}
      {notReady && (
        <p style={{ ...plate, borderColor: '#f87171', color: '#fca5a5', lineHeight: 1.55 }}>
          Requests are not set up yet — the billboard tables still need their one-time
          setup. Nothing here can send until then.
        </p>
      )}
      {signedIn === false && (
        <p style={{ ...plate, borderColor: '#38bdf8', color: '#bae6fd' }}>
          Sign in to request a billboard.
        </p>
      )}
      {formNotice && (
        <p role="status" style={{ ...plate, borderColor: '#38bdf8', color: '#bae6fd', lineHeight: 1.55 }}>
          {formNotice}
        </p>
      )}
      {shortfall && (
        <div style={{ ...plate, borderColor: '#fbbf24' }}>
          <p style={{ margin: '0 0 0.8rem', lineHeight: 1.55 }}>
            Not enough wallet credit: you need {fmt(shortfall.priceCents)}, you have{' '}
            {fmt(shortfall.balanceCents)}. Load your wallet, then start it again.
          </p>
          <LoadWalletCard />
        </div>
      )}

      {signedIn && !notReady && (
        <>
          <form onSubmit={submitRequest} style={{ ...plate, ...requestBillboardWrapStyle('request-billboard-panel') }}>
            <h2 style={{ margin: '0 0 0.9rem', fontSize: '1.15rem' }}>Your ad</h2>

            <span style={label}>1. Your picture or video</span>
            <p style={{ ...hint, margin: '0 0 0.6rem' }}>
              {SIZE_NOTICE} Pictures up to 8 MB (JPEG, PNG, WebP, GIF), videos up to
              50 MB (MP4, WebM).
            </p>
            <input
              ref={fileRef} type="file" style={{ display: 'none' }}
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
              onChange={(e) => pickFile(e.target.files?.[0] || null)}
            />
            <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', alignItems: 'flex-start' }}>
              <Orb text="Pick" caption={file ? 'Pick a different file' : 'Choose your file'}
                wrapId="rb-upload-orb" onClick={() => fileRef.current?.click()} />
              <Orb text="Upload" caption="Upload it" tone="#34d399" wrapId="rb-upload-orb"
                disabled={busy || !file} onClick={uploadCreative} />
              <p style={{ ...hint, flex: '1 1 160px', margin: 0 }}>
                {file
                  ? <>{file.name}{fileDims ? <> — {fileDims.width}×{fileDims.height} px</> : null}
                    {creativeUrl ? <> · uploaded ✓</> : null}</>
                  : 'No file picked yet.'}
              </p>
            </div>

            {creativeUrl && (
              <figure style={{ margin: '0.9rem 0 0' }}>
                <div style={{
                  aspectRatio: '1264 / 2733', width: 'min(260px, 78%)', margin: '0 auto', borderRadius: 12, overflow: 'hidden',
                  border: '3px solid #fbbf24', backgroundColor: '#000',
                  ...requestBillboardWrapStyle('rb-preview-frame',
                    'linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,0))'),
                }}>
                  {creativeType === 'video'
                    ? <video src={creativeUrl} controls style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    : <img src={creativeUrl} alt="Your ad, exact billboard shape" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
                </div>
                <figcaption style={hint}>
                  Preview at the exact tall billboard shape (1264×2733). This is how it
                  fills the billboard, edge to edge.
                </figcaption>
              </figure>
            )}

            <div style={{ marginTop: '1rem' }}>
              <label style={label} htmlFor="rb-company">2. Company name</label>
              <input id="rb-company" value={company} onChange={(e) => setCompany(e.target.value)}
                placeholder="Your company" style={field} />
            </div>
            <div style={{ marginTop: '0.9rem' }}>
              <label style={label} htmlFor="rb-link">3. Link the billboard opens</label>
              <input id="rb-link" value={link} onChange={(e) => setLink(e.target.value)}
                placeholder="https://your-site.com" inputMode="url" style={field} />
            </div>

            <span style={{ ...label, marginTop: '1rem' }}>4. Shared or all yours?</span>
            <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap' }}>
              {planCard('rotating', 'Shared billboard', livePrices.rotating,
                'Your ad takes turns with others on the same billboard face.', 'billboard-plan-rotating')}
              {planCard('solo', 'Whole billboard, solo', livePrices.solo,
                'The whole billboard is yours alone — no sharing, no taking turns. ' +
                'Already running solo? You keep the price you signed up at; $100 is for new solo ads.',
                'billboard-plan-solo')}
            </div>

            <div style={{ marginTop: '1rem' }}>
              <label style={label} htmlFor="rb-preferred">
                5. Preferred billboard number (optional)
              </label>
              <input
                id="rb-preferred" value={preferred}
                onChange={(e) => setPreferred(e.target.value.replace(/[^0-9]/g, '').slice(0, 2))}
                placeholder="1–96" inputMode="numeric"
                style={{ ...field, maxWidth: 180 }}
              />
              <p style={hint}>Billboards are numbered 1 to 96 (24 towers, 4 faces each). Merlin makes the final pick.</p>
            </div>

            <div style={{ marginTop: '1.1rem' }}>
              <Orb text="Send" caption={busy ? 'Sending…' : 'Send for review'} tone="#34d399"
                wrapId="rb-send-orb" type="submit" disabled={!canSend} />
              {!canSend && (
                <p style={hint}>
                  To send: upload your file, add your company name, and paste your link.
                </p>
              )}
            </div>
          </form>

          <section style={{ ...plate, ...requestBillboardWrapStyle('rb-requests-plate') }}>
            <h2 style={{ margin: '0 0 0.7rem', fontSize: '1.15rem' }}>My requests</h2>
            {requests.length === 0 ? (
              <p style={{ color: '#aab2c8', margin: 0 }}>No requests yet.</p>
            ) : requests.map((r) => (
              <div key={r.id} style={{ borderTop: '1px solid #2a3352', padding: '0.8rem 0' }}>
                <div style={{ fontWeight: 700 }}>{r.companyName}</div>
                <div style={{ color: '#aab2c8', fontSize: '0.88rem', lineHeight: 1.5 }}>
                  {r.plan === 'solo' ? 'Whole billboard, solo' : 'Shared billboard'} · {statusLabel(r.status)}
                  {r.preferredNumber ? ` · you asked for billboard ${r.preferredNumber}` : ''}
                  {r.assignedNumber ? ` · billboard ${r.assignedNumber}` : ''}
                </div>
                <a href={r.linkUrl} target="_blank" rel="noreferrer"
                  style={{ color: '#38bdf8', fontSize: '0.88rem', wordBreak: 'break-all' }}>{r.linkUrl}</a>
                {r.status === 'approved' && (
                  <div style={{ marginTop: '0.6rem' }}>
                    <Orb text="Start" caption={`Start — ${fmt(livePrices[r.plan])}/month from wallet`}
                      tone="#34d399" wrapId="rb-activate-orb" disabled={busy}
                      onClick={() => activate(r.id)} />
                  </div>
                )}
              </div>
            ))}
          </section>

          <section style={{ ...plate, ...requestBillboardWrapStyle('rb-subscriptions-plate') }}>
            <h2 style={{ margin: '0 0 0.7rem', fontSize: '1.15rem' }}>My running ads</h2>
            {subscriptions.length === 0 ? (
              <p style={{ color: '#aab2c8', margin: 0 }}>No running ads yet.</p>
            ) : subscriptions.map((s) => (
              <div key={s.id} style={{ borderTop: '1px solid #2a3352', padding: '0.8rem 0' }}>
                <div style={{ fontWeight: 700 }}>{s.companyName} — billboard {s.billboardNumber}</div>
                <div style={{ color: '#aab2c8', fontSize: '0.88rem', lineHeight: 1.5 }}>
                  {s.plan === 'solo' ? 'Whole billboard, solo' : 'Shared billboard'} ·{' '}
                  {fmt(s.priceCents)}/month (your sign-up price) · {s.status}
                  {s.periodEnd ? ` · renews ${new Date(s.periodEnd).toLocaleDateString()}` : ''}
                </div>
                <div style={{ display: 'flex', gap: '0.8rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
                  {s.status === 'paused' && (
                    <Orb text="Restart" caption="Restart my ad" tone="#34d399"
                      wrapId="rb-activate-orb" disabled={busy} onClick={() => resume(s.id)} />
                  )}
                  {(s.status === 'active' || s.status === 'paused') && (
                    <Orb text="Cancel" caption="Cancel — stop renewing" tone="#f87171"
                      disabled={busy} onClick={() => cancelOne(s.id)} />
                  )}
                </div>
              </div>
            ))}
          </section>

          <section style={{ ...plate, ...requestBillboardWrapStyle('rb-wallet-plate') }}>
            <h2 style={{ margin: '0 0 0.7rem', fontSize: '1.15rem' }}>Wallet credit</h2>
            {credit && (
              <p style={{ margin: '0 0 0.8rem' }}>
                {credit.ready
                  ? <>Balance: <strong>{fmt(credit.balance_cents)}</strong></>
                  : 'Wallet credit is being set up.'}
              </p>
            )}
            <LoadWalletCard />
          </section>
        </>
      )}

      <PriceNoticePopup notice={priceNotice} busy={popupBusy} onKeep={keepAds} onCancelAll={cancelAll} />
    </main>
  );
}
