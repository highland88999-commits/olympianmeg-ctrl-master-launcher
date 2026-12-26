import assert from 'node:assert';
import { STAGES, createStage, minRouteMoves, findPath } from '../app/labyrinth/maze.js';
import { labyrinthGoldFor, labyrinthRunPlausible, LABYRINTH_REWARD_FLAGGED } from '../lib/labyrinth/reward.js';
assert.equal(STAGES.length, 9);
let prevDark = -1;
for (let i = 0; i < STAGES.length; i++) {
  const g = createStage(i);
  assert.ok(findPath(g.maze, 0, 0, g.exit.x, g.exit.y), `stage ${i + 1} solvable`);
  assert.equal(g.tokens.length, STAGES[i].tokens);
  assert.ok(STAGES[i].darkness > prevDark, 'darker each stage'); prevDark = STAGES[i].darkness;
  const min = minRouteMoves(g);
  assert.ok(min >= STAGES[i].size, `stage ${i + 1} min route ${min}`);
  assert.equal(labyrinthRunPlausible({ moves: min - 1, seconds: 999, minMoves: min }), false);
  assert.equal(labyrinthRunPlausible({ moves: min, seconds: min * 0.1, minMoves: min }), false);
  assert.equal(labyrinthRunPlausible({ moves: min + 5, seconds: (min + 5) * 2, minMoves: min }), true);
  const gold = labyrinthGoldFor({ stageIndex: i, moves: min, seconds: 60 });
  assert.ok(gold >= 1 && gold <= LABYRINTH_REWARD_FLAGGED.capPerStage, `gold ${gold}`);
}
assert.ok(labyrinthGoldFor({ stageIndex: 8, moves: 10, seconds: 10 }) > labyrinthGoldFor({ stageIndex: 0, moves: 200, seconds: 600 }));
// Actual selected character model, never circle-orb avatar (Dec 26).
import { readFileSync } from 'node:fs';
const sceneSrc = readFileSync(new URL('../app/labyrinth/scene.js', import.meta.url), 'utf8');
assert.ok(sceneSrc.includes('createTravellingEmbodiment'), 'real GLB travelling model');
assert.ok(!sceneSrc.includes('playerSprite'), 'no circular preview billboard');
assert.ok(!sceneSrc.includes('characterPreview'), 'no preview-image avatar');
assert.ok(sceneSrc.includes('player.visible = !showing'), 'orb only fallback while model loads');
console.log('labyrinth tests pass');
