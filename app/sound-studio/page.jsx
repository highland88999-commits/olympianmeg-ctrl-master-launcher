'use client';

// Sound Studio — TRUE recordings only (Merlin, Dec 19, 2026).
// The old studio synthesized imitations from numbers; Merlin called it:
// "These are not true sounds." Now every file is a real recording of the
// named species, from Wikimedia Commons / xeno-canto mirrors, USGS and
// NOAA, under licences that allow redistribution (public domain, CC0,
// CC BY, CC BY-SA — never NC/ND). Recordist, licence and source are on
// the page and inside the file tags. No licensed true recording = no
// file, said plainly. The oak stays silent.
import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { SOUND_RECORDINGS, SOUND_GROUPS } from '@/lib/sound/recordings';
import { wrapPlate } from '@/lib/sound/wraps';

const CSS = `
.ss-root { min-height: 100dvh; background: #0a120a; color: #f2f7ea;
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
.ss-wrap { max-width: 680px; margin: 0 auto; padding: 28px 16px 150px;
  display: flex; flex-direction: column; gap: 18px; box-sizing: border-box; }
.ss-plate { border: 1px solid rgba(167,243,208,0.35); border-radius: 18px; padding: 24px 20px;
  box-shadow: 0 10px 34px rgba(0,0,0,0.55); }
.ss-h1 { font-size: 2rem; line-height: 1.15; margin: 0 0 10px; font-weight: 900; color: #ffd97a; }
.ss-h2 { font-size: 1.3rem; margin: 0 0 10px; font-weight: 800; color: #a7f3d0; }
.ss-sub { font-size: 1.02rem; line-height: 1.6; color: #e6f2df; margin: 0; }
.ss-small { font-size: 0.88rem; line-height: 1.55; color: #b9cdb2; margin: 10px 0 0; }
.ss-small a { color: #7dd3fc; }
.ss-search { width: 100%; box-sizing: border-box; background: #050d06;
  border: 1px solid rgba(167,243,208,0.45); color: #fff; padding: 14px;
  border-radius: 12px; font-size: 1rem; outline: none; font-family: inherit; margin-top: 14px; }
.ss-search:focus { border-color: #ffd97a; }
.ss-orbs { display: flex; flex-wrap: wrap; gap: 16px; justify-content: center; margin-top: 18px; }
.ss-orbwrap { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 84px; }
.ss-orb { width: 68px; height: 68px; border-radius: 50%; border: 2px solid #ffd97a;
  background: #12240f; color: #ffd97a; font-size: 1.25rem; font-weight: 800; cursor: pointer;
  display: flex; align-items: center; justify-content: center; text-decoration: none;
  box-sizing: border-box; padding: 0; }
.ss-orb:active, .ss-orb:hover { background: #ffd97a; color: #141006;
  box-shadow: 0 0 22px rgba(255,217,122,0.65); }
.ss-orb.on { background: #ffd97a; color: #141006; }
.ss-orb:disabled { opacity: 0.4; cursor: default; box-shadow: none; }
.ss-orblabel { font-size: 0.78rem; color: #e6f2df; text-align: center; line-height: 1.25; }
.ss-rows { display: flex; flex-direction: column; gap: 8px; margin-top: 14px; }
.ss-row { display: flex; justify-content: space-between; align-items: center; gap: 12px;
  width: 100%; box-sizing: border-box; text-align: left; cursor: pointer;
  background: #0b1a0c; border: 1px solid rgba(167,243,208,0.28); border-radius: 14px;
  padding: 14px 16px; color: #f2f7ea; font-family: inherit; }
.ss-row.on { border-color: #ffd97a; background: #1d2a10; }
.ss-row b { display: block; font-size: 1rem; }
.ss-row i { display: block; font-style: italic; font-size: 0.85rem; color: #b9cdb2; margin-top: 2px; }
.ss-badge { flex: 0 0 auto; font-size: 0.75rem; font-weight: 800; border-radius: 999px;
  padding: 5px 10px; border: 1px solid rgba(167,243,208,0.5); color: #a7f3d0; }
.ss-badge.none { border-color: rgba(251,191,36,0.6); color: #fcd34d; }
.ss-badge.silent { border-color: rgba(156,163,175,0.6); color: #d1d5db; }
.ss-credit { background: #050d06; border: 1px solid rgba(217,164,65,0.45);
  border-radius: 14px; padding: 16px; margin-top: 16px; font-size: 0.92rem; line-height: 1.6; }
.ss-credit a { color: #7dd3fc; }
.ss-status { font-size: 0.95rem; line-height: 1.6; margin-top: 14px; color: #e6f2df; }
@media (max-width: 520px) { .ss-h1 { font-size: 1.65rem; } }
`;

function Orb({ icon, label, onClick, href, download, disabled, on }) {
  return (
    <div className="ss-orbwrap">
      {href ? (
        <a
          className={`ss-orb${on ? ' on' : ''}`}
          href={href}
          download={download || undefined}
          aria-label={label}
        >
          {icon}
        </a>
      ) : (
        <button
          type="button"
          className={`ss-orb${on ? ' on' : ''}`}
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
        >
          {icon}
        </button>
      )}
      <span className="ss-orblabel">{label}</span>
    </div>
  );
}

const GROUP_ICONS = {
  All: '♪',
  Mammals: 'M',
  Birds: 'B',
  'Frogs & insects': 'F',
  Ocean: 'O',
  Silent: 'S',
};

export default function SoundStudioPage() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('All');
  const [selectedId, setSelectedId] = useState('canis-lupus');
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState('');
  const audioRef = useRef(null);

  const selected = SOUND_RECORDINGS.find((r) => r.id === selectedId) || SOUND_RECORDINGS[0];

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SOUND_RECORDINGS.filter((r) => {
      if (group !== 'All' && r.group !== group) return false;
      if (!q) return true;
      return (
        r.species.toLowerCase().includes(q)
        || r.scientific.toLowerCase().includes(q)
        || r.context.toLowerCase().includes(q)
      );
    });
  }, [query, group]);

  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlaying(false);
  }

  function pick(r) {
    stopAudio();
    setSelectedId(r.id);
    setStatus('');
  }

  function preview() {
    if (!selected.mp3) return;
    if (!audioRef.current) audioRef.current = new Audio();
    const audio = audioRef.current;
    if (playing) {
      audio.pause();
      setPlaying(false);
      setStatus('Paused.');
      return;
    }
    audio.src = selected.mp3;
    audio.onended = () => {
      setPlaying(false);
      setStatus(`That was the real ${selected.species.toLowerCase()} — ${selected.context}.`);
    };
    audio.play()
      .then(() => {
        setPlaying(true);
        setStatus(`Playing the true recording — ${selected.species}, ${selected.context}.`);
      })
      .catch(() => setStatus('Your phone blocked the sound — tap Preview again.'));
  }

  const fileBase = `${selected.id}-${selected.context.replace(/\s+/g, '-')}`;

  return (
    <main className="ss-root">
      <style>{CSS}</style>
      <div className="ss-wrap">
        <section className="ss-plate" style={wrapPlate('hero-plate')}>
          <Link href="/" style={{ color: '#ffd97a', fontSize: 15 }}>← Back to Olympus</Link>
          <h1 className="ss-h1" style={{ marginTop: 14 }}>Sound Studio</h1>
          <p className="ss-sub">
            True sounds only. Every file here is a real recording of that animal —
            no imitations, no made-up tones. Pick a species, hear it, take the file home.
          </p>
          <p className="ss-small">
            Recordings come from Wikimedia Commons and xeno-canto field recordists,
            the U.S. Geological Survey and NOAA — each one credited below with its
            licence and source. Clips are trimmed and levelled; the animal is untouched.
          </p>
          <input
            className="ss-search"
            type="search"
            placeholder="Search — wolf, owl, whale…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search species"
          />
          <div className="ss-orbs">
            {['All', ...SOUND_GROUPS].map((g) => (
              <Orb
                key={g}
                icon={GROUP_ICONS[g]}
                label={g}
                on={group === g}
                onClick={() => setGroup(g)}
              />
            ))}
          </div>
        </section>

        <section className="ss-plate" style={wrapPlate('species-plate')}>
          <h2 className="ss-h2">Pick a species</h2>
          <div className="ss-rows">
            {matches.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`ss-row${r.id === selected.id ? ' on' : ''}`}
                onClick={() => pick(r)}
              >
                <span>
                  <b>{r.species}</b>
                  <i>{r.scientific} · {r.context}</i>
                </span>
                {r.mp3 ? (
                  <span className="ss-badge">▶ {r.duration.toFixed(0)}s true</span>
                ) : r.silent ? (
                  <span className="ss-badge silent">silent</span>
                ) : (
                  <span className="ss-badge none">no file yet</span>
                )}
              </button>
            ))}
            {matches.length === 0 && (
              <p className="ss-small">Nothing matches that search yet.</p>
            )}
          </div>
        </section>

        <section className="ss-plate" style={wrapPlate('player-plate')}>
          <h2 className="ss-h2">{selected.species} — {selected.context}</h2>
          <p className="ss-sub">{selected.note}</p>

          {selected.mp3 ? (
            <>
              <div className="ss-orbs">
                <Orb
                  icon={playing ? '❚❚' : '▶'}
                  label={playing ? 'Pause' : 'Preview'}
                  onClick={preview}
                  on={playing}
                />
                <Orb icon="⬇" label="MP3 file" href={selected.mp3} download={`${fileBase}.mp3`} />
                <Orb icon="⬇" label="WAV file" href={selected.wav} download={`${fileBase}.wav`} />
              </div>
              <div className="ss-credit">
                <b>True recording.</b> Recorded by {selected.recordist}.{' '}
                Licence:{' '}
                <a href={selected.licenseUrl} target="_blank" rel="noreferrer">{selected.license}</a>
                {' '}· Source:{' '}
                <a href={selected.sourceUrl} target="_blank" rel="noreferrer">{selected.sourceTitle}</a>
                <br />
                {selected.duration.toFixed(1)} seconds, trimmed excerpt, levelled.
                The same credit rides inside the file tags — keep it with the file
                when you share it.
              </div>
            </>
          ) : (
            <div className="ss-credit">
              {selected.silent
                ? 'This species makes no sound. There is no file to download, and none is invented.'
                : 'We have not found a true recording of this species under a licence we can pass on yet. Until we do, there is no file — we will not fake one.'}
            </div>
          )}
          {status && <p className="ss-status" role="status">{status}</p>}
        </section>

        <p className="ss-small" style={{ textAlign: 'center' }}>
          {SOUND_RECORDINGS.filter((r) => r.mp3).length} true recordings on file.
          Licences: public domain, CC0, CC BY and CC BY-SA only — every file
          free to share with its credit kept.
        </p>
      </div>
    </main>
  );
}
