// tests/calculator.test.mjs — scientific evaluator + formatting + wraps.
// Run: node tests/calculator.test.mjs   (from the repo root)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  evaluateExpression,
  formatExpression,
  formatResult,
} from "../lib/calculator/evaluator.js";
import {
  CALCULATOR_WRAPS,
  calculatorWrapBackground,
  getCalculatorWrap,
} from "../lib/calculator/wraps.js";

const ev = (s, opts) => evaluateExpression(s, opts);
const near = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;

test("basic arithmetic + precedence + parentheses", () => {
  assert.equal(ev("2+3×4"), 14);
  assert.equal(ev("(2+3)×4"), 20);
  assert.equal(ev("((1+2)×(3+4))÷7"), 3);
  assert.equal(ev("10−4−3"), 3);
  assert.equal(ev("2×−3"), -6);
  assert.equal(ev("−(5+5)"), -10);
});

test("power is right-associative, negative exponents work", () => {
  assert.equal(ev("2^3^2"), 512);
  assert.equal(ev("2^-2"), 0.25);
  assert.equal(ev("9^(-1)"), 1 / 9);
  assert.equal(ev("5^2"), 25);
});

test("trig in degrees", () => {
  assert.ok(near(ev("sin(30)"), 0.5));
  assert.ok(near(ev("cos(60)"), 0.5));
  assert.ok(near(ev("tan(45)"), 1));
  assert.ok(near(ev("sin(90)"), 1));
});

test("trig in radians", () => {
  assert.ok(near(ev("sin(π÷2)", { angleMode: "rad" }), 1));
  assert.ok(near(ev("cos(π)", { angleMode: "rad" }), -1));
  assert.ok(near(ev("tan(π÷4)", { angleMode: "rad" }), 1));
  // Same input, different mode, different answer — toggle is real.
  assert.ok(!near(ev("sin(30)", { angleMode: "rad" }), 0.5, 1e-3));
});

test("log, ln, sqrt", () => {
  assert.equal(ev("log(1000)"), 3);
  assert.ok(near(ev("ln(e)"), 1));
  assert.equal(ev("√(144)"), 12);
  assert.equal(ev("sqrt(2)^2").toFixed(12), "2.000000000000");
});

test("constants and implicit multiplication", () => {
  assert.ok(near(ev("π"), Math.PI));
  assert.ok(near(ev("e"), Math.E));
  assert.ok(near(ev("2π"), 2 * Math.PI));
  assert.equal(ev("2(3+1)"), 8);
  assert.equal(ev("(1+1)(2+2)"), 8);
  assert.ok(near(ev("3sin(30)"), 1.5));
});

test("factorial incl. zero and non-integer (gamma)", () => {
  assert.equal(ev("5!"), 120);
  assert.equal(ev("0!"), 1);
  assert.equal(ev("(3+2)!"), 120);
  assert.ok(near(ev("0.5!"), Math.sqrt(Math.PI) / 2, 1e-9));
});

test("percent postfix and Ans", () => {
  assert.equal(ev("50%"), 0.5);
  assert.equal(ev("200×10%"), 20);
  assert.equal(ev("Ans+1", { ans: 41 }), 42);
});

test("errors are thrown, never silent wrong answers", () => {
  assert.throws(() => ev("1÷0"), /Division by zero/);
  assert.throws(() => ev("log(0)"), /log/);
  assert.throws(() => ev("ln(−1)"), /ln/);
  assert.throws(() => ev("√(−4)"), /negative/);
  assert.throws(() => ev("(2+3"), /parenthesis/);
  assert.throws(() => ev("2+"), /end/);
  assert.throws(() => ev(""), /Empty/);
  assert.throws(() => ev("171!"), /too large/);
  assert.throws(() => ev("tan(90)"), /undefined/);
  assert.throws(() => ev("alert(1)"), /Unknown/);
});

test("no eval / Function in the evaluator or page", () => {
  for (const f of ["lib/calculator/evaluator.js", "app/calculator/page.jsx"]) {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    assert.ok(!/\beval\s*\(/.test(src), `${f} must not use eval`);
    assert.ok(!/new Function/.test(src), `${f} must not use Function`);
  }
});

test("long results get commas, never ellipsis", () => {
  assert.equal(formatResult(1234567), "1,234,567");
  assert.equal(formatResult(123456789.5), "123,456,789.5");
  assert.equal(formatResult(-9876543.21), "−9,876,543.21");
  assert.equal(formatResult(1000), "1,000");
  assert.equal(formatResult(999), "999");
  assert.equal(formatResult(0.1 + 0.2), "0.3");
  assert.equal(formatResult(0), "0");
  assert.equal(formatResult(-0), "0");
  for (const n of [1e15, 123456789012, 1e-12, -5.5e20]) {
    assert.ok(!formatResult(n).includes("…"), `no ellipsis in ${formatResult(n)}`);
    assert.ok(!formatResult(n).includes("..."), `no dots in ${formatResult(n)}`);
  }
});

test("scientific notation for very large / very small", () => {
  assert.equal(formatResult(1.5e15), "1.5e+15");
  assert.equal(formatResult(1234567890123), "1.23456789012e+12");
  assert.equal(formatResult(1e-12), "1e−12");
  assert.equal(formatResult(2.5e-10), "2.5e−10");
  assert.equal(formatResult(1e11), "100,000,000,000"); // commas below 1e12
  assert.equal(formatResult(0.0000001), "0.0000001"); // plain decimal above 1e-9
  assert.equal(formatResult(NaN), "Error");
  assert.equal(formatResult(Infinity), "Error");
});

test("typed long numbers group with commas in the expression", () => {
  assert.equal(formatExpression("1234567+890"), "1,234,567+890");
  assert.equal(formatExpression("1234.5678"), "1,234.5678");
  assert.equal(formatExpression("sin(12345)"), "sin(12,345)");
  assert.equal(formatExpression("999"), "999");
});

test("page: no ellipsis truncation, selection off, history overlay", () => {
  const src = readFileSync(new URL("../app/calculator/page.jsx", import.meta.url), "utf8");
  assert.ok(!src.includes("textOverflow"), "no textOverflow truncation anywhere");
  assert.ok(!src.includes('"ellipsis"'), "no ellipsis value anywhere");
  assert.ok(src.includes('userSelect: "none"'), "text selection off");
  assert.ok(src.includes('position: "absolute"'), "history is an overlay");
  assert.ok(src.includes("wordBreak"), "display wraps long values");
  for (const label of ["sin", "cos", "tan", "log", "ln", "√", "xʸ", "x!", "π", "(", ")"]) {
    assert.ok(src.includes(`"${label}"`), `scientific key ${label} present`);
  }
  assert.ok(src.includes("DEG") && src.includes("RAD"), "deg/rad toggle present");
});

test("wrap registry: ~10 surfaces, procedural fallback, no magenta", () => {
  assert.ok(CALCULATOR_WRAPS.length >= 10);
  const ids = new Set(CALCULATOR_WRAPS.map((w) => w.id));
  assert.equal(ids.size, CALCULATOR_WRAPS.length, "unique ids");
  for (const w of CALCULATOR_WRAPS) {
    assert.ok(w.plannedPath.startsWith("public/textures/calculator/"), w.id);
    assert.ok(w.fallback.includes("gradient"), `${w.id} has procedural fallback`);
    assert.ok(!/#f0f\b|#ff00ff|rgb\(255,\s*0,\s*255\)/i.test(w.fallback), `${w.id} fallback not magenta`);
    assert.ok(w.prompt.includes("no magenta"), `${w.id} prompt bans magenta`);
    assert.ok(calculatorWrapBackground(w.id), `${w.id} resolves a background`);
  }
  assert.equal(getCalculatorWrap("nope"), null);
  assert.equal(calculatorWrapBackground("nope"), undefined);
});
