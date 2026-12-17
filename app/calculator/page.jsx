"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import AchievementBanner from "@/components/achievements/AchievementBanner";
import {
  evaluateExpression,
  formatExpression,
  formatResult,
} from "@/lib/calculator/evaluator";
import { calculatorWrapBackground } from "@/lib/calculator/wraps";

/**
 * Calculator — everyday + scientific calculator with a history tape.
 * Expressions are evaluated by the safe parser in lib/calculator/evaluator
 * (no eval). Long results get commas / scientific notation and the display
 * shrinks + wraps + scrolls — it NEVER ellipsis-truncates a number.
 * History is a fixed overlay, so opening it never shifts the keypad.
 * Tape persists per signed-in account in localStorage. Surfaces render
 * procedural wrap fallbacks from lib/calculator/wraps until art lands.
 */

const VIDEO_SRC = "/videos/calculator-bg.mp4";

function storeKey(uid) {
  return `olympus:calculator:${uid || "guest"}`;
}

function usedKey(uid) {
  return `olympus:calculator:used:${uid || "guest"}`;
}

function hasUsed(uid) {
  try {
    return window.localStorage.getItem(usedKey(uid)) === "1";
  } catch {
    return false;
  }
}

function markUsed(uid) {
  try {
    window.localStorage.setItem(usedKey(uid), "1");
  } catch {
    /* ignore */
  }
}

// Tape entries are { expr, result }; older builds stored plain strings.
function normalizeTape(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((t) =>
      typeof t === "string"
        ? { expr: t, result: "" }
        : t && typeof t.expr === "string"
          ? { expr: t.expr, result: String(t.result || "") }
          : null
    )
    .filter(Boolean)
    .slice(0, 30);
}

// Display type shrinks as the number grows; combined with wrap + scroll
// this guarantees the whole value is always reachable, never "…".
function displayFontSize(text) {
  const len = text.length;
  if (len <= 11) return "2.6rem";
  if (len <= 16) return "2.05rem";
  if (len <= 24) return "1.55rem";
  if (len <= 36) return "1.2rem";
  return "1rem";
}

function exprFontSize(text) {
  const len = text.length;
  if (len <= 26) return "1.05rem";
  if (len <= 44) return "0.92rem";
  return "0.82rem";
}

const shell = {
  position: "relative",
  height: "100dvh",
  overflow: "hidden",
  backgroundColor: "#101018",
  backgroundImage: calculatorWrapBackground("calculator-backdrop"),
  backgroundSize: "cover",
  backgroundPosition: "center",
  color: "#f4f1ff",
  display: "flex",
  flexDirection: "column",
  userSelect: "none",
  WebkitUserSelect: "none",
  WebkitTouchCallout: "none",
};

const content = {
  position: "relative",
  zIndex: 1,
  display: "flex",
  flexDirection: "column",
  flex: 1,
  minHeight: 0,
  maxWidth: 430,
  width: "100%",
  margin: "0 auto",
  padding: "0.8rem 1rem calc(1rem + env(safe-area-inset-bottom))",
  boxSizing: "border-box",
};

const keyBase = {
  border: "1px solid rgba(167,139,250,0.22)",
  backgroundImage: calculatorWrapBackground("key-digit"),
  backgroundSize: "cover",
  backgroundPosition: "center",
  color: "#f4f1ff",
  borderRadius: 16,
  fontSize: "1.45rem",
  fontWeight: 600,
  cursor: "pointer",
  minHeight: 0,
  height: "100%",
  width: "100%",
  backdropFilter: "blur(6px)",
  touchAction: "manipulation",
  userSelect: "none",
  WebkitUserSelect: "none",
  WebkitTapHighlightColor: "transparent",
  padding: 0,
};

const keyOp = {
  ...keyBase,
  backgroundImage: calculatorWrapBackground("key-operator"),
  borderColor: "rgba(167,139,250,0.45)",
  color: "#e6dcff",
};

const keyUtil = {
  ...keyBase,
  backgroundImage: calculatorWrapBackground("key-utility"),
  color: "#b9a8f5",
  fontSize: "1.2rem",
};

const keyEq = {
  ...keyBase,
  backgroundImage: calculatorWrapBackground("key-equals"),
  borderColor: "rgba(196,181,253,0.6)",
  color: "#ffffff",
  fontWeight: 700,
};

const keySci = {
  ...keyBase,
  backgroundImage: calculatorWrapBackground("key-scientific"),
  borderColor: "rgba(125,180,250,0.28)",
  color: "#cfe4ff",
  fontSize: "1.02rem",
  borderRadius: 13,
};

const pill = {
  border: "1px solid rgba(167,139,250,0.4)",
  backgroundImage: calculatorWrapBackground("mode-toggle"),
  backgroundSize: "cover",
  color: "#ddd0ff",
  borderRadius: 999,
  fontSize: "0.78rem",
  fontWeight: 700,
  padding: "0.42rem 0.7rem",
  cursor: "pointer",
  touchAction: "manipulation",
  userSelect: "none",
  WebkitUserSelect: "none",
  WebkitTapHighlightColor: "transparent",
  whiteSpace: "nowrap",
};

const pillActive = {
  ...pill,
  borderColor: "rgba(196,181,253,0.85)",
  color: "#ffffff",
  boxShadow: "0 0 0 1px rgba(167,139,250,0.55) inset",
};

const FUNC_TOKENS = ["sin(", "cos(", "tan(", "log(", "ln(", "√("];

export default function CalculatorPage() {
  const [uid, setUid] = useState(null);
  const [uidReady, setUidReady] = useState(false);
  const [expr, setExpr] = useState("");
  const [result, setResult] = useState(null); // number after =
  const [error, setError] = useState("");
  const [ans, setAns] = useState(0);
  const [scientific, setScientific] = useState(false);
  const [angleMode, setAngleMode] = useState("deg");
  const [tape, setTape] = useState([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [videoOk, setVideoOk] = useState(true);
  const [celebrateKey, setCelebrateKey] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (alive) setUid(data && data.session && data.session.user ? data.session.user.id : null);
      } catch {
        if (alive) setUid(null);
      } finally {
        if (alive) setUidReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!uidReady) return;
    try {
      setTape(normalizeTape(JSON.parse(window.localStorage.getItem(storeKey(uid)) || "[]")));
    } catch {
      /* ignore */
    }
  }, [uid, uidReady]);

  useEffect(() => {
    if (!uidReady) return;
    try {
      window.localStorage.setItem(storeKey(uid), JSON.stringify(tape.slice(0, 30)));
    } catch {
      /* ignore */
    }
  }, [tape, uid, uidReady]);

  // Live preview while typing (silent on incomplete expressions).
  const preview = useMemo(() => {
    if (!expr || result !== null) return null;
    try {
      return evaluateExpression(expr, { angleMode, ans });
    } catch {
      return null;
    }
  }, [expr, result, angleMode, ans]);

  const grantFirstUse = useCallback(async () => {
    try {
      const { data } = await supabase.auth.getSession();
      const token = data && data.session ? data.session.access_token : null;
      if (!token) return;
      const res = await fetch("/api/achievements/grant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ key: "calculator-first-use" }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json && json.awarded) setCelebrateKey("calculator-first-use");
    } catch {
      /* achievement failure must never break the calculator */
    }
  }, []);

  const insert = useCallback(
    (token) => {
      setError("");
      const startsFresh = /^[0-9.]$/.test(token) || FUNC_TOKENS.includes(token) ||
        token === "(" || token === "π" || token === "e" || token === "Ans";
      if (result !== null) {
        // After = : a digit/function/constant starts a new expression,
        // an operator continues from the result at full precision.
        setExpr(startsFresh ? token : `${String(result)}${token}`);
        setResult(null);
        return;
      }
      setExpr((prev) => {
        if (prev.length > 200) return prev;
        // Replace a trailing binary operator instead of stacking "+×".
        if (/^[+−×÷^]$/.test(token) && /[+−×÷^]$/.test(prev)) {
          return prev.slice(0, -1) + token;
        }
        return prev + token;
      });
    },
    [result]
  );

  const clearAll = useCallback(() => {
    setExpr("");
    setResult(null);
    setError("");
  }, []);

  const backspace = useCallback(() => {
    setError("");
    if (result !== null) {
      setResult(null);
      return;
    }
    setExpr((prev) => {
      for (const fn of FUNC_TOKENS) {
        if (prev.endsWith(fn)) return prev.slice(0, -fn.length);
      }
      if (prev.endsWith("Ans")) return prev.slice(0, -3);
      return prev.slice(0, -1);
    });
  }, [result]);

  const toggleSign = useCallback(() => {
    setError("");
    if (result !== null) {
      setExpr(`−(${String(result)})`);
      setResult(null);
      return;
    }
    setExpr((prev) => {
      if (!prev) return "−";
      if (prev.startsWith("−(") && prev.endsWith(")")) return prev.slice(2, -1);
      return `−(${prev})`;
    });
  }, [result]);

  const equals = useCallback(() => {
    if (!expr) return;
    try {
      const value = evaluateExpression(expr, { angleMode, ans });
      const formatted = formatResult(value);
      setTape((prev) =>
        [{ expr: formatExpression(expr), result: formatted }, ...prev].slice(0, 30)
      );
      setAns(value);
      setResult(value);
      setError("");
      if (!hasUsed(uid)) {
        markUsed(uid);
        grantFirstUse();
      }
    } catch (err) {
      setError(err && err.message ? err.message : "Error");
      setResult(null);
    }
  }, [expr, angleMode, ans, uid, grantFirstUse]);

  const press = useCallback(
    (label) => {
      switch (label) {
        case "C": return clearAll();
        case "⌫": return backspace();
        case "±": return toggleSign();
        case "=": return equals();
        case "xʸ": return insert("^");
        case "x!": return insert("!");
        case "x²": return insert("^2");
        case "1/x": return insert("^(-1)");
        case "sin": case "cos": case "tan": case "log": case "ln":
          return insert(`${label}(`);
        case "√": return insert("√(");
        default: return insert(label);
      }
    },
    [clearAll, backspace, toggleSign, equals, insert]
  );

  useEffect(() => {
    function onKey(e) {
      const k = e.key;
      if (/^[0-9.]$/.test(k)) return press(k);
      if (k === "+") return press("+");
      if (k === "-") return press("−");
      if (k === "*") return press("×");
      if (k === "/") { e.preventDefault(); return press("÷"); }
      if (k === "(" || k === ")" || k === "^" || k === "!" || k === "%") return press(k);
      if (k === "Enter" || k === "=") { e.preventDefault(); return press("="); }
      if (k === "Backspace") return press("⌫");
      if (k === "Escape") return press("C");
      return undefined;
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  const sciRows = [
    ["sin", "cos", "tan", "log", "ln"],
    ["√", "xʸ", "x!", "π", "e"],
    ["(", ")", "x²", "1/x", "Ans"],
  ];

  const rows = [
    [
      { label: "C", style: keyUtil },
      { label: "±", style: keyUtil },
      { label: "%", style: keyUtil },
      { label: "÷", style: keyOp },
    ],
    [
      { label: "7", style: keyBase },
      { label: "8", style: keyBase },
      { label: "9", style: keyBase },
      { label: "×", style: keyOp },
    ],
    [
      { label: "4", style: keyBase },
      { label: "5", style: keyBase },
      { label: "6", style: keyBase },
      { label: "−", style: keyOp },
    ],
    [
      { label: "1", style: keyBase },
      { label: "2", style: keyBase },
      { label: "3", style: keyBase },
      { label: "+", style: keyOp },
    ],
    [
      { label: "⌫", style: keyUtil },
      { label: "0", style: keyBase },
      { label: ".", style: keyBase },
      { label: "=", style: keyEq },
    ],
  ];

  const exprText = expr ? formatExpression(expr) : "";
  const mainText = error
    ? "Error"
    : result !== null
      ? formatResult(result)
      : exprText || "0";
  const subText = error
    ? error
    : result !== null
      ? `${exprText} =`
      : preview !== null && /[+−×÷^!%()πe]|[a-z]/.test(expr)
        ? `= ${formatResult(preview)}`
        : "\u00a0";

  return (
    <div style={shell}>
      {videoOk && (
        <video
          src={VIDEO_SRC}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
          onError={() => setVideoOk(false)}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: 0.3,
            pointerEvents: "none",
          }}
        />
      )}

      <div style={content}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
            marginBottom: "0.6rem",
            padding: "0.35rem 0.5rem",
            borderRadius: 14,
            backgroundImage: calculatorWrapBackground("header-band"),
            backgroundSize: "cover",
          }}
        >
          <h1 style={{ margin: 0, fontSize: "1.3rem", fontWeight: 800, whiteSpace: "nowrap" }}>
            Calculator
          </h1>
          <div style={{ display: "flex", gap: "0.4rem", flexShrink: 0 }}>
            <button
              type="button"
              aria-pressed={scientific}
              aria-label="Toggle scientific mode"
              onClick={() => setScientific((v) => !v)}
              style={scientific ? pillActive : pill}
            >
              fx
            </button>
            {scientific && (
              <button
                type="button"
                aria-label="Toggle degrees or radians"
                onClick={() => setAngleMode((m) => (m === "deg" ? "rad" : "deg"))}
                style={pill}
              >
                {angleMode === "deg" ? "DEG" : "RAD"}
              </button>
            )}
            <button
              type="button"
              aria-label="Open history"
              onClick={() => setHistoryOpen(true)}
              style={pill}
            >
              History
            </button>
          </div>
        </div>

        <div
          aria-live="polite"
          style={{
            backgroundImage: calculatorWrapBackground("display-panel"),
            backgroundSize: "cover",
            backgroundPosition: "center",
            border: "1px solid rgba(167,139,250,0.25)",
            borderRadius: 16,
            padding: "0.7rem 1rem",
            marginBottom: "0.7rem",
            textAlign: "right",
            backdropFilter: "blur(6px)",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              minHeight: "1.35rem",
              maxHeight: "3.4rem",
              overflowY: "auto",
              fontSize: exprFontSize(subText),
              color: error ? "#fda4af" : "#a58fe8",
              fontVariantNumeric: "tabular-nums",
              whiteSpace: "normal",
              wordBreak: "break-all",
              overflowWrap: "anywhere",
            }}
          >
            {subText}
          </div>
          <div
            style={{
              fontSize: displayFontSize(mainText),
              lineHeight: 1.15,
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
              maxHeight: "7.5rem",
              overflowY: "auto",
              overflowX: "hidden",
              whiteSpace: "normal",
              wordBreak: "break-all",
              overflowWrap: "anywhere",
            }}
          >
            {mainText}
          </div>
        </div>

        {/* Keypad flexes to the remaining height: fixed layout whether or
            not history exists, and keys shrink instead of overlapping on
            short screens (390×660) while stretching on tall ones (390×844). */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.55rem",
            flex: 1,
            minHeight: 0,
          }}
        >
          {scientific &&
            sciRows.map((row, ri) => (
              <div
                key={`sci-${ri}`}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(5, 1fr)",
                  gap: "0.5rem",
                  flex: 0.72,
                  minHeight: 0,
                }}
              >
                {row.map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => press(label)}
                    aria-label={`Key ${label}`}
                    style={keySci}
                  >
                    {label}
                  </button>
                ))}
              </div>
            ))}
          {rows.map((row, ri) => (
            <div
              key={ri}
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: "0.55rem",
                flex: 1,
                minHeight: 0,
              }}
            >
              {row.map((k) => (
                <button
                  key={k.label}
                  type="button"
                  onClick={() => press(k.label)}
                  aria-label={k.label === "⌫" ? "Backspace" : `Key ${k.label}`}
                  style={k.style}
                >
                  {k.label}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* History overlay: absolutely positioned, so the keypad underneath
          never moves when it opens, closes, or grows. */}
      {historyOpen && (
        <div
          role="dialog"
          aria-label="Calculation history"
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 5,
            display: "flex",
            justifyContent: "center",
            background: "rgba(4,4,12,0.55)",
          }}
          onClick={() => setHistoryOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 430,
              height: "100%",
              boxSizing: "border-box",
              padding: "1rem 1rem calc(1rem + env(safe-area-inset-bottom))",
              backgroundImage: calculatorWrapBackground("history-panel"),
              backgroundSize: "cover",
              backgroundPosition: "center",
              display: "flex",
              flexDirection: "column",
              minHeight: 0,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "0.7rem",
                flexShrink: 0,
              }}
            >
              <span style={{ fontWeight: 800, fontSize: "1.05rem" }}>History</span>
              <div style={{ display: "flex", gap: "0.4rem" }}>
                {tape.length > 0 && (
                  <button type="button" onClick={() => setTape([])} style={pill}>
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close history"
                  onClick={() => setHistoryOpen(false)}
                  style={pill}
                >
                  Close
                </button>
              </div>
            </div>
            <div style={{ overflowY: "auto", minHeight: 0, flex: 1 }}>
              {tape.length === 0 && (
                <div style={{ color: "#8f7fd6", fontSize: "0.92rem" }}>
                  No calculations yet.
                </div>
              )}
              {tape.map((t, i) => (
                <button
                  key={`${i}-${t.expr}-${t.result}`}
                  type="button"
                  onClick={() => {
                    if (t.result) {
                      setExpr(t.result.replace(/,/g, "").replace(/−/g, "-"));
                      setResult(null);
                      setError("");
                    }
                    setHistoryOpen(false);
                  }}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "right",
                    background: "rgba(124,93,250,0.08)",
                    border: "1px solid rgba(167,139,250,0.16)",
                    borderRadius: 12,
                    padding: "0.55rem 0.8rem",
                    marginBottom: "0.45rem",
                    color: "#ddd0ff",
                    cursor: "pointer",
                    fontVariantNumeric: "tabular-nums",
                    whiteSpace: "normal",
                    wordBreak: "break-all",
                    overflowWrap: "anywhere",
                    userSelect: "none",
                    WebkitUserSelect: "none",
                  }}
                >
                  <span style={{ display: "block", fontSize: "0.85rem", color: "#a58fe8" }}>
                    {t.expr}
                  </span>
                  {t.result && (
                    <span style={{ display: "block", fontSize: "1.1rem", fontWeight: 700 }}>
                      = {t.result}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <AchievementBanner
        achievementKey={celebrateKey}
        show={!!celebrateKey}
        onDismiss={() => setCelebrateKey(null)}
      />
    </div>
  );
}
