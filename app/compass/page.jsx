"use client";

// /compass — a real device compass for the UTILITIES menu (Merlin,
// 2026-10-22; epic wraps+fix round). Brass rose dial with glow stars,
// a gold target bearing arrow + distance (searched place or typed
// coordinates, haversine), cardinal hysteresis so W/WSW never flickers
// at a boundary, tabular heading digits, fullscreen orb top-right.
//
// PRIVACY (verified in code): your coordinates stay on this device.
// The only network call is the place-name search to Open-Meteo, which
// sends the text you typed — never your position. Bearing/distance
// math runs locally in lib/compass/navigation.js.
//
// Ghost double-text fix: Dial and Target are separate views and only
// the ACTIVE view is mounted, fully opaque — no crossfade, no stacked
// translucent panels, so text can never double up mid-transition.
//
// DeviceOrientation: iOS permission is requested only from the visible
// Enable compass button, inside a user gesture. No sensor = said plainly.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatCoords, getUserPosition } from "@/lib/geo";
import {
  CARDINAL_16,
  cardinalWithHysteresis,
  degreesToCardinal16,
  formatDistance,
  headingFromDeviceOrientation,
  navigationToTarget,
  normalizeDegrees,
  parseTargetCoords,
  smoothHeading,
} from "@/lib/compass/navigation";
import { compassWrap } from "@/lib/compass/wraps";
import OrbButton, { OrbLabel } from "@/components/world/OrbButton";
import {
  buildGeocodingUrl,
  normalizeGeocodingResults,
} from "@/lib/weather/forecast";

const TABULAR = { fontVariantNumeric: "tabular-nums" };

// Deterministic glow stars inside the dial (fixed seed positions).
const GLOW_STARS = Array.from({ length: 42 }, (_, i) => {
  const a = (i * 137.508 * Math.PI) / 180;
  const r = 18 + ((i * 53) % 128);
  return {
    x: 160 + r * Math.sin(a),
    y: 160 - r * Math.cos(a),
    r: 0.8 + ((i * 7) % 10) / 6,
    o: 0.25 + ((i * 11) % 10) / 14,
  };
});

function polarPoint(angleDegrees, radius) {
  const radians = (angleDegrees * Math.PI) / 180;
  return {
    x: 160 + radius * Math.sin(radians),
    y: 160 - radius * Math.cos(radians),
  };
}

// One brass rose point: a long kite from centre toward `angle`.
function rosePoint(angle, length, width, fill) {
  const tip = polarPoint(angle, length);
  const left = polarPoint(angle - 90, width);
  const right = polarPoint(angle + 90, width);
  return (
    <path
      key={`${angle}-${length}`}
      d={`M160 160 L${left.x} ${left.y} L${tip.x} ${tip.y} L${right.x} ${right.y} Z`}
      fill={fill}
      stroke="#5c451a"
      strokeWidth="0.6"
    />
  );
}

function CompassDial({ heading, cardinal, targetBearing, targetPointing }) {
  const displayHeading = heading ?? 0;
  const targetAngle =
    targetBearing === null || targetBearing === undefined
      ? null
      : normalizeDegrees(targetBearing - displayHeading);
  const face = compassWrap("compass-dial-face");

  return (
    <svg
      viewBox="0 0 320 320"
      role="img"
      aria-label={
        heading === null
          ? "Compass dial. Live heading unavailable"
          : `Compass dial. Heading ${Math.round(heading)} degrees ${degreesToCardinal16(heading)}`
      }
      className="mx-auto aspect-square w-full max-w-[min(92vw,420px)]"
    >
      <defs>
        <radialGradient id="compass-brass" cx="38%" cy="32%" r="80%">
          <stop offset="0%" stopColor="#e8c877" />
          <stop offset="55%" stopColor="#b08a3e" />
          <stop offset="100%" stopColor="#6e541f" />
        </radialGradient>
        <radialGradient id="compass-face" cx="50%" cy="42%" r="75%">
          <stop offset="0%" stopColor="#16305a" />
          <stop offset="100%" stopColor={face.fallback} />
        </radialGradient>
        <filter id="compass-glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Brass rim + enamel face (procedural until wraps land). */}
      <circle cx="160" cy="160" r="158" fill="url(#compass-brass)" />
      <circle cx="160" cy="160" r="146" fill="url(#compass-face)" stroke="#5c451a" strokeWidth="1.5" />

      {/* Glow stars, fixed to the face. */}
      <g filter="url(#compass-glow)" fill="#ffe9b0">
        {GLOW_STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} opacity={s.o} />
        ))}
      </g>

      <g transform={`rotate(${-displayHeading} 160 160)`}>
        {/* Brass rose: 4 long points, 4 short, alternating tones. */}
        {[0, 90, 180, 270].map((a) => rosePoint(a, 104, 13, "url(#compass-brass)"))}
        {[45, 135, 225, 315].map((a) => rosePoint(a, 72, 10, "#8a6a2e"))}
        {[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((a) =>
          rosePoint(a, 46, 6, "#6e541f")
        )}

        {Array.from({ length: 72 }, (_, index) => index * 5).map((angle) => {
          const major = angle % 30 === 0;
          const inner = polarPoint(angle, major ? 126 : 136);
          const outer = polarPoint(angle, 144);
          return (
            <line
              key={angle}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke={angle === 0 ? "#f87171" : major ? "#e8c877" : "#7d8aa5"}
              strokeWidth={major ? 2.5 : 1}
            />
          );
        })}

        {CARDINAL_16.map((label, index) => {
          const angle = index * 22.5;
          const point = polarPoint(angle, 114);
          const primary = index % 4 === 0;
          const secondary = index % 2 === 0;
          const active = label === cardinal;
          return (
            <text
              key={label}
              x={point.x}
              y={point.y}
              textAnchor="middle"
              dominantBaseline="central"
              fill={label === "N" ? "#f87171" : active ? "#ffd970" : "#e2e8f0"}
              fontSize={primary ? 19 : secondary ? 12 : 9}
              fontWeight={primary || secondary || active ? 700 : 500}
            >
              {label}
            </text>
          );
        })}

        <path d="M160 52 L170 160 L160 150 L150 160 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="0.8" />
        <path d="M160 268 L170 160 L160 170 L150 160 Z" fill="#e8e2d0" stroke="#5c451a" strokeWidth="0.8" />
      </g>

      {/* Gold target bearing arrow: centre to rim, glow, rides heading. */}
      {targetPointing && targetAngle !== null && (
        <g transform={`rotate(${targetAngle} 160 160)`} filter="url(#compass-glow)">
          <path
            d="M160 14 L172 44 L164 44 L164 150 L156 150 L156 44 L148 44 Z"
            fill="#fbbf24"
            stroke="#78350f"
            strokeWidth="1.2"
          />
          <circle cx="160" cy="14" r="4" fill="#fde68a" stroke="#78350f" strokeWidth="1" />
        </g>
      )}

      <circle cx="160" cy="160" r="16" fill="url(#compass-brass)" stroke="#5c451a" strokeWidth="1.5" />
      <circle cx="160" cy="160" r="4" fill="#2a1f08" />
    </svg>
  );
}

function InfoCard({ label, value, detail }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl border border-amber-200/15 bg-slate-950/50 p-4">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-100/60">
        {label}
      </span>
      <span className="break-words text-lg font-semibold text-slate-50" style={TABULAR}>
        {value}
      </span>
      {detail && <span className="break-words text-xs leading-relaxed text-slate-400">{detail}</span>}
    </div>
  );
}

export default function CompassPage() {
  const [view, setView] = useState("dial"); // 'dial' | 'target' — one mounted at a time
  const [heading, setHeading] = useState(null);
  const [cardinal, setCardinal] = useState(null);
  const [sensorState, setSensorState] = useState("checking");
  const [sensorMessage, setSensorMessage] = useState("");
  const [position, setPosition] = useState(null);
  const [locationState, setLocationState] = useState("loading");
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchState, setSearchState] = useState("idle");
  const [target, setTarget] = useState(null);
  const [targetPointing, setTargetPointing] = useState(true);
  const [latText, setLatText] = useState("");
  const [lonText, setLonText] = useState("");
  const [coordsError, setCoordsError] = useState("");
  const [fullscreenNote, setFullscreenNote] = useState("");
  const headingRef = useRef(null);
  const cardinalRef = useRef(null);
  const listeningRef = useRef(false);
  const ignoredSearchQueryRef = useRef("");
  const searchRequestRef = useRef(0);

  const handleOrientation = useCallback((event) => {
    const rawHeading = headingFromDeviceOrientation(event);
    if (rawHeading === null) return;
    const smoothed = smoothHeading(headingRef.current, rawHeading, 0.22);
    headingRef.current = smoothed;
    setHeading(smoothed);
    // Hysteresis: label holds through boundary jitter (no W/WSW flicker).
    const nextCardinal = cardinalWithHysteresis(cardinalRef.current, smoothed, 3);
    if (nextCardinal !== cardinalRef.current) {
      cardinalRef.current = nextCardinal;
      setCardinal(nextCardinal);
    }
    setSensorState("live");
    setSensorMessage("");
  }, []);

  const startCompass = useCallback(() => {
    if (listeningRef.current) return true;
    if (
      typeof window === "undefined" ||
      typeof DeviceOrientationEvent === "undefined"
    ) {
      setSensorState("unavailable");
      return false;
    }
    window.addEventListener("deviceorientation", handleOrientation, true);
    window.addEventListener("deviceorientationabsolute", handleOrientation, true);
    listeningRef.current = true;
    setSensorState((current) => (current === "live" ? current : "starting"));
    return true;
  }, [handleOrientation]);

  useEffect(() => {
    if (typeof DeviceOrientationEvent === "undefined") {
      setSensorState("unavailable");
      return;
    }
    if (typeof DeviceOrientationEvent.requestPermission === "function") {
      setSensorState("permission-needed");
      setSensorMessage(
        "This device asks for motion permission before it will share a compass heading. Nothing is requested until you tap Enable compass."
      );
      return;
    }
    startCompass();
  }, [startCompass]);

  useEffect(() => {
    return () => {
      if (!listeningRef.current || typeof window === "undefined") return;
      window.removeEventListener("deviceorientation", handleOrientation, true);
      window.removeEventListener("deviceorientationabsolute", handleOrientation, true);
      listeningRef.current = false;
    };
  }, [handleOrientation]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const nextPosition = await getUserPosition();
      if (!alive) return;
      if (nextPosition) {
        setPosition(nextPosition);
        setLocationState("ready");
      } else {
        setLocationState("unavailable");
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setSearchState("idle");
      return;
    }
    if (trimmed === ignoredSearchQueryRef.current) {
      ignoredSearchQueryRef.current = "";
      setSearchResults([]);
      setSearchState("idle");
      return;
    }

    setSearchState("loading");
    const timeoutId = setTimeout(async () => {
      const requestId = ++searchRequestRef.current;
      try {
        // Only the typed place name leaves the device — never coordinates.
        const response = await fetch(buildGeocodingUrl(trimmed, 6));
        if (!response.ok) throw new Error(`Open-Meteo geocoding ${response.status}`);
        const payload = await response.json();
        const results = normalizeGeocodingResults(payload);
        if (searchRequestRef.current !== requestId) return;
        setSearchResults(results);
        setSearchState(results.length ? "ready" : "empty");
      } catch {
        if (searchRequestRef.current !== requestId) return;
        setSearchResults([]);
        setSearchState("error");
      }
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [query]);

  async function enableCompass() {
    if (typeof DeviceOrientationEvent === "undefined") {
      setSensorState("unavailable");
      setSensorMessage("This browser does not expose a device compass.");
      return;
    }

    if (typeof DeviceOrientationEvent.requestPermission === "function") {
      try {
        const permission = await DeviceOrientationEvent.requestPermission();
        if (permission !== "granted") {
          setSensorState("denied");
          setSensorMessage(
            "Compass permission was denied. You can still search for a place and see its bearing."
          );
          return;
        }
        setSensorMessage("Motion access granted — hold the device flat and turn slowly.");
      } catch {
        setSensorState("denied");
        setSensorMessage(
          "Compass permission could not be granted. You can still use the place search and target bearing."
        );
        return;
      }
    }
    startCompass();
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else {
        setFullscreenNote("Fullscreen is not available in this browser.");
      }
    } catch {
      setFullscreenNote("Fullscreen was refused by this browser.");
    }
  }

  function selectTarget(result) {
    ignoredSearchQueryRef.current = result.name;
    setTarget({
      name: result.name,
      label: result.label,
      latitude: result.latitude,
      longitude: result.longitude,
    });
    setTargetPointing(true);
    setQuery(result.name);
    setSearchResults([]);
    setSearchState("idle");
    setCoordsError("");
  }

  function setTargetFromCoords() {
    const parsed = parseTargetCoords(latText, lonText);
    if (!parsed) {
      setCoordsError("Enter a latitude from -90 to 90 and a longitude from -180 to 180.");
      return;
    }
    setCoordsError("");
    setTarget({
      name: "Typed coordinates",
      label: `Typed coordinates ${formatCoords(parsed.latitude, parsed.longitude)}`,
      latitude: parsed.latitude,
      longitude: parsed.longitude,
    });
    setTargetPointing(true);
  }

  function clearTarget() {
    setTarget(null);
    setQuery("");
    setSearchResults([]);
    setSearchState("idle");
  }

  const targetNavigation = useMemo(() => {
    if (!position || !target) return null;
    return navigationToTarget(position, target);
  }, [position, target]);

  const targetBearing = targetNavigation?.bearingDegrees ?? null;
  const backdrop = compassWrap("compass-backdrop");

  return (
    <main
      className="min-h-[100dvh] text-slate-100"
      style={{
        background: backdrop.ready
          ? `url(${backdrop.path}) center/cover, ${backdrop.fallback}`
          : `radial-gradient(120% 90% at 50% 0%, #16305a 0%, ${backdrop.fallback} 60%)`,
      }}
    >
      {/* Fullscreen orb — plain circle, top-right, clear of the header. */}
      <button
        type="button"
        onClick={toggleFullscreen}
        aria-label="Toggle fullscreen"
        title="Fullscreen"
        className="fixed right-3 top-3 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-amber-200/40 bg-slate-950/70 text-lg text-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
      >
        ⛶
      </button>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 pr-16 sm:px-6 sm:pr-16">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <span className="flex flex-col items-center gap-1">
            <OrbButton href="/" accent="#f5c86b" ariaLabel="Back to hub"><span aria-hidden="true">←</span></OrbButton>
            <OrbLabel>Hub</OrbLabel>
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight">🧭 Compass</h1>
            <p className="text-sm text-slate-400">
              Live heading, your coordinates, and the way to any place on Earth.
            </p>
          </div>
        </header>
        {fullscreenNote && (
          <p className="text-xs text-amber-200" role="status">{fullscreenNote}</p>
        )}

        {/* One active view, fully opaque — the other is not mounted. */}
        <div className="flex gap-2" role="tablist" aria-label="Compass views">
          {[
            ["dial", "Dial"],
            ["target", "Target"],
          ].map(([key, label]) => (
            <span key={key} className="flex flex-col items-center gap-1">
              <OrbButton accent="#f5c86b" active={view === key} role="tab" aria-selected={view === key} ariaLabel={`${label} view`} onClick={() => setView(key)}>
                <span aria-hidden="true">{key === "dial" ? "🧭" : "🎯"}</span>
              </OrbButton>
              <OrbLabel>{label}</OrbLabel>
            </span>
          ))}
        </div>

        <section
          aria-label="Compass status and controls"
          className="grid grid-cols-1 gap-3 md:grid-cols-3"
        >
          <InfoCard
            label="Live heading"
            value={
              heading === null
                ? "Unavailable"
                : `${String(Math.round(heading)).padStart(3, "0")}° ${cardinal ?? degreesToCardinal16(heading)}`
            }
            detail={
              sensorState === "live"
                ? "Smoothed across north; the cardinal label holds steady at boundaries instead of flickering."
                : "A searched target can still be pointed to from your position."
            }
          />
          <InfoCard
            label="Your coordinates"
            value={
              locationState === "ready" && position
                ? formatCoords(position.lat, position.lon)
                : locationState === "loading"
                  ? "Finding…"
                  : "Unavailable"
            }
            detail="On-device only: your coordinates are never sent to a server. Place search sends only the name you type."
          />
          <InfoCard
            label="Sensor"
            value={
              sensorState === "live"
                ? "Live"
                : sensorState === "permission-needed"
                  ? "Permission needed"
                  : sensorState === "starting"
                    ? "Waiting for heading"
                    : sensorState === "denied"
                      ? "Denied"
                      : sensorState === "unavailable"
                        ? "Not available"
                        : "Checking"
            }
            detail={sensorMessage || "Desktop browsers usually have no compass sensor."}
          />
        </section>

        {(sensorState === "permission-needed" || sensorState === "denied") && (
          <section className="flex flex-col gap-3 rounded-2xl border border-amber-300/30 bg-[#2a2008] p-5">
            <h2 className="text-lg font-semibold text-amber-100">Enable the compass sensor</h2>
            <p className="max-w-3xl text-sm leading-relaxed text-amber-100/90">
              Apple devices require a tap before sharing orientation. Tap Enable
              compass, allow motion access, then hold the device flat and turn
              slowly. The dial will begin moving when the first heading arrives.
              Denying is fine — search and target bearing still work.
            </p>
            <div>
              <button
                type="button"
                onClick={enableCompass}
                className="rounded-lg bg-amber-300 px-4 py-2 text-sm font-bold text-amber-950 transition hover:bg-amber-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-100"
              >
                Enable compass
              </button>
            </div>
          </section>
        )}

        {sensorState === "unavailable" && (
          <section className="rounded-2xl border border-white/10 bg-[#0e2142] p-5">
            <h2 className="text-lg font-semibold text-slate-100">No live compass sensor</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-400">
              This device or browser does not provide a live heading. The dial
              therefore stays at north, but searching for a place below still
              shows its bearing and distance from your position when location
              is available.
            </p>
          </section>
        )}

        {view === "target" && (
          <section
            key="target-view"
            aria-label="Search for a target place"
            className="flex flex-col gap-4 rounded-2xl border border-amber-200/15 bg-[#0e2142] p-5"
          >
            <label className="flex flex-col gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Search global locations
              </span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search a city, town, or place…"
                autoComplete="off"
                className="w-full min-w-0 rounded-lg border border-white/15 bg-slate-950/60 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              />
            </label>

            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Or set target coordinates
              </span>
              <div className="flex flex-wrap items-end gap-2">
                <label className="flex min-w-0 flex-1 basis-32 flex-col gap-1 text-xs text-slate-400">
                  Latitude
                  <input
                    type="text"
                    inputMode="decimal"
                    value={latText}
                    onChange={(event) => setLatText(event.target.value)}
                    placeholder="48.8566"
                    style={TABULAR}
                    className="w-full min-w-0 rounded-lg border border-white/15 bg-slate-950/60 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  />
                </label>
                <label className="flex min-w-0 flex-1 basis-32 flex-col gap-1 text-xs text-slate-400">
                  Longitude
                  <input
                    type="text"
                    inputMode="decimal"
                    value={lonText}
                    onChange={(event) => setLonText(event.target.value)}
                    placeholder="2.3522"
                    style={TABULAR}
                    className="w-full min-w-0 rounded-lg border border-white/15 bg-slate-950/60 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  />
                </label>
                <button
                  type="button"
                  onClick={setTargetFromCoords}
                  className="rounded-lg bg-amber-300 px-4 py-2.5 text-sm font-bold text-amber-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-100"
                >
                  Set target
                </button>
              </div>
              {coordsError && <p className="text-sm text-red-200">{coordsError}</p>}
            </div>

            {searchState === "loading" && (
              <p className="text-sm text-slate-400" role="status">
                Searching places…
              </p>
            )}
            {searchState === "error" && (
              <p className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                Place search could not be completed. Try again in a moment.
              </p>
            )}
            {searchState === "empty" && (
              <p className="text-sm text-slate-400">
                No places found for “{query.trim()}”. Try a different spelling or a nearby city.
              </p>
            )}
            {searchResults.length > 0 && (
              <ul aria-label="Place search results" className="flex flex-col gap-2">
                {searchResults.map((result) => (
                  <li key={result.id}>
                    <button
                      type="button"
                      onClick={() => selectTarget(result)}
                      className="flex w-full min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-white/10 bg-slate-950/40 px-3 py-2.5 text-left transition hover:border-amber-300/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                    >
                      <span className="min-w-0 flex-1 break-words text-sm font-semibold text-slate-100">
                        {result.label}
                      </span>
                      <span className="text-xs text-slate-400" style={TABULAR}>
                        {formatCoords(result.latitude, result.longitude)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {target && (
              <div className="flex flex-col gap-4 rounded-xl border border-amber-300/25 bg-[#1c1808] p-4">
                <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words text-lg font-bold text-slate-50">{target.label}</h2>
                    <p className="mt-1 text-sm text-slate-400" style={TABULAR}>
                      {formatCoords(target.latitude, target.longitude)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearTarget}
                    className="rounded-lg border border-white/20 px-3 py-1.5 text-sm text-slate-100 transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  >
                    Clear target
                  </button>
                </div>

                {targetNavigation ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <InfoCard
                      label="Bearing from you"
                      value={`${String(Math.round(targetNavigation.bearingDegrees)).padStart(3, "0")}° ${targetNavigation.cardinal}`}
                      detail="Initial great-circle bearing — the direction to start travelling."
                    />
                    <InfoCard
                      label="Distance from you"
                      value={formatDistance(targetNavigation.distanceKm)}
                      detail="Straight-line haversine distance over the Earth, computed on this device."
                    />
                  </div>
                ) : (
                  <p className="text-sm leading-relaxed text-slate-400">
                    A bearing and distance need your position. Your location is
                    unavailable, so this target is shown by coordinates only —
                    no starting point has been invented.
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setTargetPointing((value) => !value)}
                    aria-pressed={targetPointing}
                    className="rounded-lg bg-amber-300 px-4 py-2 text-sm font-bold text-amber-950 transition hover:bg-amber-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-100"
                  >
                    {targetPointing ? "Hide target pointer" : "Point to target"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setView("dial")}
                    className="rounded-lg border border-amber-300/50 px-4 py-2 text-sm font-bold text-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    See it on the dial
                  </button>
                  <span className="text-sm text-slate-400">
                    The gold arrow on the dial points at the target.
                  </span>
                </div>
              </div>
            )}
          </section>
        )}

        {view === "dial" && (
          <section
            key="dial-view"
            aria-label="Compass dial"
            className="flex flex-col gap-5 rounded-2xl border border-amber-200/15 bg-[#0e2142] p-4 sm:p-6"
          >
            <CompassDial
              heading={heading}
              cardinal={cardinal}
              targetBearing={targetBearing}
              targetPointing={targetPointing && Boolean(target)}
            />
            <div className="grid grid-cols-3 gap-2 text-center sm:gap-3">
              <div className="min-w-0 rounded-xl bg-slate-950/50 p-3 sm:p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Heading</p>
                <p className="mt-1 text-xl font-bold text-white sm:text-2xl" style={TABULAR}>
                  {heading === null ? "—" : `${String(Math.round(heading)).padStart(3, "0")}°`}
                </p>
              </div>
              <div className="min-w-0 rounded-xl bg-slate-950/50 p-3 sm:p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Cardinal</p>
                <p className="mt-1 text-xl font-bold text-white sm:text-2xl" style={TABULAR}>
                  {heading === null ? "—" : (cardinal ?? degreesToCardinal16(heading))}
                </p>
              </div>
              <div className="min-w-0 rounded-xl bg-slate-950/50 p-3 sm:p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Target</p>
                <p className="mt-1 break-words text-xl font-bold text-amber-200 sm:text-2xl" style={TABULAR}>
                  {targetNavigation
                    ? `${String(Math.round(targetNavigation.bearingDegrees)).padStart(3, "0")}° ${targetNavigation.cardinal}`
                    : "—"}
                </p>
                {targetNavigation && (
                  <p className="text-xs text-amber-100/80" style={TABULAR}>
                    {formatDistance(targetNavigation.distanceKm)} away
                  </p>
                )}
              </div>
            </div>
            {heading === null && (
              <p className="text-center text-sm leading-relaxed text-slate-400">
                {targetNavigation
                  ? "Static view: the gold arrow shows the target's true bearing because no live heading is available."
                  : "Static view: the dial points north until a device heading becomes available."}
              </p>
            )}
            {!target && (
              <p className="text-center text-sm text-slate-400">
                Open the Target view to search a place or type coordinates — a gold
                arrow and its distance will ride this dial.
              </p>
            )}
          </section>
        )}

        <footer className="text-xs leading-relaxed text-slate-500">
          Privacy: your coordinates stay on this device and are never sent to a
          server; only the place name you type goes to Open-Meteo for search.
          Bearings follow the shortest great-circle path.
        </footer>
      </div>
    </main>
  );
}
