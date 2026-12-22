'use client';

// MIDDLE-EARTH — six free-roam pods + the Hunt campaign.
// Modes: menu | map | zone.
// map  -> the Map of Middle-earth: pod cards at galaxy-card standard
//         (mode choice 🎯 Missions / 🧭 Free Roam per pod, mission
//         lists with completion marks) + the campaign card (orc
//         kills per pod and in total, the Saruman gate, the finale).
// zone -> buildZone(THREE, PODS[id], T, opts): walk the pod with
//         the walker pinned to the analytic ground (snapY), hunt
//         its orc war-bands with blade and bow, and — in Rohan,
//         once the gate opens — face Saruman at Isengard.

import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { guardCanvasContext } from '../../lib/scene-context-guard.js';
import { buildZone } from './zone';
import * as T from './textures';
import * as DATA from './data';
import { podGraphic, neutralGraphic } from '../../lib/middle-earth/menu-graphics.js';
import { PLAYABLE, PLAYABLE_ORDER, buildFigure } from './characters.js';
import {
  createCampaign, loadCampaign, saveCampaign, recordKill, gateOpen,
  gateProgress, completeSaruman, claimReward, applyLootToRecord,
  applyRewardToRecord, heatOf, setHeat, cutHeatOnDeath,
  recordGuardianKill, recordMoriaWall, completeMorgoth, openMorgoth, claimRing,
  setRingEnabled, selectRing, lightsaberItemInput,
} from './campaign';
import { heatLevel } from './hunt.js';
import { isFxEnabled, setFxEnabled } from '@/lib/fx';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import { createSoundEngine } from '@/lib/sound/engine';
import { SEED_PROFILES } from '@/lib/sound/seed-profiles';
import {
  MIDDLEEARTH_SOUND_PROFILES,
  MIDDLEEARTH_AMBIENT_ID,
  MIDDLEEARTH_STEP_STRIDE,
  stepProfileId,
} from '@/lib/middleearth/sounds';
import {
  createHunter, stepHunter, hurtHunter, reviveHunter,
  strike, damageOrc, alertBand, aimYawFromWalker,
  mulberry32, BLADE, CROSSBOW,
} from './orcs';
import {
  createMarket, loadMarket, saveMarket, recordMarketForge,
  marketRecipes, marketAffordability,
  SHIELD_TIERS,
  MARKET_MATERIALS,
} from './market';
import { damageBoss, bossSlowFactor, bossPhase } from './boss';
import { damageDragon } from './dragons';
import { damageMorgoth, morgothPhase } from './morgoth';
import { orcLifeFor, bossLifeFor, dragonLifeFor, guardianLifeFor, morgothLifeFor } from './operators.js';
import { guardianKillCount, guardiansAllDead, GUARDIAN_COUNT, guardianTasks } from './guardians.js';
import { CHEST_PLACEMENTS, chestSpotForRing } from './chest-placements.js';
import { chestEyeTarget } from './reveal.js';
import { seatTrainingPortal, isInsideTrainingPortal, TRAINING_PORTAL_RANGE_M } from './training-portal.js';
import { hasPickaxe, pickaxeTask } from '../../lib/backpack/pickaxe.js';
import {
  storeMoriaPickaxeReturn, readMoriaPickaxeReturn, clearMoriaPickaxeReturn,
  isMoriaWallId, moriaWallRingId, moriaWallReturnSpot, shouldShowPickaxePortal,
  PICKAXE_PORTAL_KICKER, PICKAXE_PORTAL_TITLE, pickaxePortalBody,
  PICKAXE_PORTAL_AGREE_LABEL, PICKAXE_PORTAL_DECLINE_LABEL,
  PICKAXE_PORTAL_TRIGGER_R_M,
} from './pickaxe-portal.js';
import { useRouter } from 'next/navigation';
import { vitalsNow, vitalsDamage, vitalsHeal, vitalsRefillShield } from '@/lib/vitals/bridge';
import { ringDef, ringItemInput, invisibilityActive, activeAbilities, ringEffectsOfState, resolveIncomingHit, scaleLoot, senseReading, RING_COUNT } from './rings.js';
import { VOLCANO_DOOR_HOME, VOLCANO_FORGE_HOME, ARENA } from './volcano.js';
import { RETICLE_BY_CLASS, equippedDamageForSlot, equippedReticleForSlot, equippedWeaponEntry, weaponHand, lightsaberEntry, setActiveWeapon, addItem, addRingItem, countItem } from '../../lib/backpack/backpack.js';
import {
  cgiForWeapon, rangedFiringFor, meleeFiringFor,
  spawnProjectile, stepProjectile,
  buildProjectileMesh, buildSwingArc, buildMuzzleFlash,
  buildBreathCone, dragonWindupOutcome,
  loadWeaponGroup, mountWeaponInHand, mountWeaponSheathed,
} from '../../lib/weapons/cgi.js';
import { getBackpackRecord, updateBackpack, useBackpack, flushBackpack, replaceBackpackRecord } from '../../lib/backpack/store.js';
import { spawnCompanion, updateCompanions, removeCompanion, hasCompanion } from '../../lib/dino-companion.js';
import { isDinoItem, dinoIdOf, dinoDisplayName, DINO_STATE_OUT, DINO_STATE_PACK, setDinoItemState } from '../../lib/earth2/breeding.js';
import { levelOf, xpOf, setDinoXp, xpForKill, XP_PER_HIT, XP_ASSIST } from '../../lib/dino-xp.js';
import BackpackHud from '@/components/backpack/BackpackHud';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { useOrbDock } from '@/components/world/useOrbDock';
import { createWalker, stepWalker, applyLook, resolveColliders, clampBounds } from '@/lib/world/walk-controls';
import { reportDecayPosition } from '@/lib/anti-life/lingering';
import { followCameraPose } from '@/lib/world/follow-camera';
import { goalArrowDeg } from './goal-compass';
import {
  heroMotionPose, heroPhaseRate, heroSeatPose, horseGallopPose, gallopPhaseRate,
  blendPoses, MOUNT_BLEND_S, shouldTuckMissionCard, MISSION_RETUCK_AFTER_S,
} from './figure-motion';
import {
  RIDE_SPEED_MPS, nearestHorseInRange, riderSeatOffsetY,
  dismountSpot, horseYawForWalker,
} from './riding';
import { createKeyInput, attachDragLook } from '@/lib/world/walk-input';
import { firstConnectedPad, newlyPressedButtons, pressedButtonSet, triggerRisingEdge, triggerValue, GAMEPAD_BUTTONS } from '@/lib/gamepad';
import ControlsCore from '@/components/world/ControlsCore'; // universal controls (Dec 21 2026): old joystick deleted
import AttackOrbCombat from '@/components/combat/AttackOrbCombat';
import { useCombatMode, combatHudProps } from '@/components/combat/useCombatMode';
import { gaitForSpeed, gaitPhaseRate, horseGaitPose, horseSummonSpot, nextGaitSpeed, GAIT_SPEEDS } from '@/lib/horse/gait';
import { createElementDropField } from '@/lib/creatures/drop-field';
import { createTravellingEmbodiment } from '@/lib/characters/travelling-embodiment';
import {
  nextCombo, comboDamage, builtinStrikeDamage, isBuiltinStrike,
} from '@/lib/combat/martial-arts';

const BANNER_CLEAR = 'max(3.5rem, calc(env(safe-area-inset-top) + 3rem))';
const BOTTOM_CLEAR = 'max(1.5rem, calc(env(safe-area-inset-bottom) + 1rem))';
const CARD_CLEAR = 'max(7.5rem, calc(env(safe-area-inset-bottom) + 6.5rem))';
const GOLD = '#d8b25c';
// Menu background video (Merlin, Nov 26): the Misty Mountains valley
// from the house Middle-earth art, animated into a slow 10 s drift
// loop — muted, looped, inline, autoplay. It plays behind the menu
// and map screens only (never in a zone, where the 3D canvas owns
// the screen), full-bleed under the menu scrims; the static valley
// art is the poster/fallback if the video cannot play. The file is
// a binary: it ships by git push, never the contents-API push.
const MENU_BG_VIDEO = '/videos/middle-earth/menu-bg.mp4';
const MENU_BG_POSTER = '/art/middle-earth/middle-earth.jpg';
// Orb sizes for the shared dock (lib/world/orb-dock.js): the weapon
// orbs are the plain 56 px OrbButton circles.
const ME_ORB_SIZES = { melee: 56, ranged: 56 };

function readProgress() {
  try { return DATA.loadProgress() || DATA.createProgress(); } catch { return DATA.createProgress(); }
}
function readCampaign() {
  try { return loadCampaign() || createCampaign(); } catch { return createCampaign(); }
}

export default function MiddleEarthPage() {
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const contextGuardRef = useRef(null);
  const joyRef = useRef({ x: 0, y: 0 });
  /* Touch action buttons: sprint held + jump edge, read by the
   * frame loop (keyboard state stays the desktop path). */
  const touchRef = useRef({ sprint: false, jump: false });
  /* The zone's strike, so the on-screen Strike button can call it:
   * assigned inside the zone effect, reset to a noop on cleanup. */
  const strikeRef = useRef(() => {});
  // UNIVERSAL ATTACK ORB (Merlin, Dec 16): the old Strike button is
  // retired; the perfected universal orb (combo/heavy/guard/saber
  // abilities) drives the same strike path with its profile, so
  // what the UI says is what the weapon does.
  const combat = useCombatMode({
    realm: 'middle-earth',
    onFire: (profile) => strikeRef.current(profile),
    onJump: () => { touchRef.current.jump = true; },
  });
  /* Mission-card tuck, round 2: the tuck is a function of the mission
   * clock (the one clock proven to advance in real play), not a
   * one-shot timer — the round-1 timer never landed in production
   * (the full card stayed up for a whole 3-minute session). This ref
   * holds the mission seconds when the player last tapped the tucked
   * chip open; -RETUCK means "never expanded". */
  const missionHudExpandRef = useRef(-MISSION_RETUCK_AFTER_S);
  const goalHudRef = useRef('');
  const toastTimer = useRef(null);
  const introRef = useRef(false);
  const hunterRef = useRef(null);
  // DINO COMPANIONS (Merlin, 2026-11-14): raised dinos ride the
  // backpack across realms — the zone spawns 'out' dinos beside
  // the walker and follows them; the HUD summons/recalls through
  // dinoApiRef (the scene lives in the zone effect).
  const companionsRef = useRef([]);
  const dinoApiRef = useRef(null);
  const weaponRef = useRef('melee');
  const heroRef = useRef(null);
  // The backpack's equipped weapon, read at strike time (a ref so
  // the zone's tap closure never goes stale on a mid-hunt equip).
  const pack = useBackpack();
  const equippedRef = useRef(null);
  useEffect(() => { equippedRef.current = equippedWeaponEntry(pack); }, [pack]);
  const playerFigRef = useRef(null);
  /* TRAVELLING CHARACTER (Merlin, Dec 21 2026): who you leave
   * Skyscraper as is who you play as here — the zone effect owns
   * the adapter; the CHARACTER orb forwards picks to it. */
  const travellerRef = useRef(null);
  /* The hero's in-hand weapon mount, assigned in the zone effect:
   * { swap } re-mounts when the pack or the hand changes. */
  const handWeaponRef = useRef(null);
  const playerSwingRef = useRef(0);
  /* Strike motion: which hand swung (the raise reads differently for
   * a staff blast than for a blade), the walk-cycle phase, and the
   * last frame's feet position for real travel speed. */
  const playerSwingKindRef = useRef('melee');
  const walkPhaseRef = useRef(0);
  const prevPlayerRef = useRef(null);
  const senseFrameRef = useRef(0);
  const huntHudRef = useRef(-1);
  const missionKillsRef = useRef(0);
  const lootRngRef = useRef(null);
  const campaignRef = useRef(null);
  const bossHudRef = useRef('');
  const elapsedMirror = useRef(0);
  const respawnRef = useRef(() => {});
  const beatOverlayRef = useRef(false);
  const fallenRef = useRef(false);
  const finaleRef = useRef(false);
  /* the sacrifice overlays pause the frame loop like the others */
  const sacrificeOverlayRef = useRef(false);
  const sacrificeWakeRef = useRef(false);
  /* HORSES RIDEABLE (Merlin, Nov 15 ~00:57): Rohan's horses mount.
   * rideRef is the frame loop's truth ({ horse } while mounted);
   * the blend eases the hero between the walk pose and the seat
   * pose over MOUNT_BLEND_S so mounting never snaps. */
  const rideRef = useRef(null);
  const ridePhaseRef = useRef(0); // gallop-cycle phase, radians
  const rideBlendRef = useRef(0); // 0 = walk pose, 1 = seat pose
  const seatHeightRef = useRef(0); // saddle height above ground, metres
  const mountPromptRef = useRef(null); // horse id with a live prompt
  const rideApiRef = useRef(null); // { mountPrompted, dismount } for the buttons
  /* GONDOR + MORDOR refs: the live zone (cross-effect calls),
   * the ring's live invisibility (read by the frame loop for
   * ghosting), the Morgoth/interior/prompt mirrors, and the
   * zone-effect callables the overlays need (sacrifice + wake). */
  const zoneRef = useRef(null);
  // Persistence seat: the live zone walker + its pod, and the last
  // pose snapshot taken at zone teardown (pod switches replace the
  // walker before the old adapter unregisters, so the unregister
  // save reads the snapshot, never the new pod's spawn).
  const mePoseRef = useRef(null);
  const meLastPoseRef = useRef(null);
  const invisibleRef = useRef(false);
  const ghostAppliedRef = useRef(false);
  /* RING POWERS (Merlin, Nov 28): the stoneward's last spent
   * blow, the second wind's once-per-visit, the Stoneheart
   * bonus last seen (its heal-on-equip delta), and the sense
   * line's last reading — session
   * state, never persisted; a new visit starts them fresh. */
  const wardLastRef = useRef(null);
  const secondWindUsedRef = useRef(false);
  const maxHpBonusPrevRef = useRef(0);
  const ringSenseRef = useRef('');
  const morgothHudRef = useRef('');
  const interiorHudRef = useRef(null);
  const promptRef = useRef(null);
  const promptActionRef = useRef(() => {});
  const trainingPortalRef = useRef(null); // { group, seat } | null — the summoned doorway
  const trainingPortalApiRef = useRef(null); // { summon, dismiss } — set by the zone effect
  const [trainingPortalUp, setTrainingPortalUp] = useState(false);
  const pickaxePortalRef = useRef(null); // { group, seat, wallId } | null — the summoned Mars 2 doorway
  const pickaxePortalApiRef = useRef(null); // { summon } — set by the zone effect
  const [pickaxePortalOverlay, setPickaxePortalOverlay] = useState(null); // { wallId, ringName } | null — the no-pickaxe dialog
  const pickaxePortalOverlayRef = useRef(false);
  const router = useRouter();
  const sacrificeRef = useRef(() => {});
  const wakeRef = useRef(() => {});

  const [mode, setMode] = useState('menu'); // menu | map | zone
  const [podId, setPodId] = useState(null);
  const [entry, setEntry] = useState(null); // {kind:'mission',missionId} | {kind:'roam'}
  const [selectedId, setSelectedId] = useState(null);
  const [progress, setProgress] = useState(readProgress);
  const [campaign, setCampaign] = useState(readCampaign);
  const [toast, setToast] = useState('');
  const [intro, setIntro] = useState(false);
  const [beatState, setBeatState] = useState(null); // { reached, total } travel | { kills, need } hunt
  const [beatOverlay, setBeatOverlay] = useState(false);
  const [finishInfo, setFinishInfo] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [weapon, setWeapon] = useState('melee'); // melee | ranged
  // Orb dock (Merlin, Nov 16 ~02:42 — the Middle-earth mirror of the
  // Hollow Earth / Jupiter 2 treatment): the melee + ranged orbs are
  // free-floating and draggable; their spots persist per user under
  // `olympus:middle-earth:orb-dock:v1` (lib/world/orb-dock.js). The
  // action column (Strike/Jump/Sprint) keeps its mid-right home,
  // untouched by this pass; the backpack keeps its own dock.
  const dock = useOrbDock('middle-earth', ME_ORB_SIZES);
  const [huntHud, setHuntHud] = useState(null); // { heat, level }
  const [senseHud, setSenseHud] = useState('');
  const [bossHud, setBossHud] = useState(null); // { hp, maxHp, phase, state }
  const [fallen, setFallen] = useState(false);
  const [finaleOverlay, setFinaleOverlay] = useState(false);
  const [roamCard, setRoamCard] = useState(true);
  const [webglFail, setWebglFail] = useState(false);
  /* Mission card law (fix, 2026-10-25): full card on entry, then it
   * tucks to one line so it stops covering the hero's head and the
   * hunt readout; tapping the tucked chip opens it again. */
  const [missionHudCollapsed, setMissionHudCollapsed] = useState(false);
  /* First-entry strike hint: shown until the first strike or 8 s. */
  const [showStrikeHint, setShowStrikeHint] = useState(false);
  /* Goal compass: the active travel goal's label, distance, arrow. */
  const [goalHud, setGoalHud] = useState(null);
  const [sprintHeld, setSprintHeld] = useState(false);
  /* Mount prompt (nearest horse in range) and mounted state —
   * React mirrors of rideRef/mountPromptRef, for the buttons. */
  const [mountPrompt, setMountPrompt] = useState(null); // { id, name } | null
  const [mounted, setMounted] = useState(null); // { id, name } | null
  // Camera: 3rd person default (Merlin, Dec 16), toggle to 1st.
  const [viewMode, setViewMode] = useState('third');
  const viewModeRef = useRef('third');
  useEffect(() => { viewModeRef.current = viewMode; }, [viewMode]);
  // Dragon HP bar (Merlin, Dec 16): last dragon/guardian struck.
  const [dragonHud, setDragonHud] = useState(null);
  const dragonHudTimer = useRef(null);
  // Horse gait speed control (walk/trot/gallop), frame-loop truth.
  const gaitSpeedRef = useRef(GAIT_SPEEDS.gallop);
  const [gaitLabel, setGaitLabel] = useState('gallop');
  /* GONDOR + MORDOR (Merlin, Nov 27): the duel bar, the
   * interior chip, the one generic proximity prompt (chests /
   * forge / lava lake share it — one orb, dynamic label), and
   * the sacrifice overlays (confirm, then the wake below). */
  const [morgothHud, setMorgothHud] = useState(null); // { hp, maxHp, phase, state }
  const [interiorHud, setInteriorHud] = useState(null); // 'hall' | 'tunnel' | 'chamber' | 'arena' | 'cave' | null
  const [ringPrompt, setRingPrompt] = useState(null); // { id, label, aria } | null
  const [sacrificeOverlay, setSacrificeOverlay] = useState(false);
  const [sacrificeWake, setSacrificeWake] = useState(false);

  // Sounds (Dec 4, 2026): real recordings through the shared engine.
  // One engine for the page (menu + zone); the zone effect plays
  // through it with the walker's position, so distance falloff +
  // stereo pan do the work. The ambient bed starts on zone entry
  // (free roam) or on Begin (missions) — never over the intro.
  const soundRef = useRef(null);
  const soundLogRef = useRef([]);
  const [muted, setMuted] = useState(false);
  function meSfxUi(id) {
    const sound = soundRef.current;
    if (!sound) return { played: false, reason: 'no-engine' };
    const res = sound.playSound(id, null, null, null);
    soundLogRef.current.push({ id, played: res.played, reason: res.reason, dist: null });
    if (soundLogRef.current.length > 50) soundLogRef.current.shift();
    return res;
  }
  const toggleMute = useCallback(() => {
    // One mute: the launcher-wide "Sound & vibration" setting; the
    // engine is kept in step so its recordings mute with everything.
    setFxEnabled(!isFxEnabled());
    const m = !isFxEnabled();
    soundRef.current?.setMuted(m);
    setMuted(m);
    if (!m) meSfxUi('middleearth-ui-tap'); // unmuting taps back, so the user hears it worked
  }, []);
  /* THE SHIRE MARKET (Merlin, Nov 30): the market record
   * (shield tier + forged counts) lives in localStorage, the
   * campaign pattern — per user, no new SQL. marketRef mirrors
   * the state for the zone effect's closures, the campaign
   * pattern. */
  const [market, setMarket] = useState(() => { try { return loadMarket(); } catch { return createMarket(); } });
  const marketRef = useRef(market);
  const [marketOpen, setMarketOpen] = useState(false);
  const [marketGold, setMarketGold] = useState(null); // live gold, fetched on open
  const [marketBusy, setMarketBusy] = useState(null); // recipeId forging now, or null
  const [marketError, setMarketError] = useState(null);
  const marketOverlayRef = useRef(false);
  /* No local shield pool (Merlin, Dec 21 2026): the shield is
   * the universal vitals shield. Forging a Warden's Shield tier
   * refills that pool; the root VitalsHud shows it. */

  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2800);
  }, []);

  /* THE SHIRE MARKET — open, close, forge (Merlin, Nov 30). The
   * forge is a server trade (POST /api/middle-earth/forge):
   * gold debits from the ledger, loot leaves the server pack,
   * the weapon shelves there; the shield tier comes back and is
   * saved to the device-local market record. */
  const openMarket = useCallback(async () => {
    marketOverlayRef.current = true;
    setMarketError(null);
    setMarketOpen(true);
    setMarketGold(null);
    try {
      const { supabase } = await import('@/lib/supabase');
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return; // guest: gold unknown; the forge says so
      const res = await fetch('/api/economy/balance', {
        headers: { Authorization: `Bearer ${session.access_token}` },
        cache: 'no-store',
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data && typeof data.gold === 'number') setMarketGold(data.gold);
    } catch { /* gold stays unknown — the forge still prices it */ }
  }, []);
  const closeMarket = useCallback(() => {
    marketOverlayRef.current = false;
    setMarketOpen(false);
  }, []);
  const forgeRecipe = useCallback(async (recipe) => {
    if (!recipe || marketBusy) return;
    setMarketBusy(recipe.id);
    setMarketError(null);
    try {
      await flushBackpack(); // close the 800 ms write-back gap
      const res = await fetch('/api/middle-earth/forge', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          recipeId: recipe.id,
          idemKey: `me-forge-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`,
          shieldTier: marketRef.current ? marketRef.current.shieldTier : 0,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.ok) {
        setMarketError(data && data.error ? data.error : 'The forge could not take that trade.');
        return;
      }
      if (data.backpack) replaceBackpackRecord(data.backpack);
      const next = recordMarketForge(marketRef.current, recipe);
      setMarket(next);
      saveMarket(next);
      if (recipe.kind === 'shield') {
        const v = vitalsRefillShield();
        showToast(v.maxShield > 0
          ? `🛡 ${recipe.name} — yours. Your universal shield is refilled.`
          : `🛡 ${recipe.name} forged — but no shield to refill yet: mine a shield upgrade underground in Omega Tower.`);
      } else {
        showToast(`⚔ ${recipe.name} forged — find it in your backpack.`);
      }
      if (typeof data.goldBalance === 'number') setMarketGold(data.goldBalance);
    } catch {
      setMarketError('The forge could not be reached. Try again.');
    } finally {
      setMarketBusy(null);
    }
  }, [marketBusy, showToast]);

  useEffect(() => { introRef.current = intro; }, [intro]);
  useEffect(() => { campaignRef.current = campaign; }, [campaign]);
  useEffect(() => { marketRef.current = market; }, [market]);
  useEffect(() => { weaponRef.current = weapon; }, [weapon]);

  // Sound engine: created once on mount; the menu taps play through
  // it, the zone effect plays through it too (soundRef).
  useEffect(() => {
    const sound = createSoundEngine({ profiles: [...SEED_PROFILES, ...MIDDLEEARTH_SOUND_PROFILES] });
    sound.setMuted(!isFxEnabled());
    soundRef.current = sound;
    try {
      window.__middleEarthSound = { engine: sound, log: soundLogRef.current };
      setMuted(!isFxEnabled());
    } catch { /* probe hook is best-effort */ }
    return () => {
      sound.stopLoop(MIDDLEEARTH_AMBIENT_ID);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /* A mid-hunt equip (or hand swap) re-mounts the hero's weapon:
   * the zone effect owns the scene, this only asks it to swap. */
  useEffect(() => {
    if (handWeaponRef.current) handWeaponRef.current.swap();
  }, [pack, weapon]);
  /* The Gondor ring, flipped live: the zone's senses read it
   * through setInvisible, and the frame loop ghosts the figure
   * off invisibleRef (the zone effect owns the figure). The
   * other ring powers ride the same effect — foresight,
   * shadowstep's sight range, and command's hold on the
   * hunting parties flip live in the zone. Stoneheart's old
   * +50 local max HP is gone with every localized pool
   * (Dec 21 2026): equipping it now HEALS the universal pool
   * by the bonus instead of raising a Middle-earth-only max. */
  useEffect(() => {
    invisibleRef.current = invisibilityActive(campaign.rings);
    const fx = ringEffectsOfState(campaign.rings);
    if (zoneRef.current) {
      zoneRef.current.setInvisible(invisibleRef.current);
      if (zoneRef.current.setForesight) zoneRef.current.setForesight(fx.foresight);
      if (zoneRef.current.setSightMult) zoneRef.current.setSightMult(fx.sightMult);
      if (zoneRef.current.setCommand) zoneRef.current.setCommand(fx.command);
    }
    const hunter = hunterRef.current;
    if (hunter && hunter.alive && fx.maxHpBonus > maxHpBonusPrevRef.current) {
      vitalsHeal(fx.maxHpBonus - maxHpBonusPrevRef.current);
    }
    maxHpBonusPrevRef.current = fx.maxHpBonus;
  }, [campaign]);
  useEffect(() => { elapsedMirror.current = elapsed; }, [elapsed]);
  useEffect(() => { beatOverlayRef.current = beatOverlay; }, [beatOverlay]);
  useEffect(() => { fallenRef.current = fallen; }, [fallen]);
  useEffect(() => { finaleRef.current = finaleOverlay; }, [finaleOverlay]);
  useEffect(() => { sacrificeOverlayRef.current = sacrificeOverlay; }, [sacrificeOverlay]);
  useEffect(() => { sacrificeWakeRef.current = sacrificeWake; }, [sacrificeWake]);
  useEffect(() => { pickaxePortalOverlayRef.current = !!pickaxePortalOverlay; }, [pickaxePortalOverlay]);
  useEffect(() => { marketOverlayRef.current = marketOpen; }, [marketOpen]);

  const pod = podId ? DATA.PODS[podId] : null;
  const activeMission = useMemo(() => {
    if (!pod || !entry || entry.kind !== 'mission') return null;
    return (pod.missions || []).find((m) => m.id === entry.missionId) || null;
  }, [pod, entry]);

  /* Free-roam banner law (house): full card on entry, fades after
   * ~6 s of exploring to a small persistent mode chip. */
  useEffect(() => {
    if (mode !== 'zone' || !entry || entry.kind !== 'roam') return undefined;
    setRoamCard(true);
    const t = setTimeout(() => setRoamCard(false), 6000);
    return () => clearTimeout(t);
  }, [mode, entry]);

  /* Zone-entry HUD timers: the strike hint fades after ~8 s (or on
   * the first strike). The mission card's tuck is NOT timed here
   * anymore — round 2 drives it from the mission clock (see the
   * clock effect), because the round-1 one-shot tuck timer never
   * landed in real play. */
  useEffect(() => {
    if (mode !== 'zone' || !entry) return undefined;
    setMissionHudCollapsed(false);
    setShowStrikeHint(true);
    const t2 = setTimeout(() => setShowStrikeHint(false), 8000);
    return () => {
      clearTimeout(t2);
    };
  }, [mode, entry]);

  /* Re-opening the tucked mission card: the clock rule re-tucks it
   * after the re-tuck window (see shouldTuckMissionCard). */
  const expandMissionHud = useCallback(() => {
    setMissionHudCollapsed(false);
    missionHudExpandRef.current = elapsedMirror.current;
  }, []);

  /* Mission clock (par is a soft clock — a verdict, never a gate).
   * The interval also owns the mission-card tuck (round 2): the
   * card tucks once the clock passes the tuck time, and stays open
   * for the re-tuck window after the player taps it open. Driven
   * by the clock rather than a one-shot timer, the tuck cannot
   * silently never fire again. */
  useEffect(() => {
    if (mode !== 'zone' || !entry || entry.kind !== 'mission' || intro || beatOverlay || fallen) return undefined;
    const started = Date.now() - elapsed * 1000;
    const iv = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000);
      setElapsed(s);
      if (shouldTuckMissionCard(s, missionHudExpandRef.current)) setMissionHudCollapsed(true);
    }, 500);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, entry, intro, beatOverlay, fallen]);

  const hero = PLAYABLE[DATA.heroOf(progress)] || PLAYABLE.ranger;

  const enterPod = useCallback((id, ent) => {
    soundRef.current?.unlock();
    meSfxUi('middleearth-ui-tap');
    setPodId(id);
    setEntry(ent);
    setBeatOverlay(false);
    setFinishInfo(null);
    setElapsed(0);
    setBeatState(null);
    setBossHud(null);
    bossHudRef.current = '';
    setMorgothHud(null);
    morgothHudRef.current = '';
    setInteriorHud(null);
    interiorHudRef.current = null;
    setRingPrompt(null);
    promptRef.current = null;
    setSacrificeOverlay(false);
    setSacrificeWake(false);
    setFallen(false);
    setHuntHud(null);
    setSenseHud('');
    setGoalHud(null);
    goalHudRef.current = '';
    missionKillsRef.current = 0;
    /* a new visit starts the ring session state fresh: the
     * second wind is unspent and the stoneward is ready. */
    secondWindUsedRef.current = false;
    wardLastRef.current = null;
    ringSenseRef.current = '';
    /* Health/shield are the universal vitals pool — a visit
     * neither resets nor refills them (createHunter only
     * respawns the pool if the player arrives dead). */
    hunterRef.current = createHunter();
    heroRef.current = hero;
    missionHudExpandRef.current = -MISSION_RETUCK_AFTER_S;
    setMarketOpen(false);
    marketOverlayRef.current = false;
    setMarketError(null);
    setIntro(ent.kind === 'mission');
    setMode('zone');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hero]);

  /* THE PICKAXE RETURN (Merlin, Nov 29 ~20:30): a user who came
   * back from Mars 2 through the pickaxe portal lands in Moria at
   * the wall they left from — straight into Rivendell free roam,
   * no menu stop. The zone effect consumes the record at walker
   * creation (single-use); a missing or invalid record changes
   * nothing. */
  useEffect(() => {
    let wallId = null;
    try { wallId = readMoriaPickaxeReturn(window.sessionStorage); } catch { wallId = null; }
    if (wallId && isMoriaWallId(wallId)) enterPod('rivendell', { kind: 'roam' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------- the zone ---------------- */
  useEffect(() => {
    if (mode !== 'zone' || !pod || !entry) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let cancelled = false;
    let renderer = rendererRef.current;
    if (!renderer) {
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      } catch (e) {
        setWebglFail(true);
        return undefined;
      }
      rendererRef.current = renderer;
      contextGuardRef.current = guardCanvasContext(canvas, { label: 'MIDDLE EARTH' });
    }

    const scene = new THREE.Scene();
    const dropField = createElementDropField(THREE, scene, 'middle-earth',
      (d) => showToast(`+${d.qty} Earth Essence`));
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 2500);
    camera.rotation.order = 'YXZ';

    const resize = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setSize(w, h, false);
      renderer.setPixelRatio(dpr);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    const hunter = hunterRef.current || createHunter();
    hunterRef.current = hunter;
    lootRngRef.current = mulberry32(((pod.seed >>> 0) ^ ((campaignRef.current ? campaignRef.current.totalKills : 0) * 7919)) >>> 0);

    const mission = entry.kind === 'mission'
      ? (pod.missions || []).find((m) => m.id === entry.missionId) || null : null;
    const huntNeed = mission && mission.hunt ? mission.hunt.count : 0;
    if (huntNeed) setBeatState({ kills: 0, need: huntNeed });

    let zone = null;
    let missionDone = false;

    const finishMission = () => {
      if (missionDone || cancelled || !mission) return;
      missionDone = true;
      try {
        const np = DATA.completeMission(progress, pod.id, mission.id);
        DATA.saveProgress(np);
        setProgress(np);
      } catch { /* storage may be unavailable */ }
      setFinishInfo({ seconds: elapsedMirror.current, par: mission.par || null });
      setBeatOverlay(true);
      sfxUi('middleearth-mission-complete');
    };

    /* RING POWERS (rings.js): the live abilities, read fresh
     * from the campaign ref at every choke point — the ref is
     * the truth, so a toggle mid-fight takes effect at once. */
    const ringFx = () => ringEffectsOfState(campaignRef.current.rings);
    /* the Wraith's ring: every kill heals the universal pool. */
    const healOnKill = () => {
      const fx = ringFx();
      if (!fx.healOnKill || !hunter.alive) return;
      vitalsHeal(fx.healOnKill);
    };
    /* the Ambition ring: companion XP doubles — one choke point
     * for every awardXp in this effect. */
    const awardXpScaled = (handle, n) => {
      if (!handle) return;
      handle.awardXp(Math.max(1, Math.round(n * ringFx().xpMult)));
    };

    const onOrcKilled = (orc, loot, lifeLine) => {
      sfx('middleearth-kill', { x: orc.x, z: orc.z });
      dropField.spawn(orc.x, zone ? zone.groundHeight(orc.x, orc.z) : 0, orc.z, `orc-${orc.id || ''}`);
      let nc = recordKill(campaignRef.current, pod.id);
      // the gate may open mid-roam — wake the vale live
      if (zone && zone.hunt.boss && zone.hunt.boss.state === 'dormant' && gateOpen(nc)) {
        zone.hunt.boss.state = 'ready';
        showToast('⚔ The gate is met — Saruman waits at Isengard (Rohan).');
      }
      campaignRef.current = nc;
      saveCampaign(nc);
      setCampaign(nc);
      healOnKill();
      /* the Hoard ring: loot from the kill doubles (materials
       * only — weapons stay one of a kind). */
      loot = scaleLoot(loot, ringFx().lootMult);
      if (Array.isArray(loot) && loot.length) {
        try { updateBackpack((rec) => applyLootToRecord(rec, loot)); } catch { /* pack unavailable */ }
        const names = loot.map((l) => (l.weapon ? l.weapon.name : `${l.name} ×${l.qty}`)).join(', ');
        showToast(`Loot: ${names}` + (lifeLine ? ` · ${lifeLine}` : ''));
      } else if (lifeLine) {
        showToast(lifeLine);
      }
      if (mission && mission.hunt && !missionDone) {
        missionKillsRef.current += 1;
        setBeatState({ kills: missionKillsRef.current, need: huntNeed });
        if (missionKillsRef.current >= huntNeed) finishMission();
      }
    };

    /* A dragon kill: loot to the backpack + the Remains toast,
     * through the SAME path as an orc kill — but it is NOT a
     * campaign kill (no recordKill, no Saruman-gate progress,
     * no mission hunt count): dragons are a hunt of their own. */
    const onDragonKilled = (dragon, loot, lifeLine) => {
      sfx('middleearth-dragon-roar', { x: dragon.x, z: dragon.z });
      dropField.spawn(dragon.x, zone ? zone.groundHeight(dragon.x, dragon.z) : 0, dragon.z, 'dragon', true);
      healOnKill();
      /* the Hoard ring: loot from the kill doubles (materials
       * only — weapons stay one of a kind). */
      loot = scaleLoot(loot, ringFx().lootMult);
      if (Array.isArray(loot) && loot.length) {
        try { updateBackpack((rec) => applyLootToRecord(rec, loot)); } catch { /* pack unavailable */ }
        const names = loot.map((l) => (l.weapon ? l.weapon.name : `${l.name} ×${l.qty}`)).join(', ');
        showToast(`Loot: ${names}` + (lifeLine ? ` · ${lifeLine}` : ''));
      } else if (lifeLine) {
        showToast(lifeLine);
      }
    };

    const onPlayerHit = (dmg, source, attack) => {
      if (!hunter.alive) return;
      /* RING POWERS (rings.js): dread thins every blow,
       * forgefire halves dragon fire breath, the stoneward
       * turns one blow aside every 20 s, and the second wind
       * spends itself once per visit instead of a death. The
       * blow then lands on the UNIVERSAL vitals pool — its
       * shield absorbs first (the old Warden's Shield local
       * pool is deleted, Dec 21 2026). resolveIncomingHit reads
       * the universal hp+shield as the pool a killing blow must
       * beat. The sacrifice (hurtHunter 9999) never passes
       * through here — a chosen death stays a death. */
      const before = vitalsNow();
      const res = resolveIncomingHit({
        hp: before.hp + before.shield, maxHp: before.maxHp, dmg, attack,
        abilities: activeAbilities(campaignRef.current.rings),
        wardLastMs: wardLastRef.current,
        secondWindUsed: secondWindUsedRef.current,
        nowMs: Date.now(),
      });
      wardLastRef.current = res.wardLastMs;
      if (res.blocked) { showToast('⛰ The Mountain turns the blow aside.'); return; }
      if (res.secondWind) {
        secondWindUsedRef.current = true;
        // Spend the whole universal pool down to exactly 1 HP.
        vitalsDamage(Math.max(0, before.hp + before.shield - 1));
        showToast('🌑 The Long Night holds you — 1 health left.');
        return;
      }
      const died = hurtHunter(hunter, res.dmg);
      const absorbed = before.shield - vitalsNow().shield;
      if (absorbed > 0) showToast(`🛡 The shield takes ${absorbed}.`);
      if (died) {
        if (zone) zone.setPlayerAlive(false);
        if (zone && zone.hunt.boss && zone.hunt.boss.state === 'combat') {
          zone.hunt.boss.state = 'ready';
          zone.hunt.boss.pending = [];
        }
        /* death cuts the meter — the orcs lost your trail */
        const nc = cutHeatOnDeath(campaignRef.current, pod.id);
        campaignRef.current = nc;
        saveCampaign(nc);
        setCampaign(nc);
        setFallen(true);
      }
    };

    /* Enemy bolts (Merlin, Nov 30): a crossbow orc's shot is a
     * REAL projectile — it flies straight from the orc's crossbow
     * toward the walker's chest at fire time, no homing, so a
     * sidestep dodges it. The frame loop steps it and hit-tests
     * the walker. */
    const enemyBolts = []; // { record, built, life, dmg, orc }
    const onOrcBolt = (orc, dmg) => {
      if (!zone || !hunter.alive) return;
      const h = heroRef.current;
      if (!h) return;
      const oy = zone.groundHeight(orc.x, orc.z);
      const origin = [orc.x, oy + 1.3, orc.z];
      const gy = zone.groundHeight(walker.pos.x, walker.pos.z);
      const target = [walker.pos.x, gy + h.height * 0.85, walker.pos.z];
      const dx = target[0] - origin[0], dy = target[1] - origin[1], dz = target[2] - origin[2];
      const len = Math.hypot(dx, dy, dz);
      if (len < 1e-6) return;
      const dir = [dx / len, dy / len, dz / len];
      const firing = { kind: 'crossbow-bolt', speedMps: CROSSBOW.boltSpeedMps, tracerColor: '#ff8c3a', rangeM: len + 6 };
      const record = spawnProjectile(firing, origin, dir, performance.now() / 1000, len + 6);
      const built = buildProjectileMesh(THREE, record);
      scene.add(built.group);
      enemyBolts.push({ record, built, life: (len + 6) / CROSSBOW.boltSpeedMps + 0.1, dmg, orc });
    };

    const onBossEvent = (ev) => {
      if (!ev) return;
      if (ev.type === 'woke') showToast('Saruman the White has turned his eye on you.');
      if (ev.type === 'phase') showToast(ev.phase === 2 ? 'His voice rolls over the vale…' : 'The White Wizard rages!');
      if (ev.type === 'died') {
        healOnKill();
        let nc = completeSaruman(campaignRef.current, Date.now());
        if (!nc.rewardClaimed) {
          try { updateBackpack((rec) => applyRewardToRecord(rec)); } catch { /* pack unavailable */ }
          nc = claimReward(nc);
          showToast('🏆 Saruman has fallen. His staff is yours — find it in your backpack.');
        }
        campaignRef.current = nc;
        saveCampaign(nc);
        setCampaign(nc);
        setFinaleOverlay(true);
        sfx('middleearth-dragon-roar', zonePlayerPos());
      }
    };

    /* A guardian kill: loot to the backpack + the Remains toast,
     * through the SAME path as a dragon kill — but the kill is
     * PERSISTENT (campaign.recordGuardianKill, localStorage, no
     * new SQL) and the zone is told, so the door reads it live.
     * When the tenth falls, the volcano door stands open — the
     * door toast runs last so the loot names are never lost. */
    const onGuardianKilled = (dragon, loot, lifeLine) => {
      sfx('middleearth-dragon-roar', { x: dragon.x, z: dragon.z });
      dropField.spawn(dragon.x, zone ? zone.groundHeight(dragon.x, dragon.z) : 0, dragon.z, `guardian-${dragon.guardianId || ''}`, true);
      const nc = recordGuardianKill(campaignRef.current, dragon.guardianId);
      campaignRef.current = nc;
      saveCampaign(nc);
      setCampaign(nc);
      if (zone) zone.setGuardiansDead(nc.guardians);
      healOnKill();
      /* the Hoard ring: loot from the kill doubles (materials
       * only — weapons stay one of a kind). */
      loot = scaleLoot(loot, ringFx().lootMult);
      /* the kill names its own task (Merlin, Nov 28 ~16:42): each
       * guardian has its own kill task, and the toast ticks it off.
       * The 10/10 toast carries the task line too — showToast
       * replaces, so the task must be composed into the one toast. */
      const done = guardianKillCount(nc);
      const taskLine = `Task done — Slay ${dragon.name || 'the guardian'} (${done}/${GUARDIAN_COUNT})`;
      if (Array.isArray(loot) && loot.length) {
        try { updateBackpack((rec) => applyLootToRecord(rec, loot)); } catch { /* pack unavailable */ }
        const names = loot.map((l) => (l.weapon ? l.weapon.name : `${l.name} ×${l.qty}`)).join(', ');
        showToast(`${taskLine}. Loot: ${names}` + (lifeLine ? ` · ${lifeLine}` : ''));
      } else if (lifeLine) {
        showToast(`${taskLine} · ${lifeLine}`);
      } else {
        showToast(taskLine);
      }
      if (zone && guardiansAllDead(nc)) {
        zone.setVolcanoDoorOpen(true);
        showToast(`🐉 ${taskLine} — the ten guardians are dead, the volcano door stands open.`);
      }
    };

    const onMorgothEvent = (ev) => {
      if (!ev) return;
      if (ev.type === 'woke') showToast('Morgoth rises — the duel is joined.');
      if (ev.type === 'phase') showToast(ev.phase === 2 ? 'The dark ring burns — step clear of the circle…' : 'Morgoth rages in the firelight!');
      if (ev.type === 'died') {
        healOnKill();
        const nc = completeMorgoth(campaignRef.current, Date.now());
        campaignRef.current = nc;
        saveCampaign(nc);
        setCampaign(nc);
        showToast('🏆 Morgoth has fallen. The lava lake waits — the sacrifice is yours to make.');
        sfx('middleearth-dragon-roar', zonePlayerPos());
      }
    };

    /* Door teleports (walk-through, portal-style): the zone
     * reports a door mouth, the page owns the destination. The
     * walker is settled (no jump, no stale travel speed) and
     * the observer follows, so the ground streams under the new
     * feet at once. Doors never fire while mounted — a horse
     * has no business in a hall — or while dead. */
    const teleportWalker = (x, z, yaw, toastMsg) => {
      if (!zone) return;
      walker.pos.x = x; walker.pos.z = z; walker.yaw = yaw;
      walker.jumpY = 0; walker.jumpV = 0; walker.grounded = true;
      prevPlayerRef.current = { x, z };
      zone.setObserver(x, z);
      if (toastMsg) showToast(toastMsg);
    };
    const hasLightsaber = () => {
      try { return !!lightsaberEntry(getBackpackRecord()); } catch { return false; }
    };
    /* Entering the arena with a saber puts it in the hand: the
     * duel is fought with the blade, and the hand mounts on the
     * next pack change (the [pack, weapon] effect). */
    const equipSaber = () => {
      try {
        const rec = getBackpackRecord();
        const entry = lightsaberEntry(rec);
        if (!entry) return;
        setWeapon('melee');
        updateBackpack((r) => setActiveWeapon(r, entry.uid, 'middle-earth'));
      } catch { /* pack unavailable */ }
    };
    const onDoor = (doorId) => {
      if (!zone || !hunter.alive || rideRef.current) return;
      sfxUi('middleearth-portal');
      if (doorId === 'hall-enter') teleportWalker(-1200, -1192, 0, 'The Great Hall of Gondor — the White City within.');
      else if (doorId === 'hall-exit') teleportWalker(0, -100, Math.PI, 'The citadel court.');
      else if (doorId === 'tunnel-enter') teleportWalker(-1179, -1200, -Math.PI / 2, 'The tunnels beneath the White City — your light goes with you.');
      else if (doorId === 'chamber-enter') teleportWalker(-1104, -1200, -Math.PI / 2, 'The chest chamber — something gold waits on the plinth.');
      else if (doorId === 'tunnel-back') teleportWalker(-1109, -1200, Math.PI / 2, 'Back into the tunnels.');
      else if (doorId === 'volcano-enter') {
        const saber = hasLightsaber();
        teleportWalker(1200, 154, 0, saber
          ? 'The mountain’s tip — Morgoth waits. Your lightsaber is in your hand.'
          : 'The mountain’s tip — Morgoth waits. He will not duel the unarmed.');
        if (saber) equipSaber();
      } else if (doorId === 'arena-exit') teleportWalker(188, 125, 0.78, 'The volcano’s shoulder — the ash wind again.');
      else if (doorId === 'shire-tunnel') {
        showToast('The tunnel winds home to the Shire.');
        enterPod('shire', { kind: 'roam' });
      } else if (doorId === 'moria-enter') {
        teleportWalker(-1832, -1800, -Math.PI / 2, 'Moria — the West-gate hall. Your light goes with you.');
      } else if (doorId === 'moria-west-exit') {
        teleportWalker(220, 37, Math.PI / 2, 'The valley again — Rivendell behind you.');
      } else if (doorId === 'moria-to-central') {
        teleportWalker(-1736, -1800, -Math.PI / 2, 'The great hall of Dwarrowdelf.');
      } else if (doorId === 'moria-to-causeway') {
        teleportWalker(-1767, -1800, Math.PI / 2, 'Back along the causeway.');
      } else if (doorId === 'moria-forge-enter') {
        teleportWalker(-1753, -1820, 0, 'The forge hall — the anvils of Moria.');
      } else if (doorId === 'moria-forge-back') {
        teleportWalker(-1753, -1810, Math.PI, 'Back to the great hall.');
      } else if (doorId === 'moria-vault-enter') {
        teleportWalker(-1718, -1800, -Math.PI / 2, 'The treasure vault of Moria.');
      } else if (doorId === 'moria-vault-back') {
        teleportWalker(-1732, -1800, Math.PI / 2, 'Back to the great hall.');
      } else if (doorId === 'moria-mine-enter') {
        teleportWalker(-1753, -1776, Math.PI, 'The deep mine.');
      } else if (doorId === 'moria-mine-back') {
        teleportWalker(-1753, -1790, 0, 'Back to the great hall.');
      } else if (doorId === 'moria-eastgate-enter') {
        teleportWalker(-1753, -1840, 0, 'The East Gate — the Dimrill Gate.');
      } else if (doorId === 'moria-eastgate-back') {
        teleportWalker(-1753, -1824, Math.PI, 'Back to the forge hall.');
      } else if (doorId === 'moria-exit') {
        teleportWalker(220, 37, Math.PI / 2, 'The valley again — Rivendell behind you.');
      }
    };

    zone = buildZone(THREE, pod, T, {
      mission,
      freeRoam: entry.kind === 'roam',
      gateOpen: gateOpen(campaignRef.current),
      playerKey: heroRef.current ? heroRef.current.key : null,
      playerQuiet: heroRef.current ? heroRef.current.quiet : 1,
      initialHeat: heatOf(campaignRef.current, pod.id),
      invisible: invisibilityActive(campaignRef.current.rings),
      /* ring powers (rings.js): foresight, shadowstep's sight
       * range, and command's hold on the hunting parties — the
       * [campaign] effect keeps them live after the build. */
      foresight: ringEffectsOfState(campaignRef.current.rings).foresight,
      sightMult: ringEffectsOfState(campaignRef.current.rings).sightMult,
      command: ringEffectsOfState(campaignRef.current.rings).command,
      guardiansDead: campaignRef.current.guardians || {},
      moriaWalls: campaignRef.current.moriaWalls || {},
      morgothState: campaignRef.current.morgoth,
      hasLightsaber: hasLightsaber(),
      onPlayerHit,
      onOrcBolt,
      onOrcKilled,
      onBossEvent,
      onGuardianKilled,
      onMorgothEvent,
      onDoor,
    });
    zoneRef.current = zone;
    scene.add(zone.group);
    scene.background = new THREE.Color(zone.sky);
    scene.fog = new THREE.FogExp2(zone.fog.color, zone.fog.density);

    /* The player's own body: the chosen hero, rendered at the
     * walker's feet so the follow camera can SEE who you are.
     * (The zone skips this hero's NPC seat — the twin rule.) */
    let playerFig = null;
    let playerBody = null;
    try {
      const h = heroRef.current;
      const sp = zone.spawn || { x: 0, z: 95 };
      playerFig = buildFigure(THREE, {
        id: 'player', model: h.key, name: h.name, height: h.height,
        at: [sp.x, sp.z], hideLabel: true,
      }, zone.groundHeight);
      playerBody = playerFig.group.getObjectByName('figure-body');
      scene.add(playerFig.group);
      playerFigRef.current = playerFig;
    } catch (e) { playerFig = null; }

    /* TRAVELLING CHARACTER (Merlin, Dec 21 2026): spawn as the
     * picked roster character (the travelling chain — who you
     * left Skyscraper as), GLB at the PLAYABLE hero's footprint.
     * No pick = the PLAYABLE hero stands (ranger by default);
     * GLB not ready / load failed = the hero stands until the
     * real model is on stage (fallback law, never a hole). The
     * frame loop pins it to the hero figure's transform and
     * hides the hero exactly while it shows; the strike path
     * reads its built-in ability (claws / beams / tail...). */
    const traveller = createTravellingEmbodiment({
      parent: scene,
      surface: 'middle-earth',
      procSize: {
        x: 0.7,
        y: (heroRef.current && heroRef.current.height) || PLAYABLE.ranger.height,
        z: 0.7,
      },
    });
    travellerRef.current = traveller;
    /* Martial combo state for the traveller's built-in strike
     * (lib/combat/martial-arts.js: 50-200% combo, built-in
     * weapon is the 200% finisher). */
    const travellerCombo = { streak: 0, lastHitAt: 0 };

    /* The hero's hand carries a weapon (lib/weapons/cgi.js): the
     * equipped weapon when it arms the hand in use, else the
     * hero's own — staff for the wizard, bow for the archers,
     * mace for the dwarf's axe, sword for the rest. The GLB when
     * one exists, the procedural build when it does not or fails
     * to load. Swaps live through handWeaponRef (the pack/weapon
     * effect above calls swap); the zone cleanup disposes it.
     * Nothing the hero carries ever vanishes: the weapon that
     * leaves the hand is SHEATHED on the body (mountWeaponSheathed),
     * and so is the other hand's weapon — the sheathed set is
     * always the hero's actual carried weapons, at their fitted
     * size, on the hip or the back, never floating. */
    const handWeapon = { group: null, spec: null, token: 0 };
    const sheathed = { groups: new Map(), lastOut: null, token: 0 };
    const disposeHandGroup = (group) => {
      if (!group) return;
      group.traverse((o) => {
        if (o.isMesh) {
          if (o.geometry) { try { o.geometry.dispose(); } catch (e) { /* noop */ } }
          const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
          for (const m of mats) { try { m.dispose(); } catch (e) { /* noop */ } }
        }
      });
    };
    const nativeWeaponClassFor = (hero, hand) => {
      if (hand === 'ranged') return hero.ranged.kind === 'staff' ? 'staff' : 'bow';
      if (hero.key === 'wizard') return 'staff';
      if (hero.key === 'dwarf') return 'blunt'; // the axe, swung like a maul
      return 'blade';
    };
    const nativePresetIdFor = (wc) => (
      wc === 'staff' ? 'preset-staff'
        : wc === 'bow' ? 'preset-bow'
          : wc === 'blunt' ? 'preset-mace'
            : 'preset-sword'
    );
    /* The weapon a hand carries: the equipped weapon when it arms
     * that hand, else the hero's native weapon for the hand. The
     * one place that decision lives, for the hand and the sheathe. */
    const specForHand = (hand) => {
      const hero = heroRef.current;
      if (!hero) return null;
      const eq = equippedRef.current;
      if (eq && weaponHand(eq) === hand) {
        return {
          wc: (eq.meta && eq.meta.weaponClass) || nativeWeaponClassFor(hero, hand),
          id: eq.id,
        };
      }
      const wc = nativeWeaponClassFor(hero, hand);
      return { wc, id: nativePresetIdFor(wc) };
    };
    /* The sheathed set, kept in step with the hand: the other
     * hand's weapon, plus the weapon just swapped out. A weapon
     * is never sheathed while it is in the hand, never twice,
     * and never at the wrong size — every sheathed group is a
     * fitted loadWeaponGroup, mounted by mountWeaponSheathed.
     * Async loads are token-guarded like the hand swap, so a
     * fast double-swap cannot leave a stale weapon on the body. */
    const syncSheathe = async (activeHand, activeSpec) => {
      const myToken = ++sheathed.token;
      const hero = heroRef.current;
      if (!hero || !playerBody) return;
      const activeKey = activeSpec ? (activeSpec.wc + ':' + (activeSpec.id || '')) : '';
      const desired = new Map();
      const addDesired = (spec) => {
        if (!spec || !spec.wc) return;
        const key = spec.wc + ':' + (spec.id || '');
        if (key === activeKey) return;
        if (!desired.has(key)) desired.set(key, spec);
      };
      addDesired(specForHand(activeHand === 'ranged' ? 'melee' : 'ranged'));
      addDesired(sheathed.lastOut);
      for (const [key, g] of [...sheathed.groups]) {
        if (!desired.has(key)) {
          playerBody.remove(g);
          disposeHandGroup(g);
          sheathed.groups.delete(key);
        }
      }
      for (const [key, spec] of desired) {
        if (sheathed.groups.has(key)) continue;
        const group = await loadWeaponGroup(THREE, cgiForWeapon({ id: spec.id, weaponClass: spec.wc }));
        if (cancelled || myToken !== sheathed.token || !playerBody || !group) {
          if (group) disposeHandGroup(group);
          continue;
        }
        if (sheathed.groups.has(key)) { disposeHandGroup(group); continue; }
        mountWeaponSheathed(THREE, playerBody, group, { weaponClass: spec.wc, height: hero.height });
        sheathed.groups.set(key, group);
      }
    };
    const mountHandWeapon = async () => {
      const myToken = ++handWeapon.token;
      const hero = heroRef.current;
      if (!hero || !playerBody) return;
      const hand = weaponRef.current;
      const spec = specForHand(hand);
      if (!spec) return;
      const { wc, id } = spec;
      const group = await loadWeaponGroup(THREE, cgiForWeapon({ id, weaponClass: wc }));
      if (cancelled || myToken !== handWeapon.token || !playerBody || !group) {
        if (group) disposeHandGroup(group);
        return;
      }
      if (handWeapon.group) {
        // The outgoing weapon goes on the body, not into the void.
        sheathed.lastOut = handWeapon.spec;
        playerBody.remove(handWeapon.group);
        disposeHandGroup(handWeapon.group);
      }
      mountWeaponInHand(THREE, playerBody, group, { weaponClass: wc, height: hero.height });
      handWeapon.group = group;
      handWeapon.spec = spec;
      void syncSheathe(hand, spec);
    };
    handWeaponRef.current = { swap: mountHandWeapon };
    mountHandWeapon();

    const detachers = [];
    const spawn = zone.spawn || { x: 0, z: 95, yaw: Math.PI };
    /* THE PICKAXE RETURN, continued: a pending record drops the
     * walker at the wall it names (2.5 m out, facing the wall) and
     * is consumed here — single-use, so a later pod change never
     * re-fires it. */
    let spawnOverride = null;
    try {
      const returnWallId = readMoriaPickaxeReturn(window.sessionStorage);
      if (returnWallId) {
        spawnOverride = moriaWallReturnSpot(returnWallId);
        clearMoriaPickaxeReturn(window.sessionStorage);
      }
    } catch { /* no stored return */ }
    const walker = createWalker({ x: spawnOverride ? spawnOverride.x : spawn.x, z: spawnOverride ? spawnOverride.z : spawn.z, yaw: spawnOverride ? spawnOverride.yaw : (spawn.yaw || 0), pitch: 0 });
    mePoseRef.current = { podId: pod.id, walker, zone, spawnOverride: !!spawnOverride };

    // Sounds (Dec 4, 2026): real recordings through the shared engine.
    // The component owns the engine (soundRef); this effect plays
    // through it with the walker's position, so distance falloff +
    // stereo pan do the work. Near is loud, far is quiet, past the
    // profile's earshot the engine reports 'too-far' and plays nothing.
    // (These helpers are called only after setup — the kill/strike
    // callbacks above close over them and fire from the frame loop.)
    const sound = soundRef.current;
    const listenerPos = () => ({ x: walker.pos.x, y: (zone ? zone.groundHeight(walker.pos.x, walker.pos.z) : 0) + 1.6, z: walker.pos.z, yaw: walker.yaw });
    const zonePlayerPos = () => ({ x: walker.pos.x, z: walker.pos.z });
    const soundLog = soundLogRef.current;
    function sfx(id, sourcePos) {
      if (!sound) return { played: false, reason: 'no-engine' };
      const from = sourcePos || zonePlayerPos();
      const lp = listenerPos();
      const dist = Math.hypot(from.x - lp.x, (from.y || 0) - lp.y, from.z - lp.z);
      const res = sound.playSound(id, null, from, lp);
      soundLog.push({ id, played: res.played, reason: res.reason, dist: Math.round(dist * 10) / 10 });
      if (soundLog.length > 50) soundLog.shift();
      return res;
    }
    function sfxUi(id) {
      if (!sound) return { played: false, reason: 'no-engine' };
      const res = sound.playSound(id, null, null, null);
      soundLog.push({ id, played: res.played, reason: res.reason, dist: null });
      if (soundLog.length > 50) soundLog.shift();
      return res;
    }
    let meStepAcc = 0;
    let meStepCount = 0;
    // Free roam has no intro overlay — the forest bed starts on
    // entry (the entry tap was the gesture). Missions wait for
    // Begin (the button starts the loop there).
    sound?.unlock();
    if (!introRef.current) sound?.startLoop(MIDDLEEARTH_AMBIENT_ID);

    // ── Horses rideable (Merlin, 2026-11-15) ────────────────
    // Mounting steps the walker onto the horse (the gap is at most
    // the 4 m prompt range — never a teleport across the pod); the
    // horse turns to face the way the rider faces and travels with
    // the walker from then on. Dismounting sets the walker beside
    // the horse, settled by the walker's own push-out, and the
    // horse waits exactly where it was left, still rideable.
    const resetHorseBody = (horse) => {
      if (!horse || !horse.group) return;
      const hb = horse.group.getObjectByName('figure-body');
      if (hb) { hb.rotation.x = 0; hb.rotation.z = 0; }
    };
    const mountHorse = (horse) => {
      if (!horse || rideRef.current || !hunter.alive) return;
      walker.pos.x = horse.x;
      walker.pos.z = horse.z;
      walker.jumpY = 0; walker.jumpV = 0; walker.grounded = true;
      prevPlayerRef.current = { x: horse.x, z: horse.z };
      horse.yaw = horseYawForWalker(walker.yaw);
      horse.group.rotation.y = horse.yaw;
      rideRef.current = { horse };
      ridePhaseRef.current = 0;
      setMounted({ id: horse.id, name: horse.name });
      setMountPrompt(null);
      mountPromptRef.current = null;
      showToast(`🐎 Mounted — ${horse.name}. Ride with the stick; strike from the saddle.`);
    };
    const dismountHorse = () => {
      const ride = rideRef.current;
      if (!ride) return;
      const horse = ride.horse;
      const spot = dismountSpot(horse);
      const settled = { x: spot.x, z: spot.z };
      resolveColliders(settled, zone.colliders);
      clampBounds(settled, zone.bounds);
      walker.pos.x = settled.x;
      walker.pos.z = settled.z;
      walker.jumpY = 0; walker.jumpV = 0; walker.grounded = true;
      prevPlayerRef.current = { x: settled.x, z: settled.z };
      resetHorseBody(horse);
      rideRef.current = null;
      setMounted(null);
      showToast(`🚶 Dismounted — ${horse.name} waits where you left it.`);
    };
    rideApiRef.current = {
      // SUMMON HORSE (Merlin, Dec 16): nearest horse comes to the
      // rider's side on solid terrain and mounts — any zone, no
      // hunting for a placed horse first.
      summon: () => {
        if (rideRef.current || !zone.horses || !zone.horses.length) return;
        let best = null; let bd = Infinity;
        for (const hh of zone.horses) {
          const d = Math.hypot(hh.x - walker.pos.x, hh.z - walker.pos.z);
          if (d < bd) { bd = d; best = hh; }
        }
        if (!best) return;
        const spot = horseSummonSpot({ x: walker.pos.x, z: walker.pos.z, yaw: walker.yaw });
        const settled = { x: spot.x, z: spot.z };
        resolveColliders(settled, zone.colliders.filter((c) => c !== best.collider));
        clampBounds(settled, zone.bounds);
        best.x = settled.x; best.z = settled.z;
        if (best.collider) { best.collider.x = settled.x; best.collider.z = settled.z; }
        if (best.group) best.group.position.set(settled.x, zone.groundHeight(settled.x, settled.z), settled.z);
        mountHorse(best);
      },
      mountPrompted: () => {
        const id = mountPromptRef.current;
        if (!id) return;
        const hh = (zone.horses || []).find((x) => x.id === id);
        if (hh) mountHorse(hh);
      },
      dismount: dismountHorse,
    };

    // ── Dino companions (Merlin, 2026-11-14) ───────────────
    // Raised dinos ride the backpack: 'out' dinos from the pack
    // join the walker here, and the HUD summons/recalls through
    // dinoApiRef. The record is the truth — the zone only renders
    // it, so a dino follows its user across realms.
    const companions = companionsRef.current;
    // COMPANION HUNT (Merlin, 2026-11-26): the dino agent reports
    // dinoHit events — this is the engine side that applies them.
    // Damage lands through the same choke points as the player's
    // own strikes (damageOrc / damageBoss), so loot, the hunt
    // meter, the mission kill count and the Land of the Dead all
    // fire exactly once per kill, whoever struck it. XP lands on
    // the backpack record through the handle's awardXp.
    // dinoDamaged: recordId -> dinoId for targets the dino hurt
    // but did not finish — when one dies to the player, the dino
    // banks assist XP (the frame loop sweeps this map).
    const dinoDamaged = new Map();
    const applyDinoHit = (ev) => {
      if (!ev || !ev.target || !ev.target.ref) return;
      const handle = companions.find((h) => h && h.dinoId === ev.dinoId);
      const target = ev.target.ref;
      const targetId = ev.target.id;
      /* the Anvil ring: dino companions strike half again as hard. */
      const dmg = Math.max(1, Math.round(ev.dmg * ringFx().companionDmgMult));
      if (ev.target.isMorgoth) {
        const events = damageMorgoth(target, dmg);
        for (const e of events) onMorgothEvent(e);
        const died = events.some((e) => e.type === 'died');
        awardXpScaled(handle, died ? xpForKill('boss') : XP_PER_HIT);
        return;
      }
      if (ev.target.isBoss) {
        const events = damageBoss(target, dmg);
        for (const e of events) onBossEvent(e);
        const died = events.some((e) => e.type === 'died');
        awardXpScaled(handle, died ? xpForKill('boss') : XP_PER_HIT);
        return;
      }
      if (ev.target.isGuardian) {
        if (target.state === 'dead') return;
        const loot = damageDragon(target, dmg, lootRngRef.current);
        if (loot) {
          dinoDamaged.delete(targetId);
          zone.hunt.noteKill(walker.pos.x, walker.pos.z);
          zone.hunt.markGuardianDead(target);
          onGuardianKilled(target, loot, guardianLifeFor(target, Date.now(), {}).line);
          awardXpScaled(handle, xpForKill('dragon'));
        } else {
          dinoDamaged.set(targetId, ev.dinoId);
          awardXpScaled(handle, XP_PER_HIT);
        }
        return;
      }
      if (target.state === 'dead') return;
      const loot = damageOrc(target, dmg, lootRngRef.current);
      alertBand(zone.hunt.orcs, target);
      if (loot) {
        dinoDamaged.delete(targetId);
        zone.hunt.noteKill(walker.pos.x, walker.pos.z);
        zone.hunt.markDead(target);
        const respawnS = (pod.orcs && pod.orcs.respawnS) || 45;
        const rec = zone.hunt.records.find((r) => r.id === target.recordId);
        onOrcKilled(target, loot, orcLifeFor(target, Date.now(), {
          deadAt: rec ? rec.deadAt : -1, respawnS,
        }).line);
        awardXpScaled(handle, xpForKill(target.kind));
      } else {
        dinoDamaged.set(targetId, ev.dinoId);
        awardXpScaled(handle, XP_PER_HIT);
      }
    };
    const summonDino = async (dinoItem) => {
      const species = dinoItem && dinoItem.meta ? dinoItem.meta.species : null;
      if (!species) return;
      const dinoId = dinoIdOf(dinoItem);
      if (hasCompanion(companions, dinoId)) return;
      const handle = await spawnCompanion({
        scene, walker, groundHeight: zone.groundHeight,
        species, bornAt: dinoItem.meta.bornAt || Date.now(), dinoId, slotIndex: companions.length,
        level: levelOf(dinoItem), xp: xpOf(dinoItem),
        onXp: (id, xp, level, leveledUp) => {
          updateBackpack((r) => ({ ...r, items: setDinoXp(r.items || [], id, xp, level) }));
          if (leveledUp) showToast(`🦖 ${dinoDisplayName(species)} reached level ${level} — more savage!`);
        },
      }).catch(() => null);
      if (!handle || cancelled) return;
      companions.push(handle);
      updateBackpack((r) => ({ ...r, items: setDinoItemState(r.items || [], dinoId, DINO_STATE_OUT, undefined, true) }));
      showToast(`🦖 ${dinoDisplayName(species)} joins you!`);
    };
    const recallDino = (dinoItem) => {
      const species = dinoItem && dinoItem.meta ? dinoItem.meta.species : null;
      if (!species) return;
      const dinoId = dinoIdOf(dinoItem);
      removeCompanion(companions, dinoId);
      // The backpack IS home (Merlin, 2026-11-14): back to
      // 'pack', travel cleared. No land home in this realm —
      // the Earth 2 home copies live there, not here.
      updateBackpack((r) => ({ ...r, items: setDinoItemState(r.items || [], dinoId, DINO_STATE_PACK, undefined, false) }));
      showToast(`🦖 ${dinoDisplayName(species)} returns to your backpack.`);
    };
    dinoApiRef.current = { summon: summonDino, recall: recallDino };
    // Restore: 'out' dinos from the pack join the walker here.
    {
      let rec = null;
      try { rec = getBackpackRecord(); } catch { rec = null; }
      for (const it of (rec && rec.items) || []) {
        if (isDinoItem(it) && it.meta.state === DINO_STATE_OUT) void summonDino(it);
      }
    }

    const keys = createKeyInput();
    keys.attach();
    detachers.push(() => keys.detach());

    /* Travel beats: sequential checkpoints, then the target. */
    const cps = mission && Array.isArray(mission.checkpoints) ? mission.checkpoints : [];
    const tgt = mission && !mission.hunt ? mission.target : null;
    const total = cps.length + (tgt ? 1 : 0);
    if (mission && !mission.hunt) setBeatState({ reached: 0, total });
    let reached = 0;
    const checkBeat = (x, z) => {
      if (missionDone || !mission || mission.hunt) return;
      if (reached < cps.length) {
        const cp = cps[reached];
        if (Math.hypot(x - cp.x, z - cp.z) <= (cp.r || 6)) {
          reached += 1;
          setBeatState({ reached, total });
          if (reached >= cps.length && !tgt) finishMission();
        }
        return;
      }
      if (tgt && Math.hypot(x - tgt.x, z - tgt.z) <= (tgt.r || 6)) {
        setBeatState({ reached: total, total });
        finishMission();
      }
    };

    /* Visible shots: every strike flies a real projectile record
     * (lib/weapons/cgi.js) — a revolver bullet with muzzle flash
     * and tracer when a firearm arms the ranged hand, an arrow
     * for a bow, a thrown spear when a spear arms the ranged
     * hand, an energy bolt for the Portal Gun, a blast for a
     * staff; melee draws a swing arc (a thrust arc for a spear).
     * Cosmetic only — damage already landed (or missed) in
     * strike(); the shot never decides anything. The frame loop
     * steps the records and fades them; the effect cleanup
     * removes stragglers. */
    const shots = []; // { record, built, life }
    const arcs = []; // { built, life }
    const flashes = []; // { built, life }
    const shotOrigin = () => {
      const h = heroRef.current;
      if (!h) return null;
      const fx = -Math.sin(walker.yaw), fz = -Math.cos(walker.yaw);
      const rx = -fz, rz = fx; // right-hand side, walker facing convention
      const gy = zone.groundHeight(walker.pos.x, walker.pos.z);
      return {
        origin: [
          walker.pos.x + fx * 0.4 + rx * 0.45,
          gy + h.height * 0.85,
          walker.pos.z + fz * 0.4 + rz * 0.45,
        ],
        dir: [fx, 0, fz],
      };
    };
    const spawnShot = (firing, rangeM) => {
      const o = shotOrigin();
      if (!o || !firing) return;
      const record = spawnProjectile(firing, o.origin, o.dir, performance.now() / 1000, rangeM);
      const built = buildProjectileMesh(THREE, record);
      scene.add(built.group);
      shots.push({ record, built, life: (rangeM || firing.rangeM) / firing.speedMps + 0.1 });
      if (firing.kind === 'bullet' || firing.kind === 'bolt') {
        // Muzzle flash for the guns: the revolver's powder flash,
        // the Portal Gun's cyan discharge. Arrows, spears and
        // staff blasts leave the hand without one.
        const flash = buildMuzzleFlash(THREE, o.origin, firing.tracerColor);
        scene.add(flash.sprite);
        flashes.push({ built: flash, life: flash.life });
      }
    };
    const spawnSwing = (firing) => {
      const h = heroRef.current;
      if (!h) return;
      const built = buildSwingArc(THREE, {
        origin: [walker.pos.x, zone.groundHeight(walker.pos.x, walker.pos.z) + h.height * 0.62, walker.pos.z],
        yaw: aimYawFromWalker(walker.yaw),
        kind: firing && firing.kind === 'thrust' ? 'thrust' : 'swing',
        color: '#ffe9b0',
      });
      scene.add(built.mesh);
      arcs.push({ built, life: built.life });
    };

    /* Dragon breath + bite visuals (Merlin, Nov 26 — Part 2's
     * numbers, this visual): the dragon agent's wind-up is the
     * telegraph and its hitPlayer is the strike, but the zone
     * hands the page neither event — so the frame loop polls
     * zone.hunt.dragons each frame and renders from the live
     * record. BREATH: a lava-crack ember cone (lib/weapons/
     * cgi.js buildBreathCone) that grows out of the dragon's
     * mouth as the wind-up builds and fires full-bright on the
     * hit; step out of range mid-wind-up and the cone dies with
     * the wind-up, exactly as the attack cancels. BITE: a fire
     * snap-arc at the head that lunges toward the player as the
     * wind-up builds, plus the figure pitching forward — the
     * zone only owns rotation.y on a live figure, so rotation.x
     * is safe to borrow and is restored the moment the bite
     * ends (never touched once the dragon is dead — the fall
     * owns rotation.x then). Cosmetic only: the agent already
     * decided the hit; this only shows it. */
    const dragonVisuals = new Map(); // dragon record -> visual state
    const dragonMouth = (d) => {
      const gy = zone.groundHeight(d.x, d.z);
      const h = (d.stats && d.stats.height) || 4;
      const fx = Math.sin(d.yaw), fz = Math.cos(d.yaw);
      return [d.x + fx * 1.8, gy + h * 0.72, d.z + fz * 1.8];
    };
    const aimBreathCone = (cone, mouth, p) => {
      const g = cone.group;
      g.visible = true;
      g.position.set(mouth[0], mouth[1], mouth[2]);
      const tx = walker.pos.x, tz = walker.pos.z;
      const ty = zone.groundHeight(tx, tz) + 1.3;
      const dir = new THREE.Vector3(tx - mouth[0], ty - mouth[1], tz - mouth[2]).normalize();
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
      g.scale.set(1, 1, Math.max(0.05, p));
      cone.outer.material.opacity = 0.18 + p * 0.4;
      cone.core.material.opacity = 0.25 + p * 0.55;
      cone.glow.material.opacity = 0.35 + p * 0.6;
      const gs = 1.5 + p * 2.5;
      cone.glow.scale.set(gs, gs, 1);
    };
    const fireBreathCone = (cone, mouth) => {
      aimBreathCone(cone, mouth, 1);
      cone.outer.material.opacity = 0.95;
      cone.core.material.opacity = 1;
      cone.glow.material.opacity = 1;
      cone.glow.scale.set(4, 4, 1);
    };
    const aimBiteArc = (bite, d, mouth, p) => {
      const m = bite.mesh;
      m.visible = true;
      const dx = walker.pos.x - d.x, dz = walker.pos.z - d.z;
      const dl = Math.hypot(dx, dz) || 1;
      const ux = dx / dl, uz = dz / dl;
      // The arc lunges toward the player as the wind-up builds.
      m.position.set(mouth[0] + ux * (0.5 + p * 1.2), mouth[1], mouth[2] + uz * (0.5 + p * 1.2));
      m.rotation.z = Math.atan2(dx, dz) - Math.PI / 2 - 1.1 / 2;
      m.scale.setScalar(1.6 + p * 0.6);
      m.material.opacity = 0.25 + p * 0.45;
    };
    const pitchDragonFigure = (d, pitch, v) => {
      if (d.state === 'dead') { v.pitched = false; return; }
      const fig = scene.getObjectByName('figure:' + d.id);
      if (!fig) { v.pitched = false; return; }
      fig.rotation.x = pitch;
      v.pitched = pitch > 0;
    };
    const getDragonVisual = (d) => {
      let v = dragonVisuals.get(d);
      if (v) return v;
      const range = d.stats && d.stats.breath ? d.stats.breath.range : 14;
      const cone = buildBreathCone(THREE, range);
      cone.group.visible = false;
      scene.add(cone.group);
      const bite = buildSwingArc(THREE, {
        origin: [0, 0, 0], yaw: 0, kind: 'thrust', color: '#ff7a1f',
      });
      bite.mesh.visible = false;
      bite.mesh.scale.setScalar(1.6);
      scene.add(bite.mesh);
      v = {
        cone, bite, prevKind: null, active: null,
        mode: 'idle', burstT: 0, burstDur: 0.6, fadeT: 0, pitched: false,
      };
      dragonVisuals.set(d, v);
      return v;
    };
    const hideDragonVisual = (v) => {
      v.cone.group.visible = false;
      v.bite.mesh.visible = false;
      v.active = null;
      v.mode = 'idle';
    };
    const stepDragonVisuals = (dt) => {
      /* Guardians breathe the same fire: their wind-ups get the
       * same cones and arcs as the roaming dragons. */
      const dragons = [...((zone.hunt && zone.hunt.dragons) || []), ...((zone.hunt && zone.hunt.guardians) || [])];
      const seen = new Set();
      for (const d of dragons) {
        seen.add(d);
        const v = getDragonVisual(d);
        const mouth = dragonMouth(d);
        const dist = Math.hypot(walker.pos.x - d.x, walker.pos.z - d.z);
        if (d.state === 'dead') {
          hideDragonVisual(v);
          v.prevKind = null;
          continue;
        }
        if (d.state === 'windup' && d.windupKind) {
          const atk = d.stats[d.windupKind];
          const p = atk && atk.windup > 0
            ? Math.max(0, Math.min(1, 1 - d.windupT / atk.windup)) : 1;
          if (d.windupKind === 'breath') {
            aimBreathCone(v.cone, mouth, p);
            v.bite.mesh.visible = false;
            v.active = 'breath';
            if (v.pitched) pitchDragonFigure(d, 0, v);
          } else {
            v.cone.group.visible = false;
            aimBiteArc(v.bite, d, mouth, p);
            v.active = 'bite';
            pitchDragonFigure(d, 0.3 * p, v);
          }
          v.prevKind = d.windupKind;
          v.mode = 'tele';
          continue;
        }
        /* The wind-up resolved (or never started): a hit fires
         * the full burst, a step-out cancels the telegraph. */
        if (v.prevKind) {
          const outcome = dragonWindupOutcome({
            prevKind: v.prevKind, stats: d.stats, dist,
            alive: hunter.alive, dead: d.state === 'dead',
          });
          if (outcome === 'hit') {
            if (v.prevKind === 'breath') {
              fireBreathCone(v.cone, mouth);
              v.burstDur = 0.6;
            } else {
              v.bite.mesh.visible = true;
              v.bite.mesh.material.opacity = 1;
              v.bite.mesh.scale.setScalar(2.6);
              v.burstDur = 0.35;
            }
            v.active = v.prevKind;
            v.mode = 'burst';
            v.burstT = v.burstDur;
          } else {
            v.mode = 'fade';
            v.fadeT = 0.18;
          }
          v.prevKind = null;
        }
        if (v.pitched && !(d.state === 'windup' && d.windupKind === 'bite')) {
          pitchDragonFigure(d, 0, v);
        }
        if (v.mode === 'burst') {
          v.burstT -= dt;
          const k = Math.max(0, v.burstT / v.burstDur);
          if (v.active === 'breath') {
            v.cone.outer.material.opacity = 0.95 * k;
            v.cone.core.material.opacity = 1 * k;
            v.cone.glow.material.opacity = 1 * k;
          } else if (v.active === 'bite') {
            v.bite.mesh.material.opacity = Math.max(0, k);
          }
          if (v.burstT <= 0) hideDragonVisual(v);
        } else if (v.mode === 'fade') {
          v.fadeT -= dt;
          const k = Math.max(0, v.fadeT / 0.18);
          if (v.active === 'breath') {
            v.cone.outer.material.opacity *= k;
            v.cone.core.material.opacity *= k;
            v.cone.glow.material.opacity *= k;
          } else if (v.active === 'bite') {
            v.bite.mesh.material.opacity *= k;
          }
          if (v.fadeT <= 0) hideDragonVisual(v);
        }
      }
      for (const [d, v] of [...dragonVisuals]) {
        if (seen.has(d)) continue;
        scene.remove(v.cone.group);
        try { v.cone.dispose(); } catch (e) { /* noop */ }
        scene.remove(v.bite.mesh);
        try { v.bite.dispose(); } catch (e) { /* noop */ }
        dragonVisuals.delete(d);
      }
    };

    /* Combat input: a tap strikes with the hand in use — on TAP
     * RELEASE, through drag-look's own onTap (quick tap, small
     * movement, short time). A press that turns into a drag is a
     * look, never a swing: the old canvas pointerdown strike fired
     * on every touch-down, so looking around attacked by accident.
     * The hero's own numbers drive the strike (characters.js
     * PLAYABLE); a ranged shot is loud — the zone hears it. */
    const onTap = (profile = null) => {
      if (introRef.current || sacrificeOverlayRef.current || sacrificeWakeRef.current || pickaxePortalOverlayRef.current || marketOverlayRef.current || !hunter.alive || !zone) return;
      setShowStrikeHint(false);
      const h = heroRef.current;
      const aim = aimYawFromWalker(walker.yaw);
      const targets = [...zone.hunt.orcs, ...zone.hunt.dragons, ...zone.hunt.guardians];
      const boss = zone.hunt.boss;
      if (boss && boss.state === 'combat') targets.push(boss);
      const morgoth = zone.hunt.morgoth;
      if (morgoth && morgoth.state === 'combat') targets.push(morgoth);
      /* ABILITIES TRAVEL: a picked roster character with a
       * built-in weapon (Wolverine's claws, Iron Man's repulsors,
       * a xenomorph's tail...) fights with its own body when no
       * backpack weapon arms the hand — martial combo 50-200%,
       * the built-in strike is the 200% finisher (martial-arts
       * law, the Skyscraper pattern). An equipped weapon wins;
       * a traveller with no built-in keeps the hero's hands. */
      const ability = traveller.ability();
      const builtin = ability && !equippedRef.current ? ability.builtin : null;
      const ranged = builtin
        ? builtin.kind === 'ranged'
        : profile
          ? (profile.weaponClass === 'firearm' || profile.weaponClass === 'bow')
          : weaponRef.current === 'ranged';
      const spec = builtin
        ? { range: builtin.rangeM, arcCos: Math.cos(0.21), cooldown: ranged ? h.ranged.cooldown : BLADE.cooldown }
        : ranged
          ? { range: (profile && profile.range) || h.ranged.range, arcCos: Math.cos((profile && profile.cone) || 0.21), cooldown: h.ranged.cooldown }
          : { range: (profile && profile.range) || BLADE.range, arcCos: profile && profile.cone ? Math.cos(profile.cone) : BLADE.arcCos, cooldown: BLADE.cooldown };
      // Motion plays on any strike the hand is READY for — hit or
      // miss (a swing at air still swings; the old code only moved
      // on a hit, so whiffed blows looked frozen). Damage, range,
      // and cooldown are untouched: strike() still decides those.
      const timer = ranged ? hunter.bowT : hunter.bladeT;
      const wasReady = timer <= 0;
      const hit = strike(hunter, targets, walker.pos.x, walker.pos.z, aim, spec, ranged ? 'ranged' : 'melee');
      if (wasReady) {
        playerSwingRef.current = 0.25;
        sfx('middleearth-sword-swing', zonePlayerPos());
        playerSwingKindRef.current = ranged ? 'ranged' : 'melee';
        const eq = equippedRef.current;
        if (builtin && ranged) {
          // The body fires: a beam/bolt record flies the built-in
          // range, so the shot lands where the hit was decided.
          spawnShot(
            rangedFiringFor({ equippedClass: 'firearm', heroKind: h.ranged.kind }),
            builtin.rangeM,
          );
        } else if (builtin) {
          spawnSwing(meleeFiringFor({}));
        } else if (ranged) {
          // The ranged hand fires what arms it: an equipped
          // firearm shoots real bullets, a bow arrows, else the
          // hero's own bow/staff. The record flies the strike's
          // own range, so the shot lands where the hit was decided.
          spawnShot(
            rangedFiringFor({
              equippedId: eq && eq.id,
              equippedClass: eq && eq.meta && eq.meta.weaponClass,
              heroKind: h.ranged.kind,
            }),
            h.ranged.range,
          );
        } else {
          spawnSwing(meleeFiringFor({
            equippedId: eq && eq.id,
            equippedClass: eq && eq.meta && eq.meta.weaponClass,
          }));
        }
      }
      if (builtin) {
        const combo = nextCombo(travellerCombo, !!hit);
        travellerCombo.streak = combo.streak;
        travellerCombo.lastHitAt = combo.lastHitAt;
        if (hit) {
          showToast(isBuiltinStrike({ streak: combo.streak })
            ? `${ability.name} — ${builtin.label} · 200%`
            : `${ability.name} — ${combo.move.label} · combo x${combo.streak}`);
        }
      }
      if (!hit) return { hit: false };
      if (ranged) zone.hunt.noteLoud(walker.pos.x, walker.pos.z);
      // The equipped backpack weapon arms its hand when it fits:
      // its rating replaces the hero's native number, else native.
      const baseDmg = ranged
        ? (equippedDamageForSlot(equippedRef.current, 'ranged') ?? h.ranged.dmg)
        : (equippedDamageForSlot(equippedRef.current, 'melee') ?? h.meleeDmg);
      /* the Tyrant's ring: the wearer's strikes hit half again
       * as hard — blade, bow, staff, and saber alike. */
      // Universal profile damage is the truth the orb pill shows
      // (saber combo/heavy/ability scaling included).
      const builtinDmg = builtin
        ? (isBuiltinStrike({ streak: travellerCombo.streak })
          ? builtinStrikeDamage()
          : comboDamage(travellerCombo.streak))
        : null;
      const dmg = Math.max(1, Math.round((builtinDmg ?? (profile && profile.damage ? profile.damage : baseDmg)) * ringFx().dmgDealtMult));
      /* Life line (operators.js) on the strike-result toast —
       * tap is still strike, the toast only reports it. Orcs
       * and Saruman have no name label to carry it (orcs wear
       * only the hunt marker, the boss none), so the toast is
       * their surface; placed creatures carry theirs on the
       * figure tag instead (zone.js). A killing blow's line is
       * the Remains line — it rides the loot toast so the loot
       * names are never lost. A dead boss keeps the finale /
       * reward toast instead of a line. */
      const respawnS = (pod.orcs && pod.orcs.respawnS) || 45;
      if (hit.isMorgoth) {
        const events = damageMorgoth(hit, dmg);
        for (const ev of events) onMorgothEvent(ev);
        if (hit.state !== 'dead') {
          showToast(morgothLifeFor(hit, Date.now(), { hasLightsaber: true }).line);
        }
      } else if (hit.isBoss) {
        const events = damageBoss(hit, dmg);
        for (const ev of events) onBossEvent(ev);
        if (hit.state !== 'dead') {
          showToast(bossLifeFor(hit, Date.now(), { totalKills: campaignRef.current.totalKills }).line);
        }
      } else if (hit.guardianId) {
        /* A guardian: the same dragon damage + loot, but the kill
         * is persistent — never the roaming respawn path. */
        const loot = damageDragon(hit, dmg, lootRngRef.current);
        setDragonHud({ name: hit.name || 'Guardian', hp: Math.max(0, hit.hp), maxHp: hit.maxHp });
        if (loot) {
          zone.hunt.noteKill(walker.pos.x, walker.pos.z);
          zone.hunt.markGuardianDead(hit);
          onGuardianKilled(hit, loot, guardianLifeFor(hit, Date.now(), {}).line);
        } else {
          showToast(guardianLifeFor(hit, Date.now(), {}).line);
        }
      } else if (hit.isDragon) {
        const loot = damageDragon(hit, dmg, lootRngRef.current);
        setDragonHud({ name: hit.name || 'Dragon', hp: Math.max(0, hit.hp), maxHp: hit.maxHp });
        if (loot) {
          zone.hunt.noteKill(walker.pos.x, walker.pos.z);
          zone.hunt.markDragonDead(hit);
          onDragonKilled(hit, loot, dragonLifeFor(hit, Date.now(), {
            deadAt: hit.deadAt, respawnS,
          }).line);
        } else {
          showToast(dragonLifeFor(hit, Date.now(), { respawnS }).line);
        }
      } else {
        const loot = damageOrc(hit, dmg, lootRngRef.current);
        alertBand(zone.hunt.orcs, hit);
        if (loot) {
          zone.hunt.noteKill(walker.pos.x, walker.pos.z);
          zone.hunt.markDead(hit);
          const rec = zone.hunt.records.find((r) => r.id === hit.recordId);
          onOrcKilled(hit, loot, orcLifeFor(hit, Date.now(), {
            deadAt: rec ? rec.deadAt : -1, respawnS,
          }).line);
        } else {
          showToast(orcLifeFor(hit, Date.now(), { respawnS }).line);
        }
      }
      return { hit: true };
    };
    strikeRef.current = onTap;
    detachers.push(attachDragLook(canvas, {
      onLook: (dx, dy) => applyLook(walker, dx, dy),
      onTap: () => onTap(),
    }));
    const onKey = (e) => {
      if (e.key === '1') setWeapon('melee');
      if (e.key === '2') setWeapon('ranged');
      if (e.key === 'f' || e.key === 'F') onTap();
      /* E mounts the prompted horse / dismounts (desktop parity
       * with the Mount / Dismount buttons) */
      if (e.key === 'e' || e.key === 'E') {
        if (rideRef.current) dismountHorse();
        else if (mountPromptRef.current) {
          const hh = (zone.horses || []).find((x) => x.id === mountPromptRef.current);
          if (hh) mountHorse(hh);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    detachers.push(() => window.removeEventListener('keydown', onKey));

    /* The one proximity prompt (chests / forge / lava lake share
     * it — one orb, dynamic label): the frame loop decides which
     * prompt is live; this owns what tapping it does. Chests
     * open only in free roam (Merlin, Nov 27) — in mission mode
     * the tap says so and nothing opens. The ring itself is the
     * second tap: the chest opens, the ring rises, the prompt
     * becomes TAKE THE RING — retired Nov 28: the reveal carries
     * the ring to the backpack on its own, so there is no second
     * tap. The claim below is hoisted to effect scope so the
     * frame loop (reveal poll) and the teardown can both land it. */
    const claimChestRing = (ringId) => {
      const chest = zone && zone.chests && zone.chests[ringId];
      if (!chest || !chest.opened) return;
      /* exactly once: the ownership guard makes repeated polls and
       * the teardown force-claim both safe — the ring lands once,
       * never twice, never lost. */
      if (campaignRef.current.rings.owned[ringId]) return;
      try { updateBackpack((rec) => addRingItem(rec, ringItemInput(ringId))); } catch { /* pack unavailable */ }
      const nc = claimRing(campaignRef.current, ringId);
      campaignRef.current = nc;
      saveCampaign(nc);
      setCampaign(nc);
      try { chest.ringMesh.visible = false; } catch { /* noop */ }
      const def = ringDef(ringId);
      showToast(ringId === 'one-ring'
        ? '💍 The One Ring is yours — all abilities are yours. Find it in your backpack — open it to Wear.'
        : `💍 ${def ? def.name : 'The ring'} is yours — ${def ? def.abilityLabel : 'its power'}. Find it in your backpack — open it to Wear.`);
    };
    const doPrompt = (id) => {
      if (!zone || !hunter.alive) return;
      const free = entry.kind === 'roam';
      if (id.startsWith('open-chest:')) {
        if (!free) { showToast('This chest opens only in free roam.'); return; }
        const ringId = id.slice('open-chest:'.length);
        const chest = zone.chests && zone.chests[ringId];
        const spot = chestSpotForRing(ringId);
        if (chest && spot) {
          /* the reveal's eye target: the midpoint between the
           * walker and the chest, at the walker's eye height. */
          const eye = chestEyeTarget(walker.pos, { x: spot.x, z: spot.z }, zone.groundHeight(walker.pos.x, walker.pos.z) + 1.6);
          chest.open(eye);
          showToast('The chest opens — the ring rises to meet you.');
        }
        return;
      }
      if (id.startsWith('mine-wall:')) {
        if (!free) { showToast('Moria’s walls open only in free roam.'); return; }
        const wallId = id.slice('mine-wall:'.length);
        if (!zone.walls || !zone.walls[wallId] || zone.walls[wallId].broken) return;
        const nc = recordMoriaWall(campaignRef.current, wallId);
        campaignRef.current = nc;
        saveCampaign(nc);
        setCampaign(nc);
        const state = nc.moriaWalls[wallId];
        const res = zone.mineWall(wallId, state);
        if (res && res.broken) {
          showToast('⛏️ The wall gives way — the way is open. The chest waits within.');
        } else if (res) {
          showToast(`⛏️ The pickaxe bites — ${res.strikes}/${res.needed} strikes. The cracks deepen.`);
        }
        return;
      }
      if (id.startsWith('pickaxe-portal:')) {
        /* THE PICKAXE PORTAL (Merlin, Nov 29 ~20:30): the tap
         * opens the dialog — WHAT to do, WHERE, HOW TO COME BACK —
         * it does not summon the portal yet. Agreeing does that. */
        if (!free) { showToast('The Mars 2 portal opens in free roam.'); return; }
        const wallId = id.slice('pickaxe-portal:'.length);
        const ringId = moriaWallRingId(wallId);
        const def = ringId ? ringDef(ringId) : null;
        setPickaxePortalOverlay({ wallId, ringName: def ? def.name : 'Dwarven ring' });
        return;
      }
      if (id === 'forge-saber') {
        if (hasLightsaber()) { showToast('Your lightsaber is already forged.'); return; }
        try { updateBackpack((rec) => addItem(rec, lightsaberItemInput(), 1)); } catch { /* pack unavailable */ }
        const nc = openMorgoth(campaignRef.current);
        campaignRef.current = nc;
        saveCampaign(nc);
        setCampaign(nc);
        if (zone) zone.setMorgothArmed(true);
        showToast('⚔ A lightsaber, forged in the mountain’s fire. Morgoth will duel you now.');
        return;
      }
      if (id === 'lava-sacrifice') { setSacrificeOverlay(true); return; }
      if (id === 'volcano-sealed') {
        const n = guardianKillCount(campaignRef.current);
        showToast(`Sealed — ${n}/${GUARDIAN_COUNT} guardians slain. The door opens when all ten are dead.`);
        return;
      }
      if (id === 'market') { openMarket(); return; }
    };
    promptActionRef.current = doPrompt;

    /* THE SUMMONED TRAINING PORTAL (Merlin, Nov 28 ~17:00): the
     * TRAINING orb calls the doorway up in front of the user,
     * seated flush on the nearest surface ahead (training-portal.js
     * does the seating math). It stays until walked through or
     * dismissed. Free roam only — entering mid-mission would
     * strand the mission's state behind. */
    const buildTrainingPortalGroup = (seat) => {
      const g = new THREE.Group();
      g.name = 'training-portal';
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.6, 0.12, 10, 32),
        new THREE.MeshStandardMaterial({ color: 0xc9a227, emissive: 0xc9a227, emissiveIntensity: 0.8, metalness: 0.8, roughness: 0.35 }),
      );
      g.add(ring);
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(1.55, 32),
        new THREE.MeshBasicMaterial({ color: 0x7fd8d0, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
      );
      g.add(disc);
      g.position.set(seat.position.x, seat.position.y, seat.position.z);
      g.rotation.set(seat.rotX || 0, seat.rotY || 0, 0);
      return g;
    };
    const summonTrainingPortal = () => {
      if (!zone || !hunter.alive) return;
      if (entry.kind !== 'roam') { showToast('The training ground opens in free roam.'); return; }
      if (trainingPortalRef.current) return;
      const here = { x: walker.pos.x, z: walker.pos.z, yaw: walker.yaw, groundY: zone.groundHeight(walker.pos.x, walker.pos.z) };
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      /* Sprite.raycast in three 0.164 logs the missing camera and
       * then reads raycaster.camera.matrixWorld anyway — a null
       * camera throws mid-traversal ("Cannot read properties of
       * null (reading 'matrixWorld')"). The zone group holds
       * sprites (hunt/sense markers), so the camera rides along. */
      const ray = new THREE.Raycaster(camera.position, dir, 0.1, TRAINING_PORTAL_RANGE_M);
      ray.camera = camera;
      const hits = ray.intersectObject(zone.group, true);
      let seat = null;
      if (hits.length) {
        const h = hits[0];
        const n = h.face && h.face.normal ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
        seat = seatTrainingPortal({ point: { x: h.point.x, y: h.point.y, z: h.point.z }, normal: { x: n.x, y: n.y, z: n.z } }, here);
      } else {
        /* no wall ahead: cast down from a point ahead of the
         * walker to find the ground plane to lie on. */
        const fx = -Math.sin(walker.yaw), fz = -Math.cos(walker.yaw);
        const down = new THREE.Raycaster(new THREE.Vector3(walker.pos.x + fx * 5, here.groundY + 10, walker.pos.z + fz * 5), new THREE.Vector3(0, -1, 0), 0.1, 25);
        down.camera = camera; /* sprites in the group — see above */
        const dh = down.intersectObject(zone.group, true);
        if (dh.length) {
          seat = seatTrainingPortal({ point: { x: dh[0].point.x, y: dh[0].point.y, z: dh[0].point.z }, normal: { x: 0, y: 1, z: 0 } }, here);
        } else {
          seat = seatTrainingPortal(null, here);
        }
      }
      /* a standing portal stands ON the ground at the wall (or the
       * fallback spot) — its base at the ground, never floating at
       * the ray's height. */
      if (seat.mode !== 'ground') {
        seat.position.y = zone.groundHeight(seat.position.x, seat.position.z) + 1.6;
      }
      const g = buildTrainingPortalGroup(seat);
      scene.add(g);
      trainingPortalRef.current = { group: g, seat };
      setTrainingPortalUp(true);
      sfxUi('middleearth-portal');
      showToast(seat.mode === 'ground' ? 'A training portal lies on the ground ahead — walk through it.' : 'A training portal stands ahead — walk through it.');
    };
    const dismissTrainingPortal = () => {
      if (!trainingPortalRef.current) return;
      try { scene.remove(trainingPortalRef.current.group); } catch { /* noop */ }
      trainingPortalRef.current = null;
      setTrainingPortalUp(false);
      sfxUi('middleearth-ui-tap');
    };
    trainingPortalApiRef.current = { summon: summonTrainingPortal, dismiss: dismissTrainingPortal };

    /* THE PICKAXE PORTAL (Merlin, Nov 29 ~20:30): the Mars 2
     * doorway — the training portal's seating math, Mars-red so it
     * never reads as the training door. It stands until walked
     * through; the return record (which wall fired the prompt) is
     * written here, when the user agrees. */
    const buildPickaxePortalGroup = (seat) => {
      const g = new THREE.Group();
      g.name = 'pickaxe-portal';
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.6, 0.12, 10, 32),
        new THREE.MeshStandardMaterial({ color: 0xc0392b, emissive: 0xc0392b, emissiveIntensity: 0.8, metalness: 0.6, roughness: 0.4 }),
      );
      g.add(ring);
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(1.55, 32),
        new THREE.MeshBasicMaterial({ color: 0xff6b4a, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
      );
      g.add(disc);
      g.position.set(seat.position.x, seat.position.y, seat.position.z);
      g.rotation.set(seat.rotX || 0, seat.rotY || 0, 0);
      return g;
    };
    const summonPickaxePortal = (wallId) => {
      if (!zone || !hunter.alive) return;
      if (pickaxePortalRef.current) return;
      const here = { x: walker.pos.x, z: walker.pos.z, yaw: walker.yaw, groundY: zone.groundHeight(walker.pos.x, walker.pos.z) };
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      /* Sprite.raycast in three 0.164 logs the missing camera and
       * then reads raycaster.camera.matrixWorld anyway — a null
       * camera throws mid-traversal. The zone group holds sprites,
       * so the camera rides along (same as the training summon). */
      const ray = new THREE.Raycaster(camera.position, dir, 0.1, TRAINING_PORTAL_RANGE_M);
      ray.camera = camera;
      const hits = ray.intersectObject(zone.group, true);
      let seat = null;
      if (hits.length) {
        const h = hits[0];
        const n = h.face && h.face.normal ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
        seat = seatTrainingPortal({ point: { x: h.point.x, y: h.point.y, z: h.point.z }, normal: { x: n.x, y: n.y, z: n.z } }, here);
      } else {
        /* no wall ahead: cast down from a point ahead of the
         * walker to find the ground plane to lie on. */
        const fx = -Math.sin(walker.yaw), fz = -Math.cos(walker.yaw);
        const down = new THREE.Raycaster(new THREE.Vector3(walker.pos.x + fx * 5, here.groundY + 10, walker.pos.z + fz * 5), new THREE.Vector3(0, -1, 0), 0.1, 25);
        down.camera = camera; /* sprites in the group — see above */
        const dh = down.intersectObject(zone.group, true);
        if (dh.length) {
          seat = seatTrainingPortal({ point: { x: dh[0].point.x, y: dh[0].point.y, z: dh[0].point.z }, normal: { x: 0, y: 1, z: 0 } }, here);
        } else {
          seat = seatTrainingPortal(null, here);
        }
      }
      /* a standing portal stands ON the ground at the wall (or the
       * fallback spot) — its base at the ground, never floating at
       * the ray's height. */
      if (seat.mode !== 'ground') {
        seat.position.y = zone.groundHeight(seat.position.x, seat.position.z) + 1.6;
      }
      const g = buildPickaxePortalGroup(seat);
      scene.add(g);
      pickaxePortalRef.current = { group: g, seat, wallId };
      try { storeMoriaPickaxeReturn(wallId, window.sessionStorage); } catch { /* the return waits in the prompt instead */ }
      showToast(seat.mode === 'ground' ? 'A portal to Mars 2 lies on the ground ahead — walk through it.' : 'A portal to Mars 2 stands ahead — walk through it.');
    };
    pickaxePortalApiRef.current = { summon: summonPickaxePortal };

    /* The sacrifice (Merlin, Nov 27 — warned: death is perilous):
     * a REAL death — HP to 0, the soul recorded — but the fallen
     * overlay is replaced by the sacrifice wake: the hunter wakes
     * whole in the cave below. No item loss (provisional). */
    sacrificeRef.current = () => {
      if (!zone || !hunter.alive) return;
      setSacrificeOverlay(false);
      hurtHunter(hunter, 9999);
      zone.setPlayerAlive(false);
      const m = zone.hunt.morgoth;
      if (m && m.state === 'combat') { m.state = 'ready'; m.pending = []; }
      const nc = cutHeatOnDeath(campaignRef.current, pod.id);
      campaignRef.current = nc;
      saveCampaign(nc);
      setCampaign(nc);
      setSacrificeWake(true);
    };
    wakeRef.current = () => {
      if (!zone) return;
      setSacrificeWake(false);
      if (rideRef.current) { resetHorseBody(rideRef.current.horse); rideRef.current = null; }
      setMounted(null);
      setMountPrompt(null);
      mountPromptRef.current = null;
      walker.pos.x = 1416; walker.pos.z = 140; walker.yaw = -Math.PI / 2;
      walker.jumpY = 0; walker.jumpV = 0; walker.grounded = true;
      prevPlayerRef.current = { x: 1416, z: 140 };
      zone.setObserver(1416, 140);
      reviveHunter(hunter);
      zone.setPlayerAlive(true);
      zone.hunt.resetHunt();
      zone.hunt.setHeat(heatOf(campaignRef.current, pod.id));
      showToast('You wake in the cave below — whole. The chest waits.');
    };

    respawnRef.current = () => {
      /* fallen off the horse: the horse waits where it was left,
       * still rideable — the rider wakes at the pod's edge alone */
      if (rideRef.current) {
        resetHorseBody(rideRef.current.horse);
        rideRef.current = null;
      }
      setMounted(null);
      setMountPrompt(null);
      mountPromptRef.current = null;
      walker.pos.x = spawn.x; walker.pos.z = spawn.z; walker.yaw = spawn.yaw || 0;
      reviveHunter(hunter);
      if (zone) {
        zone.setPlayerAlive(true);
        zone.hunt.resetHunt();
        /* the meter was cut on death — carry the cut value in */
        zone.hunt.setHeat(heatOf(campaignRef.current, pod.id));
      }
      missionKillsRef.current = 0;
      if (mission && mission.hunt) setBeatState({ kills: 0, need: huntNeed });
      setFallen(false);
    };

    let raf = 0;
    let last = performance.now();
    let lastDecayReport = 0;
    // Gamepad strike state: rising-edge sets, reset when no pad is
    // attached so a held button can never fire stale on reconnect.
    let gpButtons = new Set();
    let gpPrevRt = 0;
    const frame = (now) => {
      if (cancelled) return;
      if (contextGuardRef.current && contextGuardRef.current.isLost()) { raf = requestAnimationFrame(frame); return; }
      // Gamepad: ✕/A (CONFIRM) and R2 (RT) strike, exactly like a
      // tap — rising edge only, so a held button never repeats.
      // onTap() itself guards intro/death/no-zone, so polling here
      // is safe during overlays.
      if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
        const pad = firstConnectedPad(navigator.getGamepads());
        if (pad) {
          if (triggerRisingEdge(gpPrevRt, pad.buttons)) onTap();
          const pressed = newlyPressedButtons(gpButtons, pad.buttons);
          gpButtons = pressedButtonSet(pad.buttons);
          if (pressed.includes(GAMEPAD_BUTTONS.CONFIRM)) onTap();
          gpPrevRt = triggerValue(Array.isArray(pad.buttons) ? pad.buttons[GAMEPAD_BUTTONS.RT] : null);
        } else { gpButtons = new Set(); gpPrevRt = 0; }
      }
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const t = now / 1000;
      dropField.update(walker.pos, dt);

      stepHunter(hunter, dt);
      const paused = introRef.current || beatOverlayRef.current || fallenRef.current || finaleRef.current || sacrificeOverlayRef.current || sacrificeWakeRef.current || pickaxePortalOverlayRef.current || marketOverlayRef.current;
      if (!paused) {
        /* No local regen (Dec 21 2026): the Ring of Mending's
         * per-second heal and the Warden's Shield regen are
         * deleted — the universal vitals regen (health + shield)
         * is the one regen everywhere. */
        const boss = zone.hunt.boss;
        const h = heroRef.current;
        const ride = rideRef.current;
        if (ride) {
          /* RIDING: the horse goes where the rider steers it, at
           * the gallop — sprint and jump are ignored from the
           * saddle (the gallop IS the fast speed; stacking the
           * sprint multiplier on it would pass 39 m/s). The
           * horse's own collider is left out of the step so the
           * rider is never pushed off their own horse; every
           * other collider still stops the horse dead, like any
           * solid thing. The boss's Voice slows the gallop too. */
          let rideSpeed = gaitSpeedRef.current;
          if (boss && boss.state === 'combat') {
            const d = Math.hypot(walker.pos.x - boss.x, walker.pos.z - boss.z);
            rideSpeed = gaitSpeedRef.current * bossSlowFactor(boss, d);
          }
          keys.consumeJump();
          touchRef.current.jump = false; // no jumping from the saddle
          stepWalker(walker, {
            fwd: keys.state.fwd + joyRef.current.y,
            strafe: keys.state.strafe + joyRef.current.x,
            sprint: false, jump: false,
          }, dt, {
            groundHeight: zone.groundHeight,
            colliders: zone.colliders.filter((c) => c !== ride.horse.collider),
            bounds: zone.bounds,
            snapY: true,
            speed: rideSpeed,
          });
          /* the horse travels with the rider: its facing follows
           * travel, its solid circle travels with it, and the
           * figure group rides at the walker's feet */
          ride.horse.x = walker.pos.x;
          ride.horse.z = walker.pos.z;
          ride.horse.yaw = horseYawForWalker(walker.yaw);
          ride.horse.collider.x = walker.pos.x;
          ride.horse.collider.z = walker.pos.z;
          ride.horse.group.position.set(walker.pos.x, zone.groundHeight(walker.pos.x, walker.pos.z), walker.pos.z);
          ride.horse.group.rotation.y = ride.horse.yaw;
        } else {
          /* the Emberstep ring: a quarter faster on foot. The
           * gallop keeps its own speed — the horse is the
           * horse's speed, not the ring's. */
          const ringSpeed = ringFx().moveSpeedMult;
          let speed = 10 * (h ? h.speedMult : 1) * ringSpeed;
          if (boss && boss.state === 'combat') {
            const d = Math.hypot(walker.pos.x - boss.x, walker.pos.z - boss.z);
            speed = 10 * (h ? h.speedMult : 1) * bossSlowFactor(boss, d) * ringSpeed;
          }
          const jump = keys.consumeJump() || touchRef.current.jump;
          touchRef.current.jump = false;
          stepWalker(walker, {
            fwd: keys.state.fwd + joyRef.current.y,
            strafe: keys.state.strafe + joyRef.current.x,
            sprint: keys.state.sprint || touchRef.current.sprint, jump,
          }, dt, {
            groundHeight: zone.groundHeight,
            colliders: zone.colliders,
            bounds: zone.bounds,
            snapY: true,
            speed,
          });
        }
        /* mount prompt: the nearest horse in range, threshold
         * crossings only (the Earth 2 board-prompt pattern) — the
         * button appears before the walker is pressed against the
         * horse, and never while mounted, dead, or mid-overlay */
        if (!rideRef.current && zone.horses && zone.horses.length && hunter.alive) {
          const near = nearestHorseInRange(zone.horses, walker.pos.x, walker.pos.z);
          const nearId = near ? near.id : null;
          if (nearId !== mountPromptRef.current) {
            mountPromptRef.current = nearId;
            setMountPrompt(near ? { id: near.id, name: near.name } : null);
          }
        } else if (mountPromptRef.current) {
          mountPromptRef.current = null;
          setMountPrompt(null);
        }

        /* the one proximity prompt (chests / forge / lava lake):
         * nearest candidate wins; state only on change. The
         * chest prompt shows in mission mode too — the tap is
         * what refuses it ("opens only in free roam"), so the
         * spaces are visible and the chests stay unopened. */
        {
          const c = campaignRef.current;
          const px = walker.pos.x, pz = walker.pos.z;
          const cands = [];
          const d2 = (x, z) => Math.hypot(px - x, pz - z);
          /* every ring chest, from the placements table (Nov 28):
           * one prompt per chest, nearest wins. The prompt opens
           * the chest; the reveal carries the ring to the backpack,
           * so there is no second TAKE tap. Moria chests stay shut
           * until their wall is mined open. */
          for (const spot of CHEST_PLACEMENTS) {
            if (spot.pod !== pod.id) continue;
            if (c.rings.owned[spot.ringId]) continue;
            if (spot.wallId && zone.walls && zone.walls[spot.wallId] && !zone.walls[spot.wallId].broken) continue;
            const chest = zone.chests && zone.chests[spot.ringId];
            const d = d2(spot.x, spot.z);
            if (chest && !chest.opened && d <= 3.5) {
              cands.push({ d, p: { id: `open-chest:${spot.ringId}`, label: 'OPEN', aria: `Open the chest — ${spot.place}` } });
            }
          }
          /* the Shire market (Merlin, Nov 30): the stall in the
           * Shire, inside the spawn-safe radius — walk up and
           * trade. The stall's seat is the data.js landmark, the
           * one source of truth for where it stands. */
          if (pod.id === 'shire') {
            const stall = (pod.landmarks || []).find((l) => l.type === 'shire-market');
            if (stall) {
              /* 6.5 m, not 4.5: the range is measured to the stall's
               * seat, but the walker stops at the counter/anvil
               * colliders — on some approaches that sits beyond
               * 4.5 m from the seat, so the orb never opened. */
              const md = d2(stall.x, stall.z);
              if (md <= 6.5) cands.push({ d: md, p: { id: 'market', label: 'MARKET', aria: 'Open the Shire market' } });
            }
          }
          /* the mineable walls (Moria): the MINE prompt shows
           * within reach, only while the user holds the pickaxe,
           * with the live strike count once the wall is rolled. */
          if (pod.id === 'rivendell') {
            try {
              if (hasPickaxe(getBackpackRecord())) {
                for (const spot of CHEST_PLACEMENTS) {
                  if (spot.builtIn !== 'moria' || !spot.wallId) continue;
                  const wall = zone.walls && zone.walls[spot.wallId];
                  if (!wall || wall.broken) continue;
                  const w = (campaignRef.current.moriaWalls || {})[spot.wallId];
                  const d = d2(wall.group.position.x, wall.group.position.z);
                  if (d <= 3.5) {
                    cands.push({ d, p: { id: `mine-wall:${spot.wallId}`, label: w && w.needed ? `MINE ${w.strikes}/${w.needed}` : 'MINE', aria: `Mine the wall — ${spot.place}` } });
                  }
                }
              } else {
                /* THE PICKAXE PORTAL (Merlin, Nov 29 ~20:30): no
                 * pickaxe yet — the prompt offers the way to Mars 2
                 * instead of a MINE the user cannot swing. Within
                 * the wall's outline range (6 m), wall still
                 * standing, no portal already up. A user who holds
                 * the pickaxe never sees this — the MINE branch
                 * above owns that case. */
                for (const spot of CHEST_PLACEMENTS) {
                  if (spot.builtIn !== 'moria' || !spot.wallId) continue;
                  const wall = zone.walls && zone.walls[spot.wallId];
                  if (!wall || wall.broken) continue;
                  const d = d2(wall.group.position.x, wall.group.position.z);
                  if (shouldShowPickaxePortal({ hasPickaxe: false, wallBroken: false, distM: d, portalUp: !!pickaxePortalRef.current })) {
                    cands.push({ d, p: { id: `pickaxe-portal:${spot.wallId}`, label: 'PICKAXE', aria: `No pickaxe yet — the way to Mars 2, at ${spot.place}` } });
                  }
                }
              }
            } catch { /* pack unavailable */ }
          }
          if (pod.id === 'mordor') {
            const saber = hasLightsaber();
            const fd = d2(VOLCANO_FORGE_HOME.x, VOLCANO_FORGE_HOME.z);
            if (!saber && fd <= 3.5) cands.push({ d: fd, p: { id: 'forge-saber', label: 'FORGE', aria: 'Forge a lightsaber' } });
            if (c.morgoth === 'dead') {
              const ld = d2(ARENA.cx, ARENA.cz);
              if (ld <= 7) cands.push({ d: ld, p: { id: 'lava-sacrifice', label: 'SACRIFICE', aria: 'Sacrifice yourself to the lava lake' } });
            }
            if (!zone.volcanoDoorOpen) {
              const dd = d2(VOLCANO_DOOR_HOME.x, VOLCANO_DOOR_HOME.z);
              if (dd <= 4) {
                const n = guardianKillCount(c);
                cands.push({ d: dd, p: { id: 'volcano-sealed', label: `SEALED ${n}/${GUARDIAN_COUNT}`, aria: 'The volcano door is sealed' } });
              }
            }
          }
          cands.sort((a, b) => a.d - b.d);
          const next = cands.length ? cands[0].p : null;
          if ((next && next.id) !== promptRef.current) {
            promptRef.current = next ? next.id : null;
            setRingPrompt(next);
          }
        }
      }
      /* the chest reveal completes into the backpack: when a chest's
       * reveal finishes, the ring is claimed exactly once (the
       * ownership guard inside claimChestRing makes the poll safe
       * to run every frame). */
      if (zone.chests) {
        for (const ringId of Object.keys(zone.chests)) {
          const chest = zone.chests[ringId];
          if (chest && chest.revealDone) claimChestRing(ringId);
        }
      }
      /* the summoned training portal: walking through it enters the
       * training ground, outside all realms. The portal ref is
       * cleared first so the push happens once. */
      if (trainingPortalRef.current && isInsideTrainingPortal(walker.pos, trainingPortalRef.current.seat)) {
        trainingPortalRef.current = null;
        setTrainingPortalUp(false);
        router.push('/training-ground?from=/middle-earth');
      }
      /* the summoned pickaxe portal: walking through it enters
       * Mars 2. The mouth is the pickaxe portal's own 1.2 m —
       * NOT the shared 2.2 m: the wall face sits 2.15 m from the
       * walker at the return spot, inside the shared mouth, and
       * the shared mouth would suck the walker through on the
       * first frame after Agree, without a step walked. */
      if (pickaxePortalRef.current && isInsideTrainingPortal(walker.pos, pickaxePortalRef.current.seat, PICKAXE_PORTAL_TRIGGER_R_M)) {
        pickaxePortalRef.current = null;
        router.push('/mars-2');
      }
      /* THIRD-PERSON FOLLOW (the honest nearest thing): the
       * walker's first-person eye is replaced by a camera that
       * trails the hero's body — drag-look turns hero and camera
       * together, the house chase-cam idiom. The pose comes from
       * lib/world/follow-camera.js: pitch turns the view, it never
       * dollies the camera (the old pitch-coupled height swung the
       * framing wildly on look-drag). No collision-swept shoulder
       * cam — that is a bigger camera system, not smuggled in here. */
      const h2 = heroRef.current;
      /* mounted, the head rides a saddle-height higher — the blend
       * keeps the camera from snapping up or down on mount/dismount */
      const seatY = seatHeightRef.current * rideBlendRef.current;
      const headY = zone.groundHeight(walker.pos.x, walker.pos.z) + seatY + (h2 ? h2.height * 0.9 : 1.6);
      if (viewModeRef.current === 'first') {
        // FIRST PERSON: eye at the head, hero body hidden.
        camera.position.set(walker.pos.x, headY, walker.pos.z);
        const fx = Math.sin(walker.yaw) * Math.cos(walker.pitch);
        const fz = Math.cos(walker.yaw) * Math.cos(walker.pitch);
        camera.lookAt(walker.pos.x + fx, headY + Math.sin(walker.pitch), walker.pos.z + fz);
        if (playerFig) playerFig.group.visible = false;
      } else {
        if (playerFig) playerFig.group.visible = true;
        const cam = followCameraPose({
          x: walker.pos.x, z: walker.pos.z, yaw: walker.yaw, pitch: walker.pitch,
          headY, groundHeight: zone.groundHeight,
        });
        camera.position.set(cam.cx, cam.cy, cam.cz);
        camera.lookAt(cam.lookX, cam.lookY, cam.lookZ);
      }
      /* the ridden horse's gallop pose, computed with the hero
       * pose below (pure math) and applied to the horse body after
       * zone.update() — the zone's figure update owns the body
       * absolutely, so the gallop is added on top of it */
      let gallopPose = null;
      let travellerSpeed = 0;
      let travellerBlend = 0;
      if (playerFig) {
        const ride = rideRef.current;
        /* mount/dismount blend: the hero rises into the saddle
         * (and sinks back down) over MOUNT_BLEND_S, never snapping */
        const blendTarget = ride ? 1 : 0;
        const b0 = rideBlendRef.current;
        rideBlendRef.current = blendTarget > b0
          ? Math.min(1, b0 + dt / MOUNT_BLEND_S)
          : Math.max(0, b0 - dt / MOUNT_BLEND_S);
        const blend = rideBlendRef.current;
        travellerBlend = blend;
        if (ride) seatHeightRef.current = riderSeatOffsetY(ride.horse.height, h2 ? h2.height : 1.85);
        playerFig.group.position.set(walker.pos.x, zone.groundHeight(walker.pos.x, walker.pos.z) + seatHeightRef.current * blend, walker.pos.z);
        playerFig.group.rotation.y = walker.yaw + Math.PI;
        /* Hero motion (round 3, 2026-11-15 — the glide fix): the
         * hero is an unrigged GLB (one fused mesh, no separable
         * legs), so the walk is a STEP RHYTHM on the whole body —
         * two bobs per cycle, a lateral weight shift onto the
         * planted foot, roll + pelvis/shoulder counter-twist in
         * counter-phase, a small forward surge per step. Travel
         * speed comes from real feet movement per frame (a
         * teleport-sized jump reads as standing, never as a
         * sprint); the phase advances at a readable step rate
         * (heroPhaseRate — ~4.5 steps/s at the 10 m/s walk, not
         * the old 7 sway cycles/s that blurred into a glide).
         * The figure's own breathing runs in update() first;
         * this pose is ADDED on top of it, never fighting it:
         * leanX/rollZ/swayX/stepZ are set before update()
         * (it owns position.y and rotation.y only), bobY/twistY
         * are added after it. */
        const prev = prevPlayerRef.current;
        const moved = prev ? Math.hypot(walker.pos.x - prev.x, walker.pos.z - prev.z) : 0;
        prevPlayerRef.current = { x: walker.pos.x, z: walker.pos.z };
        let speed = dt > 0 ? moved / dt : 0;
        if (moved > 2) speed = 0; // respawn/teleport, not a stride
        travellerSpeed = speed;
        // Footsteps: one per stride of real travel on foot (a
        // teleport-sized jump reads as standing, never as a stride;
        // mounted, the horse's gallop owns the rhythm instead).
        if (speed > 0.5 && moved <= 2 && !ride) {
          meStepAcc += moved;
          if (meStepAcc >= MIDDLEEARTH_STEP_STRIDE) {
            meStepAcc = 0;
            sfx(stepProfileId(meStepCount), zonePlayerPos());
            meStepCount += 1;
          }
        } else {
          meStepAcc = 0;
        }
        if (speed > 0.5) walkPhaseRef.current += dt * heroPhaseRate(speed);
        if (ride && speed > 0.5) ridePhaseRef.current += dt * gaitPhaseRate(speed);
        let swingP = 0;
        if (playerSwingRef.current > 0) {
          playerSwingRef.current = Math.max(0, playerSwingRef.current - dt);
          const p = 1 - playerSwingRef.current / 0.25;
          swingP = Math.sin(p * Math.PI);
        }
        const walkPose = heroMotionPose({
          speed, phase: walkPhaseRef.current, swingP, kind: playerSwingKindRef.current,
        });
        let pose = walkPose;
        if (ride || blend > 0) {
          /* SEATED: the rider borrows the horse's own bob so the
           * two never detach, and the walk pose blends into the
           * seat pose over the mount blend. The strike still
           * swings from the saddle — the walk pose already
           * carries the swing, so the blend would thin it by the
           * blend factor; add that share back on top. */
          gallopPose = horseGaitPose({ speed: ride ? speed : 0, phase: ridePhaseRef.current });
          const seatPose = heroSeatPose({
            speed: ride ? speed : 0, phase: ridePhaseRef.current, horseBobY: gallopPose.bobY,
          });
          pose = blendPoses(walkPose, seatPose, blend);
          if (swingP > 0 && blend > 0) {
            if (playerSwingKindRef.current === 'ranged') {
              pose = { ...pose, leanX: pose.leanX + 0.2 * swingP * blend, twistY: pose.twistY + 0.15 * swingP * blend };
            } else {
              pose = { ...pose, twistY: pose.twistY + 0.55 * swingP * blend, leanX: pose.leanX - 0.35 * swingP * blend };
            }
          }
        }
        if (playerBody) {
          playerBody.rotation.x = pose.leanX;
          playerBody.rotation.z = pose.rollZ;
          playerBody.position.x = pose.swayX;
          playerBody.position.z = pose.stepZ;
        }
        playerFig.update(t, dt, 6);
        /* the Gondor ring: ghost the figure while unseen — the
         * whole hunter fades, hand weapon with him. Restore
         * leaves `transparent` as-is (some materials start
         * transparent); opacity 1 is the visible state. */
        if (invisibleRef.current !== ghostAppliedRef.current) {
          ghostAppliedRef.current = invisibleRef.current;
          playerFig.group.traverse((o) => {
            if (o.isMesh && o.material) {
              if (invisibleRef.current) o.material.transparent = true;
              o.material.opacity = invisibleRef.current ? 0.35 : 1;
            }
          });
        }
        if (playerBody) {
          // update() owns position.y (breath) and rotation.y (sway)
          // absolutely — add the walk/swing pose on top of it.
          playerBody.position.y += pose.bobY;
          playerBody.rotation.y += pose.twistY;
        }
      }
      /* TRAVELLING CHARACTER: pin the roster model to the hero
       * figure's own transform (feet, facing, saddle lift) and
       * hide the PLAYABLE figure exactly while it shows. First
       * person hides both. Mounted, the traveller sits. */
      if (playerFig) {
        const showing = traveller.update({
          x: playerFig.group.position.x,
          y: playerFig.group.position.y,
          z: playerFig.group.position.z,
          yaw: playerFig.group.rotation.y,
          pose: travellerBlend > 0.5 ? 'seated' : undefined,
          speed: travellerSpeed,
          hidden: viewModeRef.current === 'first',
          dt, now: t,
        });
        if (showing) playerFig.group.visible = false;
      }
      zone.setObserver(walker.pos.x, walker.pos.z);
      if (!paused) checkBeat(walker.pos.x, walker.pos.z);

      /* boss HUD: update state only when it actually changes */
      const boss = zone.hunt.boss;
      if (boss) {
        const key = boss.state + ':' + boss.hp;
        if (key !== bossHudRef.current) {
          bossHudRef.current = key;
          setBossHud(boss.state === 'dormant' ? null
            : { hp: boss.hp, maxHp: boss.maxHp, phase: bossPhase(boss.hp), state: boss.state });
        }
      }

      /* morgoth HUD: the duel bar, same law — dead hides it */
      const morgoth = zone.hunt.morgoth;
      if (morgoth) {
        const key = morgoth.state + ':' + morgoth.hp;
        if (key !== morgothHudRef.current) {
          morgothHudRef.current = key;
          setMorgothHud(morgoth.state === 'dead' ? null
            : { hp: morgoth.hp, maxHp: morgoth.maxHp, phase: morgothPhase(morgoth.hp), state: morgoth.state });
        }
      }

      /* interior chip: which room the walker stands in */
      const interior = zone.currentInterior;
      if (interior !== interiorHudRef.current) {
        interiorHudRef.current = interior;
        setInteriorHud(interior);
      }

      /* hunt HUD: the meter, throttled to whole points */
      const heatInt = Math.round(zone.hunt.heat);
      if (heatInt !== huntHudRef.current) {
        huntHudRef.current = heatInt;
        setHuntHud({ heat: heatInt, level: zone.hunt.level });
      }

      /* ranger tracking sense + ring senses: nearest live orc,
       * every ~30 frames — the ring chips ride the same line.
       * Dawnlight reads the nearest live dragon or guardian;
       * oresight reads the nearest unopened ring chest; both
       * through wall and dark, distance and direction. */
      senseFrameRef.current += 1;
      if (senseFrameRef.current % 30 === 0) {
        const parts = [];
        if (h2 && h2.sense) {
          let best = null, bestD = Infinity;
          for (const o of zone.hunt.orcs) {
            if (o.state === 'dead') continue;
            const d = Math.hypot(o.x - walker.pos.x, o.z - walker.pos.z);
            if (d < bestD) { best = o; bestD = d; }
          }
          if (best && bestD <= 130) {
            const r = senseReading([best], walker.pos.x, walker.pos.z);
            parts.push(`🧭 Orc-sign: ${r.distM}m ${r.dir}`);
          } else {
            parts.push('🧭 Orc-sign: nothing near');
          }
        }
        const sfx = ringFx();
        if (sfx.dragonSense) {
          const live = [...zone.hunt.dragons, ...zone.hunt.guardians]
            .filter((d) => d && d.state !== 'dead');
          const r = senseReading(live, walker.pos.x, walker.pos.z);
          parts.push(r ? `🐉 Dragon-sign: ${r.distM}m ${r.dir}` : '🐉 Dragon-sign: none near');
        }
        if (sfx.chestSense) {
          /* Oresight senses the nearest unopened ring chest in this
           * pod, from the placements table — including Moria's
           * walled chests, which is how the sense leads the player
           * to the walls that hide them. */
          const chests = CHEST_PLACEMENTS
            .filter((s) => s.pod === pod.id && !campaignRef.current.rings.owned[s.ringId])
            .map((s) => ({ x: s.x, z: s.z }));
          const r = senseReading(chests, walker.pos.x, walker.pos.z);
          parts.push(r ? `💍 Chest-sign: ${r.distM}m ${r.dir}` : '💍 Chest-sign: none near');
        }
        const line = parts.join(' · ');
        if (line !== ringSenseRef.current) {
          ringSenseRef.current = line;
          setSenseHud(line);
        }
      }

      /* goal compass (travel missions only): the next checkpoint,
       * else the target — every ~15 frames, state only when the
       * reading actually changes (5° buckets, whole metres) */
      if (mission && !mission.hunt && senseFrameRef.current % 15 === 0) {
        let g = null;
        if (reached < cps.length) g = cps[reached];
        else if (tgt) g = tgt;
        if (g) {
          const dx = g.x - walker.pos.x, dz = g.z - walker.pos.z;
          const dist = Math.round(Math.hypot(dx, dz));
          const deg = goalArrowDeg(dx, dz, walker.yaw);
          const key = `${g.label || ''}|${dist}|${Math.round(deg / 5)}`;
          if (key !== goalHudRef.current) {
            goalHudRef.current = key;
            setGoalHud({ label: g.label || 'the goal', dist, deg });
          }
        } else if (goalHudRef.current !== '') {
          goalHudRef.current = '';
          setGoalHud(null);
        }
      }

      /* visible shots: step the records, fly the meshes, fade out */
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i];
        s.life -= dt;
        const impacted = stepProjectile(s.record, dt);
        s.built.group.position.set(s.record.pos[0], s.record.pos[1], s.record.pos[2]);
        if (impacted || s.life <= 0) {
          scene.remove(s.built.group);
          try { s.built.dispose(); } catch (e) { /* noop */ }
          shots.splice(i, 1);
        }
      }
      /* enemy bolts: fly straight, hit-test the walker — a
       * sidestep dodges one, standing still does not. */
      for (let i = enemyBolts.length - 1; i >= 0; i--) {
        const b = enemyBolts[i];
        b.life -= dt;
        const ended = stepProjectile(b.record, dt);
        b.built.group.position.set(b.record.pos[0], b.record.pos[1], b.record.pos[2]);
        let hit = false;
        if (hunter.alive) {
          const h = heroRef.current;
          const chestY = zone.groundHeight(walker.pos.x, walker.pos.z) + (h ? h.height * 0.85 : 1.4);
          const hd = Math.hypot(b.record.pos[0] - walker.pos.x, b.record.pos[2] - walker.pos.z);
          if (hd < 1.0 && Math.abs(b.record.pos[1] - chestY) < 1.2) hit = true;
        }
        if (hit || ended || b.life <= 0) {
          scene.remove(b.built.group);
          try { b.built.dispose(); } catch (e) { /* noop */ }
          enemyBolts.splice(i, 1);
          if (hit) onPlayerHit(b.dmg, b.orc, 'bolt');
        }
      }
      for (let i = arcs.length - 1; i >= 0; i--) {
        const a = arcs[i];
        a.life -= dt;
        if (a.life <= 0) {
          scene.remove(a.built.mesh);
          try { a.built.dispose(); } catch (e) { /* noop */ }
          arcs.splice(i, 1);
          continue;
        }
        a.built.mesh.material.opacity = Math.max(0, (a.life / a.built.life) * 0.9);
      }
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.life -= dt;
        if (f.life <= 0) {
          scene.remove(f.built.sprite);
          try { f.built.dispose(); } catch (e) { /* noop */ }
          flashes.splice(i, 1);
          continue;
        }
        f.built.sprite.material.opacity = Math.max(0, f.life / f.built.life);
        const sc = 1.4 + (1 - f.life / f.built.life) * 0.8;
        f.built.sprite.scale.set(sc, sc, 1);
      }

      // Dino companions hunt beside the walker (their own step):
      // the agent gets the live hostiles, the fight the player is
      // already in (the nearest orc chasing the walker, or
      // Saruman in combat, is the owner's target), and whatever
      // is close enough to be swinging at the owner — and reports
      // dinoHit events back through applyDinoHit. No hostiles in
      // this realm, no hunt context: the dino heels, as before.
      {
        const hostiles = [];
        for (const o of zone.hunt.orcs) {
          if (o.state === 'dead') continue;
          hostiles.push({ id: `orc-${o.recordId}`, x: o.x, z: o.z, alive: true, state: o.state, kind: o.kind, recordId: o.recordId, ref: o });
        }
        const boss = zone.hunt.boss;
        if (boss && boss.state === 'combat') {
          hostiles.push({ id: 'saruman', x: boss.x, z: boss.z, alive: true, state: boss.state, kind: 'boss', isBoss: true, ref: boss });
        }
        for (const g of zone.hunt.guardians) {
          if (g.state === 'dead') continue;
          hostiles.push({ id: `guardian-${g.guardianId}`, x: g.x, z: g.z, alive: true, state: g.state, kind: g.kind, isGuardian: true, ref: g });
        }
        const morgoth = zone.hunt.morgoth;
        if (morgoth && morgoth.state === 'combat') {
          hostiles.push({ id: 'morgoth', x: morgoth.x, z: morgoth.z, alive: true, state: morgoth.state, kind: 'boss', isMorgoth: true, ref: morgoth });
        }
        let ownerTarget = null;
        let ownerTargetD = Infinity;
        for (const h of hostiles) {
          const d = Math.hypot(h.x - walker.pos.x, h.z - walker.pos.z);
          const fighting = h.isBoss || h.state === 'chase';
          if (fighting && d < ownerTargetD) { ownerTarget = h; ownerTargetD = d; }
        }
        let attacker = null;
        let attackerD = Infinity;
        for (const h of hostiles) {
          const d = Math.hypot(h.x - walker.pos.x, h.z - walker.pos.z);
          if (d <= 3 && d < attackerD) { attacker = h; attackerD = d; }
        }
        updateCompanions(companions, dt, {
          hostiles, ownerTarget, attacker, ownerId: 'player', onEvent: applyDinoHit,
        });
        // Assist XP: a target the dino hurt that has since died
        // to the player's hand pays the dino its assist share.
        if (dinoDamaged.size) {
          for (const [targetId, dinoId] of [...dinoDamaged.entries()]) {
            const orc = zone.hunt.orcs.find((o) => `orc-${o.recordId}` === targetId);
            if (orc && orc.state === 'dead') {
              dinoDamaged.delete(targetId);
              const h = companions.find((x) => x && x.dinoId === dinoId);
              /* the Ambition ring doubles this too. */
              awardXpScaled(h, XP_ASSIST);
            }
          }
        }
      }
      zone.update(t, dt);
      /* Dragon breath/bite visuals step AFTER the zone (the poll
       * reads the wind-up state the zone just stepped). */
      stepDragonVisuals(dt);
      /* GALLOP: the ridden horse's body rocks AFTER the zone's own
       * figure update (which owns body y/rotation absolutely) —
       * the same add-on-top pattern as the hero pose. Standing
       * mounted is all zeros: the horse stands, breathing only. */
      if (rideRef.current && gallopPose) {
        const hb = rideRef.current.horse.group.getObjectByName('figure-body');
        if (hb) {
          hb.position.y += gallopPose.bobY;
          hb.rotation.x = gallopPose.pitchX;
          hb.rotation.z = gallopPose.rollZ;
        }
      }
      // LINGERING DECAY (Merlin, 2026-11-15): report the walker to
      // the decay bus, throttled — the heartbeat turns movement into
      // decayed spots (while a carrier) and infection checks.
      const nowMs = performance.now();
      if (nowMs - lastDecayReport > 2500) {
        lastDecayReport = nowMs;
        reportDecayPosition('/middle-earth', walker.pos.x, walker.pos.z);
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      dropField.dispose();
      soundRef.current?.stopLoop(MIDDLEEARTH_AMBIENT_ID);
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      detachers.forEach((d) => { try { d(); } catch (e) { /* noop */ } });
      strikeRef.current = () => {};
      if (mePoseRef.current && mePoseRef.current.walker === walker) {
        meLastPoseRef.current = {
          podId: pod.id,
          pose: {
            x: walker.pos.x, y: walker.pos.y || 0, z: walker.pos.z,
            yaw: walker.yaw, pitch: walker.pitch || 0,
          },
        };
      }
      zoneRef.current = null;
      rideRef.current = null;
      rideApiRef.current = null;
      setMounted(null);
      setMountPrompt(null);
      try { if (playerFig) playerFig.dispose(); } catch (e) { /* noop */ }
      try { traveller.dispose(); } catch (e) { /* noop */ }
      if (travellerRef.current === traveller) travellerRef.current = null;
      /* carry the hunt meter back to the campaign store */
      try {
        const nc = setHeat(campaignRef.current, pod.id, zone.hunt.heat);
        campaignRef.current = nc;
        saveCampaign(nc);
        setCampaign(nc);
      } catch (e) { /* noop */ }
      /* a reveal in flight when the zone goes away still lands in
       * the backpack — the ring is never lost, never stuck floating. */
      try {
        if (zone.chests) {
          for (const ringId of Object.keys(zone.chests)) {
            const chest = zone.chests[ringId];
            if (chest && chest.revealActive) claimChestRing(ringId);
          }
        }
      } catch (e) { /* noop */ }
      /* the summoned training portal goes with the zone. */
      try {
        if (trainingPortalRef.current) { scene.remove(trainingPortalRef.current.group); trainingPortalRef.current = null; setTrainingPortalUp(false); }
      } catch (e) { /* noop */ }
      /* the summoned pickaxe portal goes with the zone too — the
       * return record stays in sessionStorage either way, so the
       * way back is never lost with the doorway. */
      try {
        if (pickaxePortalRef.current) { scene.remove(pickaxePortalRef.current.group); pickaxePortalRef.current = null; }
      } catch (e) { /* noop */ }
      try { zone.dispose(); } catch (e) { /* noop */ }
      // Dino companions leave with the zone; the record keeps
      // their state, so they rejoin in the next realm.
      for (const h of companionsRef.current.splice(0)) { try { h.dispose(); } catch (e) { /* noop */ } }
      dinoApiRef.current = null;
      scene.remove(zone.group);
      for (const s of shots) {
        scene.remove(s.built.group);
        try { s.built.dispose(); } catch (e) { /* noop */ }
      }
      for (const b of enemyBolts) {
        scene.remove(b.built.group);
        try { b.built.dispose(); } catch (e) { /* noop */ }
      }
      for (const a of arcs) {
        scene.remove(a.built.mesh);
        try { a.built.dispose(); } catch (e) { /* noop */ }
      }
      for (const f of flashes) {
        scene.remove(f.built.sprite);
        try { f.built.dispose(); } catch (e) { /* noop */ }
      }
      for (const v of dragonVisuals.values()) {
        scene.remove(v.cone.group);
        try { v.cone.dispose(); } catch (e) { /* noop */ }
        scene.remove(v.bite.mesh);
        try { v.bite.dispose(); } catch (e) { /* noop */ }
      }
      dragonVisuals.clear();
      handWeaponRef.current = null;
      if (handWeapon.group) {
        if (playerBody) playerBody.remove(handWeapon.group);
        disposeHandGroup(handWeapon.group);
        handWeapon.group = null;
      }
      for (const g of sheathed.groups.values()) {
        if (playerBody) playerBody.remove(g);
        disposeHandGroup(g);
      }
      sheathed.groups.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, podId, entry]);


  // Spawn persistence + return-to-base — FREE ROAM only, one pose
  // per pod (missions keep their scripted starts and register
  // nothing). BASE is the pod spawn. Declared after the zone
  // effect so the restore lands on the live walker. A pickaxe
  // return spawnOverride wins over the restore; BASE stands down
  // during intro/fallen/finale overlays, the market, and mounted.
  useWorldPersistence({
    key: mode === 'zone' && entry && entry.kind === 'roam' && podId
      ? `middle-earth-${podId}` : null,
    route: '/middle-earth',
    label: pod ? `${pod.name} spawn` : 'Middle-earth spawn',
    base: { x: 0, y: 0, z: 95, yaw: Math.PI, pitch: 0 },
    canReturn: () => !!(
      mePoseRef.current && mePoseRef.current.podId === podId
      && !introRef.current && !fallenRef.current && !beatOverlayRef.current
      && !rideRef.current && !marketOverlayRef.current
    ),
    getPose: () => {
      const live = mePoseRef.current;
      if (live && live.podId === podId) {
        const w = live.walker;
        return { x: w.pos.x, y: w.pos.y || 0, z: w.pos.z, yaw: w.yaw, pitch: w.pitch || 0 };
      }
      const last = meLastPoseRef.current;
      if (last && last.podId === podId) return { ...last.pose };
      return { x: 0, y: 0, z: 95, yaw: Math.PI, pitch: 0 };
    },
    setPose: (pose, meta) => {
      const live = mePoseRef.current;
      if (!live || live.podId !== podId) return;
      if (meta && meta.source === 'restore' && live.spawnOverride) return;
      const w = live.walker;
      w.pos.x = pose.x; w.pos.z = pose.z;
      w.yaw = pose.yaw; w.pitch = pose.pitch || 0;
      w.jumpY = 0; w.jumpV = 0; w.grounded = true;
      prevPlayerRef.current = { x: pose.x, z: pose.z };
      if (live.zone && live.zone.setObserver) live.zone.setObserver(pose.x, pose.z);
    },
  }, [mode, podId, entry && entry.kind]);

  const onJoy = useCallback((x, y) => { joyRef.current = { x, y }; }, []);
  const gate = gateProgress(campaign);
  /* reticle by the hand in use, from the backpack law's own table:
   * melee blade -> dot; bow -> chevron; wizard staff -> dot.
   * An equipped weapon lends its own reticle to the hand it arms. */
  const equippedEntry = equippedWeaponEntry(pack);
  const reticle = weapon === 'ranged'
    ? (equippedReticleForSlot(equippedEntry, 'ranged') || RETICLE_BY_CLASS[hero.ranged.kind] || 'dot')
    : (equippedReticleForSlot(equippedEntry, 'melee') || 'dot');

  /* Weapon orbs show what the hand actually fires (the V1/V2
   * video bug: equipping the Revolver left the ranged orb on
   * the bow icon + 34 — the orbs read only the hero's numbers).
   * A weapon that arms a hand lends that hand its glyph and its
   * damage: a spear lends the ranged hand its thrown-spear
   * glyph, the melee hand its thrust one. The Portal Gun's pack
   * damage is 0 by design, so its orb keeps the hero's number
   * — the glyph still changes to the gun. */
  const ORB_GLYPH_BY_CLASS = {
    firearm: '🔫', bow: '🏹', spear: '🔱', blade: '🗡',
    blunt: '🔨', cane: '🦯', staff: '🔮', portal: '🔫', saber: '⚔️',
  };
  const orbFor = (hand) => {
    const heroLabel = hand === 'ranged' ? hero.rangedLabel : hero.meleeLabel;
    const heroDmg = hand === 'ranged' ? hero.ranged.dmg : hero.meleeDmg;
    const fallback = { glyph: heroLabel.split(' ')[0], dmg: heroDmg, name: heroLabel };
    const eq = equippedEntry;
    if (!eq || !eq.meta) return fallback;
    const cls = eq.meta.weaponClass;
    const arms = hand === 'ranged'
      ? (cls === 'bow' || cls === 'firearm' || cls === 'spear')
      : (cls === 'blade' || cls === 'blunt' || cls === 'spear' || cls === 'cane' || cls === 'staff' || cls === 'saber');
    if (!arms) return fallback;
    const d = Math.floor(Number(eq.meta.damage));
    return {
      glyph: ORB_GLYPH_BY_CLASS[cls] || fallback.glyph,
      dmg: Number.isFinite(d) && d > 0 ? d : heroDmg,
      name: (typeof eq.name === 'string' && eq.name) || heroLabel,
    };
  };
  const meleeOrb = orbFor('melee');
  const rangedOrb = orbFor('ranged');

  /* The ring orb (Merlin, Nov 27): enable/disable the active
   * ring WITHOUT switching weapons or items — one boolean flip.
   * The active ring is the One Ring when owned, else the ring
   * most recently claimed (rings.js). Wearing a different owned
   * ring is the backpack row's job (wearRing, below) — the One
   * Ring cannot be unseated while it is owned. */
  const ringOwned = Object.keys(campaign.rings.owned || {}).length > 0;
  const toggleRing = () => {
    const nc = setRingEnabled(campaignRef.current, !campaignRef.current.rings.enabled);
    campaignRef.current = nc;
    saveCampaign(nc);
    setCampaign(nc);
    const def = ringDef(nc.rings.activeId);
    showToast(nc.rings.enabled
      ? `💍 ${def ? def.name : 'The ring'} wakes — ${def && def.ability === 'all' ? 'every power at once' : def ? def.abilityLabel : 'its power'}.`
      : '💍 The ring sleeps.');
  };
  /* Wear an owned ring (the backpack row's Wear button). The
   * worn ring is the one whose power is live; the One Ring
   * holds its seat while it is owned (rings.js). */
  const wearRing = (ringId) => {
    const nc = selectRing(campaignRef.current, ringId);
    campaignRef.current = nc;
    saveCampaign(nc);
    setCampaign(nc);
    const def = ringDef(nc.rings.activeId);
    showToast(def
      ? `💍 ${def.name} is worn — ${def.ability === 'all' ? 'every power at once' : def.abilityLabel}.`
      : '💍 The ring is worn.');
  };
  const INTERIOR_LABELS = {
    hall: '🏛 The Great Hall',
    tunnel: '🕳 The tunnels beneath the White City',
    chamber: '💍 The chest chamber',
    arena: '🌋 The mountain’s tip',
    cave: '🕯 The cave below the lava',
  };

  /* mission state line, shared by the full card and the tucked chip:
   * kills or gates, the par clock, and the goal compass */
  const missionStateLine = activeMission && (
    <>
      {activeMission.hunt
        ? `⚔ ${beatState ? beatState.kills : 0}/${activeMission.hunt.count} orcs`
        : `Gates ${beatState ? beatState.reached : 0}/${beatState ? beatState.total : 0}`}
      {activeMission.par ? ` · ⏱ ${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, '0')} / par ${Math.floor(activeMission.par / 60)}:${String(activeMission.par % 60).padStart(2, '0')}` : ''}
      {goalHud ? (<> · 🧭 {goalHud.label} {goalHud.dist}m <span style={{ display: 'inline-block', transform: `rotate(${goalHud.deg}deg)` }}>↑</span></>) : null}
    </>
  );
  return (
    <div style={styles.root}>
      <style>{'@keyframes meFade { from { opacity: 0; } to { opacity: 1; } } @keyframes mePulse { 0%,100% { opacity: 1; } 50% { opacity: 0.45; } }'}</style>
      <canvas ref={canvasRef} style={styles.canvas} />

      {/* Menu background video: behind the menu + map screens only —
          the zone keeps the 3D canvas alone. Full-bleed under the
          menu scrims; the overlay (zIndex 30) and map (zIndex 20)
          sit above it, so the menu content never moves. */}
      {(mode === 'menu' || mode === 'map') && (
        <video data-testid="menu-bg-video" src={MENU_BG_VIDEO} poster={MENU_BG_POSTER}
          muted loop playsInline autoPlay preload="auto" aria-hidden="true"
          style={styles.menuBgVideo} />
      )}

      {webglFail && (
        <div style={styles.overlay}>
          <div style={styles.panel}>
            <div style={styles.panelTitle}>3D isn’t available on this device.</div>
          </div>
        </div>
      )}

      {/* ================= MENU ================= */}
      {mode === 'menu' && (
        <div style={styles.overlay}>
          <div style={styles.menuPanel}>
            <div style={styles.kicker}>A POCKET WORLD</div>
            <h1 style={styles.title}>Middle-earth</h1>
            <p style={styles.blurb}>
              Six lands to roam — the Shire to Mordor — and one errand through all of them:
              the orcs are abroad again. Hunt them. Then go to Isengard, and finish it.
            </p>
            <div style={styles.campaignStrip}>
              <span>⚔ Orcs hunted: <b>{campaign.totalKills}</b></span>
              <span>{campaign.saruman === 'dead' ? '🏆 Saruman has fallen' : gate.open ? '🗼 The way to Isengard is open' : `🗼 Saruman stirs at ${gate.total}/${gate.needed} kills`}</span>
              <span>💍 Rings: <b>{Object.keys(campaign.rings.owned || {}).length}/{RING_COUNT}</b></span>
              <span>🐉 Guardians: <b>{guardianKillCount(campaign)}/{GUARDIAN_COUNT}</b></span>
            </div>
            <button style={{ ...styles.primaryBtn, ...neutralGraphic(), color: '#f5ecc9' }} onClick={() => setMode('map')}>View the Map</button>
            <p style={{ fontSize: 11, opacity: 0.6, textAlign: 'center', marginTop: 12, letterSpacing: '0.08em' }}>Sound effects by vinish.dev, CC BY 4.0</p>
          </div>
        </div>
      )}

      {/* ================= MAP ================= */}
      {mode === 'map' && (
        <div style={styles.mapWrap}>
          <div style={styles.mapHead}>
            <button style={{ ...styles.ghostBtn, ...neutralGraphic() }} onClick={() => setMode('menu')}>← Back</button>
            <div style={styles.mapTitle}>The Map of Middle-earth</div>
            <div style={{ width: 74 }} />
          </div>

          <div style={styles.campaignCard}>
            <div style={styles.campaignTitle}>⚔ The Hunt — Campaign</div>
            <div style={styles.campaignPods}>
              {DATA.POD_ORDER.map((id) => (
                <span key={id} style={styles.campaignPod}>
                  {DATA.PODS[id].name.replace(/^The /, '')}: <b>{campaign.killsByPod[id] || 0}</b> kills
                  {heatOf(campaign, id) > 0 ? ` · hunt ${heatLevel(heatOf(campaign, id))}` : ''}
                </span>
              ))}
            </div>
            <div style={styles.gateRow}>
              <span>Total kills <b>{gate.total}</b></span>
              <div style={styles.gateBarOuter}>
                <div style={{ ...styles.gateBarInner, width: `${Math.min(100, (gate.total / gate.needed) * 100)}%` }} />
              </div>
              <span>{campaign.saruman === 'dead' ? 'Saruman: FALLEN 🏆' : gate.open ? 'Saruman: the way is open' : `Saruman: ${gate.total}/${gate.needed}`}</span>
            </div>
            <div style={styles.gateRow}>
              <span>💍 Rings of Power <b>{Object.keys(campaign.rings.owned || {}).length}/{RING_COUNT}</b>{campaign.rings.activeId && ringDef(campaign.rings.activeId) ? ` — wearing ${ringDef(campaign.rings.activeId).name}` : ''}</span>
              <span>🐉 Guardians <b>{guardianKillCount(campaign)}/{GUARDIAN_COUNT}</b>{guardiansAllDead(campaign) ? ' — the volcano door stands open' : ''}</span>
              <span>{campaign.morgoth === 'dead' ? '🌋 Morgoth: FALLEN 🏆' : campaign.morgoth === 'open' ? '🌋 Morgoth: the duel waits' : '🌋 Morgoth: forge a lightsaber'}</span>
            </div>
            {campaign.saruman === 'dead' && (
              <div style={styles.campaignNote}>The campaign is complete. The lands remain open — roam them freely.</div>
            )}
          </div>

          {/* hero pick: the fellowship cast. The pick persists in
              the progress store and you PLAY AS that figure; the
              twin's NPC seat in its home pod stands empty. */}
          <div style={styles.campaignCard}>
            <div style={styles.campaignTitle}>🧝 Choose your hero</div>
            <div style={styles.heroGrid}>
              {PLAYABLE_ORDER.map((key) => {
                const h = PLAYABLE[key];
                const picked = hero.key === key;
                return (
                  <button key={key}
                    style={{ ...styles.heroBtn, ...(picked ? styles.heroBtnOn : null), ...neutralGraphic() }}
                    onClick={() => {
                      const np = DATA.setHero(progress, key);
                      DATA.saveProgress(np);
                      setProgress(np);
                    }}>
                    <span style={styles.heroName}>{h.name}{picked ? ' ✓' : ''}</span>
                    <span style={styles.heroBlurb}>{h.blurb}</span>
                    <span style={styles.heroStats}>
                      {h.meleeLabel} {h.meleeDmg} · {h.rangedLabel} {h.ranged.dmg}/{h.ranged.range}m
                    </span>
                  </button>
                );
              })}
            </div>
            <div style={styles.heroNote}>
              Playing as <b>{hero.name}</b> — {hero.blurb} The dark lord stays in Mordor; he is not a hero pick.
            </div>
          </div>

          <div style={styles.podGrid}>
            {DATA.POD_ORDER.map((id) => {
              const d = DATA.PODS[id];
              const done = DATA.podMissionsDone(progress, id);
              const selected = selectedId === id;
              return (
                <div key={id} style={{ ...styles.podCard, ...(selected ? styles.podCardSel : null) }}>
                  <button style={{ ...styles.podCardMain, ...podGraphic(id) }} onClick={() => setSelectedId(selected ? null : id)}>
                    <span style={styles.podName}>{d.name}</span>
                    <span style={styles.podMeta}>
                      {done}/{d.missions.length} missions{progress.beatsDone[id] ? ' · ✓ first tale told' : ''}
                      {' · '}⚔ {campaign.killsByPod[id] || 0} kills
                    </span>
                  </button>
                  {selected && (
                    <div style={styles.podDetail}>
                      <div style={styles.howVisit}>How do you want to visit?</div>
                      {(d.missions || []).map((m) => {
                        const isDone = DATA.isMissionDone(progress, id, m);
                        return (
                          <button key={m.id} style={{ ...styles.missionBtn, ...podGraphic(id) }}
                            onClick={() => enterPod(id, { kind: 'mission', missionId: m.id })}>
                            <span>🎯 {m.title} {isDone ? '✓' : ''}</span>
                            <span style={styles.missionMeta}>
                              {DATA.DIFFICULTY_LABELS[m.difficulty] || ''}{m.hunt ? ` · hunt ${m.hunt.count}` : ''}{m.par ? ` · par ${Math.floor(m.par / 60)}:${String(m.par % 60).padStart(2, '0')}` : ''}
                            </span>
                          </button>
                        );
                      })}
                      <button style={{ ...styles.roamBtn, ...podGraphic(id) }} onClick={() => enterPod(id, { kind: 'roam' })}>
                        🧭 Free Roam — no objectives, progress untouched
                      </button>
                      {id === 'rohan' && (
                        <div style={styles.bossNote}>
                          {campaign.saruman === 'dead'
                            ? '🗼 Isengard stands silent. Saruman has fallen.'
                            : gate.open
                              ? '🗼 Isengard: Saruman waits at Orthanc — go and finish it.'
                              : `🗼 Isengard stirs… the finale opens at ${gate.needed} campaign kills (${gate.total} so far).`}
                        </div>
                      )}
                      {id === 'gondor' && (
                        <a href="/world-engine/weapons?patron=dwarf" style={{ ...styles.roamBtn, ...podGraphic('gondor'), display: 'block', marginTop: '0.5rem', textDecoration: 'none' }}>
                          ⚒️ The Dwarven Smith keeps a forge by the White Tree — commission a weapon
                        </a>
                      )}
                      {id === 'gondor' && (
                        <div style={styles.bossNote}>
                          🏛 Walk the Great Hall — the tunnels beneath the White City hold a Ring of Power.
                        </div>
                      )}
                      {id === 'mordor' && (
                        <div style={styles.bossNote}>
                          {guardiansAllDead(campaign)
                            ? '🌋 The ten guardians are dead — the volcano door stands open. Beyond it: the duel, the lake, the One Ring.'
                            : `🐉 Ten guardians ring the mountain — ${guardianKillCount(campaign)}/${GUARDIAN_COUNT} slain. Beyond them: the duel, the lake, the One Ring.`}
                        </div>
                      )}
                      {id === 'mordor' && (
                        <div style={styles.taskList}>
                          {guardianTasks(campaign).map((t) => (
                            <div key={t.id} style={t.done ? styles.taskDone : styles.taskTodo}>
                              {t.done ? `✓ ${t.title} — done` : `○ ${t.title}`}
                            </div>
                          ))}
                        </div>
                      )}
                      {id === 'rivendell' && (
                        <>
                          <div style={styles.bossNote}>
                            🏔️ Moria waits east of the valley — the West-gate, a stone door in the valley. Five Dwarven ring chests hide behind walls only a pickaxe can open.
                          </div>
                          {(() => {
                            let pt = null;
                            try { pt = pickaxeTask(getBackpackRecord(), campaign.moriaWalls); } catch { pt = null; }
                            return pt ? (
                              <div style={styles.taskList}>
                                <div style={styles.taskTodo}>○ {pt.title}</div>
                              </div>
                            ) : null;
                          })()}
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= ZONE HUD ================= */}
      {mode === 'zone' && pod && (
        <>
          {/* the top band, stacked in normal flow — header row,
              objective row, hunt row, each its own band, none on
              top of another (Nov 15 phone video: the old absolute
              stack clipped the hunt pill at the left edge and the
              mission card sat on the header). The container is
              pointer-events-none; the tappable rows opt back in. */}
          <div style={styles.hudTop}>
            <div style={styles.topBar}>
              <OrbButton accent={GOLD} onClick={() => { setMode('map'); setEntry(null); }} ariaLabel="Map">
                <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>🗺</span>
              </OrbButton>
              <div style={styles.zoneTitle}>{pod.name} · {hero.name}</div>
              {/* No HP bar / shield chip here: the root VitalsHud
                  shows the universal pools everywhere (Dec 21). */}
              {/* kills chip, re-homed from the dissolved weapon bar */}
              <span style={styles.killsChip}>⚔ {campaign.totalKills}</span>
              {pod.id === 'mordor' && (
                <span style={styles.killsChip}>🐉 {guardianKillCount(campaign)}/{GUARDIAN_COUNT}</span>
              )}
              {/* the ring orb (Merlin, Nov 27): enable/disable the
                  active ring without switching weapons or items */}
              {ringOwned && (
                <OrbButton accent={GOLD} size={48} active={!!campaign.rings.enabled}
                  onClick={toggleRing}
                  ariaLabel={`${ringDef(campaign.rings.activeId) ? `${ringDef(campaign.rings.activeId).name} — ${ringDef(campaign.rings.activeId).ability === 'all' ? 'all powers' : ringDef(campaign.rings.activeId).abilityLabel}` : 'Ring'} — tap to ${campaign.rings.enabled ? 'disable' : 'enable'}`}>
                  <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>💍</span>
                </OrbButton>
              )}
              {/* the training portal (Merlin, Nov 28 ~17:00): the
                  TRAINING orb summons the doorway to the training
                  ground in front of the user; tapping again
                  dismisses it. Free roam only. */}
              <OrbButton accent={GOLD} size={48} active={trainingPortalUp}
                onClick={() => {
                  const api = trainingPortalApiRef.current;
                  if (!api) return;
                  if (trainingPortalUp) api.dismiss();
                  else api.summon();
                }}
                ariaLabel={trainingPortalUp ? 'Dismiss the training portal' : 'Summon the training ground portal'}>
                <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>🎓</span>
                <OrbLabel>{trainingPortalUp ? 'DISMISS' : 'TRAINING'}</OrbLabel>
              </OrbButton>
              {/* mute: the launcher-wide Sound & vibration setting */}
              <OrbButton accent={GOLD} size={48} onClick={toggleMute}
                ariaLabel={muted ? 'Unmute sound' : 'Mute sound'}>
                <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>{muted ? '🔇' : '🔊'}</span>
              </OrbButton>
            </div>

            {activeMission && !intro && !beatOverlay && (
              missionHudCollapsed ? (
                <OrbButton accent={GOLD} onClick={expandMissionHud} title="Tap to open the mission card"
                  ariaLabel={`${activeMission.title} · ${missionStateLine} — tap to open the mission card`}
                  style={{ pointerEvents: 'auto' }}>
                  <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>🎯</span>
                </OrbButton>
              ) : (
                <div style={{ ...styles.missionHud, cursor: 'pointer' }} onClick={() => setMissionHudCollapsed(true)} title="Tap to tuck away">
                  <div style={styles.missionHudTitle}>🎯 {activeMission.title} <span style={{ fontSize: '0.8rem' }}>▾</span></div>
                  <div style={styles.missionHudObj}>{activeMission.objective}</div>
                  <div style={styles.missionHudState}>{missionStateLine}</div>
                </div>
              )
            )}

            {entry && entry.kind === 'roam' && (
              roamCard ? (
                <div style={styles.roamCardFull}>
                  <div style={styles.roamCardTitle}>🧭 Free Roam — {pod.name}</div>
                  <div>No objectives. The hunt still counts: every orc you fell feeds the campaign.</div>
                </div>
              ) : (
                <div style={styles.roamChip}>🧭 Free Roam</div>
              )
            )}

            {interiorHud && (
              <div style={styles.roamChip}>{INTERIOR_LABELS[interiorHud] || interiorHud}</div>
            )}

            {/* the hunt meter: readable danger, always visible,
                in its own row below the objective — it wraps
                instead of running off the screen edge. */}
            {huntHud && (
              <div style={styles.huntChip}>
                🔥 The hunt: {huntHud.level} · {huntHud.heat}
                {senseHud ? <span style={styles.senseText}> · {senseHud}</span> : null}
              </div>
            )}

            {/* HORSES RIDEABLE (Merlin, Nov 15 ~00:57): the mount
                prompt lives here, in the top band's own flow — a
                visible plain circle orb in reach, like the
                egg-steal button, never hidden inside a collapsed
                panel and never overlapping the HUD rows above it
                or the action column. While mounted it becomes the
                Dismount orb; walking away is NOT dismount. */}

            {/* the one proximity prompt (chests / forge / lava
                lake): one orb, dynamic label — the tap is the
                interaction (open, take, forge, sacrifice). */}
            {ringPrompt && !mounted && (
              <OrbButton accent={GOLD}
                onClick={() => { if (promptActionRef.current) promptActionRef.current(ringPrompt.id); }}
                ariaLabel={ringPrompt.aria}
                style={{ pointerEvents: 'auto' }}>
                <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>{ringPrompt.id === 'market' ? '🏪' : ringPrompt.id === 'lava-sacrifice' ? '🌋' : ringPrompt.id === 'forge-saber' ? '⚔️' : ringPrompt.id === 'volcano-sealed' ? '🔒' : '💍'}</span>
                <OrbLabel>{ringPrompt.label}</OrbLabel>
              </OrbButton>
            )}
          </div>

          {bossHud && bossHud.state !== 'ready' && (
            <div style={styles.bossBar}>
              <div style={styles.bossName}>SARUMAN THE WHITE {bossHud.phase > 1 ? `· Phase ${bossHud.phase}` : ''}</div>
              <div style={styles.bossOuter}><div style={{ ...styles.bossInner, width: `${(bossHud.hp / bossHud.maxHp) * 100}%` }} /></div>
            </div>
          )}
          {bossHud && bossHud.state === 'ready' && (
            <div style={styles.bossHint}>🗼 Saruman waits at Orthanc — approach, if you dare.</div>
          )}

          {morgothHud && morgothHud.state === 'combat' && (
            <div style={styles.bossBar}>
              <div style={styles.bossName}>MORGOTH {morgothHud.phase > 1 ? `· Phase ${morgothHud.phase}` : ''}</div>
              <div style={styles.bossOuter}><div style={{ ...styles.bossInner, background: '#ff3a1a', width: `${(morgothHud.hp / morgothHud.maxHp) * 100}%` }} /></div>
            </div>
          )}
          {dragonHud && dragonHud.hp > 0 && (
            <div style={styles.bossBar} data-testid="dragon-hp-bar">
              <div style={styles.bossName}>🐉 {dragonHud.name} · {dragonHud.hp}/{dragonHud.maxHp}</div>
              <div style={styles.bossOuter}><div style={{ ...styles.bossInner, background: '#ff7a2a', width: `${Math.max(0, (dragonHud.hp / dragonHud.maxHp) * 100)}%` }} /></div>
            </div>
          )}
          {morgothHud && morgothHud.state === 'ready' && (
            <div style={styles.bossHint}>🌋 Morgoth stirs — approach, blade in hand.</div>
          )}
          {morgothHud && morgothHud.state === 'dormant' && interiorHud === 'arena' && (
            <div style={styles.bossHint}>🌋 Morgoth will not duel the unarmed — forge a lightsaber at the volcano forge.</div>
          )}

          {/* reticle: blade wears the dot, the bow the chevron —
              the backpack reticle law, read from its own table */}
          {!intro && !fallen && (
            <div style={styles.reticle} aria-hidden="true">
              {reticle === 'chevron' ? <span style={styles.chevron}>⌄</span> : <span style={styles.dot}>•</span>}
            </div>
          )}

          {/* weapon orbs — free-floating, draggable, persistent
              (Merlin, Nov 16 ~02:42 — the shared orb dock,
              lib/world/orb-dock.js): the old weaponBar row is
              dissolved. Each orb shows the weapon's glyph +
              damage, the full name stays in its aria-label. Home
              slots are the row's old spots at the bottom-right,
              left of the backpack's own home: ranged nearest the
              backpack, melee left of it. The kills chip moved up
              into the top bar; the backpack keeps its own docked
              home at the row's right end. */}
          <OrbButton accent={GOLD} active={weapon === 'melee'}
            {...dock.bind('melee')}
            style={dock.styleFor('melee', { right: 'calc(0.8rem + 112px + 0.9rem)', bottom: BOTTOM_CLEAR })}
            onClick={() => setWeapon('melee')}
            ariaLabel={`${meleeOrb.name} ${meleeOrb.dmg} — tap to switch to melee`}>
            <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>{meleeOrb.glyph}</span>
            <span style={{ fontSize: 9, lineHeight: 1 }}>{meleeOrb.dmg}</span>
          </OrbButton>
          <OrbButton accent={GOLD} active={weapon === 'ranged'}
            {...dock.bind('ranged')}
            style={dock.styleFor('ranged', { right: 'calc(0.8rem + 56px + 0.45rem)', bottom: BOTTOM_CLEAR })}
            onClick={() => setWeapon('ranged')}
            ariaLabel={`${rangedOrb.name} ${rangedOrb.dmg} — tap to switch to ranged`}>
            <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>{rangedOrb.glyph}</span>
            <span style={{ fontSize: 9, lineHeight: 1 }}>{rangedOrb.dmg}</span>
          </OrbButton>
          <div style={styles.backpackHome}>
            <BackpackHud realm="middle-earth" realmLabel="Middle-earth" combatApplies docked
              onDinoSummon={(it) => { if (dinoApiRef.current) dinoApiRef.current.summon(it); }}
              onDinoRecall={(it) => { if (dinoApiRef.current) dinoApiRef.current.recall(it); }}
              onRingWear={(ringId) => wearRing(ringId)}
              activeRingId={campaign.rings.activeId} />
          </div>

          {/* touch actions: the right-thumb column — strike, jump,
              sprint — parked mid-right, clear of the weapon orbs
              below it and the top bar above it */}
          {!intro && !fallen && (
            <AttackOrbCombat {...combatHudProps(combat, { bottom: 190, right: 16 })} />
          )}
          {!intro && !fallen && (
            <div style={styles.actionCol}>
              <button style={styles.actionBtn}
                onClick={() => setViewMode((v) => (v === 'third' ? 'first' : 'third'))}
                aria-label={viewMode === 'third' ? 'Switch to first person' : 'Switch to third person'}>
                👁<span style={styles.actionLabel}>{viewMode === 'third' ? '1ST' : '3RD'}</span>
              </button>
              <button style={styles.actionBtn}
                onClick={() => {
                  if (mounted) { if (rideApiRef.current) rideApiRef.current.dismount(); }
                  else if (rideApiRef.current) rideApiRef.current.summon();
                }}
                aria-label={mounted ? 'Dismount horse' : 'Summon horse'}>
                🐎<span style={styles.actionLabel}>{mounted ? 'OFF' : 'HORSE'}</span>
              </button>
              {mounted && (
                <button style={styles.actionBtn}
                  onClick={() => {
                    gaitSpeedRef.current = nextGaitSpeed(gaitSpeedRef.current);
                    setGaitLabel(gaitForSpeed(gaitSpeedRef.current));
                  }}
                  aria-label={`Horse gait ${gaitLabel} — tap to change speed`}>
                  »<span style={styles.actionLabel}>{gaitLabel.toUpperCase()}</span>
                </button>
              )}
              <button style={styles.actionBtn}
                onPointerDown={() => { touchRef.current.jump = true; }}
                aria-label="Jump">
                ⤒<span style={styles.actionLabel}>Jump</span>
              </button>
              <button style={{ ...styles.actionBtn, ...(sprintHeld ? styles.actionBtnOn : null) }}
                onPointerDown={() => { touchRef.current.sprint = true; setSprintHeld(true); }}
                onPointerUp={() => { touchRef.current.sprint = false; setSprintHeld(false); }}
                onPointerLeave={() => { touchRef.current.sprint = false; setSprintHeld(false); }}
                onPointerCancel={() => { touchRef.current.sprint = false; setSprintHeld(false); }}
                aria-label="Sprint">
                »<span style={styles.actionLabel}>Sprint</span>
              </button>
            </div>
          )}

          {showStrikeHint && !intro && !fallen && (
            <div style={styles.strikeHint}>ATTACK orb to fight · drag to look · left stick to walk</div>
          )}

          {/* the move stick, parked bottom-left in thumb reach —
              never again bare in flow under the Map button */}
          <div style={styles.stickWrap}>
            <ControlsCore world="middle-earth" onMove={onJoy} size={120} accent={GOLD}
              onCharacterPick={(id) => { if (travellerRef.current) travellerRef.current.setCharacter(id); }}>
              {((mountPrompt && !mounted) || mounted) && (
                <>
                  {mountPrompt && !mounted && (
                    <OrbButton accent={GOLD}
                      onClick={() => { if (rideApiRef.current) rideApiRef.current.mountPrompted(); }}
                      ariaLabel={`Mount ${mountPrompt.name}`}
                      style={{ pointerEvents: 'auto' }}>
                      <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>🐎</span>
                      <OrbLabel>MOUNT</OrbLabel>
                    </OrbButton>
                  )}
                  {mounted && (
                    <OrbButton accent={GOLD}
                      onClick={() => { if (rideApiRef.current) rideApiRef.current.dismount(); }}
                      ariaLabel="Dismount"
                      style={{ pointerEvents: 'auto' }}>
                      <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>⬇</span>
                      <OrbLabel>OFF</OrbLabel>
                    </OrbButton>
                  )}
                </>
              )}
            </ControlsCore>
          </div>
        </>
      )}

      {/* mission intro */}
      {mode === 'zone' && intro && activeMission && (
        <div style={styles.overlay}>
          <div style={styles.panel}>
            <div style={styles.kicker}>{pod ? pod.name : ''} · {DATA.DIFFICULTY_LABELS[activeMission.difficulty] || ''}</div>
            <div style={styles.panelTitle}>{activeMission.title}</div>
            <p style={styles.blurb}>{activeMission.text}</p>
            <p style={styles.objective}>Objective: {activeMission.objective}</p>
            <button style={styles.primaryBtn} onClick={() => { setIntro(false); soundRef.current?.unlock(); soundRef.current?.startLoop(MIDDLEEARTH_AMBIENT_ID); }}>Begin</button>
          </div>
        </div>
      )}

      {/* mission complete */}
      {mode === 'zone' && beatOverlay && (
        <div style={styles.overlay}>
          <div style={styles.panel}>
            <div style={styles.panelTitle}>Tale told. ✓</div>
            <p style={styles.blurb}>
              {activeMission ? activeMission.title : 'Mission'} complete
              {finishInfo && finishInfo.par
                ? ` in ${Math.floor(finishInfo.seconds / 60)}:${String(finishInfo.seconds % 60).padStart(2, '0')} (par ${Math.floor(finishInfo.par / 60)}:${String(finishInfo.par % 60).padStart(2, '0')}) — ${finishInfo.seconds <= finishInfo.par ? 'inside par. Swiftly done.' : 'the road took longer than par; the tale is no less told.'}`
                : '.'}
            </p>
            <button style={styles.primaryBtn} onClick={() => { setBeatOverlay(false); setMode('map'); setEntry(null); }}>Back to the Map</button>
            <button style={styles.ghostBtnBlock} onClick={() => setBeatOverlay(false)}>Keep roaming here</button>
          </div>
        </div>
      )}

      {/* fallen */}
      {mode === 'zone' && fallen && (
        <div style={styles.overlay}>
          <div style={styles.panel}>
            <div style={styles.panelTitle}>You have fallen</div>
            <p style={styles.blurb}>The road goes ever on — but not for the careless. You wake at the pod’s edge, whole again. Your kills and tales are kept; the orcs who felled you regroup.</p>
            <button style={styles.primaryBtn} onClick={() => respawnRef.current()}>Rise again</button>
          </div>
        </div>
      )}

      {/* the sacrifice (Merlin, Nov 27 — warned: death is
          perilous): the lake takes you, and the fall secures
          the power. Confirm, then wake in the cave below. */}
      {mode === 'zone' && sacrificeOverlay && (
        <div style={styles.overlay}>
          <div style={styles.panel}>
            <div style={styles.kicker}>THE LAVA LAKE</div>
            <div style={styles.panelTitle}>The sacrifice</div>
            <p style={styles.blurb}>The lake will take you. Death is perilous — but the fall secures the power. You will wake in the cave below.</p>
            <button style={styles.primaryBtn} onClick={() => sacrificeRef.current()}>Fall into the lake</button>
            <button style={styles.ghostBtnBlock} onClick={() => setSacrificeOverlay(false)}>Step back</button>
          </div>
        </div>
      )}

      {/* the pickaxe portal (Merlin, Nov 29 ~20:30): no pickaxe yet
          at a Dwarven-ring wall — WHAT to do, WHERE, HOW TO COME
          BACK. Agreeing opens the Mars 2 portal in front of the
          user; declining closes the window, no portal. */}
      {mode === 'zone' && pickaxePortalOverlay && (
        <div style={styles.overlay}>
          <div style={styles.panel}>
            <div style={styles.kicker}>{PICKAXE_PORTAL_KICKER}</div>
            <div style={styles.panelTitle}>{PICKAXE_PORTAL_TITLE}</div>
            <p style={styles.blurb}>{pickaxePortalBody(pickaxePortalOverlay.ringName)}</p>
            <button style={styles.primaryBtn} onClick={() => { const api = pickaxePortalApiRef.current; const wallId = pickaxePortalOverlay.wallId; setPickaxePortalOverlay(null); if (api) api.summon(wallId); }}>{PICKAXE_PORTAL_AGREE_LABEL}</button>
            <button style={styles.ghostBtnBlock} onClick={() => setPickaxePortalOverlay(null)}>{PICKAXE_PORTAL_DECLINE_LABEL}</button>
          </div>
        </div>
      )}
      {/* the Shire market (Merlin, Nov 30): trade hunt collections
          + gold for forged weapons and the Warden's Shield. The
          FORGE orbs are plain circle orbs, the house pattern; the
          panel scrolls when the shelf outgrows the phone. */}
      {mode === 'zone' && marketOpen && (
        <div style={{ ...styles.overlay, zIndex: 60 }}>
          <div style={{ ...styles.panel, maxHeight: '82vh', overflowY: 'auto', textAlign: 'left' }}>
            <div style={{ position: 'sticky', top: 0, display: 'flex', justifyContent: 'flex-end', zIndex: 2 }}>
              <OrbButton accent={GOLD} size={48} onClick={closeMarket} ariaLabel="Close the market">
                <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>✕</span>
                <OrbLabel>CLOSE</OrbLabel>
              </OrbButton>
            </div>
            <div style={styles.kicker}>THE SHIRE · MARKET</div>
            <div style={styles.panelTitle}>The Shire Market</div>
            <p style={styles.blurb}>Trade what the orcs left behind — hides, teeth, bones, dragon scales — and gold, for forged steel and a shield that takes the blow for you.</p>
            <div style={styles.marketStock}>
              <div style={styles.marketStockTitle}>YOUR STOCK</div>
              <div>🪙 Gold: {marketGold == null ? '…' : marketGold}</div>
              {['orc-hide', 'orc-tooth', 'orc-bone', 'crude-iron', 'dragon-scale', 'fire-orb'].map((id) => (
                <div key={id}>{MARKET_MATERIALS[id]}: {countItem(pack, id)}</div>
              ))}
              <div>🛡 Shield: {market.shieldTier === 0 ? 'none forged yet' : `${SHIELD_TIERS[market.shieldTier].name} — forging refills your universal shield`}</div>
            </div>
            {marketRecipes().map((r) => {
              const afford = marketAffordability(pack, marketGold == null ? Number.POSITIVE_INFINITY : marketGold, r, market);
              const missing = afford.missing.map((m) => {
                if (m.item === 'gold') return `${m.need - m.held} more gold`;
                if (m.item === 'shield-tier') return 'needs the earlier shield first';
                return `${MARKET_MATERIALS[m.item] || m.item} ${m.held}/${m.need}`;
              }).join(', ');
              return (
                <div key={r.id} style={styles.marketRow}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={styles.marketName}>{r.name}{r.kind === 'weapon' ? ` · ${r.damage} dmg` : ' · refills universal shield'}</div>
                    <div style={styles.marketBlurb}>{r.blurb}</div>
                    <div style={styles.marketCost}>{r.cost.materials.map((m) => `${MARKET_MATERIALS[m.id]} ×${m.qty}`).join(' + ')} + 🪙 {r.cost.gold}</div>
                    {!afford.ok && <div style={styles.marketMissing}>Short: {missing}</div>}
                  </div>
                  <OrbButton accent={GOLD} size={56} disabled={!afford.ok || marketBusy === r.id} onClick={() => forgeRecipe(r)} ariaLabel={`Forge ${r.name}`}>
                    <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>{r.kind === 'shield' ? '🛡' : '⚔️'}</span>
                    <OrbLabel>{marketBusy === r.id ? '…' : 'FORGE'}</OrbLabel>
                  </OrbButton>
                </div>
              );
            })}
            {marketError && <p style={styles.marketError}>{marketError}</p>}
          </div>
        </div>
      )}
      {mode === 'zone' && sacrificeWake && (
        <div style={styles.overlay}>
          <div style={styles.panel}>
            <div style={styles.kicker}>BELOW THE LAVA</div>
            <div style={styles.panelTitle}>You wake in the cave</div>
            <p style={styles.blurb}>The fall is behind you. You are whole — and something gold waits on the plinth.</p>
            <button style={styles.primaryBtn} onClick={() => wakeRef.current()}>Wake in the cave</button>
          </div>
        </div>
      )}

      {/* finale */}
      {mode === 'zone' && finaleOverlay && (
        <div style={styles.overlay}>
          <div style={styles.panel}>
            <div style={styles.kicker}>THE CAMPAIGN</div>
            <div style={styles.panelTitle}>Saruman has fallen 🏆</div>
            <p style={styles.blurb}>Isengard is broken, and the white staff is in your backpack. The lands stay open — roam them, and tell the tale.</p>
            <button style={styles.primaryBtn} onClick={() => { setFinaleOverlay(false); setMode('map'); setEntry(null); }}>Back to the Map</button>
            <button style={styles.ghostBtnBlock} onClick={() => setFinaleOverlay(false)}>Stand in the silent vale</button>
          </div>
        </div>
      )}

      {toast && <div style={styles.toast}>{toast}</div>}
    </div>
  );
}

const styles = {
  root: { position: 'fixed', inset: 0, overflow: 'hidden', background: '#10130c', fontFamily: 'Georgia, serif', color: '#f0e6c8' },
  canvas: { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'none' },
  /* menu background video: full-bleed above the canvas (no z-index),
   * below the map (20), the overlays (30) and the HUD (10) — the
   * video never covers a control, and it never shows in a zone. */
  menuBgVideo: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 1, pointerEvents: 'none' },
  overlay: { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(6,8,5,0.55)', padding: '1rem', zIndex: 30 },
  panel: { maxWidth: 520, width: '100%', background: 'rgba(16,20,12,0.92)', border: `1px solid ${GOLD}`, borderRadius: 16, padding: '1.4rem', textAlign: 'center', animation: 'meFade 0.4s ease' },
  menuPanel: { maxWidth: 560, width: '100%', background: 'rgba(16,20,12,0.9)', border: `1px solid ${GOLD}`, borderRadius: 18, padding: '2rem 1.6rem', textAlign: 'center', animation: 'meFade 0.5s ease' },
  kicker: { letterSpacing: '0.3em', fontSize: '0.7rem', color: GOLD, marginBottom: '0.5rem' },
  title: { fontSize: '2.6rem', margin: '0.2rem 0 0.8rem', color: '#f5ecc9' },
  panelTitle: { fontSize: '1.5rem', marginBottom: '0.6rem', color: '#f5ecc9' },
  blurb: { lineHeight: 1.55, color: '#ddd2ae', fontSize: '0.98rem' },
  objective: { color: GOLD, marginTop: '0.6rem' },
  campaignStrip: { display: 'flex', gap: '1.2rem', justifyContent: 'center', flexWrap: 'wrap', margin: '1rem 0 1.2rem', color: '#cfc49c', fontSize: '0.92rem' },
  primaryBtn: { background: GOLD, color: '#221a08', border: 'none', borderRadius: 10, padding: '0.7rem 1.5rem', fontSize: '1rem', fontFamily: 'Georgia, serif', cursor: 'pointer', marginTop: '0.6rem' },
  ghostBtn: { background: 'rgba(16,20,12,0.75)', color: '#f0e6c8', border: `1px solid ${GOLD}`, borderRadius: 8, padding: '0.4rem 0.8rem', cursor: 'pointer', fontFamily: 'Georgia, serif', flexShrink: 0, whiteSpace: 'nowrap' },
  ghostBtnBlock: { display: 'block', margin: '0.7rem auto 0', background: 'none', border: 'none', color: '#cfc49c', cursor: 'pointer', fontFamily: 'Georgia, serif', textDecoration: 'underline' },
  /* map background: the same green radial wash as before, now
   * translucent so the menu video shows through it — the cards
   * above keep their own near-opaque fills, so nothing loses
   * readability. Layout (position, inset, padding, zIndex) untouched. */
  mapWrap: { position: 'absolute', inset: 0, overflowY: 'auto', padding: `calc(${BANNER_CLEAR}) 1rem calc(${CARD_CLEAR})`, background: 'radial-gradient(ellipse at 50% 30%, rgba(36,49,24,0.62) 0%, rgba(16,19,12,0.88) 70%)', zIndex: 20 },
  mapHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', maxWidth: 880, margin: '0 auto 1rem' },
  mapTitle: { flex: '1 1 auto', minWidth: 0, textAlign: 'center', fontSize: '1.15rem', color: '#f5ecc9', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  campaignCard: { maxWidth: 880, margin: '0 auto 1rem', background: 'rgba(22,28,16,0.92)', border: `1px solid ${GOLD}`, borderRadius: 14, padding: '1rem 1.2rem' },
  campaignTitle: { fontSize: '1.05rem', color: '#f5ecc9', marginBottom: '0.5rem' },
  campaignPods: { display: 'flex', flexWrap: 'wrap', gap: '0.4rem 1rem', color: '#cfc49c', fontSize: '0.9rem' },
  gateRow: { display: 'flex', alignItems: 'center', gap: '0.8rem', marginTop: '0.7rem', flexWrap: 'wrap', fontSize: '0.92rem' },
  gateBarOuter: { flex: '1 1 140px', height: 10, background: 'rgba(255,255,255,0.12)', borderRadius: 5, overflow: 'hidden' },
  gateBarInner: { height: '100%', background: GOLD, borderRadius: 5, transition: 'width 0.4s ease' },
  campaignNote: { marginTop: '0.5rem', color: GOLD, fontSize: '0.9rem' },
  heroGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.5rem', marginTop: '0.5rem' },
  heroBtn: { display: 'flex', flexDirection: 'column', gap: '0.2rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(216,178,92,0.35)', borderRadius: 10, color: '#f0e6c8', padding: '0.6rem 0.8rem', cursor: 'pointer', fontFamily: 'Georgia, serif', textAlign: 'left' },
  heroBtnOn: { border: `1px solid ${GOLD}`, background: 'rgba(216,178,92,0.14)' },
  heroName: { color: '#f5ecc9', fontSize: '0.98rem' },
  heroBlurb: { color: '#cfc49c', fontSize: '0.85rem', lineHeight: 1.4 },
  heroStats: { color: GOLD, fontSize: '0.82rem' },
  heroNote: { marginTop: '0.6rem', color: '#cfc49c', fontSize: '0.88rem' },
  podGrid: { maxWidth: 880, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '0.7rem' },
  podCard: { background: 'rgba(20,26,15,0.92)', border: '1px solid rgba(216,178,92,0.4)', borderRadius: 14, overflow: 'hidden' },
  podCardSel: { border: `1px solid ${GOLD}` },
  podCardMain: { width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', background: 'none', border: 'none', color: '#f0e6c8', padding: '0.9rem 1.1rem', cursor: 'pointer', fontFamily: 'Georgia, serif', textAlign: 'left', flexWrap: 'wrap' },
  podName: { fontSize: '1.15rem', color: '#f5ecc9' },
  podMeta: { color: '#bdb28c', fontSize: '0.88rem' },
  podDetail: { borderTop: '1px solid rgba(216,178,92,0.3)', padding: '0.8rem 1.1rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' },
  howVisit: { color: GOLD, fontSize: '0.9rem', marginBottom: '0.2rem' },
  missionBtn: { display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(216,178,92,0.35)', borderRadius: 10, color: '#f0e6c8', padding: '0.55rem 0.8rem', cursor: 'pointer', fontFamily: 'Georgia, serif', textAlign: 'left' },
  missionMeta: { color: '#bdb28c', fontSize: '0.85rem' },
  roamBtn: { background: 'rgba(216,178,92,0.14)', border: `1px solid ${GOLD}`, borderRadius: 10, color: '#f5ecc9', padding: '0.55rem 0.8rem', cursor: 'pointer', fontFamily: 'Georgia, serif', textAlign: 'left' },
  bossNote: { color: '#e8d9a8', fontSize: '0.9rem', marginTop: '0.3rem' },
  taskList: { marginTop: '0.3rem', display: 'flex', flexDirection: 'column', gap: '0.15rem' },
  taskDone: { color: '#9db89a', fontSize: '0.85rem', textDecoration: 'line-through', opacity: 0.75 },
  taskTodo: { color: '#e8d9a8', fontSize: '0.85rem' },
  /* the top band, stacked in normal flow: one flex column, the
   * header row full-width, the objective and hunt rows centred
   * in their own bands below it. Nothing here is absolutely
   * positioned against a guessed rem offset, so no row can sit
   * on another on a narrow phone — the Nov 15 overlap fix. */
  hudTop: { position: 'absolute', top: 'max(0.6rem, env(safe-area-inset-top))', left: '0.8rem', right: '0.8rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem', zIndex: 10, pointerEvents: 'none' },
  topBar: { display: 'flex', alignItems: 'center', gap: '0.6rem', width: '100%', pointerEvents: 'auto' },
  zoneTitle: { flex: '1 1 auto', minWidth: 0, fontSize: '1.05rem', color: '#f5ecc9', textShadow: '0 1px 4px rgba(0,0,0,0.7)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  huntChip: { background: 'rgba(16,20,12,0.78)', border: '1px solid rgba(216,178,92,0.45)', borderRadius: 999, padding: '0.35rem 0.9rem', fontSize: '0.88rem', color: '#e8d9a8', maxWidth: '100%', textAlign: 'center', lineHeight: 1.45, pointerEvents: 'none' },
  /* mount / dismount: a gold pill in the top band's own flow —
   * pointer-events back on (the band itself is pointer-events-none) */
  mountBtn: { background: 'rgba(216,178,92,0.95)', color: '#221a08', border: `1px solid ${GOLD}`, borderRadius: 999, padding: '0.55rem 1.1rem', fontSize: '0.95rem', fontWeight: '700', fontFamily: 'Georgia, serif', cursor: 'pointer', pointerEvents: 'auto', minHeight: 44 },
  senseText: { color: '#bcd6ff' },
  roamCardFull: { maxWidth: 420, width: '100%', background: 'rgba(16,20,12,0.9)', border: `1px solid ${GOLD}`, borderRadius: 14, padding: '1rem 1.2rem', textAlign: 'center', animation: 'meFade 0.4s ease', lineHeight: 1.5 },
  roamCardTitle: { color: '#f5ecc9', marginBottom: '0.3rem', fontSize: '1.05rem' },
  roamChip: { background: 'rgba(16,20,12,0.75)', border: '1px solid rgba(216,178,92,0.5)', borderRadius: 999, padding: '0.25rem 0.8rem', fontSize: '0.85rem' },
  missionHud: { background: 'rgba(16,20,12,0.82)', border: '1px solid rgba(216,178,92,0.55)', borderRadius: 12, padding: '0.55rem 0.9rem', textAlign: 'center', maxWidth: '100%', pointerEvents: 'auto' },
  missionHudTitle: { color: '#f5ecc9', fontSize: '0.98rem' },
  missionHudObj: { color: '#cfc49c', fontSize: '0.85rem' },
  missionHudState: { color: GOLD, fontSize: '0.85rem', marginTop: '0.15rem' },
  missionChip: { background: 'rgba(16,20,12,0.82)', border: '1px solid rgba(216,178,92,0.55)', borderRadius: 12, padding: '0.45rem 0.9rem', textAlign: 'center', maxWidth: '100%', color: '#f5ecc9', fontSize: '0.88rem', fontFamily: 'Georgia, serif', cursor: 'pointer', lineHeight: 1.45, pointerEvents: 'auto' },
  bossBar: { position: 'absolute', bottom: 'max(6rem, calc(env(safe-area-inset-bottom) + 5.5rem))', left: '50%', transform: 'translateX(-50%)', width: 'min(520px, calc(100% - 2rem))', zIndex: 9, textAlign: 'center' },
  bossName: { letterSpacing: '0.22em', fontSize: '0.8rem', color: '#dfe9ff', textShadow: '0 1px 4px rgba(0,0,0,0.9)', marginBottom: '0.3rem' },
  bossOuter: { height: 12, background: 'rgba(0,0,0,0.55)', border: '1px solid rgba(191,216,255,0.6)', borderRadius: 6, overflow: 'hidden' },
  bossInner: { height: '100%', background: 'linear-gradient(90deg, #7fa8e0, #dfe9ff)', transition: 'width 0.2s ease' },
  bossHint: { position: 'absolute', bottom: 'max(6rem, calc(env(safe-area-inset-bottom) + 5.5rem))', left: '50%', transform: 'translateX(-50%)', color: '#dfe9ff', background: 'rgba(10,12,20,0.7)', borderRadius: 999, padding: '0.3rem 0.9rem', fontSize: '0.88rem', zIndex: 9 },
  reticle: { position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 8, pointerEvents: 'none', color: 'rgba(255,244,200,0.9)', textShadow: '0 0 6px rgba(0,0,0,0.8)' },
  chevron: { fontSize: '2rem', lineHeight: 1, display: 'block' },
  dot: { fontSize: '1.6rem', lineHeight: 1, display: 'block' },
  /* backpack home: the docked BackpackHud's own in-flow slot at the
   * old weapon row's right end — its own drag/persist (v2 keys),
   * untouched by the shared orb dock. */
  backpackHome: { position: 'absolute', right: '0.8rem', bottom: BOTTOM_CLEAR, zIndex: 10 },
  weaponBtn: { background: 'rgba(16,20,12,0.8)', color: '#cfc49c', border: '1px solid rgba(216,178,92,0.5)', borderRadius: 999, padding: '0.5rem 0.85rem', minHeight: 44, display: 'flex', alignItems: 'center', cursor: 'pointer', fontFamily: 'Georgia, serif', fontSize: '0.9rem', whiteSpace: 'nowrap' },
  weaponBtnOn: { background: GOLD, color: '#221a08', border: `1px solid ${GOLD}`, fontWeight: '700' },
  killsChip: { background: 'rgba(16,20,12,0.8)', border: '1px solid rgba(216,178,92,0.4)', borderRadius: 999, padding: '0.5rem 0.75rem', fontSize: '0.95rem', fontWeight: '700', color: '#e8d9a8', whiteSpace: 'nowrap' },
  /* the Shire market (Merlin, Nov 30): stock + shelf rows inside
   * the overlay panel — plain text rows, the FORGE orbs do the
   * tapping. */
  marketStock: { border: '1px solid rgba(216,178,92,0.4)', borderRadius: 12, padding: '0.7rem 0.9rem', marginBottom: '0.8rem', color: '#e8d9a8', fontSize: '0.92rem', lineHeight: 1.6 },
  marketStockTitle: { letterSpacing: '0.25em', fontSize: '0.68rem', color: GOLD, marginBottom: '0.3rem' },
  marketRow: { display: 'flex', alignItems: 'center', gap: '0.8rem', borderBottom: '1px solid rgba(216,178,92,0.2)', padding: '0.7rem 3rem 0.7rem 0' },
  marketName: { fontWeight: '700', color: '#f5ecc9', fontSize: '1rem' },
  marketBlurb: { color: '#ddd2ae', fontSize: '0.88rem', lineHeight: 1.4, marginTop: '0.15rem' },
  marketCost: { color: '#e8d9a8', fontSize: '0.88rem', marginTop: '0.3rem' },
  marketMissing: { color: '#ff9a7a', fontSize: '0.85rem', marginTop: '0.2rem' },
  marketError: { color: '#ff9a7a', fontSize: '0.95rem', textAlign: 'center', marginTop: '0.7rem' },
  /* touch controls: the stick bottom-left, the action column
   * mid-right, the hint above the stick — each its own cluster,
   * none of them on top of another control */
  stickWrap: { position: 'absolute', left: '0.8rem', bottom: BOTTOM_CLEAR, zIndex: 10 },
  actionCol: { position: 'absolute', right: '0.8rem', top: '50%', transform: 'translateY(-50%)', display: 'flex', flexDirection: 'column', gap: '0.7rem', zIndex: 10, alignItems: 'center' },
  strikeBtn: { width: 68, height: 68, borderRadius: '50%', background: 'rgba(216,178,92,0.92)', color: '#221a08', border: `1px solid ${GOLD}`, fontSize: '1.4rem', cursor: 'pointer', fontFamily: 'Georgia, serif', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', lineHeight: 1 },
  strikeLabel: { fontSize: '0.6rem', marginTop: '0.1rem' },
  actionBtn: { width: 56, height: 56, borderRadius: '50%', background: 'rgba(16,20,12,0.8)', color: '#f0e6c8', border: '1px solid rgba(216,178,92,0.5)', fontSize: '1.1rem', cursor: 'pointer', fontFamily: 'Georgia, serif', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', lineHeight: 1 },
  actionBtnOn: { background: GOLD, color: '#221a08' },
  actionLabel: { fontSize: '0.55rem', marginTop: '0.1rem' },
  strikeHint: { position: 'absolute', left: '0.8rem', bottom: 'max(9.8rem, calc(env(safe-area-inset-bottom) + 9.3rem))', zIndex: 9, color: '#f5ecc9', background: 'rgba(16,20,12,0.75)', border: '1px solid rgba(216,178,92,0.5)', borderRadius: 999, padding: '0.3rem 0.8rem', fontSize: '0.82rem', pointerEvents: 'none', maxWidth: 'calc(100% - 2rem)' },
  toast: { position: 'absolute', bottom: 'max(10rem, calc(env(safe-area-inset-bottom) + 9.5rem))', left: '50%', transform: 'translateX(-50%)', background: 'rgba(16,20,12,0.92)', border: `1px solid ${GOLD}`, color: '#f5ecc9', borderRadius: 10, padding: '0.6rem 1rem', zIndex: 70, maxWidth: 'calc(100% - 2rem)', textAlign: 'center', animation: 'meFade 0.3s ease' },
};
