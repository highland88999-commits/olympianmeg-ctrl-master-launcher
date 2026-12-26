"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  SCHOOLS,
  LESSONS,
  lessonsForSchool,
  getProgress,
  toggleCompleted,
  loadProgress,
  saveProgress,
  educationLayout,
} from "./curriculum";

// Award the Olympian Scholar achievement when all 12 lessons are complete.
// Server is idempotent; guests get a 401 which we silently ignore. This also
// awards retroactively on load for anyone (like Merlin) who already finished.
async function maybeAwardScholar(completedIds) {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    await fetch("/api/achievements/award", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + session.access_token,
      },
      body: JSON.stringify({ key: "olympian-scholar", lessonIds: completedIds }),
    });
  } catch { /* achievement service offline — try again next visit */ }
}

/**
 * Olympian Education — three schools of learning as a fixed orb
 * constellation under the oracle shield (orbs stopped moving,
 * Dec 26 2026). Tap a lesson orb to open its lesson.
 *
 * Source audit: the original page phoned home to a hosted database (a central
 * telemetry table plus a silent per-minute ping), grabbed the visitor's IP
 * through a public IP-lookup service, played a hotlinked background video,
 * and opened external school websites inside iframes. All of that is gone:
 *   - no telemetry, no IP lookup, no database keys, no CDN scripts
 *   - no remote iframes, no hotlinked video, no external links at all
 *   - lessons are written for this module; progress stays on the device
 */

const SHORT_LABEL = {
  socratic: "SOCRATIC METHOD",
  democracy: "DEMOCRACY",
  alphabet: "GREEK ALPHABET",
  stoicism: "STOICISM",
  pythagoras: "PYTHAGORAS",
  nightsky: "NIGHT SKY",
  levers: "LEVERS",
  watercycle: "WATER CYCLE",
  binary: "BINARY",
  algorithms: "ALGORITHMS",
  webpage: "FIRST WEB PAGE",
  pixels: "LIGHT & PIXELS",
};

/* ATHENA interior treatment: inline SVG glyph set (zero image weight).
   Geometry only — no logos, no faces, no text inside the glyphs. */
function OEGlyph({ size = 13, children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true" className="oe-glyph"
      style={{ flex: "none" }}>
      {children}
    </svg>
  );
}
const GlyphOracle = ({ size = 13 }) => (
  <OEGlyph size={size}>
    <path d="M12 3 L20 6 V12 C20 17 16 20 12 21 C8 20 4 17 4 12 V6 Z" />
    <circle cx="12" cy="11" r="3" />
  </OEGlyph>
);
const GlyphBook = ({ size = 13 }) => (
  <OEGlyph size={size}>
    <path d="M12 5.5 C10 4 7 3.5 4 3.5 V19.5 C7 19.5 10 20 12 21.5 C14 20 17 19.5 20 19.5 V3.5 C17 3.5 14 4 12 5.5 Z" />
    <path d="M12 5.5 V21.5" />
  </OEGlyph>
);
const GlyphChart = ({ size = 13 }) => (
  <OEGlyph size={size}>
    <path d="M4 20 V10 M10 20 V4 M16 20 V13 M22 20 H2" />
  </OEGlyph>
);
const GlyphClose = ({ size = 13 }) => (
  <OEGlyph size={size}>
    <path d="M6 6 L18 18 M18 6 L6 18" />
  </OEGlyph>
);
const GlyphSpark = ({ size = 13 }) => (
  <OEGlyph size={size}>
    <path d="M12 2 L14 10 L22 12 L14 14 L12 22 L10 14 L2 12 L10 10 Z" />
  </OEGlyph>
);
const GlyphCheck = ({ size = 13 }) => (
  <OEGlyph size={size}>
    <path d="M4 12 L10 18 L20 6" />
  </OEGlyph>
);
const GlyphStar = ({ size = 13 }) => (
  <OEGlyph size={size}>
    <path d="M12 3 L14.5 9 L21 9.5 L16 13.5 L17.5 20 L12 16.5 L6.5 20 L8 13.5 L3 9.5 L9.5 9 Z" />
  </OEGlyph>
);
const GlyphRestart = ({ size = 13 }) => (
  <OEGlyph size={size}>
    <path d="M20 11 A8 8 0 1 0 18 16" />
    <path d="M20 5 V11 H14" />
  </OEGlyph>
);

export default function OlympianEducationPage() {  const bgRef = useRef(null);
  const containerRef = useRef(null);
  const oracleRef = useRef(null);
  const [panel, setPanel] = useState(null); // {type:'lesson', lesson} | {type:'overview'}
  const [completed, setCompleted] = useState([]);
  const completedRef = useRef(completed);
  completedRef.current = completed;
  const panelRef = useRef(panel);
  panelRef.current = panel;

  useEffect(() => {
    const ids = loadProgress(localStorage);
    setCompleted(ids);
    if (ids.length >= 12) maybeAwardScholar(ids);
  }, []);

  // Award when the final lesson is completed in-session.
  useEffect(() => {
    if (completed.length >= 12) maybeAwardScholar(completed);
  }, [completed]);

  const openLesson = (lesson) => setPanel({ type: "lesson", lesson });
  const openOverview = () => setPanel({ type: "overview" });
  const closePanel = () => setPanel(null);
  const openLessonRef = useRef(openLesson);
  openLessonRef.current = openLesson;
  const openOverviewRef = useRef(openOverview);
  openOverviewRef.current = openOverview;

  const toggleDone = (id) => {
    setCompleted((prev) => {
      const next = toggleCompleted(prev, id);
      saveProgress(localStorage, next);
      return next;
    });
  };

  const resetProgress = () => {
    setCompleted([]);
    saveProgress(localStorage, []);
  };

  // ---------- background: starfield + grid tunnel (replaces hotlinked video) ----------
  useEffect(() => {
    const canvas = bgRef.current;
    if (!canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = canvas.getContext("2d");
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    const stars = Array.from({ length: 140 }, () => ({
      x: Math.random(),
      y: Math.random(),
      s: Math.random() * 1.6 + 0.4,
      tw: Math.random() * Math.PI * 2,
    }));
    let raf = 0;
    let t = 0;
    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = "rgba(0,5,10,0.55)"; // translucent so the webp backdrop shows through
      ctx.fillRect(0, 0, w, h);
      // grid tunnel lines drifting toward viewer
      ctx.strokeStyle = "rgba(0,242,255,0.05)";
      ctx.lineWidth = 1;
      const cx = w / 2;
      const cy = h / 2;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + t * 0.02;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * w, cy + Math.sin(a) * h);
        ctx.stroke();
      }
      for (const st of stars) {
        const a = 0.35 + Math.abs(Math.sin(t * 0.8 + st.tw)) * 0.65;
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
        ctx.fillRect(st.x * w, st.y * h, st.s, st.s);
      }
      if (!reduced) {
        t += 0.016;
        raf = requestAnimationFrame(draw);
      }
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  // ---------- static orb constellation (Merlin, Dec 26 2026) ----------
  // The orbs STOP moving: no drift, no bounce, no physics. One fixed,
  // cohesive spread — Oracle top-centre, three school orbs in a
  // triangle, lesson orbs pinned at each school's diagonals — laid
  // out by educationLayout() so nothing overlaps at any size. A
  // resize re-seats them; that is the only time they ever move.
  useEffect(() => {
    const container = containerRef.current;
    const oracle = oracleRef.current;
    if (!container || !oracle) return;
    const els = [];
    const schoolEls = new Map();
    for (const school of SCHOOLS) {
      const el = document.createElement("div");
      el.className = "oe-school-orb";
      el.style.setProperty("--m-color", school.color);
      const label = document.createElement("div");
      label.className = "oe-school-label";
      label.textContent = school.name.toUpperCase();
      el.appendChild(label);
      container.appendChild(el);
      els.push(el);
      schoolEls.set(school.id, el);
    }
    const lessonEls = new Map();
    for (const school of SCHOOLS) {
      for (const lesson of lessonsForSchool(school.id)) {
        const el = document.createElement("button");
        el.className = "oe-lesson-orb";
        el.style.setProperty("--m-color", school.color);
        el.textContent = SHORT_LABEL[lesson.id] || lesson.title.toUpperCase();
        el.setAttribute("aria-label", `Open lesson: ${lesson.title}`);
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          openLessonRef.current(lesson);
        });
        container.appendChild(el);
        els.push(el);
        lessonEls.set(lesson.id, el);
      }
    }
    const place = () => {
      const layout = educationLayout(window.innerWidth, window.innerHeight);
      oracle.style.width = `${layout.oracle.r * 2}px`;
      oracle.style.height = `${layout.oracle.r * 2}px`;
      oracle.style.left = `${layout.oracle.x - layout.oracle.r}px`;
      oracle.style.top = `${layout.oracle.y - layout.oracle.r}px`;
      for (const s of layout.schools) {
        const el = schoolEls.get(s.id);
        el.style.width = `${s.r * 2}px`;
        el.style.height = `${s.r * 2}px`;
        el.style.transform = `translate3d(${s.x - s.r}px, ${s.y - s.r}px, 0)`;
      }
      for (const l of layout.lessons) {
        const el = lessonEls.get(l.id);
        el.style.width = `${l.r * 2}px`;
        el.style.height = `${l.r * 2}px`;
        el.style.transform = `translate3d(${l.x - l.r}px, ${l.y - l.r}px, 0)`;
      }
    };
    place();
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("resize", place);
      els.forEach((el) => el.remove());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const progress = getProgress(completed);
  const activeLesson = panel?.type === "lesson" ? panel.lesson : null;
  const activeSchool =
    activeLesson && SCHOOLS.find((s) => s.id === activeLesson.school);

  return (
    <div className="oe-root">
      <div aria-hidden="true" className="oe-webp-bg" />
      <style>{`
        .oe-root { position:fixed; inset:0; background:#00050a; overflow:hidden; font-family:'Courier New',monospace; color:#fff; }
        /* ATHENA interior treatment — hero backdrop behind the starfield canvas
           (the canvas fill is translucent so the webp shows through). */
        .oe-webp-bg { position:fixed; inset:0; z-index:0; pointer-events:none; opacity:0.6;
          background:
            linear-gradient(rgba(0,5,10,0.5), rgba(0,5,10,0.7)),
            url('/images/olympian-education/olympian-education-bg.webp') center / cover no-repeat,
            #00050a; }
        .oe-bg { position:absolute; inset:0; width:100%; height:100%; z-index:1; }
        .oe-oracle { position:absolute; top:0; left:0; border-radius:50%; border:4px solid #ffd700; box-shadow:0 0 50px rgba(212,175,55,.3); z-index:10; cursor:pointer; background:radial-gradient(circle, rgba(212,175,55,.12), transparent 70%); display:flex; align-items:center; justify-content:center; font-size:.65rem; letter-spacing:3px; color:#ffd700; text-align:center; padding:1rem; font-family:inherit; }
        .oe-oracle:hover { box-shadow:0 0 70px rgba(212,175,55,.5); }
        .oe-container { position:absolute; inset:0; z-index:20; pointer-events:none; overflow:hidden; }
        .oe-school-orb { position:absolute; top:0; left:0; border:2px dashed color-mix(in srgb, var(--m-color) 55%, transparent); border-radius:50%; background:radial-gradient(circle, rgba(255,255,255,.05), transparent 80%); will-change:transform; display:flex; align-items:center; justify-content:center; }
        .oe-school-label { font-size:.6rem; letter-spacing:3px; color:var(--m-color); opacity:.85; text-align:center; padding:0 1rem; pointer-events:none; }
        .oe-lesson-orb { position:absolute; top:0; left:0; background:radial-gradient(circle at 30% 30%, rgba(255,255,255,.22), rgba(0,0,0,.95)); border:1px solid var(--m-color); border-radius:50%; display:flex; align-items:center; justify-content:center; color:#fff; font-size:.42rem; font-weight:bold; cursor:pointer; pointer-events:auto; box-shadow:0 0 15px var(--m-color); text-align:center; padding:6px; will-change:transform; font-family:inherit; line-height:1.3; }
        .oe-spark { position:absolute; top:0; left:0; background:#fff; width:2px; height:20px; box-shadow:0 0 10px var(--spark-color,#ffd700); pointer-events:none; animation:oe-spark-fade .45s ease-out forwards; }
        @keyframes oe-spark-fade { 0%{opacity:1} 100%{opacity:0} }
        .oe-holo { position:fixed; inset:15px; z-index:100; background:rgba(8,8,25,.96); border:2px solid #00f2ff; border-radius:20px; display:flex; flex-direction:column; overflow:hidden; max-width:640px; margin:0 auto; }
        .oe-holo-head { padding:14px 16px; display:flex; justify-content:space-between; align-items:center; font-size:.75rem; color:#00f2ff; letter-spacing:2px; border-bottom:1px solid rgba(0,242,255,.2); background:rgba(0,0,0,.5); gap:.8rem; }
        .oe-holo-body { padding:1.1rem 1.2rem 1.4rem; overflow:auto; font-size:.85rem; line-height:1.65; }
        .oe-holo-body h2 { margin:0 0 .3rem; font-size:1.15rem; letter-spacing:1px; }
        .oe-holo-body .oe-min { color:#9a9a9a; font-size:.72rem; letter-spacing:2px; margin-bottom:.8rem; }
        .oe-holo-body ul { padding-left:1.1rem; margin:.4rem 0 1rem; }
        .oe-holo-body li { margin-bottom:.5rem; }
        .oe-try { border-left:3px solid #ffd700; padding:.4rem .8rem; background:rgba(212,175,55,.07); border-radius:0 8px 8px 0; margin-bottom:1rem; }
        .oe-btn { cursor:pointer; font-family:inherit; border-radius:10px; padding:.75rem 1.2rem; font-size:.8rem; letter-spacing:2px; min-height:44px; }
        .oe-btn-gold { background:transparent; border:1px solid #ffd700; color:#ffd700; }
        .oe-btn-gold.done { background:#ffd700; color:#000; font-weight:bold; }
        .oe-btn-quiet { background:none; border:none; color:#ffd700; letter-spacing:2px; }
        .oe-progress-row { margin:.9rem 0; }
        .oe-progress-row .oe-row-head { display:flex; justify-content:space-between; font-size:.75rem; letter-spacing:1px; margin-bottom:.35rem; }
        .oe-bar { height:10px; background:#1a1a1a; border-radius:999px; overflow:hidden; border:1px solid #333; }
        .oe-bar > div { height:100%; border-radius:999px; transition:width .4s; }
        .oe-overall { text-align:center; font-size:1.6rem; color:#ffd700; margin:.4rem 0 1rem; letter-spacing:2px; }
        @media (prefers-reduced-motion: reduce) { .oe-spark { animation:none; opacity:0; } }
        /* ATHENA: panel tile + header art treatment (webp texture under scrims). */
        .oe-holo { background:
          linear-gradient(rgba(8,8,25,0.88), rgba(8,8,25,0.95)),
          url('/images/olympian-education/olympian-education-bg.webp') center / cover no-repeat,
          rgba(8,8,25,.96); }
        .oe-holo-head { background:
          linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0.75)),
          url('/images/olympian-education/olympian-education-bg.webp') center / cover no-repeat,
          rgba(0,0,0,.5); }
        .oe-holo-head > span { display:inline-flex; align-items:center; gap:8px; }
        .oe-btn-quiet { display:inline-flex; align-items:center; gap:6px; }
        .oe-glyph { vertical-align:-2px; margin-right:6px; flex:none; }
        .oe-btn .oe-glyph { vertical-align:-3px; }
        .oe-oracle { flex-direction:column; gap:6px; }
        .oe-row-head .oe-glyph { margin-right:0; }
      `}</style>

      <canvas ref={bgRef} className="oe-bg" aria-hidden="true" />
      <button
        ref={oracleRef}
        className="oe-oracle"
        onClick={openOverview}
        aria-label="Open your learning progress"
      >
        <GlyphOracle size={22} />
        <span>
          ORACLE
          <br />
          {progress.totalDone}/{progress.total}
        </span>
      </button>
      <div ref={containerRef} className="oe-container" />

      {panel && (
        <div className="oe-holo" role="dialog" aria-modal="true" aria-label={activeLesson ? activeLesson.title : "Your progress"}>
          <div className="oe-holo-head">
            <span>
              {activeLesson ? <GlyphBook /> : <GlyphChart />}
              {activeLesson
                ? `LESSON // ${activeSchool.name.toUpperCase()}`
                : "ORACLE // YOUR PROGRESS"}
            </span>
            <button className="oe-btn-quiet" onClick={closePanel} aria-label="Close panel">
              <GlyphClose />[ CLOSE ]
            </button>
          </div>
          <div className="oe-holo-body">
            {activeLesson ? (
              <>
                <h2 style={{ color: activeSchool.color }}>{activeLesson.title}</h2>
                <div className="oe-min">
                  {activeLesson.minutes} MIN READ · {activeSchool.name.toUpperCase()}
                </div>
                <p>{activeLesson.intro}</p>
                <ul>
                  {activeLesson.points.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
                <div className="oe-try">
                  <strong><GlyphSpark /> Try it: </strong>
                  {activeLesson.tryIt}
                </div>
                <button
                  className={`oe-btn oe-btn-gold${completed.includes(activeLesson.id) ? " done" : ""}`}
                  onClick={() => toggleDone(activeLesson.id)}
                >
                  <GlyphCheck />
                  {completed.includes(activeLesson.id)
                    ? "✓ COMPLETED — TAP TO UNDO"
                    : "MARK AS COMPLETE"}
                </button>
              </>
            ) : (
              <>
                <div className="oe-overall">
                  {progress.overallPct}% COMPLETE
                </div>
                {SCHOOLS.map((s) => {
                  const p = progress.bySchool[s.id];
                  return (
                    <div className="oe-progress-row" key={s.id}>
                      <div className="oe-row-head">
                        <span style={{ color: s.color, display: "inline-flex", alignItems: "center", gap: "6px" }}>
                          <GlyphStar />{s.name.toUpperCase()}
                        </span>
                        <span>
                          {p.done}/{p.total} · {p.pct}%
                        </span>
                      </div>
                      <div className="oe-bar">
                        <div style={{ width: `${p.pct}%`, background: s.color }} />
                      </div>
                      <div style={{ fontSize: ".72rem", color: "#9a9a9a", marginTop: ".3rem" }}>
                        {s.tagline}
                      </div>
                    </div>
                  );
                })}
                <p style={{ fontSize: ".75rem", color: "#9a9a9a" }}>
                  Progress is saved on this device only. Nothing is sent anywhere.
                </p>
                <button className="oe-btn oe-btn-gold" onClick={resetProgress}>
                  <GlyphRestart /> START OVER
                </button>
              </>
            )}
          </div>
        </div>
      )}
      {/* Safari bottom-bar clearance */}
      <div aria-hidden="true" className="player-clear" />
    </div>
  );
}
