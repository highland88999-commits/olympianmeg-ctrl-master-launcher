// app/api/blade-runner/state/route.js — my Blade Runner saved state.
//   GET  /api/blade-runner/state -> { ok, player, vehicles }
//   POST /api/blade-runner/state { player, vehicles } -> { ok, saved }
// The player state is where the user left last (city + position +
// heading); the vehicle states are where they left their vehicles
// (the spinner's parked spot — the "car memory"). The client saves
// them (throttled while open, plus on hide/unload) and fetches them
// on reopen, so a session resumes where it left off, on any device.
// Before the br_player_state / br_vehicle_state SQL runs, both verbs
// answer 503 with a plain-English message, and Blade Runner keeps
// the device-local copy only — the game still loads, nothing breaks.
// Same shape as app/api/mars2/mines/route.js (direct upserts here —
// no RPC function, the draft SQL defines the tables with the keys
// the upserts conflict on).
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';

function tableMissingResponse() {
  return NextResponse.json(
    { ok: false, error: 'Player state is not set up yet. The host needs to add the database tables first.' },
    { status: 503 },
  );
}

const BR_CITIES = ['teal-city', 'gold-city', 'orange-city'];
const BR_MODES = ['walk', 'train', 'fly', 'orb'];

// Table missing (42P01) or a state column missing (42703, an older
// partial table): both mean the SQL in
// supabase/blade-runner-player-state.sql has not run yet.
function isSetupMissing(e) {
  return !!e && (e.code === '42P01' || e.code === '42703');
}

/** The last spot the client may save: { city, x, z, yaw, updatedAt }. */
function validPlayer(p) {
  if (!p || typeof p !== 'object') return false;
  if (!BR_CITIES.includes(p.city)) return false;
  if (!Number.isFinite(p.x) || !Number.isFinite(p.z) || !Number.isFinite(p.yaw)) return false;
  if (!Number.isFinite(p.updatedAt)) return false;
  if (p.y !== undefined && !Number.isFinite(p.y)) return false;
  if (p.buildingId !== undefined && p.buildingId !== null
    && (typeof p.buildingId !== 'string' || p.buildingId.length < 1 || p.buildingId.length > 80)) return false;
  if (p.mode !== undefined && !BR_MODES.includes(p.mode)) return false;
  return true;
}

/** One parked vehicle: { vehicleId, city, x, z, yaw, updatedAt }. */
function validVehicle(v) {
  if (!v || typeof v !== 'object') return false;
  if (v.vehicleId !== 'spinner') return false;
  if (!BR_CITIES.includes(v.city)) return false;
  if (!Number.isFinite(v.x) || !Number.isFinite(v.z) || !Number.isFinite(v.yaw)) return false;
  if (!Number.isFinite(v.updatedAt)) return false;
  if (v.y !== undefined && !Number.isFinite(v.y)) return false;
  return true;
}

export const GET = noCache(apiGuard(async function GET(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Player state is not connected yet.' }, { status: 503 });

  try {
    const { data: playerRow, error: playerError } = await admin
      .from('br_player_state')
      .select('city, pos_x, pos_y, pos_z, heading, building_id, mode, updated_at')
      .eq('user_id', auth.user.id)
      .maybeSingle();
    if (playerError) throw playerError;
    const { data: vehicleRows, error: vehicleError } = await admin
      .from('br_vehicle_state')
      .select('vehicle_id, city, pos_x, pos_y, pos_z, heading, updated_at')
      .eq('user_id', auth.user.id);
    if (vehicleError) throw vehicleError;
    return NextResponse.json({
      ok: true,
      player: playerRow
        ? {
          city: playerRow.city,
          x: Number(playerRow.pos_x),
          y: Number(playerRow.pos_y) || 0,
          z: Number(playerRow.pos_z),
          yaw: Number(playerRow.heading),
          buildingId: playerRow.building_id || null,
          mode: BR_MODES.includes(playerRow.mode) ? playerRow.mode : 'walk',
          updatedAt: new Date(playerRow.updated_at).getTime(),
        }
        : null,
      vehicles: (vehicleRows || []).map((r) => ({
        vehicleId: r.vehicle_id,
        city: r.city,
        x: Number(r.pos_x),
        y: Number(r.pos_y) || 0,
        z: Number(r.pos_z),
        yaw: Number(r.heading),
        updatedAt: new Date(r.updated_at).getTime(),
      })),
    });
  } catch (e) {
    // Table missing (SQL not run yet): 503, plain words.
    if (isSetupMissing(e)) return tableMissingResponse();
    return NextResponse.json({ error: e.message || 'Could not load player state.' }, { status: 500 });
  }
}));

export const POST = noCache(apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Player state is not connected yet.' }, { status: 503 });

  let body = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Bad JSON.' }, { status: 400 });
  }
  const player = body.player !== undefined ? body.player : null;
  const vehicles = Array.isArray(body.vehicles) ? body.vehicles : null;
  if (player !== null && !validPlayer(player)) return NextResponse.json({ error: 'Bad player shape.' }, { status: 400 });
  if (vehicles !== null && !vehicles.every(validVehicle)) return NextResponse.json({ error: 'Bad vehicle shape.' }, { status: 400 });
  // One vehicle per id: the spinner only.
  if (vehicles !== null && vehicles.length > 1) return NextResponse.json({ error: 'Too many vehicles.' }, { status: 400 });

  try {
    let saved = 0;
    if (player) {
      const { error } = await admin.from('br_player_state').upsert(
        {
          user_id: auth.user.id,
          city: player.city,
          pos_x: player.x,
          pos_y: Number.isFinite(player.y) ? player.y : 0,
          pos_z: player.z,
          heading: player.yaw,
          building_id: player.buildingId || null,
          mode: BR_MODES.includes(player.mode) ? player.mode : 'walk',
          updated_at: new Date(player.updatedAt).toISOString(),
        },
        { onConflict: 'user_id' },
      );
      if (error) throw error;
      saved += 1;
    }
    if (vehicles) {
      for (const v of vehicles) {
        const { error } = await admin.from('br_vehicle_state').upsert(
          {
            user_id: auth.user.id,
            vehicle_id: v.vehicleId,
            city: v.city,
            pos_x: v.x,
            pos_y: Number.isFinite(v.y) ? v.y : 0,
            pos_z: v.z,
            heading: v.yaw,
            updated_at: new Date(v.updatedAt).toISOString(),
          },
          { onConflict: 'user_id,vehicle_id' },
        );
        if (error) throw error;
        saved += 1;
      }
    }
    return NextResponse.json({ ok: true, saved });
  } catch (e) {
    // Table missing (SQL not run yet): 503, plain words.
    if (isSetupMissing(e)) return tableMissingResponse();
    return NextResponse.json({ error: e.message || 'Could not save player state.' }, { status: 500 });
  }
}));
