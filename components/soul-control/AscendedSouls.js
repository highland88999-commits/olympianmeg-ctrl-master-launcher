// components/soul-control/AscendedSouls.js
// THE ASCENDED — blue light particle ashes, visible in the Land
// of the Dead (Blade Runner round, soul part, Dec 6, 2026).
//
// When the five stars fill, half of the cycle's killed souls
// ascend as blue light particle ashes, then roam heaven. This
// renders the ascended roster as drifting blue particles — one
// mote per ascended soul, rising slowly, each carrying the soul's
// name and heaven realm as its title. They cannot hurt anyone:
// they are light, never actors.
//
// Plain JS (React via createElement, no JSX syntax) so node:test
// can import it with no DOM and no transform — the same pattern
// as lib/land-of-the-dead/souls.js. Presentational only.
//
// Props: { ascended } — the ascended array from the soul-control
// state (population.js): [{ soulId, name, kind, origin, diedAt,
// heavenRealm, heavenRealmName, ascendedAt }].

import React from 'react';

const ASCENDED_CSS = [
  '.soul-ascended{position:relative;width:100%;min-height:120px;overflow:hidden;background:radial-gradient(ellipse at 50% 120%,#0a1a33 0%,#04040a 70%);border-radius:12px}',
  '.soul-ascended h2{margin:0;padding:12px 16px 0;color:#cfe4ff;font-size:13px;letter-spacing:3px;font-weight:600}',
  '.soul-ascended .soul-ascended-count{padding:2px 16px 8px;color:#7d94b8;font-size:11px;letter-spacing:1px}',
  '.soul-ascended .soul-ascended-empty{padding:28px 16px;color:#7d94b8;font-size:13px;text-align:center}',
  '@keyframes soul-ascend-rise{0%{transform:translateY(0);opacity:0.35}50%{transform:translateY(-14px);opacity:1}100%{transform:translateY(-26px);opacity:0.35}}',
  '.soul-ascended-mote{position:absolute;width:10px;height:10px;border-radius:50%;background:radial-gradient(circle,#dff1ff 0%,#6fb7ff 45%,rgba(111,183,255,0) 75%);animation-name:soul-ascend-rise;animation-iteration-count:infinite;animation-timing-function:ease-in-out}',
].join('\n');

// Deterministic placement per soul id — the same soul always
// rises from the same spot (hash of the id, no Math.random, so
// server renders and client renders agree).
function hashString(value) {
  let h = 0;
  const s = String(value);
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function AscendedSouls({ ascended = [] } = {}) {
  const list = Array.isArray(ascended) ? ascended : [];
  const motes = list.map((soul, i) => {
    const h = hashString(soul && soul.soulId ? soul.soulId : `ascended-${i}`);
    const left = 4 + (h % 920) / 10; // 4..96
    const top = 30 + ((h >>> 8) % 600) / 10; // 30..90
    const seconds = 6 + ((h >>> 16) % 6); // 6..11 s
    const delay = -((h >>> 20) % 6); // 0..-5 s
    const name = soul && soul.name ? soul.name : 'A risen soul';
    const realm = soul && soul.heavenRealmName ? soul.heavenRealmName : 'Heaven';
    return React.createElement('span', {
      key: soul && soul.soulId ? soul.soulId : `ascended-${i}`,
      className: 'soul-ascended-mote',
      title: `${name} — ascended to ${realm}`,
      style: { left: `${left}%`, top: `${top}%`, animationDuration: `${seconds}s`, animationDelay: `${delay}s` },
    });
  });
  return React.createElement(
    'section',
    { className: 'soul-ascended', 'data-ascended-count': list.length, 'aria-label': 'The Ascended' },
    React.createElement('style', null, ASCENDED_CSS),
    React.createElement('h2', null, 'The Ascended'),
    React.createElement(
      'div',
      { className: 'soul-ascended-count' },
      list.length === 0
        ? 'No soul has ascended yet.'
        : `${list.length} soul${list.length === 1 ? '' : 's'} ascended — blue light, roaming heaven.`,
    ),
    list.length === 0
      ? React.createElement('p', { className: 'soul-ascended-empty' }, 'When the five stars fill, half of the killed souls rise here as blue light.')
      : motes,
  );
}
