// Global zombies leaderboard: best run per account, public read.
export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import { rankLeaderboard, sanitizeScore, bestScore } from '@/lib/blade-runner/zombies-leaderboard';
const missing=(e)=>!!e&&(e.code==='42P01'||e.code==='42703');
const setup=()=>NextResponse.json({ok:false,error:'leaderboard_table_missing',leaderboard:[]},{status:503});
export const GET=noCache(apiGuard(async function GET(){
  const admin=await getServiceClient(); if(!admin) return setup();
  const {data,error}=await admin.from('br_zombies_leaderboard')
    .select('display_name,points,kills,wave,deaths,diamonds,games')
    .order('points',{ascending:false}).limit(50);
  if(error) return missing(error)?setup():NextResponse.json({error:error.message},{status:500});
  return NextResponse.json({ok:true,leaderboard:rankLeaderboard((data||[]).map(r=>({...r,name:r.display_name})),10)});
}));
export const POST=noCache(apiGuard(async function POST(req){
  const auth=await getUserFromRequest(req);
  if(auth.error) return NextResponse.json({error:auth.error},{status:auth.status});
  const admin=await getServiceClient(); if(!admin) return setup();
  let body={}; try{body=await req.json();}catch{return NextResponse.json({error:'Bad JSON.'},{status:400});}
  const score=sanitizeScore(body); if(!score) return NextResponse.json({error:'Bad score.'},{status:400});
  const {data:prev,error:readErr}=await admin.from('br_zombies_leaderboard')
    .select('display_name,points,kills,wave,deaths,diamonds,games').eq('user_id',auth.user.id).maybeSingle();
  if(readErr) return missing(readErr)?setup():NextResponse.json({error:readErr.message},{status:500});
  const best=bestScore(prev?{...prev,name:prev.display_name}:null,score);
  const {error}=await admin.from('br_zombies_leaderboard').upsert({
    user_id:auth.user.id,display_name:best.name,points:best.points,kills:best.kills,
    wave:best.wave,deaths:best.deaths,diamonds:best.diamonds,
    games:(prev?prev.games||0:0)+1,updated_at:new Date().toISOString()},{onConflict:'user_id'});
  if(error) return missing(error)?setup():NextResponse.json({error:error.message},{status:500});
  return NextResponse.json({ok:true,best});
}));
