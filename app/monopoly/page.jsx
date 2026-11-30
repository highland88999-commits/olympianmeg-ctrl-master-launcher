// app/monopoly/page.jsx — Olympus Monopoly: official Hasbro rules.
// Vs Computer (1 human + 1-3 AI) or Pass & Play (2-4 humans, same phone).
// Engine in lib/monopoly/engine.js (pure logic). Human turns are always
// driven here; AI turns run through pumpAi(). AI logic never fires for humans.

'use client';

import { useEffect, useRef, useState } from 'react';
import {
  BOARD, GROUP_SPACES, START_CASH, GO_SALARY, JAIL_FINE,
  createGame, currentPlayer, humanPlayers, ownerOf, playerProperties, ownsGroup,
  houseLevel, isMortgaged, rentFor, mortgageValue, unmortgageCost, netWorth,
  doRoll, decideBuy, auctionAct, auctionBidder,
  jailChoose, buildHouse, sellHouse, canBuild, canSell,
  mortgage, unmortgage, canMortgage,
  proposeTrade, respondTrade, aiRespondTrade, emptyTrade, validateTrade,
  payDebt, declareBankruptcy, raiseFundsLikeAI,
  aiPlayTurn, aiAuctionBid, aiWantsToBuy, fmt,
  deserializeState,
} from '@/lib/monopoly/engine.js';
import { tileGraphicKey, tileGraphicLabel } from '@/lib/monopoly/tile-graphics.js';
import { availableBuildings, tableCards } from '@/lib/monopoly/table.js';
import { tokenForPlayer, forwardDistance, isDiceWalk, TOKEN_HOP_MS } from '@/lib/monopoly/pieces.js';
import { buildingsForLevel } from '@/lib/monopoly/buildings.js';
import { pipsForValue, NANO_SCATTER_MS, NANO_REFORM_MS } from '@/lib/monopoly/nano-dice.js';
import { registerHubCanvas, unregisterHubCanvas } from '@/lib/monopoly/video-canvas.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Grid position for each of the 40 spaces on an 11x11 board.
// Go bottom-right, play runs counter-clockwise (official direction).
function spaceGrid(i) {
  if (i === 0) return { r: 10, c: 10 };
  if (i < 10) return { r: 10, c: 10 - i };
  if (i === 10) return { r: 10, c: 0 };
  if (i < 20) return { r: 10 - (i - 10), c: 0 };
  if (i === 20) return { r: 0, c: 0 };
  if (i < 30) return { r: 0, c: i - 20 };
  if (i === 30) return { r: 0, c: 10 };
  return { r: i - 30, c: 10 };
}

function SpaceCell({ idx, game, piecePos, onTap }) {
  const s = BOARD[idx];
  const g = game;
  const owner = ownerOf(g, idx);
  const lvl = houseLevel(g, idx);
  const mort = isMortgaged(g, idx);
  // Displayed positions: the hop animation moves pieces one tile at a time;
  // piecePos is the presentation position, the engine pos is the truth.
  const shown = piecePos || g.players.map((p) => p.pos);
  const tokens = g.players.filter((p) => !p.bankrupt && shown[p.id] === idx);
  const { r, c } = spaceGrid(idx);
  const corner = s.type === 'go' || s.type === 'jail' || s.type === 'parking' || s.type === 'gotojail';
  return (
    <button
      onClick={() => onTap(idx)}
      style={{ gridRow: r + 1, gridColumn: c + 1, background: 'rgba(247, 242, 223, 0.88)' }}
      className="relative border border-[#2a4a35] overflow-hidden text-left p-0"
      title={s.name}
    >
      {(s.type === 'property' || s.type === 'railroad' || s.type === 'utility') && (
        <div className="h-[5px] w-full" style={{ background: s.color || '#999' }} />
      )}
      <div className="px-[2px] leading-none">
        <div className="text-[7px] font-bold text-[#1a2e1f] truncate">{s.short || s.name}</div>
        <div className="flex justify-center py-[1px]">
          <TileGraphic s={s} size={corner ? 14 : 11} />
        </div>
        {s.price !== undefined && !mort && lvl === 0 && (
          <div className="text-[7px] text-[#1a2e1f]">${s.price}</div>
        )}
        {mort && <div className="text-[7px]">🔒</div>}
        {lvl > 0 && (
          <div className="flex justify-center py-[1px]"><BuildingIcons level={lvl} size={9} /></div>
        )}
      </div>
      {owner !== null && owner !== undefined && (
        <div
          className="absolute top-[1px] right-[1px] w-[6px] h-[6px] rounded-full border border-black"
          style={{ background: g.players[owner].token }}
        />
      )}
      {tokens.length > 0 && (
        <div className="absolute bottom-[1px] left-[1px] flex">
          {tokens.slice(0, 4).map((p) => (
            <div key={`${p.id}-${shown[p.id]}`} className="monopoly-hop -ml-[2px] first:ml-0" title={`${p.name} — ${tokenForPlayer(p.id).label}`}>
              <TokenIcon index={p.id} size={11} title={`${p.name}'s ${tokenForPlayer(p.id).label}`} />
            </div>
          ))}
        </div>
      )}
    </button>
  );
}

// The graphic for a board tile — the color-coded concept for its space,
// drawn as inline SVG so it stays crisp at tile size and at sheet size.
// Property groups read as a little house in the group colour; railroads,
// utilities, Chance, Community Chest, tax and the four corners each get
// their own pictogram. Which pictogram: tileGraphicKey() in
// lib/monopoly/tile-graphics.js.
function TileGraphic({ s, size = 14 }) {
  const key = tileGraphicKey(s);
  const label = tileGraphicLabel(s);
  const common = { width: size, height: size, viewBox: '0 0 24 24', role: 'img', 'aria-label': label, style: { flexShrink: 0 } };
  switch (key) {
    case 'house': {
      const c = s.color || '#999';
      return (
        <svg {...common}>
          <path d="M3 12 L12 4 L21 12 Z" fill={c} />
          <rect x="5" y="12" width="14" height="8" fill={c} />
          <rect x="10" y="15" width="4" height="5" fill="#fffdf5" />
        </svg>
      );
    }
    case 'train':
      return (
        <svg {...common}>
          <rect x="10" y="1.5" width="4" height="3" fill="#1a1a1a" />
          <rect x="4" y="4" width="16" height="11" rx="2" fill="#1a1a1a" />
          <rect x="7" y="7" width="4" height="4" fill="#cfe3c8" />
          <rect x="13" y="7" width="4" height="4" fill="#cfe3c8" />
          <circle cx="8" cy="17" r="2" fill="#1a1a1a" />
          <circle cx="16" cy="17" r="2" fill="#1a1a1a" />
        </svg>
      );
    case 'bolt':
      return (
        <svg {...common}>
          <path d="M13 2 L5 13 H11 L9 22 L19 10 H12.5 Z" fill="#f5c518" stroke="#8a6d1c" strokeWidth="0.7" />
        </svg>
      );
    case 'drop':
      return (
        <svg {...common}>
          <path d="M12 2 C12 2 5 11 5 15 a7 7 0 0 0 14 0 C19 11 12 2 12 2 Z" fill="#38bdf8" />
        </svg>
      );
    case 'chance':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" fill="#f7922c" />
          <text x="12" y="16.5" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#fff">?</text>
        </svg>
      );
    case 'chest':
      return (
        <svg {...common}>
          <path d="M4 9 a8 5 0 0 1 16 0 Z" fill="#8a5a2b" />
          <rect x="4" y="9" width="16" height="10" rx="1" fill="#a06a35" />
          <rect x="4" y="9" width="16" height="1.5" fill="#7b4b2a" />
          <rect x="10.5" y="9" width="3" height="5" fill="#ffd23f" />
        </svg>
      );
    case 'tax':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" fill="#f5d90a" stroke="#8a6d1c" strokeWidth="1" />
          <text x="12" y="16.5" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#1a2e1f">$</text>
        </svg>
      );
    case 'go':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" fill="#1fb25a" />
          <path d="M5 12 H17 M13 7 L18 12 L13 17" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'jail':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="2" fill="#dfe8dd" stroke="#1a2e1f" strokeWidth="1" />
          <line x1="9" y1="4" x2="9" y2="20" stroke="#1a2e1f" strokeWidth="1.6" />
          <line x1="15" y1="4" x2="15" y2="20" stroke="#1a2e1f" strokeWidth="1.6" />
        </svg>
      );
    case 'parking':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" rx="4" fill="#3b82f6" />
          <text x="12" y="17" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#fff">P</text>
        </svg>
      );
    case 'gotojail':
      return (
        <svg {...common}>
          <rect x="4" y="8" width="16" height="12" rx="2" fill="#dfe8dd" stroke="#1a2e1f" strokeWidth="1" />
          <line x1="9" y1="8" x2="9" y2="20" stroke="#1a2e1f" strokeWidth="1.6" />
          <line x1="15" y1="8" x2="15" y2="20" stroke="#1a2e1f" strokeWidth="1.6" />
          <path d="M12 1 L12 6 M9.5 3.5 L12 6 L14.5 3.5" stroke="#ed1b24" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return null;
  }
}


// A canvas that shows the live hub video, painted by the shared painter.
// No <video> tag — one hidden video feeds every canvas on the page.
function HubVideoCanvas({ className, style }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return undefined;
    registerHubCanvas(cv);
    return () => {
      unregisterHubCanvas(cv);
    };
  }, []);
  return <canvas ref={ref} className={className} style={style} aria-hidden="true" data-video-canvas="hub" />;
}

// The token SVG for player `index`, drawn in that player's colour.
// Gradient ids are suffixed by player id so several tokens on one board
// never collide.
function TokenIcon({ index, size = 12, title }) {
  const t = tokenForPlayer(index);
  const c = t.color;
  const gid = `tok-${index}`;
  const common = { width: size, height: size, viewBox: '0 0 24 24', role: 'img', 'aria-label': title || t.label, style: { flexShrink: 0, display: 'block' } };
  if (t.key === 'tophat') {
    return (
      <svg {...common}>
        <defs>
          <linearGradient id={`${gid}-body`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3a3a3a" />
            <stop offset="100%" stopColor="#141414" />
          </linearGradient>
        </defs>
        <ellipse cx="12" cy="19.5" rx="9" ry="2.4" fill={`url(#${gid}-body)`} stroke="#000" strokeWidth="0.7" />
        <path d="M6.5 19 L7.5 7 Q12 4.5 16.5 7 L17.5 19 Z" fill={`url(#${gid}-body)`} stroke="#000" strokeWidth="0.7" />
        <rect x="6.8" y="14.5" width="10.4" height="3" fill={c} stroke="#000" strokeWidth="0.5" />
        <path d="M8.5 7.5 Q12 5.8 15.5 7.5" stroke="#fff" strokeWidth="1" fill="none" opacity="0.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (t.key === 'car') {
    return (
      <svg {...common}>
        <defs>
          <linearGradient id={`${gid}-body`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c} />
            <stop offset="100%" stopColor="#101010" stopOpacity="0.55" />
          </linearGradient>
        </defs>
        <path d="M2.5 16 L3.5 11.5 Q4.5 10 7 9.5 L9.5 6.5 Q10.5 5.5 12.5 5.5 L15.5 5.5 Q16.8 5.5 17.6 6.8 L19.5 10 Q21 10.8 21 12.5 L21 16 Z" fill={`url(#${gid}-body)`} stroke="#111" strokeWidth="0.8" />
        <path d="M10.5 7.2 L12.3 7.2 L12.3 9.2 L9.3 9.2 Z" fill="#d8ecdf" />
        <path d="M13.8 7.2 L15.8 7.2 L17.3 9.2 L13.8 9.2 Z" fill="#d8ecdf" />
        <circle cx="7.5" cy="16.5" r="2.4" fill="#111" />
        <circle cx="7.5" cy="16.5" r="0.9" fill="#ddd" />
        <circle cx="17" cy="16.5" r="2.4" fill="#111" />
        <circle cx="17" cy="16.5" r="0.9" fill="#ddd" />
        <path d="M4 11.5 Q12 10 20 12" stroke="#fff" strokeWidth="0.8" fill="none" opacity="0.35" strokeLinecap="round" />
      </svg>
    );
  }
  if (t.key === 'dog') {
    return (
      <svg {...common}>
        <defs>
          <linearGradient id={`${gid}-body`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c} />
            <stop offset="100%" stopColor="#101010" stopOpacity="0.5" />
          </linearGradient>
        </defs>
        <path d="M3.5 15 L1.5 9.5" stroke={c} strokeWidth="2" strokeLinecap="round" fill="none" />
        <rect x="4" y="12.5" width="13" height="6" rx="2.5" fill={`url(#${gid}-body)`} stroke="#111" strokeWidth="0.7" />
        <rect x="15" y="5.5" width="6.5" height="8" rx="2" fill={`url(#${gid}-body)`} stroke="#111" strokeWidth="0.7" />
        <rect x="20.5" y="9" width="3" height="3.2" rx="1" fill={c} stroke="#111" strokeWidth="0.6" />
        <path d="M16 5.5 L17.5 1.5 L19.5 5.5 Z" fill={c} stroke="#111" strokeWidth="0.6" />
        <rect x="6" y="18" width="2.4" height="3" fill="#111" />
        <rect x="12.5" y="18" width="2.4" height="3" fill="#111" />
        <circle cx="18.5" cy="8.5" r="0.9" fill="#111" />
        <path d="M6 14 Q10 13 14 14" stroke="#fff" strokeWidth="0.8" fill="none" opacity="0.35" strokeLinecap="round" />
      </svg>
    );
  }
  // thimble
  return (
    <svg {...common}>
      <defs>
        <linearGradient id={`${gid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c} />
          <stop offset="100%" stopColor="#101010" stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <path d="M7 20 L8.5 7.5 Q12 4.5 15.5 7.5 L17 20 Z" fill={`url(#${gid}-body)`} stroke="#111" strokeWidth="0.8" />
      <ellipse cx="12" cy="7" rx="3.6" ry="1.6" fill="#e8e8e8" stroke="#111" strokeWidth="0.6" />
      <rect x="7.6" y="16" width="8.8" height="1.8" fill="#000" opacity="0.25" />
      <circle cx="10.5" cy="11.5" r="0.8" fill="#000" opacity="0.3" />
      <circle cx="13.5" cy="11.5" r="0.8" fill="#000" opacity="0.3" />
      <circle cx="12" cy="14" r="0.8" fill="#000" opacity="0.3" />
      <path d="M9 8.5 Q12 7 15 8.5" stroke="#fff" strokeWidth="0.8" fill="none" opacity="0.4" strokeLinecap="round" />
    </svg>
  );
}

// A CGI house: red pitched roof, cream walls, lit windows, door, shadow.
// All HouseIcons share one identical gradient definition, so the repeated
// static gradient id is safe: every instance paints the same def.
function HouseIcon({ size = 12 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label="house" style={{ flexShrink: 0, display: 'block' }}>
      <defs>
        <linearGradient id="mono-house-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff3d6" />
          <stop offset="100%" stopColor="#e8c98a" />
        </linearGradient>
        <linearGradient id="mono-house-roof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d94f3d" />
          <stop offset="100%" stopColor="#8e2318" />
        </linearGradient>
      </defs>
      <ellipse cx="12" cy="21.5" rx="8.5" ry="1.4" fill="#000" opacity="0.18" />
      <rect x="5" y="11.5" width="14" height="9" fill="url(#mono-house-wall)" stroke="#5a3a1a" strokeWidth="0.7" />
      <path d="M2.5 12 L12 3.5 L21.5 12 Z" fill="url(#mono-house-roof)" stroke="#5a130c" strokeWidth="0.7" strokeLinejoin="round" />
      <path d="M5 10.5 L12 4.8" stroke="#fff" strokeWidth="0.9" fill="none" opacity="0.45" strokeLinecap="round" />
      <rect x="10.4" y="14.8" width="3.2" height="5.7" fill="#5a3a1a" />
      <circle cx="12.9" cy="17.8" r="0.5" fill="#ffd23f" />
      <rect x="6.6" y="13.4" width="2.8" height="2.8" fill="#ffe9a8" stroke="#5a3a1a" strokeWidth="0.5" />
      <rect x="14.6" y="13.4" width="2.8" height="2.8" fill="#ffe9a8" stroke="#5a3a1a" strokeWidth="0.5" />
    </svg>
  );
}

// A CGI hotel: taller block, flat roof with parapet, two rows of lit
// windows, a door with an awning, shadow. Clearly taller than a house.
function HotelIcon({ size = 12 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label="hotel" style={{ flexShrink: 0, display: 'block' }}>
      <defs>
        <linearGradient id="mono-hotel-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fdf6dd" />
          <stop offset="100%" stopColor="#d9b96a" />
        </linearGradient>
        <linearGradient id="mono-hotel-roof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2f6db3" />
          <stop offset="100%" stopColor="#173a63" />
        </linearGradient>
      </defs>
      <ellipse cx="12" cy="21.5" rx="8.5" ry="1.4" fill="#000" opacity="0.18" />
      <rect x="4.5" y="6.5" width="15" height="14" fill="url(#mono-hotel-wall)" stroke="#5a3a1a" strokeWidth="0.7" />
      <rect x="4.5" y="4.5" width="15" height="2.4" fill="url(#mono-hotel-roof)" stroke="#12283f" strokeWidth="0.6" />
      <rect x="10.2" y="2.2" width="3.6" height="2.4" fill="url(#mono-hotel-roof)" stroke="#12283f" strokeWidth="0.5" />
      <rect x="6.6" y="9" width="2.6" height="2.6" fill="#ffe9a8" stroke="#5a3a1a" strokeWidth="0.5" />
      <rect x="10.7" y="9" width="2.6" height="2.6" fill="#ffe9a8" stroke="#5a3a1a" strokeWidth="0.5" />
      <rect x="14.8" y="9" width="2.6" height="2.6" fill="#ffe9a8" stroke="#5a3a1a" strokeWidth="0.5" />
      <rect x="6.6" y="13.4" width="2.6" height="2.6" fill="#ffe9a8" stroke="#5a3a1a" strokeWidth="0.5" />
      <rect x="10.7" y="13.4" width="2.6" height="2.6" fill="#ffe9a8" stroke="#5a3a1a" strokeWidth="0.5" />
      <rect x="14.8" y="13.4" width="2.6" height="2.6" fill="#ffe9a8" stroke="#5a3a1a" strokeWidth="0.5" />
      <rect x="10.4" y="17.2" width="3.2" height="3.3" fill="#5a3a1a" />
      <rect x="9.2" y="16.2" width="5.6" height="1.4" fill="#d94f3d" stroke="#5a130c" strokeWidth="0.4" />
      <path d="M5.5 7.5 L6.5 6.8" stroke="#fff" strokeWidth="0.8" fill="none" opacity="0.4" strokeLinecap="round" />
    </svg>
  );
}

// The buildings for one property level, as a row of icons.
function BuildingIcons({ level, size = 11 }) {
  const items = buildingsForLevel(level);
  if (items.length === 0) return null;
  return (
    <span className="inline-flex items-end justify-center gap-[1px]">
      {items.map((kind, i) => (
        kind === 'hotel'
          ? <HotelIcon key={i} size={size + 2} />
          : <HouseIcon key={i} size={size} />
      ))}
    </span>
  );
}

// A die made of liquid nanobots: nine bots on a 3x3 grid; the pips of the
// current face are the bots sitting on their face positions. On a roll
// (rollKey changes) the bots scatter to random offsets, then reform into
// the new face and settle. The value always comes from the engine.
const ALL_NANO_CELLS = [];
for (let r = 0; r < 3; r++) {
  for (let c = 0; c < 3; c++) ALL_NANO_CELLS.push([c, r]);
}

function NanoDie({ value, rollKey, size = 44 }) {
  const [phase, setPhase] = useState('settled'); // 'scatter' | 'reform' | 'settled'
  const [scatter, setScatter] = useState(() => ALL_NANO_CELLS.map(() => ({
    dx: (Math.random() * 2 - 1) * 15,
    dy: (Math.random() * 2 - 1) * 15,
    rot: Math.round(Math.random() * 360),
  })));
  const prevKey = useRef(rollKey);

  useEffect(() => {
    if (prevKey.current === rollKey) return undefined;
    prevKey.current = rollKey;
    setScatter(ALL_NANO_CELLS.map(() => ({
      dx: (Math.random() * 2 - 1) * 15,
      dy: (Math.random() * 2 - 1) * 15,
      rot: Math.round(Math.random() * 360),
    })));
    setPhase('scatter');
    const t1 = setTimeout(() => setPhase('reform'), NANO_SCATTER_MS);
    const t2 = setTimeout(() => setPhase('settled'), NANO_SCATTER_MS + NANO_REFORM_MS);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [rollKey]);

  const pips = pipsForValue(value);
  const isPip = (c, r) => pips.some(([pc, pr]) => pc === c && pr === r);
  const cell = size / 3;
  const bot = size * 0.2;
  return (
    <span
      className="relative inline-block rounded-lg"
      role="img"
      aria-label={value ? `die showing ${value}` : 'die'}
      style={{
        width: size,
        height: size,
        background: 'linear-gradient(145deg, #3a4048 0%, #22262c 55%, #121417 100%)',
        border: '1px solid #6b7280',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25), 0 2px 4px rgba(0,0,0,0.45)',
        transform: phase === 'scatter' ? 'scale(1.07) rotate(5deg)' : 'scale(1) rotate(0deg)',
        transition: 'transform 300ms ease',
      }}
    >
      {ALL_NANO_CELLS.map(([c, r], i) => {
        const on = isPip(c, r);
        const off = scatter[i] || { dx: 0, dy: 0, rot: 0 };
        const visible = phase === 'scatter' ? true : on;
        return (
          <span
            key={`${c}-${r}`}
            style={{
              position: 'absolute',
              left: c * cell + cell / 2 - bot / 2,
              top: r * cell + cell / 2 - bot / 2,
              width: bot,
              height: bot,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 35%, #d6fbff 0%, #7df3ff 45%, #1899b0 100%)',
              boxShadow: '0 0 5px rgba(125,243,255,0.9)',
              opacity: visible ? (phase === 'scatter' ? 0.95 : 1) : 0,
              transform:
                phase === 'scatter'
                  ? `translate(${off.dx}px, ${off.dy}px) rotate(${off.rot}deg) scale(0.85)`
                  : 'translate(0px, 0px) rotate(0deg) scale(1)',
              transition:
                phase === 'scatter'
                  ? 'transform 300ms ease-out, opacity 150ms ease'
                  : 'transform 350ms cubic-bezier(0.2, 0.9, 0.3, 1.2), opacity 200ms ease',
            }}
          />
        );
      })}
    </span>
  );
}


export default function MonopolyPage() {
  const gameRef = useRef(null);
  const pumpRef = useRef(false);
  // Displayed piece positions (presentation only — the engine owns the truth).
  // The hop driver below walks them tile-by-tile toward the engine positions.
  const [piecePos, setPiecePos] = useState(null);
  const piecePosRef = useRef(null);
  const walkRef = useRef({}); // pid -> { target, remaining } for a validated walk
  const [, setTick] = useState(0);
  const [mode, setMode] = useState('ai'); // 'ai' = vs computer, 'pvp' = pass & play, 'online' = room codes
  const [numAI, setNumAI] = useState(3);
  const [numHumans, setNumHumans] = useState(2);
  const [names, setNames] = useState(['', '', '', '']);
  const [selected, setSelected] = useState(null); // space idx for detail sheet
  const [showTrade, setShowTrade] = useState(false);
  const [bidInput, setBidInput] = useState('');
  // ---- online rooms ----
  const [onlinePhase, setOnlinePhase] = useState('menu'); // 'menu' | 'lobby' | 'game'
  const [roomCode, setRoomCode] = useState('');
  const [playerToken, setPlayerToken] = useState('');
  const [mySeat, setMySeat] = useState(0);
  const [isHost, setIsHost] = useState(false);
  const [hostSeat, setHostSeat] = useState(null);
  const [roomPlayers, setRoomPlayers] = useState([]); // { name, seat, online }
  const [joinCode, setJoinCode] = useState('');
  const [onlineError, setOnlineError] = useState('');
  const [connected, setConnected] = useState(true);
  const pollRef = useRef(null);
  const tick = () => setTick((t) => t + 1);

  const setName = (i, v) => setNames((ns) => ns.map((n, j) => (j === i ? v : n)));

  const g = gameRef.current;
  const onlineRoom = mode === 'online' && onlinePhase === 'game';
  const onlineLobby = mode === 'online' && onlinePhase === 'lobby';
  const cp = g ? currentPlayer(g) : null;
  // Who is acting right now: the debtor in a debt phase, else the turn player.
  const debtPid = g && g.phase === 'debt' && g.debt ? g.debt.playerId : null;
  const actorId = debtPid !== null ? debtPid : (g ? g.turn : 0);
  const actor = g ? g.players[actorId] : null;
  const myTurn = onlineRoom
    ? (!!g && !g.winner && actorId === mySeat && actor && !actor.bankrupt)
    : (!!(g && !g.winner && actor && !actor.isAI && !actor.bankrupt));
  const humans = g ? humanPlayers(g) : [];
  const soloHuman = !onlineRoom && humans.length === 1 ? humans[0] : null;
  const multiHuman = onlineRoom || humans.length > 1;
  // In online games, "can this device act as pid" = it's my seat.
  const canActAs = (pid) => {
    if (!g) return false;
    if (onlineRoom) return pid === mySeat && !g.players[pid].bankrupt;
    return !g.players[pid].isAI && !g.players[pid].bankrupt;
  };

  function startGame() {
    const seed = (Date.now() % 2147483647) >>> 0;
    if (mode === 'ai') {
      const nm = (names[0] || '').trim() || 'You';
      gameRef.current = createGame(numAI + 1, seed, [nm]);
    } else {
      const list = [];
      for (let i = 0; i < numHumans; i++) list.push((names[i] || '').trim() || `Player ${i + 1}`);
      gameRef.current = createGame(numHumans, seed, list);
    }
    setSelected(null);
    setShowTrade(false);
    setBidInput('');
    tick();
  }

  // ---- online rooms (authoritative server, poll every 2.5s) ----
  async function onlineAct(action) {
    setOnlineError('');
    try {
      const res = await fetch(`/api/monopoly/rooms/${encodeURIComponent(roomCode)}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: playerToken, action }),
      });
      const data = await res.json();
      if (!data.ok) { setOnlineError(data.error || 'That move was rejected.'); return; }
      gameRef.current = deserializeState(data.state);
      tick();
    } catch {
      setOnlineError('Connection lost — check your signal and try again.');
    }
  }

  async function createOnlineRoom() {
    setOnlineError('');
    const nm = (names[0] || '').trim() || 'Player 1';
    try {
      const res = await fetch('/api/monopoly/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: nm }),
      });
      const data = await res.json();
      if (!data.ok) { setOnlineError(data.error || 'Could not create the room.'); return; }
      setRoomCode(data.code);
      setPlayerToken(data.playerToken);
      setMySeat(data.seat);
      setIsHost(true);
      setHostSeat(data.seat);
      setOnlinePhase('lobby');
    } catch {
      setOnlineError('Connection failed. Try again.');
    }
  }

  async function joinOnlineRoom() {
    setOnlineError('');
    const code = joinCode.trim().toUpperCase();
    if (code.length !== 6) { setOnlineError('Enter the 6-character room code.'); return; }
    const nm = (names[0] || '').trim() || 'Player';
    try {
      const res = await fetch('/api/monopoly/rooms/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, name: nm }),
      });
      const data = await res.json();
      if (!data.ok) { setOnlineError(data.error || 'Could not join the room.'); return; }
      setRoomCode(code);
      setPlayerToken(data.playerToken);
      setMySeat(data.seat);
      setIsHost(false);
      if (data.name) setNames((ns) => ns.map((n, i) => (i === 0 ? data.name : n)));
      setOnlinePhase('lobby');
    } catch {
      setOnlineError('Connection failed. Try again.');
    }
  }

  async function startOnlineGame() {
    setOnlineError('');
    try {
      const res = await fetch(`/api/monopoly/rooms/${encodeURIComponent(roomCode)}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: playerToken }),
      });
      const data = await res.json();
      if (!data.ok) { setOnlineError(data.error || 'Could not start the game.'); return; }
      if (data.state) {
        gameRef.current = deserializeState(data.state);
        setOnlinePhase('game');
        tick();
      }
    } catch {
      setOnlineError('Connection failed. Try again.');
    }
  }

  function leaveOnline() {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    gameRef.current = null;
    setOnlinePhase('menu');
    setRoomCode('');
    setPlayerToken('');
    setMySeat(0);
    setIsHost(false);
    setHostSeat(null);
    setRoomPlayers([]);
    setJoinCode('');
    setOnlineError('');
    setConnected(true);
    setSelected(null);
    setShowTrade(false);
    tick();
  }

  useEffect(() => {
    if (mode !== 'online' || (onlinePhase !== 'lobby' && onlinePhase !== 'game')) return;
    let stopped = false;
    const poll = async () => {
      try {
        const res = await fetch(`/api/monopoly/rooms/${encodeURIComponent(roomCode)}?token=${encodeURIComponent(playerToken)}`);
        const data = await res.json();
        if (stopped) return;
        if (!data.ok) {
          setConnected(false);
          if (data.error) setOnlineError(data.error);
          return;
        }
        setConnected(true);
        setRoomPlayers(data.players || []);
        setIsHost(!!data.isHost);
        if (data.hostSeat !== undefined && data.hostSeat !== null) setHostSeat(data.hostSeat);
        if (typeof data.yourSeat === 'number') setMySeat(data.yourSeat);
        if (data.status === 'playing' && data.state) {
          gameRef.current = deserializeState(data.state);
          if (onlinePhase === 'lobby') setOnlinePhase('game');
          tick();
        }
      } catch {
        if (!stopped) setConnected(false);
      }
    };
    poll();
    const id = setInterval(poll, 2500);
    pollRef.current = id;
    return () => { stopped = true; clearInterval(id); pollRef.current = null; };
  }, [mode, onlinePhase, roomCode, playerToken]);

  // Debug hook (?debug=1): lets the headless probe seed a game state and
  // re-render, so the table's owned/mortgaged cards can be verified without
  // playing a full game by dice rolls. Same pattern as hockey's
  // __hockeyDebug. Never active unless ?debug=1.
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (new URLSearchParams(window.location.search).get('debug') !== '1') return undefined;
    window.__monopolyDebug = {
      game: () => gameRef.current,
      rerender: tick,
      select: (idx) => setSelected(idx),
    };
    return () => { delete window.__monopolyDebug; };
  }, []);


  // Piece hop driver: one interval steps every displayed piece toward its
  // engine tile, one hop per TOKEN_HOP_MS. A walk starts only when the
  // forward distance equals the dice total just rolled (isDiceWalk); any
  // other move (jail, back-3, card teleports, a fresh game) snaps. A new
  // roll for the same player mid-walk (doubles) extends the walk when the
  // new target is exactly the old remainder plus the new dice total; a
  // jailing mid-walk snaps instead.
  useEffect(() => {
    if (!g) return undefined;
    const id = setInterval(() => {
      const game = gameRef.current;
      if (!game) return;
      if (!piecePosRef.current) {
        const init = game.players.map((p) => p.pos);
        piecePosRef.current = init;
        walkRef.current = {};
        setPiecePos(init);
        return;
      }
      const diceTotal = game.lastDice ? game.lastDice[0] + game.lastDice[1] : 0;
      const cur = piecePosRef.current;
      const next = cur.slice();
      let changed = false;
      for (let i = 0; i < game.players.length; i++) {
        const p = game.players[i];
        if (p.bankrupt) continue;
        const from = cur[i];
        const to = p.pos;
        if (from === to) {
          delete walkRef.current[i];
          continue;
        }
        const walk = walkRef.current[i];
        if (walk && walk.target === to && walk.remaining > 0) {
          next[i] = (from + 1) % 40;
          walk.remaining -= 1;
          changed = true;
          continue;
        }
        if (walk && walk.target !== to && diceTotal > 0 && !p.inJail && forwardDistance(walk.target, to) === diceTotal) {
          // Doubles: a second roll landed mid-walk — extend the walk.
          walk.target = to;
          walk.remaining += diceTotal;
          next[i] = (from + 1) % 40;
          walk.remaining -= 1;
          changed = true;
          continue;
        }
        delete walkRef.current[i];
        if (isDiceWalk(from, to, diceTotal)) {
          walkRef.current[i] = { target: to, remaining: diceTotal };
          next[i] = (from + 1) % 40;
          walkRef.current[i].remaining -= 1;
          changed = true;
        } else {
          next[i] = to; // teleport: jail, back-3, card, fresh game — snap.
          changed = true;
        }
      }
      if (changed) {
        piecePosRef.current = next;
        setPiecePos(next);
      }
    }, TOKEN_HOP_MS);
    return () => clearInterval(id);
  }, [g]);

  // Run AI turns / AI auction bids until a human decision is needed.
  // Never touches a human turn — breaks the moment a human must act.
  async function pumpAi() {
    if (pumpRef.current) return;
    pumpRef.current = true;
    try {
      const game = gameRef.current;
      for (let guard = 0; guard < 600 && game && !game.winner; guard++) {
        const p = game.players[game.turn];
        if (game.phase === 'roll' || game.phase === 'jail') {
          if (p.bankrupt || !p.isAI) break;
          await sleep(550);
          aiPlayTurn(game);
          tick();
        } else if (game.phase === 'auction' && game.auction) {
          const bidder = auctionBidder(game);
          const bp = game.players[bidder];
          if (bp.bankrupt || !bp.isAI) break;
          await sleep(450);
          auctionAct(game, bidder, aiAuctionBid(game, bidder));
          tick();
        } else {
          break; // buy / debt / trade need a human (or are terminal)
        }
      }
    } finally {
      pumpRef.current = false;
      tick();
    }
  }

  // After a human goes bankrupt, let the AIs finish their turns fast.
  // Stops the moment any living human must act.
  async function autoFinish() {
    const game = gameRef.current;
    for (let guard = 0; guard < 3000 && game && !game.winner; guard++) {
      const p = game.players[game.turn];
      if (game.phase === 'roll') {
        if (p.bankrupt) break;
        if (!p.isAI) break;
        aiPlayTurn(game);
      } else if (game.phase === 'jail') {
        if (p.bankrupt || !p.isAI) break;
        aiPlayTurn(game);
      } else if (game.phase === 'buy' && game.pendingBuy !== null) {
        const cpr = game.players[game.turn];
        if (!cpr.isAI || cpr.bankrupt) break;
        decideBuy(game, aiWantsToBuy(game, cpr, game.pendingBuy));
      } else if (game.phase === 'auction' && game.auction) {
        const bidder = auctionBidder(game);
        const bp = game.players[bidder];
        if (!bp.isAI || bp.bankrupt) break; // a human bids in the UI
        auctionAct(game, bidder, aiAuctionBid(game, bidder));
      } else if (game.phase === 'debt' && game.debt) {
        const dp = game.players[game.debt.playerId];
        if (dp.bankrupt) break;
        if (!dp.isAI) break;
        raiseFundsLikeAI(game, dp.id);
        if (dp.cash >= game.debt.amount) payDebt(game);
        else declareBankruptcy(game);
      } else if (game.phase === 'trade') {
        const t = game.trade;
        if (!t) break;
        if (!game.players[t.to].isAI) break; // a human answers in the UI
        respondTrade(game, aiRespondTrade(game));
      } else {
        break;
      }
    }
    tick();
  }

  function actingHuman(game) {
    // The human currently expected to act, or null.
    if (!game || game.winner) return null;
    if (game.phase === 'roll' || game.phase === 'buy' || game.phase === 'jail') {
      const p = currentPlayer(game);
      return !p.isAI && !p.bankrupt ? p : null;
    }
    if (game.phase === 'auction' && game.auction) {
      const bp = game.players[auctionBidder(game)];
      return !bp.isAI && !bp.bankrupt ? bp : null;
    }
    if (game.phase === 'debt' && game.debt) {
      const dp = game.players[game.debt.playerId];
      return !dp.isAI && !dp.bankrupt ? dp : null;
    }
    return null;
  }

  function humanRoll() {
    if (onlineRoom) { onlineAct({ type: 'roll' }); return; }
    const game = gameRef.current;
    if (!actingHuman(game) || game.phase !== 'roll') return;
    doRoll(game);
    tick();
    pumpAi();
  }

  function humanJail(choice) {
    if (onlineRoom) { onlineAct({ type: 'jail', choice }); return; }
    const game = gameRef.current;
    const p = actingHuman(game);
    if (!p || game.phase !== 'jail' || !p.inJail) return;
    jailChoose(game, choice);
    tick();
    if (game.phase === 'roll' || game.phase === 'jail') pumpAi();
  }

  function humanBuy(buy) {
    if (onlineRoom) { onlineAct({ type: 'buy', buy }); setSelected(null); return; }
    const game = gameRef.current;
    const p = actingHuman(game);
    if (!p || game.phase !== 'buy') return;
    decideBuy(game, buy);
    setSelected(null);
    tick();
    pumpAi();
  }

  function humanBid(amount) {
    if (onlineRoom) { onlineAct({ type: 'bid', amount }); setBidInput(''); return; }
    const game = gameRef.current;
    const p = actingHuman(game);
    if (!p || !game.auction || auctionBidder(game) !== p.id) return;
    auctionAct(game, p.id, amount);
    setBidInput('');
    tick();
    pumpAi();
  }

  function humanPassAuction() {
    if (onlineRoom) { onlineAct({ type: 'pass' }); return; }
    const game = gameRef.current;
    const p = actingHuman(game);
    if (!p || !game.auction || auctionBidder(game) !== p.id) return;
    auctionAct(game, p.id, null);
    tick();
    pumpAi();
  }

  function humanPayDebt() {
    if (onlineRoom) { onlineAct({ type: 'payDebt' }); return; }
    const game = gameRef.current;
    const p = actingHuman(game);
    if (!p || game.phase !== 'debt' || !game.debt || game.debt.playerId !== p.id) return;
    payDebt(game);
    tick();
    if (!game.winner) pumpAi();
  }

  function humanBankrupt() {
    if (onlineRoom) { onlineAct({ type: 'bankrupt' }); setSelected(null); return; }
    const game = gameRef.current;
    const p = actingHuman(game);
    if (!p || game.phase !== 'debt' || !game.debt || game.debt.playerId !== p.id) return;
    declareBankruptcy(game);
    setSelected(null);
    tick();
    if (!game.winner) autoFinish();
  }

  function humanAutoRaise() {
    if (onlineRoom) { onlineAct({ type: 'autoRaise' }); return; }
    const game = gameRef.current;
    const p = actingHuman(game);
    if (!p || game.phase !== 'debt' || !game.debt || game.debt.playerId !== p.id) return;
    raiseFundsLikeAI(game, p.id);
    tick();
  }

  function spaceAction(fn, idx) {
    if (onlineRoom) {
      const type = fn === buildHouse ? 'build'
        : fn === sellHouse ? 'sell'
        : fn === mortgage ? 'mortgage'
        : fn === unmortgage ? 'unmortgage' : null;
      if (type) onlineAct({ type, spaceIdx: idx });
      return;
    }
    const game = gameRef.current;
    if (!game) return;
    const pid = game.phase === 'debt' && game.debt ? game.debt.playerId : game.turn;
    const pl = game.players[pid];
    if (pl.isAI || pl.bankrupt) return;
    fn(game, pid, idx);
    tick();
  }

  // ---- setup screen ----
  if (!g) {
    if (onlineLobby) {
      return (
        <div className="min-h-screen bg-[#0a120c] text-[#f5f0e1] flex flex-col items-center justify-center p-6">
          <div className="text-5xl mb-2">🌐</div>
          <h1 className="text-2xl font-bold">Room</h1>
          <div className="text-5xl font-mono font-bold tracking-[0.25em] my-3 text-[#ffd23f]">{roomCode}</div>
          <p className="text-sm opacity-70 mb-5 text-center">Share this code —<br />friends enter it to join from their phones.</p>
          <div className="w-full max-w-[280px] mb-5">
            {roomPlayers.map((p) => (
              <div key={p.seat} className="flex items-center justify-between bg-[#14241a] rounded-xl px-4 py-2 mb-2">
                <span className="font-bold">{p.name}{p.seat === mySeat ? ' (you)' : ''}</span>
                <span className="text-sm">{p.seat === hostSeat ? '👑 ' : ''}{p.online ? '🟢' : '⚪'}</span>
              </div>
            ))}
            {roomPlayers.length === 0 && (
              <p className="text-sm opacity-60 text-center">Waiting for players…</p>
            )}
          </div>
          {isHost ? (
            <button
              onClick={startOnlineGame}
              disabled={roomPlayers.length < 2}
              className="bg-[#1fb25a] text-white font-bold px-10 py-3 rounded-xl text-lg disabled:opacity-40"
            >
              Start game ({roomPlayers.length}/4)
            </button>
          ) : (
            <p className="text-sm opacity-70">Waiting for the host to start…</p>
          )}
          <p className={`text-xs mt-4 ${connected ? 'text-green-400' : 'text-red-400'}`}>
            {connected ? '🟢 Connected' : '🔴 Reconnecting…'}
          </p>
          {onlineError && <p className="text-red-400 text-sm mt-2 max-w-[280px] text-center">{onlineError}</p>}
          <button onClick={leaveOnline} className="mt-6 text-sm opacity-60 underline">Leave room</button>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-[#0a120c] text-[#f5f0e1] flex flex-col items-center justify-center p-6">
        <div className="text-5xl mb-3">🎩</div>
        <h1 className="text-3xl font-bold mb-1">Monopoly</h1>
        <p className="text-sm opacity-70 mb-6 text-center">Official rules. Buy it all, build it up,<br />bankrupt everyone else.</p>

        <div className="flex gap-2 mb-5 flex-wrap justify-center">
          <button
            onClick={() => setMode('ai')}
            className={`px-5 py-2 rounded-xl font-bold border-2 ${mode === 'ai' ? 'bg-[#ffd23f] text-black border-[#ffd23f]' : 'border-[#3a5a40] text-[#f5f0e1]'}`}
          >
            🤖 Vs Computer
          </button>
          <button
            onClick={() => setMode('pvp')}
            className={`px-5 py-2 rounded-xl font-bold border-2 ${mode === 'pvp' ? 'bg-[#ffd23f] text-black border-[#ffd23f]' : 'border-[#3a5a40] text-[#f5f0e1]'}`}
          >
            👥 Pass &amp; Play
          </button>
          <button
            onClick={() => setMode('online')}
            className={`px-5 py-2 rounded-xl font-bold border-2 ${mode === 'online' ? 'bg-[#ffd23f] text-black border-[#ffd23f]' : 'border-[#3a5a40] text-[#f5f0e1]'}`}
          >
            🌐 Online
          </button>
        </div>

        {mode === 'ai' ? (
          <>
            <div className="mb-2 text-sm opacity-80">Your name</div>
            <input
              value={names[0]}
              onChange={(e) => setName(0, e.target.value)}
              placeholder="You"
              maxLength={16}
              className="bg-[#14241a] border border-[#3a5a40] rounded-xl px-4 py-2 text-center text-[#f5f0e1] mb-4 w-48"
            />
            <div className="mb-2 text-sm opacity-80">Computer opponents</div>
            <div className="flex gap-2 mb-6">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  onClick={() => setNumAI(n)}
                  className={`w-12 h-12 rounded-xl text-lg font-bold border-2 ${numAI === n ? 'bg-[#ffd23f] text-black border-[#ffd23f]' : 'border-[#3a5a40] text-[#f5f0e1]'}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </>
        ) : mode === 'pvp' ? (
          <>
            <div className="mb-2 text-sm opacity-80">Players — one phone, pass it around</div>
            <div className="flex gap-2 mb-4">
              {[2, 3, 4].map((n) => (
                <button
                  key={n}
                  onClick={() => setNumHumans(n)}
                  className={`w-12 h-12 rounded-xl text-lg font-bold border-2 ${numHumans === n ? 'bg-[#ffd23f] text-black border-[#ffd23f]' : 'border-[#3a5a40] text-[#f5f0e1]'}`}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-2 mb-6">
              {Array.from({ length: numHumans }).map((_, i) => (
                <input
                  key={i}
                  value={names[i]}
                  onChange={(e) => setName(i, e.target.value)}
                  placeholder={`Player ${i + 1}`}
                  maxLength={16}
                  className="bg-[#14241a] border border-[#3a5a40] rounded-xl px-4 py-2 text-center text-[#f5f0e1] w-48"
                />
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="mb-2 text-sm opacity-80">Your name</div>
            <input
              value={names[0]}
              onChange={(e) => setName(0, e.target.value)}
              placeholder="You"
              maxLength={16}
              className="bg-[#14241a] border border-[#3a5a40] rounded-xl px-4 py-2 text-center text-[#f5f0e1] mb-4 w-48"
            />
            <button
              onClick={createOnlineRoom}
              className="bg-[#1fb25a] text-white font-bold px-8 py-3 rounded-xl mb-4"
            >
              🌐 Create room
            </button>
            <div className="text-sm opacity-70 mb-2">— or join a friend's room —</div>
            <div className="flex gap-2 mb-4 items-center">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
                placeholder="CODE"
                maxLength={6}
                className="bg-[#14241a] border border-[#3a5a40] rounded-xl px-4 py-2 text-center text-[#f5f0e1] w-32 uppercase tracking-[0.2em] font-mono"
              />
              <button
                onClick={joinOnlineRoom}
                className="bg-[#2a4a35] text-white font-bold px-6 py-2 rounded-xl"
              >
                Join
              </button>
            </div>
            {onlineError && <p className="text-red-400 text-sm mb-4 max-w-[280px] text-center">{onlineError}</p>}
          </>
        )}

        {mode !== 'online' && (
          <button
            onClick={startGame}
            className="bg-[#1fb25a] text-white font-bold px-10 py-3 rounded-xl text-lg"
          >
            Start game
          </button>
        )}
        <p className="text-xs opacity-50 mt-6 text-center max-w-[280px]">
          You start with {fmt(START_CASH)}. Pass Go to collect {fmt(GO_SALARY)}.
          Doubles roll again — three in a row sends you to Jail.
          {mode === 'pvp' && <><br />When the banner names you, take the phone.</>}
          {mode === 'online' && <><br />Create a room and share the 6-character code — friends join from their own phones.</>}
        </p>
      </div>
    );
  }

  const lastEvents = g.log.slice(-8).reverse();
  const dice = g.lastDice;
  // Which roll the dice show: the index of the last 🎲 log line. Every roll
  // appends one, so identical back-to-back values still retrigger the morph.
  let rollLogIdx = -1;
  for (let i = g.log.length - 1; i >= 0; i--) {
    if (g.log[i].startsWith('🎲')) { rollLogIdx = i; break; }
  }
  const rollKey = dice ? `${dice[0]}${dice[1]}:${rollLogIdx}` : 'none';
  // Whose table sits below the board: you in AI mode, the acting player
  // in pass & play (the phone is passed to them), your own seat online.
  const tablePid = onlineRoom ? mySeat : soloHuman ? soloHuman.id : actorId;
  // Tap a table card to pick it up (the sheet opens, big); tap it again
  // to put it back on the table.
  const onTableCardTap = (idx) => setSelected(selected === idx ? null : idx);

  return (
    <div className="min-h-screen bg-[#0a120c] text-[#f5f0e1] flex flex-col">
      {/* standings */}
      <div className="flex gap-1 px-2 pt-2 pb-1 overflow-x-auto">
        {g.players.map((p) => (
          <div
            key={p.id}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs whitespace-nowrap border ${g.turn === p.id && !g.winner ? 'border-[#ffd23f]' : 'border-transparent'} ${p.bankrupt ? 'opacity-40 line-through' : ''}`}
            style={{ background: '#14241a' }}
          >
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: p.token }} />
            <span className="font-bold">{p.name}{soloHuman && p.id === soloHuman.id ? ' (you)' : ''}{onlineRoom && p.id === mySeat ? ' (you)' : ''}{p.isAI ? ' 🤖' : ''}</span>
            <span>{fmt(p.cash)}</span>
            {p.inJail && <span>🔒</span>}
            {p.gojf.length > 0 && <span>🃏{p.gojf.length}</span>}
            {onlineRoom && <span>{roomPlayers.find((rp) => rp.seat === p.id)?.online ? '🟢' : '⚪'}</span>}
          </div>
        ))}
      </div>
      {onlineRoom && (
        <div className="flex items-center justify-between px-3 text-[11px] opacity-70">
          <span>Room <b className="font-mono tracking-[0.2em]">{roomCode}</b></span>
          <span className={connected ? 'text-green-400' : 'text-red-400'}>{connected ? '🟢 Connected' : '🔴 Reconnecting…'}</span>
        </div>
      )}
      {onlineRoom && onlineError && (
        <div className="text-red-400 text-xs text-center px-3 py-1">{onlineError}</div>
      )}

      {/* board */}
      <div className="px-2">
        <div className="relative w-full" style={{ aspectRatio: '1 / 1' }}>
          <style>{`@keyframes monopoly-hop { 0% { transform: translateY(0) scale(1); } 35% { transform: translateY(-7px) scale(1.18); } 100% { transform: translateY(0) scale(1); } } .monopoly-hop { animation: monopoly-hop 180ms ease-out; }`}</style>
          {/* the hub video, full-bleed behind the whole grid: one hidden
              <video> painted into this canvas by the shared painter. */}
          <HubVideoCanvas className="absolute inset-0 w-full h-full" />
          <div className="absolute inset-0 grid" style={{ gridTemplateColumns: 'repeat(11, 1fr)', gridTemplateRows: 'repeat(11, 1fr)' }}>
            {BOARD.map((s, i) => (
              <SpaceCell key={i} idx={i} game={g} piecePos={piecePos} onTap={setSelected} />
            ))}
          </div>
          {/* center control panel — the hub video behind the whole board
              shows through here too (the board canvas sits behind the
              grid); the lighter tint lets it read strongest in the center,
              and still reads as a panel if the video fails. */}
          <div className="absolute flex flex-col items-center justify-center text-center p-2 overflow-hidden"
            style={{ top: '9.5%', left: '9.5%', right: '9.5%', bottom: '9.5%', background: 'rgba(207, 227, 200, 0.55)', borderRadius: 8 }}>
            <div className="relative z-10 flex flex-col items-center justify-center text-center w-full h-full overflow-y-auto">
            <CenterPanel
              g={g} cp={cp} actor={actor} actorId={actorId} myTurn={myTurn} multiHuman={multiHuman}
              dice={dice} rollKey={rollKey}
              online={onlineRoom} onlineSeat={onlineRoom ? mySeat : null} roomPlayers={roomPlayers}
              onRoll={humanRoll}
              onTrade={() => setShowTrade(true)}
              lastEvents={lastEvents}
              onPayDebt={humanPayDebt}
              onAutoRaise={humanAutoRaise}
              onBankrupt={humanBankrupt}
            />
            </div>
          </div>
        </div>
      </div>

      <PlayerTable g={g} pid={tablePid} onCardTap={onTableCardTap} selectedIdx={selected} />

      <div className="h-2" />

      {/* modals & sheets */}
      {g.phase === 'buy' && g.pendingBuy !== null && canActAs(g.turn) && (
        <BuyModal g={g} pid={g.turn} multiHuman={multiHuman} onBuy={() => humanBuy(true)} onDecline={() => humanBuy(false)} />
      )}
      {g.phase === 'auction' && g.auction && (
        <AuctionModal g={g} bidInput={bidInput} setBidInput={setBidInput} onBid={humanBid} onPass={humanPassAuction} onlineSeat={onlineRoom ? mySeat : null} />
      )}
      {g.phase === 'jail' && canActAs(g.turn) && cp.inJail && (
        <JailModal g={g} pid={g.turn} multiHuman={multiHuman} onChoice={humanJail} />
      )}
      {selected !== null && (
        <SpaceSheet g={g} idx={selected} onClose={() => setSelected(null)} onAction={spaceAction} myTurn={myTurn} actorId={actorId} />
      )}
      {showTrade && (
        <TradeModal g={g} actorId={actorId} onClose={() => setShowTrade(false)} onDone={() => { setShowTrade(false); tick(); if (!onlineRoom) pumpAi(); }} online={onlineRoom} onOnlineAct={onlineAct} />
      )}
      {onlineRoom && g.phase === 'trade' && g.trade && g.trade.to === mySeat && (
        <div className="fixed inset-0 bg-black/70 flex items-end justify-center z-50">
          <div className="bg-[#f7f2df] text-[#1a2e1f] rounded-t-2xl p-4 w-full max-w-md max-h-[85vh] overflow-y-auto">
            <h2 className="font-bold text-lg mb-1">🤝 {g.players[g.trade.from].name} offers you a trade</h2>
            <p className="text-sm opacity-70 mb-1">They give you:</p>
            <TradeSummary g={g} side={g.trade.offer} />
            <p className="text-sm opacity-70 mt-2 mb-1">They want in return:</p>
            <TradeSummary g={g} side={g.trade.request} />
            <div className="flex gap-2 mt-4">
              <button onClick={() => onlineAct({ type: 'respondTrade', accept: true })} className="flex-1 bg-[#1fb25a] text-white font-bold py-3 rounded-xl">Accept</button>
              <button onClick={() => onlineAct({ type: 'respondTrade', accept: false })} className="flex-1 bg-[#2a4a35] text-white font-bold py-3 rounded-xl">Decline</button>
            </div>
          </div>
        </div>
      )}
      {g.winner !== null && (
        <GameOverModal g={g} soloHuman={soloHuman} onRestart={onlineRoom ? leaveOnline : startGame} online={onlineRoom} onlineSeat={onlineRoom ? mySeat : null} />
      )}
    </div>
  );
}

function CenterPanel({ g, cp, actor, actorId, myTurn, multiHuman, dice, rollKey, online, onlineSeat, roomPlayers, onRoll, onTrade, lastEvents, onPayDebt, onAutoRaise, onBankrupt }) {
  const d = g.debt;
  const debtor = d && g.phase === 'debt' ? g.players[d.playerId] : null;
  const inDebt = online
    ? (!!(debtor && !debtor.bankrupt && d.playerId === onlineSeat))
    : (!!(debtor && !debtor.isAI && !debtor.bankrupt));
  const onlineDebtWaiting = online && d && g.phase === 'debt' && debtor && !inDebt && !debtor.bankrupt;
  const turnPlayerOnline = online ? (roomPlayers.find((p) => p.seat === g.turn)?.online !== false) : true;
  return (
    <>
      <div className="text-[#1a2e1f]">
        <div className="font-bold text-sm">
          {g.winner !== null ? 'Game over'
            : inDebt ? `⚠️ ${debtor.name} owes ${fmt(d.amount)}`
            : onlineDebtWaiting ? `⏳ ${debtor.name} is sorting out a debt…`
            : myTurn ? (online ? `🎲 ${actor.name} — your move!` : (multiHuman ? `📱 ${actor.name}'s turn — pass the phone` : 'Your turn'))
            : online ? `⏳ Waiting for ${cp.name}…${turnPlayerOnline ? '' : ' (away)'}`
            : `${cp.name}'s turn`}
        </div>
        <div className="my-1 h-12 flex items-center justify-center gap-2">
          {dice ? (
            <>
              <NanoDie value={dice[0]} rollKey={rollKey} size={44} />
              <NanoDie value={dice[1]} rollKey={rollKey} size={44} />
            </>
          ) : (
            <span className="opacity-30 text-2xl">🎲🎲</span>
          )}
        </div>
      </div>

      {inDebt ? (
        <div className="w-full bg-[#7a1f1f] text-white rounded-lg p-2 text-xs">
          <div className="opacity-80 mb-2">{d.reason} → {d.creditor === 'bank' ? 'the bank' : g.players[d.creditor].name}. {debtor.name} has {fmt(debtor.cash)}.</div>
          <div className="text-[11px] opacity-80 mb-2">Tap {debtor.name}&rsquo;s properties on the board to mortgage or sell houses, then pay.</div>
          <div className="flex gap-1 justify-center flex-wrap">
            <button onClick={onAutoRaise} className="bg-[#3a5a40] px-2 py-1 rounded font-bold">Raise funds for me</button>
            <button onClick={onPayDebt} className="bg-[#1fb25a] px-2 py-1 rounded font-bold">Pay {fmt(d.amount)}</button>
            <button onClick={onBankrupt} className="bg-black px-2 py-1 rounded font-bold">Go bankrupt</button>
          </div>
        </div>
      ) : (
        <>
          {myTurn && g.phase === 'roll' && (
            <button onClick={onRoll} className="bg-[#1fb25a] text-white font-bold px-8 py-2 rounded-xl text-base mb-1">
              🎲 Roll
            </button>
          )}
          {myTurn && (g.phase === 'roll' || g.phase === 'debt') && (
            <button onClick={onTrade} className="bg-[#2a4a35] text-white text-xs px-3 py-1 rounded-lg mb-1">
              🤝 Trade
            </button>
          )}
          {!myTurn && !inDebt && !onlineDebtWaiting && g.winner === null && (
            <div className="text-xs text-[#1a2e1f] opacity-70 mb-1">
              {g.phase === 'auction' ? 'Auction running…'
                : g.phase === 'trade' ? 'Trade on the table…'
                : online ? `Waiting for ${cp.name}…`
                : `${cp.name} is thinking…`}
            </div>
          )}
        </>
      )}

      <div className="w-full mt-1 overflow-y-auto text-left" style={{ maxHeight: 110 }}>
        {lastEvents.map((e, i) => (
          <div key={i} className="text-[10px] text-[#1a2e1f] leading-tight opacity-80">{e}</div>
        ))}
      </div>
    </>
  );
}

function BuyModal({ g, pid, multiHuman, onBuy, onDecline }) {
  const s = BOARD[g.pendingBuy];
  const p = g.players[pid];
  const cash = p.cash;
  return (
    <div className="fixed inset-0 bg-black/70 flex items-end justify-center z-50">
      <div className="bg-[#f7f2df] text-[#1a2e1f] rounded-t-2xl p-4 w-full max-w-md">
        <div className="h-2 rounded mb-2" style={{ background: s.color || '#999' }} />
        <h2 className="font-bold text-lg">{multiHuman ? `${p.name}: ` : ''}{s.name}</h2>
        <p className="text-sm mb-1">Price: <b>{fmt(s.price)}</b> · {multiHuman ? `${p.name} has` : 'You have'} {fmt(cash)}</p>
        {s.rents && <p className="text-xs opacity-70 mb-3">Rent: {fmt(s.rents[0])} (double with full set) · Houses: {s.rents.slice(1, 5).map(fmt).join(' / ')} · Hotel: {fmt(s.rents[5])}</p>}
        {s.type === 'railroad' && <p className="text-xs opacity-70 mb-3">Rent: $25 / $50 / $100 / $200 with 1–4 railroads.</p>}
        {s.type === 'utility' && <p className="text-xs opacity-70 mb-3">Rent: 4× dice roll (one) or 10× (both).</p>}
        <div className="flex gap-2">
          <button
            onClick={onBuy}
            disabled={cash < s.price}
            className="flex-1 bg-[#1fb25a] text-white font-bold py-3 rounded-xl disabled:opacity-40"
          >
            Buy {fmt(s.price)}
          </button>
          <button onClick={onDecline} className="flex-1 bg-[#2a4a35] text-white font-bold py-3 rounded-xl">
            Auction
          </button>
        </div>
        <p className="text-[11px] opacity-60 mt-2 text-center">Declining sends it to auction — anyone can bid, starting at $1.</p>
      </div>
    </div>
  );
}

function AuctionModal({ g, bidInput, setBidInput, onBid, onPass, onlineSeat }) {
  const a = g.auction;
  const s = BOARD[a.spaceIdx];
  const bidder = a.order[a.idx];
  const bp = g.players[bidder];
  const isHuman = onlineSeat !== null && onlineSeat !== undefined
    ? (bidder === onlineSeat && !bp.bankrupt)
    : (!bp.isAI && !bp.bankrupt);
  const minBid = a.highBid + 1;
  return (
    <div className="fixed inset-0 bg-black/70 flex items-end justify-center z-50">
      <div className="bg-[#f7f2df] text-[#1a2e1f] rounded-t-2xl p-4 w-full max-w-md">
        <h2 className="font-bold text-lg">🔨 Auction: {s.name}</h2>
        <p className="text-sm mb-1">Worth {fmt(s.price)}</p>
        <p className="text-sm mb-3">
          {a.highBidder === null ? 'No bids yet.' : <>High bid: <b>{fmt(a.highBid)}</b> by {g.players[a.highBidder].name}</>}
        </p>
        {isHuman ? (
          <>
            <div className="text-sm mb-1">📱 {bp.name}&rsquo;s bid (min {fmt(minBid)}, {fmt(bp.cash)} available):</div>
            <div className="flex gap-2 mb-2">
              <input
                type="number"
                value={bidInput}
                onChange={(e) => setBidInput(e.target.value)}
                placeholder={String(minBid)}
                className="flex-1 border border-[#2a4a35] rounded-xl px-3 py-2 text-black"
                min={minBid}
              />
              <button
                onClick={() => onBid(Math.max(minBid, parseInt(bidInput || '0', 10)))}
                className="bg-[#1fb25a] text-white font-bold px-6 rounded-xl"
              >
                Bid
              </button>
            </div>
            <button onClick={onPass} className="w-full bg-[#2a4a35] text-white font-bold py-2 rounded-xl">Pass</button>
          </>
        ) : (
          <p className="text-sm opacity-70">Waiting for {bp.name}…</p>
        )}
      </div>
    </div>
  );
}

function JailModal({ g, pid, multiHuman, onChoice }) {
  const p = g.players[pid];
  return (
    <div className="fixed inset-0 bg-black/70 flex items-end justify-center z-50">
      <div className="bg-[#f7f2df] text-[#1a2e1f] rounded-t-2xl p-4 w-full max-w-md">
        <h2 className="font-bold text-lg mb-1">{multiHuman ? `🔒 ${p.name} is in Jail` : `🔒 You're in Jail`}</h2>
        <p className="text-sm opacity-70 mb-3">{multiHuman ? 'Rent can still be collected. Three ways out:' : "You can still collect rent. Three ways out:"}</p>
        <div className="flex flex-col gap-2">
          <button
            onClick={() => onChoice('pay')}
            disabled={p.cash < JAIL_FINE}
            className="bg-[#1fb25a] text-white font-bold py-3 rounded-xl disabled:opacity-40"
          >
            Pay {fmt(JAIL_FINE)} and roll
          </button>
          <button
            onClick={() => onChoice('card')}
            disabled={p.gojf.length === 0}
            className="bg-[#d93a96] text-white font-bold py-3 rounded-xl disabled:opacity-40"
          >
            Use Get Out of Jail Free ({p.gojf.length})
          </button>
          <button onClick={() => onChoice('roll')} className="bg-[#2a4a35] text-white font-bold py-3 rounded-xl">
            Roll for doubles (try {p.jailTurns + 1} of 3)
          </button>
        </div>
      </div>
    </div>
  );
}

// The player's table — the space below the board. Owned cards, the
// houses/hotels pile on the upper left, mortgaged properties, and any
// Get Out of Jail Free cards. Tapping a card picks it up (the sheet opens
// with the tile big); tapping it again puts it back.
function PlayerTable({ g, pid, onCardTap, selectedIdx }) {
  const p = g.players[pid];
  if (!p) return null;
  const cards = tableCards(g, pid);
  const pile = availableBuildings(g);
  const total = cards.owned.length + cards.mortgaged.length;
  return (
    <div className="px-2 mt-2">
      <div className="relative rounded-xl border border-[#2a4a35] bg-[#14241a] p-3 overflow-hidden">
        {/* the table's own video: a silver/black/red storm. One <video>,
            muted + loop + playsInline. The bleed strip at the top paints
            the hub video and fades down into the storm, so the two videos
            meet in a gradient, not a hard cut. A dark scrim keeps the
            table text readable over the storm. */}
        <video className="absolute inset-0 w-full h-full object-cover" src="/videos/monopoly/table-storm.mp4" autoPlay muted loop playsInline preload="auto" aria-hidden="true" data-storm-video />
        <div className="absolute top-0 left-0 right-0 h-[52px] pointer-events-none" style={{ WebkitMaskImage: 'linear-gradient(to bottom, black 0%, transparent 100%)', maskImage: 'linear-gradient(to bottom, black 0%, transparent 100%)' }} aria-hidden="true">
          <HubVideoCanvas className="w-full h-full" />
        </div>
        <div className="absolute inset-0" style={{ background: 'rgba(10, 18, 12, 0.45)' }} aria-hidden="true" />
        <div className="relative z-10">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-bold text-sm">{p.name}&rsquo;s table</h2>
          <span className="text-xs opacity-70">{fmt(p.cash)} · worth {fmt(netWorth(g, pid))}</span>
        </div>
        <div className="flex gap-2 mb-2 flex-wrap">
          <div className="rounded-lg bg-[#0a120c] px-2 py-1 text-xs leading-tight">
            <div className="font-bold flex items-center gap-1"><HouseIcon size={13} /> Houses in the bank: {pile.houses}</div>
            <div className="flex flex-wrap gap-[1px] mt-[2px] max-w-[220px]">
              {Array.from({ length: pile.houses }).map((_, i) => (
                <HouseIcon key={i} size={9} />
              ))}
            </div>
            <div className="opacity-70 flex items-center gap-1 mt-1"><HotelIcon size={13} /> Hotels in the bank: {pile.hotels}</div>
            <div className="flex flex-wrap gap-[1px] mt-[2px] max-w-[220px]">
              {Array.from({ length: pile.hotels }).map((_, i) => (
                <HotelIcon key={i} size={9} />
              ))}
            </div>
          </div>
          {p.gojf.length > 0 && (
            <div className="rounded-lg bg-[#0a120c] px-2 py-1 text-xs leading-tight">
              <div className="font-bold">🃏 Get Out of Jail Free ×{p.gojf.length}</div>
            </div>
          )}
        </div>
        {total === 0 ? (
          <p className="text-xs opacity-60">No properties yet — buy one and its card lands here.</p>
        ) : (
          <>
            <div className="grid grid-cols-4 gap-1.5">
              {cards.owned.map((idx) => (
                <TableCard key={idx} g={g} idx={idx} picked={selectedIdx === idx} onTap={() => onCardTap(idx)} />
              ))}
            </div>
            {cards.mortgaged.length > 0 && (
              <>
                <div className="text-[11px] opacity-60 mt-2 mb-1">Mortgaged</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {cards.mortgaged.map((idx) => (
                    <TableCard key={idx} g={g} idx={idx} mort picked={selectedIdx === idx} onTap={() => onCardTap(idx)} />
                  ))}
                </div>
              </>
            )}
          </>
        )}
        <p className="text-[11px] opacity-50 mt-2">Tap a card to pick it up — tap again to put it back.</p>
        </div>
      </div>
    </div>
  );
}

function TableCard({ g, idx, mort, picked, onTap }) {
  const s = BOARD[idx];
  const lvl = houseLevel(g, idx);
  return (
    <button
      onClick={onTap}
      className={`relative rounded-lg overflow-hidden border-2 text-left text-[#1a2e1f] ${picked ? 'border-[#ffd23f] ring-2 ring-[#ffd23f]' : 'border-[#2a4a35]'} ${mort ? 'opacity-60' : ''}`}
      title={s.name}
    >
      {/* hub video behind the card, painted by the shared painter */}
      <HubVideoCanvas className="absolute inset-0 w-full h-full" />
      <div className="absolute inset-0" style={{ background: 'rgba(247, 242, 223, 0.82)' }} aria-hidden="true" />
      <div className="relative z-10">
      <div className="h-[6px] w-full" style={{ background: s.color || '#999' }} />
      <div className="flex flex-col items-center px-[2px] py-1">
        <TileGraphic s={s} size={20} />
        <div className="text-[9px] font-bold leading-tight text-center mt-[2px]">{s.short || s.name}</div>
        <div className="text-[8px] opacity-70 flex items-center justify-center gap-[2px]">{mort ? '🔒 mortgaged' : lvl === 5 ? (<><HotelIcon size={10} /> Hotel</>) : lvl > 0 ? (<><HouseIcon size={10} /> ×{lvl}</>) : fmt(s.price)}</div>
      </div>
      </div>
    </button>
  );
}

function SpaceSheet({ g, idx, onClose, onAction, myTurn, actorId }) {
  const s = BOARD[idx];
  const owner = ownerOf(g, idx);
  const lvl = houseLevel(g, idx);
  const mort = isMortgaged(g, idx);
  const mine = owner === actorId;
  const inDebt = g.phase === 'debt' && g.debt && g.debt.playerId === actorId;
  const canManage = myTurn && mine && (g.phase === 'roll' || inDebt);
  const buildCheck = mine ? canBuild(g, actorId, idx) : null;
  const sellCheck = mine ? canSell(g, actorId, idx) : null;
  const mortCheck = mine ? canMortgage(g, actorId, idx) : null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-end justify-center z-50" onClick={onClose}>
      <div className="bg-[#f7f2df] text-[#1a2e1f] rounded-t-2xl p-4 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        {/* the tapped tile, made big — hub video behind it, same one load */}
        <div className="relative rounded-xl overflow-hidden border-2 mb-2" style={{ borderColor: s.color || '#999' }}>
          <HubVideoCanvas className="absolute inset-0 w-full h-full" />
          <div className="absolute inset-0" style={{ background: 'rgba(255, 253, 245, 0.80)' }} aria-hidden="true" />
          <div className="relative z-10">
          <div className="h-3 w-full" style={{ background: s.color || '#999' }} />
          <div className="flex flex-col items-center py-3 px-2">
            <TileGraphic s={s} size={72} />
            <div className="font-bold text-base mt-1 text-center leading-tight">{s.name}</div>
            {s.price !== undefined && <div className="text-sm opacity-70">Price {fmt(s.price)}</div>}
          </div>
          </div>
        </div>
        {owner !== null && owner !== undefined && (
          <p className="text-sm mb-1">Owned by <b style={{ color: g.players[owner].token === '#ffd23f' ? '#a07d00' : g.players[owner].token }}>{g.players[owner].name}</b>{g.players[owner].isAI ? ' 🤖' : ''}{mort ? ' (mortgaged 🔒)' : ''}</p>
        )}
        {owner === null && s.price !== undefined && <p className="text-sm mb-1">Unowned · Price {fmt(s.price)}</p>}
        {s.type === 'tax' && <p className="text-sm mb-1">Pay {fmt(s.amount)} when you land here.</p>}
        {(s.type === 'go' || s.type === 'parking') && <p className="text-sm mb-1">{s.type === 'go' ? 'Collect $200 every time you pass.' : 'Nothing happens here. Take a breath.'}</p>}
        {s.type === 'jail' && <p className="text-sm mb-1">Just visiting… unless the dice say otherwise.</p>}
        {s.type === 'gotojail' && <p className="text-sm mb-1">Land here and it's straight to Jail. Do not pass Go.</p>}
        {(s.type === 'chance' || s.type === 'chest') && <p className="text-sm mb-1">Draw a card. Could be great. Could be Jail.</p>}

        {s.rents && (
          <div className="text-xs mt-2 mb-1 grid grid-cols-2 gap-x-4">
            <span>Rent: <b>{fmt(s.rents[0])}</b>{owner !== null && lvl === 0 && ownsGroup(g, owner, s.group) ? ' ×2 (full set)' : ''}</span>
            <span>Mortgage: {fmt(Math.floor(s.price / 2))}</span>
            <span>1 house: {fmt(s.rents[1])}</span>
            <span>2 houses: {fmt(s.rents[2])}</span>
            <span>3 houses: {fmt(s.rents[3])}</span>
            <span>4 houses: {fmt(s.rents[4])}</span>
            <span>Hotel: {fmt(s.rents[5])}</span>
            <span>House cost: {fmt(s.houseCost)}</span>
          </div>
        )}
        {s.type === 'railroad' && <p className="text-xs mt-2">Rent with 1/2/3/4 railroads: $25 / $50 / $100 / $200. Mortgage {fmt(100)}.</p>}
        {s.type === 'utility' && <p className="text-xs mt-2">Rent: 4× your dice roll (one utility) or 10× (both). Mortgage {fmt(75)}.</p>}
        {lvl > 0 && <p className="text-xs mt-1 flex items-center gap-1">{lvl === 5 ? (<><HotelIcon size={14} /> Hotel here</>) : (<><BuildingIcons level={lvl} size={13} /> {lvl} house(s) here</>)}</p>}

        {canManage && (
          <div className="flex flex-col gap-2 mt-3">
            {!inDebt && buildCheck && (
              <button
                onClick={() => onAction(buildHouse, idx)}
                disabled={!buildCheck.ok}
                title={buildCheck.ok ? '' : buildCheck.why}
                className="bg-[#1fb25a] text-white font-bold py-2 rounded-xl disabled:opacity-40 text-sm"
              >
                {lvl === 4 ? `Build hotel (${fmt(s.houseCost)})` : `Build house (${fmt(s.houseCost)})`}
                {!buildCheck.ok && <span className="block text-[11px] font-normal opacity-80">{buildCheck.why}</span>}
              </button>
            )}
            {sellCheck && sellCheck.ok && (
              <button onClick={() => onAction(sellHouse, idx)} className="bg-[#8a6d1c] text-white font-bold py-2 rounded-xl text-sm">
                Sell {lvl === 5 ? 'hotel' : 'house'} (+{fmt(Math.floor(s.houseCost / 2))})
              </button>
            )}
            {mort && (
              <button onClick={() => onAction(unmortgage, idx)} className="bg-[#2a4a35] text-white font-bold py-2 rounded-xl text-sm">
                Unmortgage ({fmt(unmortgageCost(idx))})
              </button>
            )}
            {!mort && mortCheck && mortCheck.ok && (
              <button onClick={() => onAction(mortgage, idx)} className="bg-[#6b4a1c] text-white font-bold py-2 rounded-xl text-sm">
                Mortgage (+{fmt(mortgageValue(idx))})
              </button>
            )}
            {!mort && mortCheck && !mortCheck.ok && lvl === 0 && (
              <p className="text-[11px] opacity-60 text-center">{mortCheck.why}</p>
            )}
          </div>
        )}
        <button onClick={onClose} className="w-full mt-3 text-sm opacity-60">Close</button>
      </div>
    </div>
  );
}

function TradeSummary({ g, side }) {
  return (
    <div className="bg-white/60 rounded-lg p-2 text-sm">
      {side.properties.map((i) => (
        <div key={i} className="flex items-center gap-1 text-xs py-[1px]">
          <span className="w-2 h-2 rounded-sm inline-block" style={{ background: BOARD[i].color || '#999' }} />
          <span>{BOARD[i].short || BOARD[i].name}{isMortgaged(g, i) ? ' 🔒' : ''}</span>
        </div>
      ))}
      {side.cash > 0 && <div className="text-xs">{fmt(side.cash)} cash</div>}
      {side.gojf > 0 && <div className="text-xs">🃏 Get Out of Jail Free ×{side.gojf}</div>}
      {side.properties.length === 0 && side.cash === 0 && side.gojf === 0 && (
        <div className="text-xs opacity-60">nothing</div>
      )}
    </div>
  );
}

function TradeModal({ g, actorId, onClose, onDone, online, onOnlineAct }) {
  const me = g.players[actorId];
  const partners = g.players.filter((p) => p.id !== actorId && !p.bankrupt);
  const [to, setTo] = useState(partners[0] ? partners[0].id : null);
  const [offerCash, setOfferCash] = useState('');
  const [offerProps, setOfferProps] = useState([]);
  const [offerGojf, setOfferGojf] = useState(0);
  const [reqCash, setReqCash] = useState('');
  const [reqProps, setReqProps] = useState([]);
  const [reqGojf, setReqGojf] = useState(0);
  const [result, setResult] = useState(null);
  const [awaiting, setAwaiting] = useState(false); // human partner is deciding

  // Never leave a proposed trade hanging with no way to answer it.
  // (Online: the proposer closing their screen must NOT decline — the
  // responder answers on their own phone.)
  const safeClose = () => {
    if (!online && g.trade && g.phase === 'trade') respondTrade(g, false);
    onClose();
  };

  if (to === null) {
    return (
      <div className="fixed inset-0 bg-black/70 flex items-end justify-center z-50">
        <div className="bg-[#f7f2df] text-[#1a2e1f] rounded-t-2xl p-4 w-full max-w-md">
          <p>No one left to trade with.</p>
          <button onClick={safeClose} className="mt-2 bg-[#2a4a35] text-white px-4 py-2 rounded-xl">Close</button>
        </div>
      </div>
    );
  }
  const them = g.players[to];
  const myProps = playerProperties(g, actorId);
  const theirProps = playerProperties(g, to);

  const toggle = (list, setList, idx) => {
    setList(list.includes(idx) ? list.filter((i) => i !== idx) : [...list, idx]);
  };

  const propose = () => {
    const offer = { cash: Math.max(0, parseInt(offerCash || '0', 10)), properties: offerProps, gojf: offerGojf };
    const request = { cash: Math.max(0, parseInt(reqCash || '0', 10)), properties: reqProps, gojf: reqGojf };
    const v = validateTrade(g, actorId, to, offer, request);
    if (!v.ok) { setResult('⚠️ ' + v.why); return; }
    if (online) {
      // Server-side trade: the responder answers on their own phone.
      // The waiting screen below is driven by g.trade, so it clears itself.
      onOnlineAct({ type: 'proposeTrade', to, offer, request });
      return;
    }
    proposeTrade(g, actorId, to, offer, request);
    if (them.isAI) {
      const accepted = aiRespondTrade(g);
      respondTrade(g, accepted);
      setResult(accepted ? `✅ ${them.name} accepted your trade!` : `❌ ${them.name} turned it down.`);
      setTimeout(onDone, 1200);
    } else {
      setAwaiting(true); // the other human answers on the next screen
    }
  };

  const answerTrade = (accept) => {
    respondTrade(g, accept);
    setAwaiting(false);
    setResult(accept ? `✅ ${them.name} accepted the trade!` : `❌ ${them.name} turned it down.`);
    setTimeout(onDone, 1200);
  };

  // Online: my proposal is on the table — the responder answers on their phone.
  // This screen is driven by g.trade, so it appears and clears itself.
  if (online && g.trade && g.trade.from === actorId) {
    const t = g.trade;
    const them = g.players[t.to];
    return (
      <div className="fixed inset-0 bg-black/70 flex items-end justify-center z-50">
        <div className="bg-[#f7f2df] text-[#1a2e1f] rounded-t-2xl p-4 w-full max-w-md max-h-[85vh] overflow-y-auto">
          <h2 className="font-bold text-lg mb-1">⏳ Waiting for {them.name}…</h2>
          <p className="text-sm opacity-70 mb-1">They'll see your offer on their phone.</p>
          <p className="text-sm opacity-70 mb-1">You offered:</p>
          <TradeSummary g={g} side={t.offer} />
          <p className="text-sm opacity-70 mt-2 mb-1">You asked for:</p>
          <TradeSummary g={g} side={t.request} />
          <button onClick={onClose} className="w-full mt-4 bg-[#2a4a35] text-white font-bold py-2 rounded-xl">Close</button>
        </div>
      </div>
    );
  }

  // Human-to-human: the receiving player confirms on this screen.
  if (awaiting && g.trade) {
    const t = g.trade;
    return (
      <div className="fixed inset-0 bg-black/70 flex items-end justify-center z-50">
        <div className="bg-[#f7f2df] text-[#1a2e1f] rounded-t-2xl p-4 w-full max-w-md max-h-[85vh] overflow-y-auto">
          <h2 className="font-bold text-lg mb-1">📱 Pass the phone to {them.name}</h2>
          <p className="text-sm opacity-70 mb-1">{me.name} offers you:</p>
          <TradeSummary g={g} side={t.offer} />
          <p className="text-sm opacity-70 mt-2 mb-1">In return, {me.name} wants:</p>
          <TradeSummary g={g} side={t.request} />
          <div className="flex gap-2 mt-4">
            <button onClick={() => answerTrade(true)} className="flex-1 bg-[#1fb25a] text-white font-bold py-3 rounded-xl">Accept</button>
            <button onClick={() => answerTrade(false)} className="flex-1 bg-[#2a4a35] text-white font-bold py-3 rounded-xl">Decline</button>
          </div>
        </div>
      </div>
    );
  }

  const propRow = (idx, list, setList) => (
    <label key={idx} className="flex items-center gap-1 text-xs py-[2px]">
      <input type="checkbox" checked={list.includes(idx)} onChange={() => toggle(list, setList, idx)} disabled={houseLevel(g, idx) > 0} />
      <span className="w-2 h-2 rounded-sm inline-block" style={{ background: BOARD[idx].color || '#999' }} />
      <span className={houseLevel(g, idx) > 0 ? 'opacity-40' : ''}>{BOARD[idx].short || BOARD[idx].name}{isMortgaged(g, idx) ? ' 🔒' : ''}{houseLevel(g, idx) > 0 ? ' (has buildings)' : ''}</span>
    </label>
  );

  return (
    <div className="fixed inset-0 bg-black/70 flex items-end justify-center z-50">
      <div className="bg-[#f7f2df] text-[#1a2e1f] rounded-t-2xl p-4 w-full max-w-md max-h-[85vh] overflow-y-auto">
        <h2 className="font-bold text-lg mb-2">🤝 Trade — {me.name}</h2>
        <div className="flex gap-2 mb-3">
          {partners.map((p) => (
            <button key={p.id} onClick={() => { setTo(p.id); setResult(null); }}
              className={`px-3 py-1 rounded-lg text-sm font-bold ${to === p.id ? 'bg-[#ffd23f] text-black' : 'bg-[#2a4a35] text-white'}`}>
              {p.name}{p.isAI ? ' 🤖' : ''}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="font-bold text-sm mb-1">You give</div>
            <div className="max-h-32 overflow-y-auto mb-1">{myProps.map((i) => propRow(i, offerProps, setOfferProps))}</div>
            <input type="number" value={offerCash} onChange={(e) => setOfferCash(e.target.value)} placeholder="$ cash"
              className="w-full border rounded-lg px-2 py-1 text-sm text-black mb-1" />
            {me.gojf.length > 0 && (
              <label className="text-xs flex items-center gap-1">
                <input type="checkbox" checked={offerGojf > 0} onChange={() => setOfferGojf(offerGojf > 0 ? 0 : 1)} />
                🃏 Get Out of Jail Free
              </label>
            )}
          </div>
          <div>
            <div className="font-bold text-sm mb-1">You get</div>
            <div className="max-h-32 overflow-y-auto mb-1">{theirProps.map((i) => propRow(i, reqProps, setReqProps))}</div>
            <input type="number" value={reqCash} onChange={(e) => setReqCash(e.target.value)} placeholder="$ cash"
              className="w-full border rounded-lg px-2 py-1 text-sm text-black mb-1" />
            {them.gojf.length > 0 && (
              <label className="text-xs flex items-center gap-1">
                <input type="checkbox" checked={reqGojf > 0} onChange={() => setReqGojf(reqGojf > 0 ? 0 : 1)} />
                🃏 Get Out of Jail Free
              </label>
            )}
          </div>
        </div>
        {result && <p className="text-sm mt-2">{result}</p>}
        <div className="flex gap-2 mt-3">
          <button onClick={propose} className="flex-1 bg-[#1fb25a] text-white font-bold py-2 rounded-xl">Propose trade</button>
          <button onClick={safeClose} className="bg-[#2a4a35] text-white px-4 rounded-xl">Close</button>
        </div>
        <p className="text-[11px] opacity-60 mt-2">Properties with buildings can't be traded — sell the houses first.</p>
      </div>
    </div>
  );
}

function GameOverModal({ g, soloHuman, onRestart, online, onlineSeat }) {
  const winner = g.players[g.winner];
  const humanWon = online ? g.winner === onlineSeat : (soloHuman && g.winner === soloHuman.id);
  const standings = g.players
    .map((p) => ({ p, worth: p.bankrupt ? 0 : netWorth(g, p.id) }))
    .sort((a, b) => b.worth - a.worth);
  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-[#f7f2df] text-[#1a2e1f] rounded-2xl p-5 w-full max-w-md text-center">
        <div className="text-5xl mb-2">{humanWon ? '🏆' : winner.isAI ? '🤖' : '🎉'}</div>
        <h2 className="font-bold text-2xl mb-1">{humanWon ? 'You win!' : `${winner.name} wins!`}</h2>
        <p className="text-sm opacity-70 mb-4">
          {humanWon ? 'Every rival bankrupt. The board is yours.'
            : soloHuman ? (soloHuman.bankrupt ? 'You went bankrupt. Better luck next time.' : `${winner.name} takes the board.`)
            : `${winner.name} is the last player standing!`}
        </p>
        <div className="text-left text-sm mb-4">
          {standings.map(({ p, worth }, i) => (
            <div key={p.id} className="flex justify-between py-1 border-b border-[#d8d0b8]">
              <span>{i + 1}. {p.name}{soloHuman && p.id === soloHuman.id ? ' (you)' : ''}{online && p.id === onlineSeat ? ' (you)' : ''}{p.isAI ? ' 🤖' : ''} {p.bankrupt ? '💸' : ''}</span>
              <span className="font-bold">{p.bankrupt ? 'bankrupt' : fmt(worth)}</span>
            </div>
          ))}
        </div>
        <button onClick={onRestart} className="bg-[#1fb25a] text-white font-bold px-10 py-3 rounded-xl">
          {online ? 'Back to menu' : 'Play again'}
        </button>
      </div>
    </div>
  );
}
