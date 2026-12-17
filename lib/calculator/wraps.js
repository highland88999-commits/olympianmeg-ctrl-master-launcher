// lib/calculator/wraps.js — Calculator graphic-wrap registry.
// Each surface names its planned art file (see the relay package in
// ~/workspace/your_files/calculator-graphics/) plus a procedural CSS
// fallback that renders TODAY. Flip `ready: true` when the art lands in
// public/ and the surface picks it up with the fallback still underneath.
// No magenta anywhere (magenta = "wrap me" marker, never final art).

export const CALCULATOR_WRAPS = Object.freeze([
  {
    id: "calculator-backdrop",
    surface: "page background behind the whole calculator",
    plannedPath: "public/textures/calculator/calculator-backdrop.jpg",
    size: "1170x2340",
    ready: false,
    fallback:
      "radial-gradient(ellipse at 50% 0%, rgba(167,139,250,0.22), transparent 55%), linear-gradient(160deg, #14101f 0%, #1c1030 52%, #0a0a12 100%)",
    prompt:
      "deep violet observatory night, faint brass astrolabe rings and star chart lines fading into darkness, calm centre, painterly, original art only, no text/logos/watermarks, no magenta",
  },
  {
    id: "display-panel",
    surface: "result display panel",
    plannedPath: "public/textures/calculator/display-panel.jpg",
    size: "2340x1170",
    ready: false,
    fallback:
      "linear-gradient(165deg, rgba(24,20,44,0.92), rgba(6,6,16,0.94)), radial-gradient(ellipse at 85% 0%, rgba(167,139,250,0.18), transparent 60%)",
    prompt:
      "dark polished slate tablet with thin violet-gold inlay border, subtle stone veins, centre calm and dark for glowing numerals, original art only, no text/logos/watermarks, no magenta",
  },
  {
    id: "key-digit",
    surface: "digit keys 0-9 and decimal",
    plannedPath: "public/textures/calculator/key-digit.jpg",
    size: "1024x1024",
    ready: false,
    fallback: "linear-gradient(160deg, rgba(44,38,72,0.88), rgba(24,20,44,0.88))",
    prompt:
      "single rounded square key cap of dark violet stone with soft top light and beveled edge, seamless tile, centre calm for a numeral, original art only, no text/logos/watermarks, no magenta",
  },
  {
    id: "key-operator",
    surface: "operator keys + − × ÷",
    plannedPath: "public/textures/calculator/key-operator.jpg",
    size: "1024x1024",
    ready: false,
    fallback: "linear-gradient(160deg, rgba(124,93,250,0.42), rgba(76,52,180,0.42))",
    prompt:
      "single rounded square key cap of glowing amethyst crystal, violet light from within, beveled edge, seamless tile, centre calm for a symbol, original art only, no text/logos/watermarks, no magenta",
  },
  {
    id: "key-utility",
    surface: "utility keys C ± % ⌫",
    plannedPath: "public/textures/calculator/key-utility.jpg",
    size: "1024x1024",
    ready: false,
    fallback: "linear-gradient(160deg, rgba(28,24,48,0.9), rgba(16,14,30,0.9))",
    prompt:
      "single rounded square key cap of matte charcoal slate with faint silver edge light, seamless tile, centre calm for a symbol, original art only, no text/logos/watermarks, no magenta",
  },
  {
    id: "key-equals",
    surface: "equals key",
    plannedPath: "public/textures/calculator/key-equals.jpg",
    size: "1024x1024",
    ready: false,
    fallback: "linear-gradient(160deg, #8b6cff, #5b3df0)",
    prompt:
      "single rounded square key cap of radiant violet-gold metal, warm inner glow, beveled edge, seamless tile, centre calm for an equals sign, original art only, no text/logos/watermarks, no magenta",
  },
  {
    id: "key-scientific",
    surface: "scientific keys sin/cos/tan/log/ln/√/xʸ/x!/π/e/( )",
    plannedPath: "public/textures/calculator/key-scientific.jpg",
    size: "1024x1024",
    ready: false,
    fallback: "linear-gradient(160deg, rgba(20,34,52,0.9), rgba(12,20,38,0.9))",
    prompt:
      "single rounded square key cap of deep blue scholar stone with faint etched constellation lines, seamless tile, centre calm for a small label, original art only, no text/logos/watermarks, no magenta",
  },
  {
    id: "history-panel",
    surface: "history tape overlay panel",
    plannedPath: "public/textures/calculator/history-panel.jpg",
    size: "1170x2340",
    ready: false,
    fallback:
      "linear-gradient(170deg, rgba(22,18,42,0.97), rgba(8,8,18,0.97)), radial-gradient(ellipse at 50% 0%, rgba(167,139,250,0.14), transparent 55%)",
    prompt:
      "tall dark parchment ledger page with violet-gold ruled lines and brass corner fittings, centre calm for rows of figures, original art only, no text/logos/watermarks, no magenta",
  },
  {
    id: "header-band",
    surface: "header band behind title and mode toggles",
    plannedPath: "public/textures/calculator/header-band.jpg",
    size: "2340x585",
    ready: false,
    fallback:
      "linear-gradient(90deg, rgba(124,93,250,0.16), rgba(20,16,36,0.05) 55%, rgba(124,93,250,0.12))",
    prompt:
      "wide dark violet banner with a fine brass astrolabe arc sweeping across, stars sparse at the edges, centre calm for a title, original art only, no text/logos/watermarks, no magenta",
  },
  {
    id: "mode-toggle",
    surface: "scientific / DEG-RAD / history toggle pills",
    plannedPath: "public/textures/calculator/mode-toggle.jpg",
    size: "1024x512",
    ready: false,
    fallback: "linear-gradient(160deg, rgba(52,42,92,0.85), rgba(30,24,58,0.85))",
    prompt:
      "small rounded pill of dark violet enamel with thin gold rim and soft top sheen, seamless, centre calm for a short label, original art only, no text/logos/watermarks, no magenta",
  },
]);

const BY_ID = new Map(CALCULATOR_WRAPS.map((w) => [w.id, w]));

export function getCalculatorWrap(id) {
  return BY_ID.get(id) || null;
}

// CSS background for a surface: planned art (once ready) layered over the
// procedural fallback, so the surface never renders blank.
export function calculatorWrapBackground(id) {
  const wrap = getCalculatorWrap(id);
  if (!wrap) return undefined;
  if (!wrap.ready) return wrap.fallback;
  const url = `/${wrap.plannedPath.replace(/^public\//, "")}`;
  return `url(${url}), ${wrap.fallback}`;
}
