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

/** The last spot the client may save: { city, x, z, yaw, updatedAt }. */
function validPlayer(p) {
  if (!p || typeof p !== 'object') return false;
  if (!BR_CITIES.includes(p.city)) return false;
  if (!Number.isFinite(p.x) || !Number.isFinite(p.z) || !Number.isFinite(p.yaw)) return false;
  if (!Number.isFinite(p.updatedAt)) return false;
  return true;
}

/** One parked vehicle: { vehicleId, city, x, z, yaw, updatedAt }. */
function validVehicle(v) {
  if (!v || typeof v !== 'object') return false;
  if (v.vehicleId !== 'spinner') return false;
  if (!BR_CITIES.includes(v.city)) return false;
  if (!Number.isFinite(v.x) || !Number.isFinite(v.z) || !Number.isFinite(v.yaw)) return false;
  if (!Number.isFinite(v.updatedAt)) return false;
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
      .select('city, pos_x, pos_z, heading, updated_at')
      .eq('user_id', auth.user.id)
      .maybeSingle();
    if (playerError) throw playerError;
    const { data: vehicleRows, error: vehicleError } = await admin
      .from('br_vehicle_state')
      .select('vehicle_id, city, pos_x, pos_z, heading, updated_at')
      .eq('user_id', auth.user.id);
    if (vehicleError) throw vehicleError;
    return NextResponse.json({
      ok: true,
      player: playerRow
        ? {
          city: playerRow.city,
          x: Number(playerRow.pos_x),
          z: Number(playerRow.pos_z),
          yaw: Number(playerRow.heading),
          updatedAt: new Date(playerRow.updated_at).getTime(),
        }
        : null,
      vehicles: (vehicleRows || []).map((r) => ({
        vehicleId: r.vehicle_id,
        city: r.city,
        x: Number(r.pos_x),
        z: Number(r.pos_z),
        yaw: Number(r.heading),
        updatedAt: new Date(r.updated_at).getTime(),
      })),
    });
  } catch (e) {
    // Table missing (SQL not run yet): 503, plain words.
    if (e && e.code === '42P01') return tableMissingResponse();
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
          pos_y: 0,
          pos_z: player.z,
          heading: player.yaw,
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
            pos_y: 0,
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
    if (e && e.code === '42P01') return tableMissingResponse();
    return NextResponse.json({ error: e.message || 'Could not save player state.' }, { status: 500 });
  }
}));
