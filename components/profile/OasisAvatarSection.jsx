'use client';
// Oasis avatar system — PRIMARY avatar of the one unified profile
// (Merlin Dec 19: Oasis avatars over the old picker). Frames, sigils,
// legend roster, armor paint, callsign, combat record, boss wins.
// Same oasis_profiles record the old /oasis/profile page used.
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { normalizeStats, winRate, AVATARS, getAvatar } from '@/lib/oasis/profile';
import { AVATAR_ARCHETYPES } from '@/lib/glb/avatars';
import CharacterSelect from '@/components/glb/CharacterSelect';
import { getGame } from '@/lib/oasis/games';
import { getBoss } from '@/lib/oasis/bosses';
import { wrapStyle } from '@/lib/profile/wraps';

const GAME_ORDER = ['chess', 'basketball', 'colosseum', 'battleship'];

export default function OasisAvatarSection() {
  const [user, setUser] = useState(null);
  const [callsign, setCallsign] = useState('');
  const [avatarId, setAvatarId] = useState('nova');
  const [glbAvatar, setGlbAvatar] = useState('scout');
  const [glbTint, setGlbTint] = useState(null);
  const [stats, setStats] = useState(normalizeStats(null));
  const [bossWins, setBossWins] = useState([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [offline, setOffline] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      let u;
      try { ({ data: { user: u } } = await supabase.auth.getUser()); }
      catch { setOffline(true); setReady(true); return; }
      if (!u) { setReady(true); return; }
      setUser(u);
      const { data } = await supabase.from('oasis_profiles')
        .select('callsign, avatar, stats, boss_wins').eq('id', u.id).single();
      if (data) {
        setCallsign(data.callsign || '');
        setAvatarId(data.avatar || 'nova');
        setStats(normalizeStats(data.stats));
        setBossWins(Array.isArray(data.boss_wins) ? data.boss_wins : []);
      } else {
        setCallsign((u.email || 'player').split('@')[0].toUpperCase().slice(0, 16));
      }
      try {
        const { data: av } = await supabase.from('oasis_profiles')
          .select('avatar_glb, avatar_tint').eq('id', u.id).single();
        if (av) {
          if (av.avatar_glb && AVATAR_ARCHETYPES.some((a) => a.id === av.avatar_glb)) setGlbAvatar(av.avatar_glb);
          if (av.avatar_tint) setGlbTint(av.avatar_tint);
        }
      } catch { /* columns pending — defaults stand */ }
      setReady(true);
    })();
  }, []);

  const save = async () => {
    if (!user) return;
    setSaving(true); setMsg('');
    const clean = callsign.trim().toUpperCase().slice(0, 16) || 'PLAYER';
    const { error } = await supabase.from('oasis_profiles').upsert([{
      id: user.id, callsign: clean, avatar: avatarId, stats, boss_wins: bossWins,
    }]);
    try {
      await supabase.from('oasis_profiles')
        .update({ avatar_glb: glbAvatar, avatar_tint: glbTint }).eq('id', user.id);
    } catch { /* migration pending */ }
    setMsg(error ? error.message : 'Identity saved — one profile, everywhere.');
    if (!error) setCallsign(clean);
    setSaving(false);
  };

  const avatar = getAvatar(avatarId);
  return (
    <section id="avatar" aria-label="Your avatar" className="rounded-2xl border border-cyan-300/25 p-5 scroll-mt-24" style={wrapStyle('avatar-stage')}>
      <h2 className="text-sm font-bold tracking-[0.3em] uppercase text-neutral-100 mb-1">Your avatar</h2>
      <p className="text-xs text-neutral-400 mb-4">Your Oasis avatar — the one face for every realm, arena and friend list.</p>
      {offline && <p className="text-sm text-amber-300 mb-3">Cloud is offline right now — avatar can’t load or save. Nothing here is fake.</p>}
      {ready && !user && !offline && <p className="text-sm text-neutral-400 mb-3">Sign in to load your Oasis avatar, callsign and combat record.</p>}
      <div className="flex items-center gap-4 mb-4">
        <div className={`w-16 h-16 shrink-0 rounded-full flex items-center justify-center text-2xl font-black ${avatar.bg} ${avatar.fg} border border-zinc-700`}>{avatar.glyph}</div>
        <div className="flex-1 min-w-0">
          <label htmlFor="oasis-callsign" className="text-[10px] tracking-widest uppercase text-neutral-400">Callsign</label>
          <input id="oasis-callsign" value={callsign} maxLength={16}
            onChange={(e) => setCallsign(e.target.value.toUpperCase())}
            placeholder="YOUR CALLSIGN"
            className="w-full mt-1 px-4 py-3 font-mono text-lg font-bold tracking-[0.15em] text-white uppercase bg-black/70 border border-zinc-700 rounded-xl outline-none focus:border-cyan-500" />
        </div>
      </div>
      <div className="text-[10px] tracking-widest uppercase text-neutral-400 mb-2">Avatar sigil</div>
      <div className="flex gap-2 flex-wrap mb-5">
        {AVATARS.map((a) => (
          <button type="button" key={a.id} onClick={() => setAvatarId(a.id)} title={a.label} aria-label={a.label}
            className={`w-11 h-11 rounded-full flex items-center justify-center font-black ${a.bg} ${a.fg} border ${avatarId === a.id ? 'border-white scale-110' : 'border-zinc-800'}`}>
            {a.glyph}
          </button>
        ))}
      </div>
      {ready && (
        <CharacterSelect key={glbAvatar + String(glbTint)} initialArchetype={glbAvatar} initialTint={glbTint}
          onChange={({ archetype, tint }) => { setGlbAvatar(archetype); setGlbTint(tint); }} />
      )}
      <div className="flex flex-col items-center gap-1 mt-5">
        <button type="button" onClick={save} disabled={saving || offline || !user} aria-label="Save identity"
          className="w-16 h-16 rounded-full border border-cyan-400/70 bg-cyan-950/60 text-cyan-200 text-xl font-black disabled:opacity-40 active:scale-95 transition">
          Ω
        </button>
        <span className="text-[11px] tracking-widest uppercase text-neutral-300">{saving ? 'Saving…' : 'Save identity'}</span>
        {msg && <p className="text-xs text-center text-neutral-300 mt-1" role="status">{msg}</p>}
      </div>
      <div id="combat" className="mt-7 scroll-mt-24">
        <h3 className="text-xs font-bold tracking-widest uppercase text-neutral-300 mb-2">Combat record</h3>
        <div className="flex flex-col gap-2">
          {GAME_ORDER.map((slug) => {
            const g = getGame(slug); const s = stats[slug]; const rate = winRate(s);
            return (
              <div key={slug} className="flex items-center gap-3 px-4 py-3 bg-black/60 border border-zinc-800 rounded-xl">
                <span className={`text-sm font-black tracking-widest uppercase ${g.theme.accentText}`}>{g.name}</span>
                <span className="ml-auto font-mono text-sm text-zinc-200 tabular-nums">{s.wins}W / {s.losses}L</span>
                <span className="font-mono text-xs text-zinc-400 w-12 text-right tabular-nums">{rate === null ? '—' : `${Math.round(rate * 100)}%`}</span>
              </div>
            );
          })}
        </div>
        <h3 className="text-xs font-bold tracking-widest uppercase text-neutral-300 mt-5 mb-2">Boss victories</h3>
        {bossWins.length === 0
          ? <p className="text-xs text-neutral-500 uppercase tracking-widest">No bosses felled yet. They are waiting.</p>
          : bossWins.map((w) => {
            const boss = getBoss(w.bossId);
            return (
              <div key={w.bossId} className="px-4 py-3 mb-2 bg-black/60 border border-red-500/40 rounded-xl">
                <div className="text-sm font-black tracking-widest uppercase text-red-300">{boss ? boss.name : w.bossId}</div>
                {w.title && <p className="text-[11px] text-amber-300 tracking-widest uppercase mt-1">Title earned: {w.title}</p>}
              </div>
            );
          })}
      </div>
    </section>
  );
}
