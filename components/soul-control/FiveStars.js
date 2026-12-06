// components/soul-control/FiveStars.js
// THE FIVE STARS — the soul population control display (Blade
// Runner round, soul part, Dec 6, 2026).
//
// Follows the reference video frame by frame
// (~/workspace/user/media_library/video/68/685c85fc...mov, 10 s):
//   - black circle with a gold omega on a starfield, red bars
//     behind the circle, five outline stars below, captioned
//     "Land of the dead" / "Soul population control system";
//   - the stars light GOLD one by one as kills fill them;
//   - when all five fill, the gold ring FLARES;
//   - at Omega Fury the omega turns RED and burns.
// Plain circle orbs for controls (Circle Orb Controls Law); no
// barriers, walls, or clamps anywhere in this display.
//
// Plain JS (React via createElement, no JSX syntax) so node:test
// can import it with no DOM and no transform — the same pattern
// as lib/land-of-the-dead/souls.js. Presentational: it reads the
// soul-control state and renders; it never mutates state. The
// caller owns the state (loadSoulControlState) and passes the
// callbacks.
//
// Props: { state, nowMs?, onViewAscended?, onDismiss? }
//   state — the soul-control state object (population.js).
//   nowMs — "now" for the fury window (defaults to Date.now()).
//   onViewAscended — called when the ascended orb is tapped.
//   onDismiss — called when the dismiss orb is tapped.

import React from 'react';
import { starsFor, furyFor } from '../../lib/soul-control/population.js';
import { SOUL_RING_FLARE_MS } from '../../lib/soul-control/constants.js';

const STAR_PATH = '12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26';

const FIVE_STARS_CSS = [
  '.soul-five-stars{position:relative;width:100%;max-width:420px;margin:0 auto;background:#000;color:#f5f5f5;text-align:center;font-family:inherit;overflow:hidden}',
  '.soul-five-stars .soul-caption{margin:0;padding:18px 16px 8px;font-size:20px;font-weight:600;letter-spacing:1px}',
  '.soul-five-stars .soul-stage{position:relative;padding:8px 0 4px;background-image:radial-gradient(1px 1px at 12% 22%,#fff 100%,transparent),radial-gradient(1px 1px at 28% 68%,#cfe0ff 100%,transparent),radial-gradient(1.5px 1.5px at 44% 30%,#fff 100%,transparent),radial-gradient(1px 1px at 61% 55%,#fff 100%,transparent),radial-gradient(1px 1px at 74% 18%,#ffe9b0 100%,transparent),radial-gradient(1.5px 1.5px at 86% 62%,#fff 100%,transparent),radial-gradient(1px 1px at 95% 34%,#cfe0ff 100%,transparent),radial-gradient(1px 1px at 5% 82%,#fff 100%,transparent),radial-gradient(1px 1px at 52% 84%,#fff 100%,transparent),radial-gradient(1px 1px at 33% 8%,#fff 100%,transparent);background-color:#04040a}',
  '.soul-five-stars .soul-red-bars{position:absolute;left:0;right:0;top:58%;height:64px;background:#e5322d;opacity:0.95}',
  '.soul-five-stars .soul-disc{position:relative;width:220px;height:220px;margin:0 auto;border-radius:50%;background:#000;border:1px solid rgba(212,175,55,0.55);display:flex;align-items:center;justify-content:center}',
  '.soul-five-stars .soul-ring{position:absolute;inset:22px;border-radius:50%;border:2px solid rgba(212,175,55,0.85);transition:box-shadow 0.3s}',
  '.soul-five-stars .soul-ring.flare{box-shadow:0 0 28px 6px rgba(255,215,0,0.85),0 0 64px 18px rgba(255,190,0,0.45);animation:soul-ring-flare 1.6s ease-in-out infinite}',
  '@keyframes soul-ring-flare{0%,100%{box-shadow:0 0 28px 6px rgba(255,215,0,0.85),0 0 64px 18px rgba(255,190,0,0.45)}50%{box-shadow:0 0 44px 12px rgba(255,215,0,1),0 0 90px 28px rgba(255,190,0,0.6)}}',
  '.soul-five-stars .soul-omega{font-size:110px;line-height:1;font-weight:700;background:linear-gradient(180deg,#f7e08a 0%,#d4af37 55%,#9c7c1e 100%);-webkit-background-clip:text;background-clip:text;color:transparent}',
  '.soul-five-stars .soul-omega.burning{background:none;-webkit-background-clip:initial;background-clip:initial;color:#ff2a1e;text-shadow:0 0 12px rgba(255,42,30,0.95),0 0 34px rgba(255,80,20,0.8),0 0 64px rgba(255,40,10,0.55);animation:soul-omega-burn 0.9s ease-in-out infinite}',
  '@keyframes soul-omega-burn{0%,100%{text-shadow:0 0 12px rgba(255,42,30,0.95),0 0 34px rgba(255,80,20,0.8),0 0 64px rgba(255,40,10,0.55)}50%{text-shadow:0 0 20px rgba(255,60,30,1),0 0 52px rgba(255,90,20,0.95),0 0 90px rgba(255,40,10,0.7)}}',
  '.soul-five-stars .soul-stars{display:flex;justify-content:center;gap:10px;padding:10px 0 2px}',
  '.soul-five-stars .soul-star{width:34px;height:34px}',
  '.soul-five-stars .soul-star polygon{fill:none;stroke:#8a7a3a;stroke-width:1.4}',
  '.soul-five-stars .soul-star.lit polygon{fill:#ffd700;stroke:#ffd700;filter:drop-shadow(0 0 6px rgba(255,215,0,0.9))}',
  '.soul-five-stars .soul-counts{padding:2px 16px 4px;font-size:12px;letter-spacing:1px;color:#b9b3c9}',
  '.soul-five-stars .soul-fury{padding:2px 16px 8px;font-size:12px;letter-spacing:1px;color:#e5322d}',
  '.soul-five-stars .soul-fury.calm{color:#8a8496}',
  '.soul-five-stars .soul-orbs{display:flex;justify-content:center;gap:14px;padding:8px 0 18px}',
  '.soul-five-stars .soul-orb{width:56px;height:56px;border-radius:50%;border:1px solid #d4af37;background:#0a0a12;color:#f5e6a8;font-size:11px;line-height:1.2;cursor:pointer;display:flex;align-items:center;justify-content:center;text-align:center;padding:4px}',
  '.soul-five-stars .soul-orb:active{background:#241d08}',
].join('\n');

export function FiveStars({ state, nowMs, onViewAscended, onDismiss } = {}) {
  const stars = starsFor(state);
  const fury = furyFor(state, nowMs);
  const now = Number(nowMs) || Date.now();
  // The ring flares for SOUL_RING_FLARE_MS after the valve fires
  // (the cycle resets at the fill, so "complete" alone can never
  // be seen — the flare is the firing moment itself).
  const ringFlare = stars.complete
    || (state && Number(state.lastAscensionAt) > 0 && now - Number(state.lastAscensionAt) < SOUL_RING_FLARE_MS);
  const lit = stars.filledStars;
  const starRow = [0, 1, 2, 3, 4].map((i) =>
    React.createElement(
      'svg',
      {
        key: `star-${i}`,
        className: `soul-star${i < lit ? ' lit' : ''}`,
        viewBox: '0 0 24 24',
        role: 'img',
        'aria-label': i < lit ? `Star ${i + 1} lit` : `Star ${i + 1} unlit`,
      },
      React.createElement('polygon', { points: STAR_PATH }),
    ),
  );
  const countsText = stars.complete
    ? 'The five stars are full — the valve opens.'
    : `${stars.cycleKills} kills into this cycle — ${stars.killsToNextStar} to the next star.`;
  const furyText = fury.active
    ? `OMEGA FURY — the murder drones are coming for you. ${fury.windowCount}/${fury.threshold} kills in 10 minutes.`
    : `Fury ${fury.windowCount}/${fury.threshold} kills in 10 minutes.`;
  return React.createElement(
    'section',
    { className: 'soul-five-stars', 'aria-label': 'Soul population control system' },
    React.createElement('style', null, FIVE_STARS_CSS),
    React.createElement('p', { className: 'soul-caption' }, 'Land of the dead'),
    React.createElement(
      'div',
      { className: 'soul-stage' },
      React.createElement('div', { className: 'soul-red-bars', 'aria-hidden': 'true' }),
      React.createElement(
        'div',
        { className: 'soul-disc' },
        React.createElement('div', {
          className: `soul-ring${ringFlare ? ' flare' : ''}`,
          'aria-hidden': 'true',
        }),
        React.createElement(
          'span',
          { className: `soul-omega${fury.active ? ' burning' : ''}`, 'aria-label': fury.active ? 'Omega, burning red — Omega Fury' : 'Omega' },
          'Ω',
        ),
      ),
      React.createElement('div', { className: 'soul-stars' }, starRow),
    ),
    React.createElement('p', { className: 'soul-counts' }, countsText),
    React.createElement('p', { className: `soul-fury${fury.active ? '' : ' calm'}` }, furyText),
    React.createElement('p', { className: 'soul-caption' }, 'Soul population control system'),
    React.createElement(
      'div',
      { className: 'soul-orbs' },
      onViewAscended
        ? React.createElement(
          'button',
          { type: 'button', className: 'soul-orb', onClick: onViewAscended },
          'Ascended',
        )
        : null,
      onDismiss
        ? React.createElement(
          'button',
          { type: 'button', className: 'soul-orb', onClick: onDismiss },
          'Dismiss',
        )
        : null,
    ),
  );
}
