// COLOSSEUM — "Pit of Champions" game logic.
// Pure logic, no DOM, no three.js. The React layer creates one instance,
// calls update(dt) every frame, and re-renders on 'ui' events.
// Listeners: game.onEvent(fn) — fn(type, payload). Event types:
//   ui, strike, kill, finish, hurt, inject, shockwave, spawn, comboLost, over, pause

import { recordSoulArrival } from '../land-of-the-dead/souls.js';
import { creatureVitalsFor, damageCreature } from '../combat/creature-vitals.js';
import { vitalsDamage, vitalsNow, vitalsRespawn } from '../vitals/bridge.js';
// Merlin, Dec 23 2026: every character that spawns comes from
// the shared character list — the deck draws available roster
// fighters, no duplicates in the pit, player/champion excluded.
import { SpawnDeck, spawnCharacterName } from './spawn-roster.js';

export const ROUND_SECONDS = 60;
export const STRIKE_COOLDOWN = 0.35;
export const COMBO_WINDOW = 3.0;
export const MAX_COMBO_MULT = 8;
export const INJECTOR_MAX = 8;
export const PLAYER_HEARTS = 3;
export const PIT_RADIUS = 30; // world units: enemies spawn at rim, walk to center
// Merlin, Dec 28 2026: inside the Colosseum's timed bout (the
// 60 s ROUND_SECONDS timeout) the seated players battle EACH
// OTHER plus the AI — not solo waves with scores compared after.
// Roster seats (OASIS lobby) become real combatants in the pit:
//   AI seats fight locally (player, each other, wave fighters);
//   human seats are live-linked bodies (page broadcasts state /
//   hits over Supabase Realtime, owner client applies damage).
// Honest labels always: AI is labelled AI, never a player; a
// human with no live link yet reads waiting/link-lost, never AI.
// Derived numbers (Merlin to ratify): rival glory, AI pace.
export const RIVAL_GLORY = 500; // derived: felling a seated rival
export const REMOTE_LINK_TIMEOUT_S = 5; // derived: silent = link lost

// Creature pools from the species/size/tier law (Merlin Dec 21).
export const ENEMY_TYPES = {
  shade: { tier: 'trash', speed: 3.2, glory: 100, color: '#8b5cf6', scale: 1.0, label: 'Shade' },
  swift: { tier: 'trash', speed: 5.2, glory: 120, color: '#22d3ee', scale: 0.85, label: 'Swift' },
  brute: { tier: 'sturdy', speed: 2.2, glory: 200, color: '#f97316', scale: 1.35, label: 'Brute' },
  herald: { tier: 'heavy', speed: 2.9, glory: 400, color: '#eab308', scale: 1.2, label: 'Herald' },
  champion: { tier: 'boss', speed: 3.4, glory: 2000, color: '#ef4444', scale: 1.7, label: 'Undying Champion' },
};
function enemyVitals(type) {
  const def = ENEMY_TYPES[type];
  return creatureVitalsFor({ species: 'demon', sizeM: 1.75 * def.scale, tier: def.tier });
}

let nextId = 1;

export class ColosseumGame {
  constructor(mode = 'arena', opts = {}) {
    this.mode = mode === 'boss' ? 'boss' : 'arena'; // 'arena' | 'boss'
    this.championId = opts.championId || null;
    this.playerCharacterId = opts.playerCharacterId || null;
    this.selfId = opts.selfId || null;
    this.selfName = opts.selfName || 'YOU';
    this.combatants = []; // seated rivals: AI (local) + humans (live-linked)
    this._seatRoster(opts.roster || []);
    this.spawnDeck = new SpawnDeck(opts.seed ?? Date.now());
    this.screen = 'game'; // game | over
    this.paused = false;
    this.timeLeft = ROUND_SECONDS;
    this.elapsed = 0;
    this.score = 0; // glory
    this.hearts = PLAYER_HEARTS; // display mirror of universal hp only
    this.kills = 0;
    this.finishes = 0;
    this.bestCombo = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.injector = 0;
    this.enemies = []; // {id,type,hp,maxHp,dist,angle,speed,staggered,staggerT,hitFlash}
    // Player body in the pit (Dec 26: universal fighting controls
    // were missing — joystick/ATTACK/JUMP now drive this).
    this.player = { x: 0, z: 0, heading: 0, moveX: 0, moveY: 0, jumpT: 0, attackT: 0 };
    this.effects = []; // transient visuals {id,kind,x,z,t,ttl}
    this.spawnTimer = 0;
    this.heraldTimer = 12; // first herald at 12s
    this.strikeTimer = 0;
    this.invulnTimer = 0;
    this.over = false;
    this.overReason = null; // 'time' | 'fallen' | 'championFallen'
    this.listeners = [];
    this._bossEnraged = false;
    if (this.mode === 'boss') this.spawnChampion();
  }

  onEvent(fn) {
    this.listeners.push(fn);
    return () => { this.listeners = this.listeners.filter((l) => l !== fn); };
  }

  emit(type, payload = {}) {
    for (const fn of this.listeners) fn(type, payload);
  }

  snapshot() {
    return {
      mode: this.mode,
      screen: this.screen,
      paused: this.paused,
      timeLeft: Math.max(0, Math.ceil(this.timeLeft)),
      timeLeftRaw: Math.max(0, this.timeLeft),
      score: this.score,
      hearts: this.hearts,
      kills: this.kills,
      finishes: this.finishes,
      bestCombo: this.bestCombo,
      combo: this.combo,
      comboMult: Math.min(Math.max(this.combo, 1), MAX_COMBO_MULT),
      injector: this.injector,
      injectorMax: INJECTOR_MAX,
      injectorReady: this.injector >= INJECTOR_MAX,
      player: { ...this.player, jumping: this.player.jumpT > 0, moving: Math.hypot(this.player.moveX, this.player.moveY) > 0.12 },
      enemies: this.enemies.map((e) => ({
        id: e.id, type: e.type, hp: e.hp, maxHp: e.maxHp,
        x: Math.cos(e.angle) * e.dist, z: Math.sin(e.angle) * e.dist,
        staggered: e.staggered, hitFlash: e.hitFlash,
        enraged: !!e.enraged,
        characterId: e.characterId || null,
        characterName: e.characterName || null,
      })),
      effects: this.effects.map((e) => ({ ...e })),
      combatants: this.combatants.map((c) => ({
        id: c.id, kind: c.kind, name: c.name, label: c.label,
        characterId: c.characterId || null, x: c.x, z: c.z,
        heading: c.heading, hp: c.hp, maxHp: c.maxHp,
        score: c.score, kills: c.kills, alive: c.alive,
        linked: c.kind === 'ai' ? true : !!c.linked,
        linkLost: !!c.linkLost, hitFlash: c.hitFlash,
        difficulty: c.difficulty || null,
      })),
      battle: {
        active: this.combatants.length > 0,
        aiCount: this.combatants.filter((c) => c.kind === 'ai').length,
        humanCount: this.combatants.filter((c) => c.kind === 'human').length,
        standings: this.standings(),
      },
      overReason: this.overReason,
      bossEnraged: this._bossEnraged,
    };
  }

  togglePause() {
    if (this.screen !== 'game') return;
    this.paused = !this.paused;
    this.emit('pause', { paused: this.paused });
    this.emit('ui');
  }

  // ---- seated rivals (players + AI battle inside the timeout) ----------

  _seatRoster(roster) {
    const seats = (Array.isArray(roster) ? roster : [])
      .filter((seat) => seat && seat.id && !(seat.kind === 'human' && this.selfId && seat.id === this.selfId));
    seats.forEach((seat, i) => {
      const angle = (i / Math.max(1, seats.length)) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(angle) * 14;
      const z = Math.sin(angle) * 14;
      if (seat.kind === 'npc') {
        const npc = seat.npc || {};
        const difficulty = Math.max(1, Math.min(10, Number(npc.difficulty) || 3));
        const tier = difficulty <= 3 ? 'standard' : difficulty <= 7 ? 'sturdy' : 'heavy';
        this.combatants.push({
          id: String(seat.id), kind: 'ai', label: 'AI',
          name: npc.name || 'AI Rival',
          characterId: npc.characterId || null,
          x, z, tx: x, tz: z, heading: Math.atan2(-z, -x),
          ...creatureVitalsFor({ species: 'human', sizeM: 1.75, tier }),
          score: 0, kills: 0, alive: true, difficulty,
          speed: 4.5 + difficulty * 0.35, // derived pace
          strikeTimer: 0.6, hitFlash: 0, linked: true, linkLost: false,
          lastSeenAt: 0,
        });
      } else if (seat.kind === 'human') {
        // A real seated player. No body is faked: until their
        // client broadcasts state they stand at their gate
        // labelled waiting, untargetable; then they are the
        // live-linked fighter their own client drives.
        this.combatants.push({
          id: String(seat.id), kind: 'human', label: 'PLAYER',
          name: 'Player rival', characterId: null,
          x, z, tx: x, tz: z, heading: Math.atan2(-z, -x),
          hp: PLAYER_HEARTS, maxHp: PLAYER_HEARTS, shield: 0,
          score: 0, kills: 0, alive: true, difficulty: null,
          speed: 0, strikeTimer: 0, hitFlash: 0,
          linked: false, linkLost: false, lastSeenAt: -Infinity,
        });
      }
    });
  }

  /** Free-for-all standings at any moment (the timeout verdict). */
  standings() {
    const rows = [{
      id: this.selfId || 'you', kind: 'you', label: 'YOU',
      name: this.selfName, score: this.score, kills: this.kills,
      alive: !this.over || this.overReason !== 'fallen',
    }, ...this.combatants.map((c) => ({
      id: c.id, kind: c.kind, label: c.label, name: c.name,
      score: c.score, kills: c.kills, alive: c.alive,
      linked: c.kind === 'ai' ? true : !!c.linked, linkLost: !!c.linkLost,
    }))];
    return rows.sort((a, b) => b.score - a.score || b.kills - a.kills);
  }

  /** Live state from a human rival's own client (page broadcast). */
  applyRemoteState(state) {
    if (!state || !state.id || (this.selfId && state.id === this.selfId)) return false;
    let c = this.combatants.find((x) => x.kind === 'human' && x.id === String(state.id));
    if (!c) return false; // unseated sender: never invent a player
    const clampPit = (v) => Math.max(-PIT_RADIUS, Math.min(PIT_RADIUS, Number(v) || 0));
    c.tx = clampPit(state.x); c.tz = clampPit(state.z);
    if (!c.linked) { c.x = c.tx; c.z = c.tz; }
    c.heading = Number(state.heading) || 0;
    if (state.name) c.name = String(state.name).slice(0, 24);
    if (state.characterId) c.characterId = state.characterId;
    c.score = Math.max(0, Number(state.score) || 0);
    c.kills = Math.max(0, Number(state.kills) || 0);
    c.hp = Math.max(0, Math.min(PLAYER_HEARTS, Number(state.hearts ?? PLAYER_HEARTS)));
    c.alive = state.alive !== false && c.hp > 0;
    c.linked = true; c.linkLost = false; c.lastSeenAt = this.elapsed;
    this.emit('ui');
    return true;
  }

  /** A human rival's strike landed on us (their client range-checked). */
  applyRemoteHit(fromId) {
    const c = this.combatants.find((x) => x.kind === 'human' && x.id === String(fromId));
    if (!c || !c.linked || !c.alive || this.over || this.paused) return false;
    this.hurtPlayer(1);
    return true;
  }

  _downCombatant(c, credit) {
    c.alive = false; c.hp = 0;
    this.effects.push({ id: nextId++, kind: 'burst', x: c.x, z: c.z, t: 0, ttl: 0.6, color: c.kind === 'ai' ? '#f59e0b' : '#2dd4bf' });
    this.emit('combatantDown', { id: c.id, kind: c.kind, name: c.name, by: credit ? credit.id : null });
  }

  // ---- spawning ---------------------------------------------------------

  spawnEnemy(forceType) {
    const t = this.elapsed / ROUND_SECONDS; // 0..1 difficulty ramp
    let type = forceType;
    if (!type) {
      const r = Math.random();
      if (this.elapsed > 40 && r < 0.22) type = 'brute';
      else if (this.elapsed > 15 && r < 0.45) type = 'swift';
      else if (this.elapsed > 25 && r < 0.62) type = 'brute';
      else type = 'shade';
    }
    const def = ENEMY_TYPES[type];
    const speedScale = 1 + t * 0.35;
    const character = this.spawnDeck.next(
      this.enemies.map((x) => x.characterId),
      [this.playerCharacterId, this.championId],
    );
    const e = {
      id: nextId++,
      type,
      characterId: character ? character.id : null,
      characterName: character ? character.name : def.label,
      ...enemyVitals(type),
      dist: PIT_RADIUS,
      angle: Math.random() * Math.PI * 2,
      speed: def.speed * speedScale,
      staggered: false,
      staggerT: 0,
      hitFlash: 0,
      enraged: false,
    };
    this.enemies.push(e);
    this.emit('spawn', { id: e.id, type, characterId: e.characterId, characterName: e.characterName });
    return e;
  }

  spawnChampion() {
    const def = ENEMY_TYPES.champion;
    const e = {
      id: nextId++,
      type: 'champion',
      characterId: this.championId,
      characterName: this.championId ? spawnCharacterName(this.championId) : def.label,
      ...enemyVitals('champion'),
      dist: PIT_RADIUS,
      angle: 0,
      speed: def.speed,
      staggered: false,
      staggerT: 0,
      hitFlash: 0,
      enraged: false,
    };
    this.enemies.push(e);
    this.emit('spawn', { id: e.id, type: 'champion' });
    return e;
  }

  spawnInterval() {
    const t = this.elapsed / ROUND_SECONDS;
    return 1.6 - t * 0.7; // 1.6s -> 0.9s
  }

  // ---- combat -----------------------------------------------------------

  /** Strike an enemy by id. Returns true if a strike landed. */
  strike(id) {
    if (this.screen !== 'game' || this.paused || this.over) return false;
    if (this.strikeTimer > 0) return false;
    const e = this.enemies.find((x) => x.id === id);
    if (!e) return this._strikeCombatant(id);
    this.strikeTimer = STRIKE_COOLDOWN;
    const wasStaggered = e.staggered; // capture before clearing: a finishing
    // blow only counts when it lands inside the stagger (flash) window
    damageCreature(e, 20); // native strike (damage-law base)
    e.hitFlash = 0.18;
    e.staggered = false;
    e.staggerT = 0;
    const wasFinish = e.hp <= 0 && wasStaggered;
    this.emit('strike', { id: e.id, type: e.type, hp: e.hp });
    if (e.hp <= 0) {
      this.killEnemy(e, wasFinish);
    } else if (e.hp <= 20 && e.maxHp > 20) {
      // wounded to last breath: stagger window opens — a finishing blow
      // struck now earns double glory. The crowd favors the bold.
      e.staggered = true;
      e.staggerT = 1.2;
    }
    this.emit('ui');
    return true;
  }

  /** Player strike on a seated rival (AI local, human live-linked). */
  _strikeCombatant(id) {
    const c = this.combatants.find((x) => x.id === String(id) && x.alive);
    if (!c) return false;
    if (c.kind === 'human' && (!c.linked || c.linkLost)) return false;
    this.strikeTimer = STRIKE_COOLDOWN;
    c.hitFlash = 0.18;
    this.emit('strike', { id: c.id, type: c.kind, hp: c.hp });
    if (c.kind === 'human') {
      // Their client owns their body: the hit travels, damage
      // lands there (applyRemoteHit), their broadcast reports it.
      this.emit('remoteHit', { targetId: c.id });
    } else {
      damageCreature(c, 20); // native strike, same as wave fighters
      if (c.hp <= 0) {
        this.combo += 1;
        this.comboTimer = COMBO_WINDOW;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        const points = Math.round(RIVAL_GLORY * Math.min(this.combo, MAX_COMBO_MULT));
        this.score += points;
        this.kills += 1;
        this.injector = Math.min(INJECTOR_MAX, this.injector + 1);
        this._downCombatant(c, { id: this.selfId || 'you' });
        this.emit('kill', { id: c.id, type: 'ai', points, combo: this.combo });
      }
    }
    this.emit('ui');
    return true;
  }

  killEnemy(e, isFinish, credit = null) {
    this.enemies = this.enemies.filter((x) => x.id !== e.id);
    const def = ENEMY_TYPES[e.type];
    // The Land of the Dead (Merlin, Nov 16 ~04:17): every gladiator
    // kill arrives there too — additive only, the combo/glory below
    // is untouched. killEnemy is the single choke point (tap strikes
    // and the injector shockwave both resolve deaths here), so this
    // fires once per kill. The champion is a boss; the rest are
    // pit monsters.
    recordSoulArrival({
      kind: e.type === 'champion' ? 'boss' : 'monster',
      name: def.label,
      origin: 'colosseum',
      diedAt: Date.now(),
    });
    if (credit) {
      // A seated AI rival felled this fighter: the glory is
      // theirs, earned in the pit — no simulated numbers.
      credit.score += def.glory;
      credit.kills += 1;
      this.effects.push({ id: nextId++, kind: 'burst', x: Math.cos(e.angle) * e.dist, z: Math.sin(e.angle) * e.dist, t: 0, ttl: 0.5, color: def.color });
      this.emit('kill', { id: e.id, type: e.type, points: def.glory, by: credit.id });
      if (e.type === 'champion') this.endRound('championFallen');
      return;
    }
    // combo: kills within the window chain the multiplier
    this.combo += 1;
    this.comboTimer = COMBO_WINDOW;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const mult = Math.min(this.combo, MAX_COMBO_MULT);
    let points = Math.round(def.glory * mult);
    if (isFinish) {
      points *= 2;
      this.finishes += 1;
      this.effects.push({ id: nextId++, kind: 'finish', x: Math.cos(e.angle) * e.dist, z: Math.sin(e.angle) * e.dist, t: 0, ttl: 0.9, text: `FINISH x2 +${points}` });
      this.emit('finish', { id: e.id, type: e.type, points, combo: this.combo });
    } else {
      this.emit('kill', { id: e.id, type: e.type, points, combo: this.combo });
    }
    this.effects.push({ id: nextId++, kind: 'burst', x: Math.cos(e.angle) * e.dist, z: Math.sin(e.angle) * e.dist, t: 0, ttl: 0.5, color: def.color });
    this.score += points;
    this.kills += 1;
    this.injector = Math.min(INJECTOR_MAX, this.injector + 1);
    if (e.type === 'champion') this.endRound('championFallen');
  }

  /** Universal joystick: vector x right, y forward (WalkJoystick). */
  setMove(x, y) {
    const m = Math.hypot(x || 0, y || 0);
    const s = m > 1 ? 1 / m : 1;
    this.player.moveX = (x || 0) * s;
    this.player.moveY = (y || 0) * s;
  }
  jump() {
    if (this.paused || this.over || this.player.jumpT > 0) return false;
    this.player.jumpT = 0.55;
    this.emit('ui');
    return true;
  }
  /** ATTACK orb: strike the nearest fighter in reach of the player
   *  body; if none is in reach, lunge-step toward the nearest and
   *  strike when close — the orb always does something honest. */
  attackNearest() {
    if (this.paused || this.over || (!this.enemies.length && !this.combatants.length)) return false;
    const p = this.player;
    let best = null; let bestD = Infinity; let bestX = 0; let bestZ = 0;
    for (const e of this.enemies) {
      const ex = Math.cos(e.angle) * e.dist; const ez = Math.sin(e.angle) * e.dist;
      const d = Math.hypot(ex - p.x, ez - p.z);
      if (d < bestD) { bestD = d; best = e; bestX = ex; bestZ = ez; }
    }
    for (const c of this.combatants) {
      if (!c.alive || (c.kind === 'human' && (!c.linked || c.linkLost))) continue;
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d < bestD) { bestD = d; best = c; bestX = c.x; bestZ = c.z; }
    }
    if (!best) return false;
    p.heading = Math.atan2(bestZ - p.z, bestX - p.x);
    p.attackT = 0.32;
    if (bestD <= 7.5) return this.strike(best.id);
    // step toward the target (never through the pit wall)
    const step = Math.min(3.2, bestD - 5);
    p.x += Math.cos(p.heading) * step;
    p.z += Math.sin(p.heading) * step;
    const r = Math.hypot(p.x, p.z);
    if (r > PIT_RADIUS - 2) { p.x *= (PIT_RADIUS - 2) / r; p.z *= (PIT_RADIUS - 2) / r; }
    this.emit('ui');
    return true;
  }

  /** Injector shockwave: spends a full charge, damages all enemies by 2. */
  inject() {
    if (this.screen !== 'game' || this.paused || this.over) return false;
    if (this.injector < INJECTOR_MAX) return false;
    this.injector = 0;
    this.effects.push({ id: nextId++, kind: 'shockwave', x: 0, z: 0, t: 0, ttl: 0.7 });
    this.emit('inject', {});
    // damage all, then resolve deaths (finish rule applies per enemy:
    // a shockwave kill only counts as a finish if the enemy was staggered)
    const targets = [...this.enemies];
    for (const e of targets) {
      const wasStaggered = e.staggered;
      damageCreature(e, 40); // shockwave = 2 native strikes
      e.hitFlash = 0.25;
      e.staggered = false;
      e.staggerT = 0;
      if (e.hp <= 0) {
        this.killEnemy(e, wasStaggered);
      } else if (e.hp <= 20 && e.maxHp > 20) {
        e.staggered = true;
        e.staggerT = 1.2;
      }
    }
    for (const c of this.combatants) {
      if (!c.alive) continue;
      if (c.kind === 'human') {
        if (c.linked && !c.linkLost) this.emit('remoteHit', { targetId: c.id });
        continue;
      }
      c.hitFlash = 0.25;
      damageCreature(c, 40);
      if (c.hp <= 0) {
        this.score += RIVAL_GLORY;
        this.kills += 1;
        this._downCombatant(c, { id: this.selfId || 'you' });
      }
    }
    this.emit('shockwave', { targets: targets.length });
    this.emit('ui');
    return true;
  }

  hurtPlayer(n = 1) {
    if (this.invulnTimer > 0 || this.over) return;
    // Universal vitals only (Merlin Dec 21): a breakthrough hit is
    // 34 damage (derived, ~1/3 base health = old 1 heart), shield first.
    const hurt = vitalsDamage(34 * n);
    this.hearts = Math.max(0, Math.ceil((hurt.hp / hurt.maxHp) * PLAYER_HEARTS));
    this.invulnTimer = 1.0;
    this.combo = 0;
    this.comboTimer = 0;
    this.emit('hurt', { hearts: this.hearts });
    this.emit('comboLost', {});
    if (hurt.dead) {
      this.hearts = 0;
      vitalsRespawn(); // pools refill for the next round; upgrades kept
      // The Land of the Dead (Merlin, Nov 16 ~04:17): the player's
      // gladiator falls — the fall arrives there too, additive only.
      // Guarded by `this.over` at the top of hurtPlayer, so this
      // fires once per fall.
      recordSoulArrival({ kind: 'user', origin: 'colosseum', diedAt: Date.now() });
      this.endRound('fallen');
    }
  }

  endRound(reason) {
    if (this.over) return;
    this.over = true;
    this.overReason = reason;
    this.screen = 'over';
    this.emit('over', {
      reason, score: this.score, kills: this.kills,
      standings: this.combatants.length ? this.standings() : null,
    });
    this.emit('ui');
  }

  // ---- per-frame ----------------------------------------------------------

  update(rawDt) {
    const dt = Math.min(Math.max(rawDt, 0), 0.1);
    if (this.paused || this.over) return;

    this.elapsed += dt;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.endRound('time');
      return;
    }

    this.strikeTimer = Math.max(0, this.strikeTimer - dt);
    // Player movement: joystick drives the body around the pit,
    // heading turns where he is going; jump is a timed hop.
    {
      const p = this.player;
      const m = Math.hypot(p.moveX, p.moveY);
      if (m > 0.12) {
        const speed = 11 * Math.min(1, m);
        // joystick y is forward on screen = away from camera (-z
        // in pit space at the default orbit); x is right.
        p.x += p.moveX * speed * dt;
        p.z -= p.moveY * speed * dt;
        p.heading = Math.atan2(-p.moveY, p.moveX);
        const r = Math.hypot(p.x, p.z);
        if (r > PIT_RADIUS - 2) { p.x *= (PIT_RADIUS - 2) / r; p.z *= (PIT_RADIUS - 2) / r; }
      }
      p.jumpT = Math.max(0, p.jumpT - dt);
      p.attackT = Math.max(0, p.attackT - dt);
    }
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    // combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0 && this.combo > 0) {
        this.combo = 0;
        this.emit('comboLost', {});
      }
    }

    // spawning (arena mode only; boss mode has the single champion)
    if (this.mode === 'arena') {
      this.spawnTimer -= dt;
      const active = this.enemies.length;
      if (this.spawnTimer <= 0 && active < 6) {
        this.spawnEnemy();
        this.spawnTimer = this.spawnInterval();
      }
      this.heraldTimer -= dt;
      if (this.heraldTimer <= 0) {
        this.spawnEnemy('herald');
        this.heraldTimer = 15;
      }
    }

    // Seated rivals: AI fights the free-for-all (nearest of
    // player / other rivals / wave fighters), human bodies
    // glide to their broadcast position. Link silence past
    // REMOTE_LINK_TIMEOUT_S reads link-lost, never AI.
    for (const c of this.combatants) {
      if (c.hitFlash > 0) c.hitFlash -= dt;
      if (c.kind === 'human') {
        if (c.linked && this.elapsed - c.lastSeenAt > REMOTE_LINK_TIMEOUT_S) c.linkLost = true;
        const k = Math.min(1, dt * 8);
        c.x += (c.tx - c.x) * k;
        c.z += (c.tz - c.z) * k;
        continue;
      }
      if (!c.alive || this.over) continue;
      c.strikeTimer = Math.max(0, c.strikeTimer - dt);
      let target = null; let targetD = Infinity;
      const consider = (kind, ref, x, z) => {
        const d = Math.hypot(x - c.x, z - c.z);
        if (d < targetD) { targetD = d; target = { kind, ref, x, z }; }
      };
      consider('player', null, this.player.x, this.player.z);
      for (const o of this.combatants) {
        if (o === c || !o.alive) continue;
        if (o.kind === 'human' && (!o.linked || o.linkLost)) continue;
        consider('combatant', o, o.x, o.z);
      }
      for (const e of this.enemies) {
        consider('enemy', e, Math.cos(e.angle) * e.dist, Math.sin(e.angle) * e.dist);
      }
      if (!target) continue;
      c.heading = Math.atan2(target.z - c.z, target.x - c.x);
      if (targetD > 2.6) {
        const step = Math.min(c.speed * dt, targetD - 2.6);
        c.x += Math.cos(c.heading) * step;
        c.z += Math.sin(c.heading) * step;
        const r = Math.hypot(c.x, c.z);
        if (r > PIT_RADIUS - 2) { c.x *= (PIT_RADIUS - 2) / r; c.z *= (PIT_RADIUS - 2) / r; }
      } else if (c.strikeTimer <= 0) {
        c.strikeTimer = Math.max(0.55, 1.15 - c.difficulty * 0.06); // derived
        if (target.kind === 'player') {
          this.hurtPlayer(1);
          this.emit('rivalStrike', { id: c.id, target: 'player' });
        } else if (target.kind === 'combatant') {
          const o = target.ref;
          o.hitFlash = 0.18;
          if (o.kind === 'human') {
            // AI hit on a live player travels like a player's hit.
            this.emit('remoteHit', { targetId: o.id, byAi: c.id });
          } else {
            damageCreature(o, 20);
            if (o.hp <= 0) {
              c.score += RIVAL_GLORY;
              c.kills += 1;
              this._downCombatant(o, c);
            }
          }
          this.emit('rivalStrike', { id: c.id, target: o.id });
        } else {
          const e = target.ref;
          damageCreature(e, 20);
          e.hitFlash = 0.18;
          if (e.hp <= 0) this.killEnemy(e, false, c);
          else if (e.hp <= 20 && e.maxHp > 20) { e.staggered = true; e.staggerT = 1.2; }
          this.emit('rivalStrike', { id: c.id, target: e.id });
        }
      }
    }

    // enemies advance; reaching their target wounds it. Solo:
    // the player (centre). Battle: nearest of player / AI
    // rivals — wave fighters battle the AI too, not just you.
    for (const e of [...this.enemies]) {
      let sp = e.speed;
      if (e.type === 'champion' && e.enraged) sp *= 1.5; // enrage: strikes hit harder/faster
      let breachTarget = null; // null = player
      if (this.combatants.length) {
        const ex = Math.cos(e.angle) * e.dist;
        const ez = Math.sin(e.angle) * e.dist;
        let tx = this.player.x; let tz = this.player.z;
        let bestD = Math.hypot(tx - ex, tz - ez);
        for (const c of this.combatants) {
          if (c.kind !== 'ai' || !c.alive) continue;
          const d = Math.hypot(c.x - ex, c.z - ez);
          if (d < bestD) { bestD = d; tx = c.x; tz = c.z; breachTarget = c; }
        }
        if (bestD > 0.01) {
          const step = Math.min(sp * dt, bestD);
          const nx = ex + ((tx - ex) / bestD) * step;
          const nz = ez + ((tz - ez) / bestD) * step;
          e.dist = Math.hypot(nx, nz);
          e.angle = Math.atan2(nz, nx);
        }
      } else {
        e.dist -= sp * dt;
      }
      if (e.staggerT > 0) {
        e.staggerT -= dt;
        if (e.staggerT <= 0) e.staggered = false;
      }
      if (e.hitFlash > 0) e.hitFlash -= dt;
      // champion enrage below 25% health
      if (e.type === 'champion' && !e.enraged && e.hp <= e.maxHp * 0.25) {
        e.enraged = true;
        this._bossEnraged = true;
        this.emit('enrage', { id: e.id });
      }
      const breachX = breachTarget ? breachTarget.x : this.player.x;
      const breachZ = breachTarget ? breachTarget.z : this.player.z;
      const breachD = Math.hypot(Math.cos(e.angle) * e.dist - breachX, Math.sin(e.angle) * e.dist - breachZ);
      if (breachD <= 2.2 || (!this.combatants.length && e.dist <= 2.2)) {
        this.enemies = this.enemies.filter((x) => x.id !== e.id);
        if (breachTarget) {
          breachTarget.hitFlash = 0.25;
          damageCreature(breachTarget, e.type === 'champion' ? 68 : 34);
          if (breachTarget.hp <= 0) this._downCombatant(breachTarget, null);
        } else {
          // the champion hits twice as hard when she breaks through
          this.hurtPlayer(e.type === 'champion' ? 2 : 1);
        }
        this.emit('breach', { type: e.type, target: breachTarget ? breachTarget.id : 'player' });
      }
    }

    // effects age out
    for (const fx of this.effects) fx.t += dt;
    this.effects = this.effects.filter((fx) => fx.t < fx.ttl);

    this.emit('ui');
  }
}
