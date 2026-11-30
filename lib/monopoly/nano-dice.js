// lib/monopoly/nano-dice.js — CGI dice made of liquid nanobots (pure data).
//
// Each die is a small machine whose body is a swarm of liquid nanobots.
// The nine bots live on a 3x3 grid; the pips of the current face are the
// bots sitting on their face positions. On a roll the bots scatter — every
// bot flies to a random offset and spins — then they reform into the new
// face and settle. The value ALWAYS comes from the engine (g.lastDice);
// the NanoDie component in app/monopoly/page.jsx is presentation only,
// and the settled face shows the engine's exact numbers. A new roll
// mid-morph restarts it.

// Standard die faces on a 3x3 grid: [col, row], 0..2.
export const PIP_LAYOUTS = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
};

export function pipsForValue(value) {
  return PIP_LAYOUTS[value] || [];
}

export const NANO_SCATTER_MS = 300;
export const NANO_REFORM_MS = 350;
