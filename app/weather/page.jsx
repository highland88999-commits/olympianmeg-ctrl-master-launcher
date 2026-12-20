"use client";

// /weather — global Weather for the UTILITIES menu (Merlin, 2026-10-22;
// wrap package + layout repair Dec 19 2026).
// Open-Meteo supplies both geocoding and forecasts: free, global,
// CORS-open, no API key, so requests happen client-side. True data
// only: the feed has no official severe-weather alerts, and the page
// says so plainly instead of inventing any.
//
// Location: permission is never demanded on open. If the browser
// already granted it, weather loads for the device position; if not,
// search works for anywhere on Earth and the My Location orb asks.
// Denial never blocks the program and no location is guessed.
// The API response stays metric and converts only for display, so
// the °C/°F orbs are instant and honest (rain converts mm <-> in too).
//
// Layout (footage repair): every section incl. the background wears
// an opaque wrap plate (no ghost double-text), controls are plain
// circle orbs with labels beneath, the 7-day condition gets its own
// wide row (nowrap + ellipsis — never letter-by-letter), "Your
// location" appears once, and bottom padding clears the master orb.

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { formatCoords, getUserPosition } from "@/lib/geo";
import { degreesToCardinal16 } from "@/lib/compass/navigation";
import { describeWeatherCode } from "@/lib/weather/codes";
import { weatherWrapStyle } from "@/lib/weather/wraps";
import {
  buildForecastUrl,
  buildGeocodingUrl,
  formatDayLabel,
  formatHourLabel,
  formatLocalTime,
  formatPrecipitation,
  formatPressure,
  formatTemperature,
  formatWindSpeed,
  next24Hours,
  normalizeForecast,
  normalizeGeocodingResults,
  normalizeUnit,
} from "@/lib/weather/forecast";

const PREFS_KEY = "olympus:weather:prefs:v1";

// Official alert services, only where the country is known for sure.
const ALERT_SERVICES = {
  Canada: { name: "Environment Canada alerts", url: "https://weather.gc.ca/" },
  "United States": { name: "National Weather Service alerts", url: "https://www.weather.gov/" },
  "United Kingdom": { name: "Met Office warnings", url: "https://www.metoffice.gov.uk/" },
  Australia: { name: "Bureau of Meteorology warnings", url: "https://www.bom.gov.au/" },
};

function readUnitPreference() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(PREFS_KEY) || "{}");
    return normalizeUnit(parsed.unit);
  } catch {
    return "metric";
  }
}

function saveUnitPreference(unit) {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify({ unit }));
  } catch {
    /* storage blocked — the selected unit still applies to this visit */
  }
}

function devicePlaceFromPosition(position) {
  return {
    name: "Your location",
    label: "Your location",
    region: "",
    country: "",
    latitude: position.lat,
    longitude: position.lon,
    source: "device",
  };
}

function searchPlaceFromResult(result) {
  return {
    name: result.name,
    label: result.label,
    region: result.region,
    country: result.country,
    latitude: result.latitude,
    longitude: result.longitude,
    source: "search",
  };
}

// Plain circle orb, label beneath (circle-orb law). `face` is a wrap
// id; the glyph/text stays real DOM so it reads before art lands.
function Orb({ glyph, label, ariaLabel, onClick, href, face = "orb-face", selected = false }) {
  const inner = (
    <>
      <span
        aria-hidden="true"
        style={{
          ...weatherWrapStyle(face, 0.55),
          width: 62,
          height: 62,
          borderRadius: "50%",
          border: selected ? "3px solid #f5c542" : "2px solid rgba(125,211,252,0.65)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: glyph.length > 2 ? 17 : 24,
          fontWeight: 800,
          color: "#f2f8ff",
          boxShadow: selected
            ? "0 0 18px rgba(245,197,66,0.55)"
            : "0 4px 14px rgba(0,0,0,0.45)",
        }}
      >
        {glyph}
      </span>
      <span style={{ fontSize: 12, fontWeight: 700, color: "#dbeafe", textAlign: "center", lineHeight: 1.15 }}>
        {label}
      </span>
    </>
  );
  const style = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 5,
    width: 84,
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: 2,
    textDecoration: "none",
    WebkitTapHighlightColor: "transparent",
  };
  if (href) {
    return (
      <Link href={href} aria-label={ariaLabel || label} style={style}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} aria-label={ariaLabel || label} aria-pressed={selected || undefined} style={style}>
      {inner}
    </button>
  );
}

function MetricCard({ label, value, detail }) {
  return (
    <div
      style={{
        ...weatherWrapStyle("metric-plate", 0.93),
        border: "1px solid rgba(125,211,252,0.28)",
        borderRadius: 16,
        padding: "12px 14px",
        minWidth: 0,
        display: "flex",
        flexDirection: "column",
        gap: 3,
      }}
    >
      <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", color: "#93c5fd" }}>
        {label}
      </span>
      <span style={{ fontSize: 18, fontWeight: 800, color: "#ffffff", overflowWrap: "break-word" }}>{value}</span>
      {detail && <span style={{ fontSize: 12, color: "#bfdbfe", overflowWrap: "break-word" }}>{detail}</span>}
    </div>
  );
}

const plate = (id, extra = {}) => ({
  ...weatherWrapStyle(id, 0.92),
  border: "1px solid rgba(125,211,252,0.3)",
  borderRadius: 20,
  padding: 18,
  ...extra,
});

export default function WeatherPage() {
  const [unit, setUnit] = useState("metric");
  const [devicePlace, setDevicePlace] = useState(null);
  const [displayPlace, setDisplayPlace] = useState(null);
  // idle = not asked yet (search works), loading, ready, unavailable
  const [locationState, setLocationState] = useState("idle");
  const [forecast, setForecast] = useState(null);
  const [fetchedAt, setFetchedAt] = useState(null);
  const [weatherState, setWeatherState] = useState("idle");
  const [weatherError, setWeatherError] = useState("");
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchState, setSearchState] = useState("idle");
  const searchRequestRef = useRef(0);
  const ignoredSearchQueryRef = useRef("");
  const weatherRequestRef = useRef(0);
  const userSelectedPlaceRef = useRef(false);

  useEffect(() => {
    setUnit(readUnitPreference());
  }, []);

  const loadForecast = useCallback(async (place) => {
    if (!place) return;
    const requestId = ++weatherRequestRef.current;
    const url = buildForecastUrl(place);
    if (!url) {
      setWeatherState("error");
      setWeatherError("That place does not have valid coordinates.");
      return;
    }
    setWeatherState("loading");
    setWeatherError("");
    setForecast(null);
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Open-Meteo ${response.status}`);
      const payload = await response.json();
      const normalized = normalizeForecast(payload);
      if (!normalized) throw new Error("Open-Meteo returned an incomplete forecast");
      if (weatherRequestRef.current !== requestId) return;
      setForecast(normalized);
      setFetchedAt(new Date());
      setWeatherState("ready");
    } catch {
      if (weatherRequestRef.current !== requestId) return;
      setWeatherState("error");
      setWeatherError("Weather could not be loaded. Check your connection and try again.");
    }
  }, []);

  const adoptDevicePosition = useCallback((position) => {
    const place = devicePlaceFromPosition(position);
    setDevicePlace(place);
    setLocationState("ready");
    if (!userSelectedPlaceRef.current) setDisplayPlace(place);
  }, []);

  // On open: only auto-load if permission was already granted — never
  // raise the prompt uninvited. Search is always available either way.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const status = await navigator.permissions?.query({ name: "geolocation" });
        if (!alive || !status) return;
        if (status.state === "granted") {
          setLocationState("loading");
          const position = await getUserPosition();
          if (!alive) return;
          if (position) adoptDevicePosition(position);
          else setLocationState("unavailable");
        } else if (status.state === "denied") {
          setLocationState("unavailable");
        }
      } catch {
        /* permissions API unsupported — stay idle, orb asks on tap */
      }
    })();
    return () => {
      alive = false;
    };
  }, [adoptDevicePosition]);

  useEffect(() => {
    if (displayPlace) loadForecast(displayPlace);
  }, [displayPlace, loadForecast]);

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

  function selectSearchResult(result) {
    userSelectedPlaceRef.current = true;
    ignoredSearchQueryRef.current = result.name;
    setDisplayPlace(searchPlaceFromResult(result));
    setQuery(result.name);
    setSearchResults([]);
    setSearchState("idle");
  }

  async function useMyLocation() {
    if (devicePlace) {
      userSelectedPlaceRef.current = false;
      setDisplayPlace(devicePlace);
      setQuery("");
      setSearchResults([]);
      setSearchState("idle");
      return;
    }
    setLocationState("loading");
    const position = await getUserPosition();
    if (!position) {
      setLocationState("unavailable");
      return;
    }
    userSelectedPlaceRef.current = false;
    adoptDevicePosition(position);
    setDisplayPlace(devicePlaceFromPosition(position));
  }

  function changeUnit(nextUnit) {
    setUnit(nextUnit);
    saveUnitPreference(nextUnit);
  }

  const current = forecast?.current || null;
  const currentDescription = current ? describeWeatherCode(current.weatherCode) : null;
  const hourly = forecast ? next24Hours(forecast) : [];
  const daily = forecast?.daily || [];
  const today = daily[0] || null;
  const alertService = displayPlace?.country ? ALERT_SERVICES[displayPlace.country] : null;
  const fetchedLabel = fetchedAt
    ? fetchedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : "";

  return (
    <main style={{ minHeight: "100dvh", color: "#eaf4ff", position: "relative", overflowX: "hidden" }}>
      {/* Background wrap, fixed behind everything */}
      <div
        aria-hidden="true"
        style={{
          ...weatherWrapStyle("backdrop", 0.82),
          position: "fixed",
          inset: 0,
          zIndex: 0,
        }}
      />
      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          maxWidth: 1024,
          margin: "0 auto",
          padding: "20px 16px 150px",
          display: "flex",
          flexDirection: "column",
          gap: 18,
          boxSizing: "border-box",
        }}
      >
        <header style={{ ...plate("hero-plate"), paddingRight: 112 }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14, flexWrap: "wrap" }}>
            <Orb glyph="Ω" label="Hub" href="/" />
            <div style={{ minWidth: 0, flex: "1 1 200px" }}>
              <h1
                style={{
                  backgroundImage:
                    "linear-gradient(90deg, #7dd3fc 0%, #f5c542 55%, #a5f3fc 100%), url(/textures/weather/letter-wrap.jpg)",
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                  fontSize: 34,
                  fontWeight: 900,
                  margin: "2px 0 4px",
                  lineHeight: 1.1,
                }}
              >
                Weather
              </h1>
              <p style={{ margin: 0, fontSize: 14, color: "#cfe6ff" }}>
                Real current conditions and forecasts for your location — or anywhere on Earth.
              </p>
            </div>
          </div>
        </header>

        <section aria-label="Find a place" style={plate("search-plate")}>
          <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", color: "#93c5fd" }}>
              Search global locations
            </span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search a city, town, or place…"
              autoComplete="off"
              style={{
                width: "100%",
                minWidth: 0,
                boxSizing: "border-box",
                borderRadius: 14,
                border: "1px solid rgba(125,211,252,0.45)",
                background: "rgba(3,10,24,0.92)",
                color: "#f2f8ff",
                padding: "13px 14px",
                fontSize: 16,
                outline: "none",
              }}
            />
          </label>

          {searchState === "loading" && (
            <p role="status" style={{ margin: "12px 0 0", fontSize: 14, color: "#bfdbfe" }}>
              Searching places…
            </p>
          )}
          {searchState === "error" && (
            <p style={{ margin: "12px 0 0", fontSize: 14, color: "#fecaca" }}>
              Place search could not be completed. Try again in a moment.
            </p>
          )}
          {searchState === "empty" && (
            <p style={{ margin: "12px 0 0", fontSize: 14, color: "#bfdbfe" }}>
              No places found for “{query.trim()}”. Try a different spelling or a nearby city.
            </p>
          )}
          {searchResults.length > 0 && (
            <ul aria-label="Place search results" style={{ listStyle: "none", margin: "12px 0 0", padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>
              {searchResults.map((result) => (
                <li
                  key={result.id}
                  style={{
                    ...weatherWrapStyle("metric-plate", 0.94),
                    border: "1px solid rgba(125,211,252,0.3)",
                    borderRadius: 16,
                    padding: "8px 8px 8px 14px",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <span style={{ minWidth: 0, flex: 1 }}>
                    <span style={{ display: "block", fontSize: 15, fontWeight: 700, color: "#ffffff", overflowWrap: "break-word" }}>
                      {result.label}
                    </span>
                    <span style={{ display: "block", fontSize: 12, color: "#93c5fd" }}>
                      {formatCoords(result.latitude, result.longitude)}
                    </span>
                  </span>
                  <Orb glyph="➜" label="Show" ariaLabel={`Show weather for ${result.label}`} onClick={() => selectSearchResult(result)} />
                </li>
              ))}
            </ul>
          )}

          <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 16, alignItems: "flex-start" }}>
            <Orb
              glyph="◎"
              label="My Location"
              ariaLabel="Use my location"
              face="location-orb"
              onClick={useMyLocation}
              selected={displayPlace?.source === "device"}
            />
            <Orb glyph="°C" label="Celsius" face="units-orb" selected={unit === "metric"} onClick={() => changeUnit("metric")} />
            <Orb glyph="°F" label="Fahrenheit" face="units-orb" selected={unit === "imperial"} onClick={() => changeUnit("imperial")} />
            {displayPlace && (
              <Orb glyph="↻" label="Refresh" onClick={() => loadForecast(displayPlace)} />
            )}
          </div>

          {locationState === "idle" && !displayPlace && (
            <p style={{ margin: "12px 0 0", fontSize: 14, color: "#bfdbfe" }}>
              Tap My Location to use your device position, or search any place above.
            </p>
          )}
          {locationState === "loading" && (
            <p role="status" style={{ margin: "12px 0 0", fontSize: 14, color: "#bfdbfe" }}>
              Finding your location…
            </p>
          )}
          {locationState === "unavailable" && (
            <p style={{ margin: "12px 0 0", fontSize: 14, lineHeight: 1.5, color: "#fde68a" }}>
              Your location is unavailable or permission was denied. No location has been guessed — search above loads weather for any place. To allow it later, change location permission in your browser settings and reload.
            </p>
          )}
        </section>

        {displayPlace && weatherState === "loading" && (
          <section aria-label="Loading weather" style={plate("current-plate")}>
            <p role="status" style={{ margin: 0, fontSize: 15, color: "#bfdbfe" }}>
              Loading weather for {displayPlace.label}…
            </p>
          </section>
        )}

        {displayPlace && weatherState === "error" && (
          <section style={plate("alert-plate")}>
            <h2 style={{ margin: "0 0 6px", fontSize: 18, color: "#ffffff" }}>Weather unavailable</h2>
            <p style={{ margin: "0 0 12px", fontSize: 14, lineHeight: 1.5, color: "#fde68a" }}>{weatherError}</p>
            <Orb glyph="↻" label="Retry weather" onClick={() => loadForecast(displayPlace)} />
          </section>
        )}

        {forecast && current && currentDescription && weatherState === "ready" && (
          <>
            <section aria-label="Current weather" style={plate("current-plate")}>
              <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: "#ffffff", overflowWrap: "break-word" }}>
                {displayPlace?.label || "Selected place"}
              </h2>
              <p style={{ margin: "5px 0 0", fontSize: 13, color: "#bfdbfe" }}>
                {displayPlace ? formatCoords(displayPlace.latitude, displayPlace.longitude) : ""}
                {forecast.timezone ? ` · ${forecast.timezone}` : ""}
              </p>
              <p style={{ margin: "3px 0 0", fontSize: 13, color: "#93c5fd" }}>
                Place local time {formatLocalTime(current.time)}
                {fetchedLabel ? ` · updated ${fetchedLabel} your time` : ""}
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 18, marginTop: 16 }}>
                <span aria-hidden="true" style={{ fontSize: 64, lineHeight: 1 }}>
                  {currentDescription.icon}
                </span>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 56, fontWeight: 900, lineHeight: 1, color: "#ffffff", fontVariantNumeric: "tabular-nums" }}>
                    {formatTemperature(current.temperatureC, unit)}
                  </p>
                  <p style={{ margin: "6px 0 0", fontSize: 17, fontWeight: 700, color: "#eaf4ff" }}>
                    {currentDescription.label}
                  </p>
                  <p style={{ margin: "2px 0 0", fontSize: 14, color: "#bfdbfe" }}>
                    Feels like {formatTemperature(current.apparentTemperatureC, unit)}
                  </p>
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                  gap: 10,
                  marginTop: 18,
                }}
              >
                <MetricCard label="Humidity" value={current.humidity === null ? "—" : `${Math.round(current.humidity)}%`} />
                <MetricCard
                  label="Wind"
                  value={formatWindSpeed(current.windSpeedKmh, unit)}
                  detail={[
                    current.windDirectionDegrees === null
                      ? null
                      : `From ${degreesToCardinal16(current.windDirectionDegrees)} · ${Math.round(current.windDirectionDegrees)}°`,
                    current.windGustsKmh === null ? null : `Gusts ${formatWindSpeed(current.windGustsKmh, unit)}`,
                  ]
                    .filter(Boolean)
                    .join(" · ") || undefined}
                />
                <MetricCard label="Pressure" value={formatPressure(current.surfacePressureHpa, unit)} />
                <MetricCard label="Precipitation" value={formatPrecipitation(current.precipitationMm, unit)} detail="last hour" />
                {today && (
                  <MetricCard
                    label="Sunrise / Sunset"
                    value={`${formatLocalTime(today.sunrise)} / ${formatLocalTime(today.sunset)}`}
                    detail={today.uvIndexMax === null ? undefined : `UV max ${Math.round(today.uvIndexMax)} today`}
                  />
                )}
              </div>
            </section>

            <section aria-label="Official alerts" style={plate("alert-plate")}>
              <h2 style={{ margin: "0 0 6px", fontSize: 17, fontWeight: 900, color: "#ffffff" }}>
                Severe-weather alerts
              </h2>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "#fde68a" }}>
                This forecast feed does not include official alerts or warnings, so none are shown here — never guessed.
                {alertService ? (
                  <>
                    {" "}For warnings where you are, check{" "}
                    <a href={alertService.url} target="_blank" rel="noreferrer" style={{ color: "#fcd34d", fontWeight: 800 }}>
                      {alertService.name}
                    </a>
                    .
                  </>
                ) : (
                  " For warnings, check your local weather authority."
                )}
              </p>
            </section>

            <section aria-label="Next 24 hours" style={plate("hourly-plate")}>
              <h2 style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 900, color: "#ffffff" }}>Next 24 hours</h2>
              <div style={{ overflowX: "auto", paddingBottom: 6, WebkitOverflowScrolling: "touch" }}>
                <div style={{ display: "flex", gap: 10, minWidth: "min-content" }}>
                  {hourly.map((hour) => {
                    const description = describeWeatherCode(hour.weatherCode);
                    return (
                      <article
                        key={hour.time}
                        style={{
                          ...weatherWrapStyle("metric-plate", 0.94),
                          border: "1px solid rgba(125,211,252,0.3)",
                          borderRadius: 16,
                          padding: "12px 8px",
                          width: 104,
                          flex: "0 0 auto",
                          textAlign: "center",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: 6,
                          boxSizing: "border-box",
                        }}
                      >
                        <time style={{ fontSize: 12, fontWeight: 800, color: "#dbeafe" }}>{formatHourLabel(hour.time)}</time>
                        <span aria-hidden="true" style={{ fontSize: 30, lineHeight: 1 }}>{description.icon}</span>
                        <span style={{ fontSize: 17, fontWeight: 900, color: "#ffffff", fontVariantNumeric: "tabular-nums" }}>
                          {formatTemperature(hour.temperatureC, unit)}
                        </span>
                        <span style={{ fontSize: 11, lineHeight: 1.25, color: "#bfdbfe", minHeight: 28 }}>{description.label}</span>
                        <span style={{ fontSize: 11, fontWeight: 700, color: "#7dd3fc" }}>
                          {hour.precipitationProbability === null
                            ? "— rain"
                            : `${Math.round(hour.precipitationProbability)}% rain`}
                        </span>
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>

            <section aria-label="Seven-day forecast" style={plate("daily-plate")}>
              <h2 style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 900, color: "#ffffff" }}>7-day forecast</h2>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
                {daily.map((day) => {
                  const description = describeWeatherCode(day.weatherCode);
                  return (
                    <li
                      key={day.date}
                      style={{
                        ...weatherWrapStyle("metric-plate", 0.94),
                        border: "1px solid rgba(125,211,252,0.3)",
                        borderRadius: 16,
                        padding: "12px 14px",
                        display: "grid",
                        gridTemplateColumns: "minmax(0, 1fr) auto",
                        gridTemplateAreas: '"date temps" "condition precip"',
                        columnGap: 14,
                        rowGap: 5,
                        alignItems: "center",
                      }}
                    >
                      <time style={{ gridArea: "date", fontSize: 15, fontWeight: 900, color: "#ffffff", whiteSpace: "nowrap" }}>
                        {formatDayLabel(day.date)}
                      </time>
                      <span
                        style={{
                          gridArea: "temps",
                          fontSize: 15,
                          color: "#bfdbfe",
                          whiteSpace: "nowrap",
                          fontVariantNumeric: "tabular-nums",
                          textAlign: "right",
                        }}
                      >
                        {formatTemperature(day.lowC, unit)} /{" "}
                        <strong style={{ color: "#ffffff" }}>{formatTemperature(day.highC, unit)}</strong>
                      </span>
                      <span
                        title={description.label}
                        style={{
                          gridArea: "condition",
                          display: "flex",
                          alignItems: "center",
                          gap: 9,
                          minWidth: 0,
                          fontSize: 15,
                          color: "#eaf4ff",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        <span aria-hidden="true" style={{ fontSize: 26, lineHeight: 1, flex: "0 0 auto" }}>
                          {description.icon}
                        </span>
                        <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {description.label}
                        </span>
                      </span>
                      <span
                        style={{
                          gridArea: "precip",
                          fontSize: 13,
                          fontWeight: 800,
                          color: "#7dd3fc",
                          whiteSpace: "nowrap",
                          textAlign: "right",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {day.precipitationProbability === null
                          ? "—"
                          : `${Math.round(day.precipitationProbability)}% precip.`}
                        {day.precipitationMm !== null && day.precipitationMm > 0
                          ? ` · ${formatPrecipitation(day.precipitationMm, unit)}`
                          : ""}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          </>
        )}

        {!displayPlace && locationState !== "loading" && (
          <section style={{ ...plate("current-plate"), textAlign: "center", paddingRight: 104 }}>
            <h2 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 900, color: "#ffffff" }}>
              Search to see the weather
            </h2>
            <p style={{ margin: "0 auto", maxWidth: 560, fontSize: 14, lineHeight: 1.55, color: "#bfdbfe" }}>
              Search for any city or place above — or tap My Location — and its current
              conditions, next 24 hours, and 7-day forecast will appear here.
            </p>
          </section>
        )}

        <footer style={{ fontSize: 12, color: "#93c5fd", paddingRight: 112 }}>
          Weather, forecasts, and place search by Open-Meteo. Times are the place&apos;s local time;
          the updated stamp is your device time.
        </footer>
      </div>
    </main>
  );
}
