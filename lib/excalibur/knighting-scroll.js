// lib/excalibur/knighting-scroll.js — THE KNIGHTING SCROLL
// (Merlin, Dec 21 2026): "The script for Camelot when users get
// knights... can we put it on a graphic?"
//
// One original graphic, two homes: the great scroll banner behind
// the Round Table in-world (scene.js paints it onto a canvas
// texture) and the backpack keepsake (the SVG twin at
// KNIGHTING_SCROLL_ART, granted with Excalibur and healed once
// into existing knights' packs). The words are Camelot's own
// ceremony script — Arthur's line and the title Merlin ruled —
// with the stage beats the ceremony actually plays. No Disney
// assets, dialogue, or music: original parchment, original seal.
//
// Pure and node-safe: the painter takes a 2d ctx handed in, so
// tests can record every line it draws.

export const KNIGHTING_SCROLL_ID = 'camelot-knighting-scroll';
export const KNIGHTING_SCROLL_NAME = 'Knighting Scroll of Camelot';
export const KNIGHTING_SCROLL_ART = '/textures/excalibur/knighting-scroll.svg';

/** The ceremony script, exactly as the graphic carries it. */
export const KNIGHTING_SCRIPT = Object.freeze([
  'THE KNIGHTING OF CAMELOT',
  'Click the hilt. Walk to the stone and take it in hand.',
  'Pull — and the worthy pull is known by its ease.',
  'Walk to the Round Table. Kneel before King Arthur.',
  'The blade taps the left shoulder, the right, the head.',
  '“You drew the sword.',
  'Defender of Camelot and all its subsidiaries —',
  'the realm is yours to guard.”',
  'RISE, DEFENDER OF CAMELOT',
]);

export const KNIGHTING_SCRIPT_TEXT = KNIGHTING_SCRIPT.join(' ');

/** The backpack keepsake entry input (collectible, qty 1 by the
 *  grant-once law in core.js — never a stack). */
export function knightingScrollItemInput() {
  return {
    id: KNIGHTING_SCROLL_ID,
    kind: 'collectible',
    name: KNIGHTING_SCROLL_NAME,
    qty: 1,
    meta: {
      keepsake: true,
      rarity: 'legendary',
      title: 'Defender of Camelot and all its subsidiaries',
      art: KNIGHTING_SCROLL_ART,
      script: [...KNIGHTING_SCRIPT],
      source: 'camelot-knighting',
      blurb: 'The knighting script of Camelot, sealed by King Arthur.',
    },
  };
}

function diamond(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/**
 * Paint the scroll graphic. The border motif is mirrored on
 * every edge (each diamond is drawn at its mirror twins across
 * both axes), so the wrap reads seamless whichever edge meets
 * its neighbour; the words sit centre, large and plain.
 */
export function paintKnightingScroll(ctx, w, h) {
  const u = w / 1536; // design units: 1536x864
  const px = (n) => n * u;

  // Parchment.
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#f3e2b8');
  g.addColorStop(0.5, '#e8cf9a');
  g.addColorStop(1, '#d9b978');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Aged blotches, mirrored so the edges agree.
  ctx.fillStyle = 'rgba(146,104,44,0.14)';
  for (const [bx, by, br] of [[0.16, 0.22, 0.11], [0.38, 0.82, 0.09], [0.08, 0.64, 0.07]]) {
    for (const mx of [bx, 1 - bx]) {
      for (const my of [by, 1 - by]) {
        ctx.beginPath();
        ctx.arc(w * mx, h * my, w * br, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Double rule border.
  ctx.strokeStyle = '#7a1f1f';
  ctx.lineWidth = px(10);
  ctx.strokeRect(px(34), px(34), w - px(68), h - px(68));
  ctx.strokeStyle = '#a8842a';
  ctx.lineWidth = px(4);
  ctx.strokeRect(px(58), px(58), w - px(116), h - px(116));

  // Mirrored diamond motif along all four edges.
  const step = px(96);
  for (let x = px(96); x <= w - px(96) + 1; x += step) {
    diamond(ctx, x, px(46), px(13), '#7a1f1f');
    diamond(ctx, x, h - px(46), px(13), '#7a1f1f');
    diamond(ctx, w - x, px(46), px(7), '#c9a227');
    diamond(ctx, w - x, h - px(46), px(7), '#c9a227');
  }
  for (let y = px(96); y <= h - px(96) + 1; y += step) {
    diamond(ctx, px(46), y, px(13), '#7a1f1f');
    diamond(ctx, w - px(46), y, px(13), '#7a1f1f');
    diamond(ctx, px(46), h - y, px(7), '#c9a227');
    diamond(ctx, w - px(46), h - y, px(7), '#c9a227');
  }
  for (const [cx, cy] of [[46, 46], [w / u - 46, 46], [46, h / u - 46], [w / u - 46, h / u - 46]]) {
    diamond(ctx, px(cx), px(cy), px(24), '#c9a227');
    diamond(ctx, px(cx), px(cy), px(12), '#7a1f1f');
  }

  // The sword emblem, original and simple: blade, guard, grip,
  // ruby pommel, light rays behind.
  const cx = w / 2;
  ctx.strokeStyle = 'rgba(201,162,39,0.55)';
  ctx.lineWidth = px(5);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * px(58), px(150) + Math.sin(a) * px(58));
    ctx.lineTo(cx + Math.cos(a) * px(82), px(150) + Math.sin(a) * px(82));
    ctx.stroke();
  }
  ctx.fillStyle = '#dfe9f2';
  ctx.beginPath();
  ctx.moveTo(cx, px(84));
  ctx.lineTo(cx + px(11), px(150));
  ctx.lineTo(cx - px(11), px(150));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(cx - px(46), px(150), px(92), px(13));
  ctx.fillStyle = '#2a1a12';
  ctx.fillRect(cx - px(8), px(163), px(16), px(42));
  ctx.beginPath();
  ctx.arc(cx, px(218), px(13), 0, Math.PI * 2);
  ctx.fillStyle = '#7a1f1f';
  ctx.fill();

  // The script. Serif display, dark ink on parchment, centred.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const ink = '#2e1c0d';
  const lines = [
    { text: KNIGHTING_SCRIPT[0], y: 292, size: 64, weight: 800, colour: '#5c1414', spacing: 6 },
    { text: KNIGHTING_SCRIPT[1], y: 372, size: 40, weight: 600, colour: ink },
    { text: KNIGHTING_SCRIPT[2], y: 428, size: 40, weight: 600, colour: ink },
    { text: KNIGHTING_SCRIPT[3], y: 484, size: 40, weight: 600, colour: ink },
    { text: KNIGHTING_SCRIPT[4], y: 540, size: 40, weight: 600, colour: ink },
    { text: KNIGHTING_SCRIPT[5], y: 606, size: 46, weight: 700, colour: '#5c1414' },
    { text: KNIGHTING_SCRIPT[6], y: 662, size: 48, weight: 800, colour: '#5c1414' },
    { text: KNIGHTING_SCRIPT[7], y: 716, size: 46, weight: 700, colour: '#5c1414' },
    { text: KNIGHTING_SCRIPT[8], y: 782, size: 38, weight: 800, colour: '#7a5a14', spacing: 5 },
  ];
  for (const line of lines) {
    ctx.font = `${line.weight} ${px(line.size)}px Georgia, 'Times New Roman', serif`;
    ctx.fillStyle = line.colour;
    if (line.spacing && 'letterSpacing' in ctx) ctx.letterSpacing = `${px(line.spacing)}px`;
    else if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.fillText(line.text, cx, px(line.y));
  }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  // Arthur's seal, bottom centre-right, original: gold disc,
  // red ring, crown mark.
  const sx = w - px(150);
  const sy = h - px(132);
  ctx.beginPath();
  ctx.arc(sx, sy, px(54), 0, Math.PI * 2);
  ctx.fillStyle = '#c9a227';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx, sy, px(44), 0, Math.PI * 2);
  ctx.fillStyle = '#7a1f1f';
  ctx.fill();
  ctx.fillStyle = '#f3e2b8';
  ctx.beginPath();
  ctx.moveTo(sx - px(26), sy + px(16));
  ctx.lineTo(sx - px(26), sy - px(12));
  ctx.lineTo(sx - px(9), sy + px(2));
  ctx.lineTo(sx, sy - px(20));
  ctx.lineTo(sx + px(9), sy + px(2));
  ctx.lineTo(sx + px(26), sy - px(12));
  ctx.lineTo(sx + px(26), sy + px(16));
  ctx.closePath();
  ctx.fill();
}
