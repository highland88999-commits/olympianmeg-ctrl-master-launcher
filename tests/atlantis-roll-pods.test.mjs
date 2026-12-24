// Atlantis wraps + Aegis seal + roll pods + dock door/compass
// (Merlin, Dec 22 2026): texture wraps EVERY part (procedural /
// catalog, mirrored, inventoried), canopy/dome seals so water
// never comes through, ROLL click musters all users on Atlantis
// to assigned pods (one per registered user, pods appear as
// users register — Supabase SQL + server routes, honest local
// fallback), sit + automatic black cross seatbelts, full 360
// roll, unbuckle cutscene, resume; elevator-like door to the
// dock + compass pointing to it. Paths/benches/boat/portal kept.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  ATLANTIS_MAX_OCCUPANTS, ATLANTIS_SURFACES, ROLL_PHASES, ROLL_SECONDS,
  ROLL_TOTAL_SECONDS, aegisSeal, atlantisRoomAdmission, compassTo,
  dockDoorSpec, dockSpec, domeContains, modeSpec, podBorderCount,
  podBorderLayout, podLayout, podSlot, rollFirstPersonView, rollPhaseAt,
  specRows, surfaceWrap, waterRingRadii,
} from '../lib/atlantis/city.js';

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n += 1; };
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const scene = read('components/atlantis/AtlantisScene.jsx');
const page = read('app/atlantis/page.jsx');
const podsRoute = read('app/api/atlantis/pods/route.js');
const rollRoute = read('app/api/atlantis/roll/route.js');
const sql = read('supabase/atlantis-roll-pods.sql');

// --- Every-part wraps inventory.
ok(ATLANTIS_SURFACES.length >= 55, `surface inventory covers every part (${ATLANTIS_SURFACES.length})`);
ok(new Set(ATLANTIS_SURFACES.map((s) => s.id)).size === ATLANTIS_SURFACES.length, 'surface ids unique');
for (const s of ATLANTIS_SURFACES) {
  ok(s.wrap === 'procedural' || s.wrap === 'catalog', `${s.id}: wrap kind honest`);
  if (s.wrap === 'catalog') {
    ok(s.catalog && existsSync(new URL(`../public${s.catalog}`, import.meta.url)),
      `${s.id}: catalog file exists (${s.catalog})`);
  }
  ok(scene.includes(`'${s.id}'`) || page.includes(s.id) || (s.catalog && page.includes(s.catalog)),
    `${s.id}: wired in scene/page, not just inventoried`);
  ok(surfaceWrap(s.id) === s, `${s.id}: surfaceWrap lookup`);
}
ok(scene.includes('MirroredRepeatWrapping'), 'mirrored wrapping in scene');
ok(!scene.includes('THREE.RepeatWrapping'), 'no unmirrored repeat wrapping left');
ok(!/mat\(\{\s*color:/.test(scene), 'no bare flat-colour standard materials left');
ok(scene.includes('applyCatalog') && scene.includes('surfaceWrap(id)'),
  'catalog art swaps in mirrored over the procedural wrap');
ok(!ATLANTIS_SURFACES.some((s) => (s.catalog || '').includes('magenta')),
  'magenta tile unused (magenta means "wrap me")');

// --- Aegis seal: water never through.
for (const mode of ['scaled', 'literal']) {
  const spec = modeSpec(mode);
  const radii = waterRingRadii(mode);
  ok(Math.abs(radii.inner - spec.radius * 0.998) < 1e-9,
    `${mode}: sea ring hole is the dome footprint`);
  ok(radii.outer > spec.radius * 4, `${mode}: sea extends beyond the island`);
  ok(domeContains(0, spec.domeHeight * 0.5, 0, mode), `${mode}: centre is inside the dome`);
  ok(!domeContains(spec.radius * 1.2, 1, 0, mode), `${mode}: outside the rim is outside`);
  ok(!domeContains(0, -1, 0, mode), `${mode}: below deck is not dome interior`);
}
for (const phase of ['muster', 'sit', 'buckle', 'seal', 'roll', 'unbuckle', 'resume']) {
  ok(aegisSeal(phase).waterIntrusion === false, `${phase}: water never comes through`);
}
ok(aegisSeal('roll').sealed && aegisSeal('seal').sealed, 'sealed before + during roll');
ok(!aegisSeal('muster').sealed, 'open while mustering');
ok(scene.includes('RingGeometry(waterRadii.inner'), 'sea rendered as a ring (seal law)');
ok(scene.includes('R * (1.04 + Math.random()'), 'bubbles live outside the sealed footprint');
ok(scene.includes('dome-seal-ring') && scene.includes('sealClamps'), 'seal ring + clamps built');

// --- Assigned pods: one per registered user, deterministic.
for (const mode of ['scaled', 'literal']) {
  const spec = modeSpec(mode);
  const pods = podLayout(mode, 240);
  ok(pods.length === 240, `${mode}: podLayout count = registered users`);
  const keys = new Set(pods.map((p) => `${p.x.toFixed(2)},${p.z.toFixed(2)},${p.tier}`));
  ok(keys.size === 240, `${mode}: every pod slot unique`);
  for (const pod of pods) {
    const r = Math.hypot(pod.x, pod.z);
    ok(r > spec.radius * 0.94 && r < spec.radius * 0.98, `${mode}: pod ${pod.index} on rim racks`);
    const wrapped = Math.abs(Math.atan2(Math.sin(pod.angle), Math.cos(pod.angle)));
    ok(wrapped > (mode === 'literal' ? 26 : 9) / spec.radius - 1e-9,
      `${mode}: pod ${pod.index} clear of the east dock door gap`);
    const fx = Math.sin(pod.heading); const fz = Math.cos(pod.heading);
    ok(Math.abs(fx - pod.nx) < 1e-9 && Math.abs(fz - pod.nz) < 1e-9,
      `${mode}: pod ${pod.index} seat faces outward to sea`);
    ok(Math.hypot(pod.standX, pod.standZ) < r, `${mode}: pod ${pod.index} boarded from promenade side`);
  }
  ok(JSON.stringify(podSlot(mode, 17)) === JSON.stringify(podSlot(mode, 17)),
    `${mode}: slot assignment deterministic`);
}
const stacked = podSlot('scaled', 5000);
ok(stacked.tier > 0 && stacked.y > 0, 'racks stack in tiers as registrations grow');
ok(podSlot('scaled', 0).index === 0 && podLayout('scaled', 0).length === 0,
  'no registered users, no claimed pods (honest zero)');

// --- Border filled + room cap (Merlin, Dec 24 2026).
{
  // Whole border = both rim rings, ground tier, dock gap kept.
  ok(podBorderCount('scaled') === 408,
    `scaled border = 408 pods (207 outer + 201 inner), got ${podBorderCount('scaled')}`);
  ok(podBorderCount('literal') === 4286,
    `literal border = 4,286 pods (2,173 outer + 2,113 inner), got ${podBorderCount('literal')}`);
  ok(ATLANTIS_MAX_OCCUPANTS === 408 && ATLANTIS_MAX_OCCUPANTS === podBorderCount('scaled'),
    'room cap = scaled border count (408 occupants at once)');
  for (const mode of ['scaled', 'literal']) {
    const border = podBorderLayout(mode);
    ok(border.length === podBorderCount(mode), `${mode}: border layout fills every seat`);
    ok(border.every((p) => p.tier === 0), `${mode}: border is the ground-tier outline`);
    ok(new Set(border.map((p) => p.ring)).size === 2, `${mode}: both rim rings filled`);
    const keys = new Set(border.map((p) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`));
    ok(keys.size === border.length, `${mode}: no duplicate border pods`);
  }
  const scaled = podBorderLayout('scaled');
  ok(scaled.filter((p) => p.ring === 0).length === 207, 'scaled outer ring 207');
  ok(scaled.filter((p) => p.ring === 1).length === 201, 'scaled inner ring 201');
  // Admission law: seat kept when inside, refused at cap.
  ok(atlantisRoomAdmission({ occupants: 0, alreadyInside: false }).admitted,
    'empty room admits');
  ok(atlantisRoomAdmission({ occupants: 407, alreadyInside: false }).admitted,
    'last seat admits (407 others + entrant = 408)');
  const refused = atlantisRoomAdmission({ occupants: 408, alreadyInside: false });
  ok(!refused.admitted && refused.full && refused.spotsLeft === 0,
    'full room refuses a new entrant');
  ok(atlantisRoomAdmission({ occupants: 408, alreadyInside: true }).admitted,
    'occupant already inside keeps their seat at cap');
  ok(atlantisRoomAdmission({ occupants: 500, alreadyInside: false }).full,
    'over-cap count still refuses (never inflates further)');
  // Wiring: scene fills border, route enforces, Atlantis 2 exempt.
  ok(scene.includes('podBorderCount(scaleMode)') && scene.includes('BORDER_PODS'),
    'Atlantis scene fills the whole border with pods');
  ok(scene.includes("world: 'atlantis'") && scene.includes('atlantisFull'),
    'Atlantis heartbeat carries room admission + full state');
  ok(podsRoute.includes('atlantisRoomAdmission') && podsRoute.includes('409'),
    'pods route refuses entrants past the cap (409 full)');
  ok(podsRoute.includes("world === 'atlantis-2'") && podsRoute.includes('new Date(0)'),
    'Atlantis 2 claim never occupies an Atlantis seat');
  const scene2 = read('components/atlantis2/Atlantis2Scene.jsx');
  ok(scene2.includes("world: 'atlantis-2'"), 'Atlantis 2 tags its heartbeat (uncapped)');
  ok(!scene2.includes('atlantisFull'), 'cap overlay is Atlantis-only');
  ok(page.includes('ATLANTIS IS FULL') && page.includes('408'),
    'page shows the full-room gate with the count');
  ok(specRows('scaled').find(([k]) => k === 'Roll pods')[1].includes('408'),
    'spec rows state the border count + cap');
}

// --- Roll cutscene timeline.
ok(ROLL_PHASES.map((p) => p.id).join(',') === 'muster,sit,buckle,seal,roll,unbuckle,resume',
  'phase order: muster, sit, buckle, seal, roll, unbuckle, resume');
ok(Math.abs(ROLL_TOTAL_SECONDS - ROLL_PHASES.reduce((a, p) => a + p.seconds, 0)) < 1e-9,
  'total timeline adds up');
ok(ROLL_PHASES.find((p) => p.id === 'roll').seconds === ROLL_SECONDS, 'roll phase is the 360 turn');
let lastRoll01 = 0;
for (let t = 0; t <= ROLL_TOTAL_SECONDS; t += 0.4) {
  const ph = rollPhaseAt(t);
  ok(ph.roll01 >= lastRoll01 - 1e-9, `roll01 monotonic at ${t.toFixed(1)}s`);
  lastRoll01 = ph.roll01;
}
const at = (phase) => {
  let acc = 0;
  for (const p of ROLL_PHASES) {
    if (p.id === phase) return rollPhaseAt(acc + p.seconds / 2);
    acc += p.seconds;
  }
  return null;
};
ok(at('muster').beltAmount === 0 && !at('muster').sealed, 'muster: unbelted, dome open');
ok(at('buckle').beltAmount > 0 && at('buckle').beltAmount < 1, 'buckle: belts crossing over');
ok(at('seal').belted && at('seal').sealed, 'seal: belted + sealed');
ok(at('roll').belted && at('roll').sealed && at('roll').canopyAmount === 1,
  'roll: belted, sealed, canopy closed');
ok(at('unbuckle').beltAmount > 0 && at('unbuckle').beltAmount < 1, 'unbuckle: belts retracting');
ok(at('resume').beltAmount === 0 && !at('resume').sealed, 'resume: unbelted, dome open');
ok(rollPhaseAt(ROLL_TOTAL_SECONDS + 5).done, 'timeline ends done (resume complete)');
ok(rollPhaseAt(-3).phase === 'muster', 'negative elapsed clamps to muster');

// --- Dock elevator door + compass.
for (const mode of ['scaled', 'literal']) {
  const door = dockDoorSpec(mode);
  const dock = dockSpec(mode);
  ok(door.x === dock.dockStartR && door.z === 0, `${mode}: door on the dock start line, east rim`);
  ok(door.width > 0 && door.height > 2 && door.openRadius > door.width,
    `${mode}: door sized + proximity open radius`);
}
const door = dockDoorSpec('scaled');
const east = compassTo({ x: 0, z: 0 }, door, 0);
ok(east.relativeDeg > 80 && east.relativeDeg < 100, 'facing north, dock door is to the right (east)');
const ahead = compassTo({ x: door.x - 40, z: 0 }, door, -Math.PI / 2);
ok(Math.abs(ahead.relativeDeg) < 1 && Math.abs(ahead.distM - 40) < 1e-9,
  'facing the door, compass needle points straight ahead');
const behind = compassTo({ x: door.x - 40, z: 0 }, door, Math.PI / 2);
ok(Math.abs(Math.abs(behind.relativeDeg) - 180) < 1, 'facing away, needle points behind');
ok(scene.includes('doorPanels') && scene.includes('doorOpenAmount'),
  'sliding elevator panels animate in scene');
ok(page.includes('DOCK {hud.doorDistM} m') && page.includes('doorRelDeg'),
  'HUD compass points to the dock door with distance');
ok(page.includes('compass-dial-face.jpg'), 'compass dial wears catalog wrap');

// --- Supabase SQL + server routes (staged, not run).
ok(sql.includes('create table if not exists public.atlantis_pods'), 'SQL: pods table');
ok(sql.includes('slot bigint generated always as identity unique'),
  'SQL: server-assigned unique slot per user');
ok(sql.includes('create table if not exists public.atlantis_roll_events'), 'SQL: roll events table');
ok(sql.includes('enable row level security'), 'SQL: RLS enabled');
ok(sql.includes('auth.uid() = user_id'), 'SQL: own-pod policies');
ok(sql.includes('auth.uid() = started_by'), 'SQL: own roll-event insert policy');
ok(sql.includes('STAGED, NOT RUN'), 'SQL honestly staged, not run from here');
for (const [name, route] of [['pods', podsRoute], ['roll', rollRoute]]) {
  ok(route.includes('getUserFromRequest'), `${name} route: real sign-in check`);
  ok(route.includes('getServiceClient'), `${name} route: service client`);
  ok(route.includes('503'), `${name} route: honest 503 until SQL runs`);
  ok(!/export const (?!dynamic|GET|POST)/.test(route),
    `${name} route: only route handlers + config exported`);
}
ok(!podsRoute.includes('.upsert(') && !podsRoute.includes('ignoreDuplicates'),
  'phantom fix: heartbeat never upserts (upserts burn identity slots)');
ok(podsRoute.includes('.insert({') && podsRoute.includes('user_id: auth.user.id,'),
  'phantom fix: claim is a plain insert, once, after checking');
ok(podsRoute.includes('ownIndex') && podsRoute.includes(".lt('slot', ownSlot)"),
  'phantom fix: API returns rank among real pods, not slot-derived index');
{
  const scene2 = read('components/atlantis2/Atlantis2Scene.jsx');
  for (const [name, s] of [['atlantis', scene], ['atlantis2', scene2]]) {
    ok(s.includes('const count = Math.max(1, data.count || 1);'),
      `${name}: scene renders actual pod count`);
    ok(!s.includes('Math.max(1, data.count || 1, ownIndex + 1)'),
      `${name}: count never inflated to slot number (no phantom pods)`);
    ok(s.includes('Number.isInteger(data.ownIndex)'),
      `${name}: own pod placed by rank among real pods`);
  }
}
{
  const repair = read('supabase/atlantis-pods-phantom-repair.sql');
  ok(repair.includes('set slot = 2') && repair.includes('slot = 47'),
    'repair SQL renumbers Merlin pod 47 -> 2');
  ok(repair.includes('setval') && repair.includes('pg_get_serial_sequence'),
    'repair SQL resets identity sequence to real max slot');
  ok(repair.includes('set generated by default')
    && repair.includes('set generated always'),
    'repair SQL relaxes GENERATED ALWAYS identity for the renumber, then restores it');
}
ok(podsRoute.includes('activeRoll'), 'pods poll carries the shared roll event');
ok(rollRoute.includes('alreadyRunning'), 'second ROLL joins the running event, never doubles');

// --- Scene wiring: cutscene, belts, fallback, preserved parts.
ok(scene.includes("command.action === 'roll'"), 'ROLL orb command reaches the scene');
ok(scene.includes('requestRoll') && scene.includes('/api/atlantis/roll'), 'roll starts via server event');
ok(scene.includes('syncPods') && scene.includes('/api/atlantis/pods'), 'pod registry sync + poll');
ok(scene.includes('local simulation (shared roll needs sign-in + pod registry)'),
  'honest local fallback labelled in the notice');
ok(scene.includes("wrapMat('seatbelt', '#0a0a0c'"), 'seatbelts are black');
ok(scene.includes('[-0.68, 0.68]'), 'cross straps tilt both ways (X over the chest)');
ok(scene.includes('beltGroup.visible = beltAmount > 0.02'), 'belts follow the buckle timeline');
ok(scene.includes('rollSeq.resume'), 'resume pose saved + restored');
ok(scene.includes('everyone on Atlantis to their pods'), 'all-users muster notice');
ok(scene.includes('buildPods(count, ownIndex)'), 'pods appear as registered count grows');
ok(scene.includes('benchLayout(scaleMode)') && scene.includes('startSit'),
  'pentagon benches preserved');
ok(scene.includes('stepBoat') && scene.includes('portalSpawn') && scene.includes('PERFECT'),
  'boat + Perfect Storm portal preserved');
ok(scene.includes('city.paths.streets') && scene.includes('frontMesh'),
  'paths between buildings preserved');
ok(page.includes('sendCommand("roll")'), 'page ROLL orb sends the roll command');
ok(specRows('scaled').some(([k]) => k === 'Roll pods'), 'spec rows: roll pods');
ok(specRows('scaled').some(([k]) => k === 'Dock door + compass'), 'spec rows: dock door + compass');


// --- First-person roll view (Merlin, Dec 22 2026).
{
  const pod = podSlot('scaled', 3);
  const base = { x: pod.x, y: pod.seatY - 0.42, z: pod.z, heading: pod.heading };
  const roll = rollFirstPersonView({ phase: 'roll', ...base });
  ok(roll.gyro && roll.seated, 'roll phase: gyro seat, seated eye');
  ok(roll.up.x === 0 && roll.up.y === 1 && roll.up.z === 0,
    'gyro seat stays upright (world up) at every roll angle');
  // Look direction is the pod outward heading, never the island
  // roll angle: target-eye is horizontal and points to sea.
  const dx = roll.target.x - roll.eye.x; const dz = roll.target.z - roll.eye.z;
  const len = Math.hypot(dx, dz);
  ok(Math.abs(dx / len - pod.nx) < 1e-9 && Math.abs(dz / len - pod.nz) < 1e-9,
    'first person looks outward to sea through the canopy');
  ok(Math.abs(roll.target.y - roll.eye.y) < 1e-9, 'level gaze by default');
  ok(Math.hypot(roll.eye.x - base.x, roll.eye.z - base.z) > 0.3,
    'eye sits in front of the head centre');
  const muster = rollFirstPersonView({ phase: 'muster', ...base, y: 0 });
  ok(!muster.seated && muster.eye.y > roll.eye.y - base.y,
    'muster/resume eye is standing height');
  const down = rollFirstPersonView({ phase: 'roll', ...base, lookPitch: -9 });
  ok(down.target.y < down.eye.y, 'look down at the belts, pitch clamped');
  const up = rollFirstPersonView({ phase: 'roll', ...base, lookPitch: 9 });
  ok(up.target.y > up.eye.y
    && Math.abs((up.target.y - up.eye.y) + (down.target.y - down.eye.y)) < 1e-9,
    'look up through the canopy, symmetric clamp');
  const turned = rollFirstPersonView({ phase: 'roll', ...base, lookYaw: Math.PI });
  ok((turned.target.x - turned.eye.x) * pod.nx
    + (turned.target.z - turned.eye.z) * pod.nz < 0,
    'swipe look can turn right around inside the pod');
  ok(scene.includes('rollFirstPersonView({') && scene.includes('head.visible = !fpRoll'),
    'scene wires the first-person camera and clears the head from frame');
  ok(scene.includes('rollLook.yaw -= dx') && scene.includes('gyro seat stays upright'),
    'swipe look inside the pod, gyro notice');
  ok(page.includes('onToggleView={rolling ? toggleView : undefined}')
    && page.includes('viewRef={viewRef}'),
    '1ST/3RD orb appears during the roll, choice reaches the scene');
  ok(page.includes('first person inside'), 'INFO explains the first-person roll option');
}
console.log(`atlantis-roll-pods: ${n} checks passed`);
