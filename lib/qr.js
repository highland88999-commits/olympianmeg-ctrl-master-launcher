// lib/qr.js — tiny in-app QR encoder (byte mode, EC level M, mask 0,
// versions 1-6). No dependency, no external service: the code is drawn
// from this matrix on a canvas. Verified against a reference encoder
// (forced version/mask) in tests/ar-hub.test.mjs fixtures.
// Returns { size, modules: boolean[][] } or null if text too long.

const EXP = new Array(512); const LOG = new Array(256);
{ let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function rsGen(n) {
  let g = [1];
  for (let i = 0; i < n; i++) {
    const ng = new Array(g.length + 1).fill(0);
    for (let j = 0; j < g.length; j++) { ng[j] ^= mul(g[j], EXP[i]); ng[j + 1] ^= g[j]; }
    g = ng;
  }
  return g; // coefficients low->high, leading 1 last
}
function rsEc(data, n) {
  const g = rsGen(n); const res = new Array(n).fill(0);
  for (const b of data) {
    const f = b ^ res.shift(); res.push(0);
    for (let i = 0; i < n; i++) res[i] ^= mul(g[n - 1 - i], f);
  }
  return res;
}

// version: [totalCodewords, ecPerBlock, blocks, alignmentCenters]
const V = {
  1: [26, 10, 1, []], 2: [44, 16, 1, [6, 18]], 3: [70, 26, 1, [6, 22]],
  4: [100, 18, 2, [6, 26]], 5: [134, 24, 2, [6, 30]], 6: [172, 16, 4, [6, 34]],
};
export function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(text)];
  let version = 0; let dataCw = 0;
  for (let v = 1; v <= 6; v++) {
    const [total, ec, blocks] = V[v]; dataCw = total - ec * blocks;
    if (bytes.length + 2 <= dataCw) { version = v; break; }
  }
  if (!version) return null;
  const [, ecLen, nBlocks, align] = V[version];
  // bitstream: byte mode 0100, length 8 bits (v<10), data, terminator, pad
  const bits = [];
  const push = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  push(0b0100, 4); push(bytes.length, 8);
  bytes.forEach((b) => push(b, 8));
  push(0, Math.min(4, dataCw * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8)
    data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  for (let p = 0; data.length < dataCw; p++) data.push(p % 2 ? 0x11 : 0xec);
  // blocks + interleave
  const per = dataCw / nBlocks; const blocks = []; const ecs = [];
  for (let i = 0; i < nBlocks; i++) {
    const blk = data.slice(i * per, (i + 1) * per);
    blocks.push(blk); ecs.push(rsEc(blk, ecLen));
  }
  const final = [];
  for (let i = 0; i < per; i++) blocks.forEach((b) => final.push(b[i]));
  for (let i = 0; i < ecLen; i++) ecs.forEach((e) => final.push(e[i]));
  const finalBits = [];
  final.forEach((b) => { for (let i = 7; i >= 0; i--) finalBits.push((b >> i) & 1); });
  for (let i = 0; i < 7 && version > 1; i++) finalBits.push(0); // remainder bits

  const size = 17 + version * 4;
  const m = Array.from({ length: size }, () => new Array(size).fill(null));
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < size && y < size) m[y][x] = v; };
  const finder = (x0, y0) => {
    for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) {
      const inside = x >= 0 && x <= 6 && y >= 0 && y <= 6;
      const edge = x === 0 || x === 6 || y === 0 || y === 6;
      const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
      set(x0 + x, y0 + y, inside && (edge || core));
    }
  };
  finder(0, 0); finder(size - 7, 0); finder(0, size - 7);
  for (let i = 8; i < size - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
  for (const cy of align) for (const cx of align) {
    if ((cx === 6 && cy === 6) || (cx === 6 && cy === size - 7) || (cx === size - 7 && cy === 6)) continue;
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++)
      set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  }
  set(8, size - 8, true); // dark module
  // reserve format areas
  for (let i = 0; i < 9; i++) { if (m[8][i] === null) m[8][i] = false; if (m[i][8] === null) m[i][8] = false; }
  for (let i = 0; i < 8; i++) { m[8][size - 1 - i] = false; m[size - 1 - i][8] = false; }
  set(8, size - 8, true);
  // data zigzag, mask 0: flip when (r+c) even
  let bi = 0; let upward = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col = 5;
    for (let i = 0; i < size; i++) {
      const row = upward ? size - 1 - i : i;
      for (const c of [col, col - 1]) {
        if (m[row][c] !== null) continue;
        let bit = bi < finalBits.length ? finalBits[bi++] : 0;
        if ((row + c) % 2 === 0) bit ^= 1;
        m[row][c] = bit === 1;
      }
    }
    upward = !upward;
  }
  // format info, EC M mask 0 = 101010000010010
  const fmt = 0b101010000010010;
  const fb = (i) => ((fmt >> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) m[8][i] = fb(14 - i);
  m[8][7] = fb(8); m[8][8] = fb(7); m[7][8] = fb(6);
  for (let i = 0; i <= 5; i++) m[5 - i][8] = fb(5 - i);
  for (let i = 0; i < 7; i++) m[size - 1 - i][8] = fb(14 - i);
  for (let i = 0; i < 8; i++) m[8][size - 8 + i] = fb(7 - i);
  m[size - 8][8] = true;
  return { size, version, modules: m };
}
