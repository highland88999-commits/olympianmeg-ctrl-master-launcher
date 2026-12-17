// lib/calculator/evaluator.js — Safe scientific expression evaluator.
// Hand-written tokenizer + recursive-descent parser. NO eval / Function.
//
// Grammar (precedence low → high):
//   expr    := term (('+' | '-') term)*
//   term    := unary (('*' | '/' | implicit) unary)*   // 2π, 2(3), )( , 3sin(
//   unary   := ('-' | '+') unary | power
//   power   := postfix ('^' unary)?                    // right-associative
//   postfix := primary ('!' | '%')*                    // factorial, percent
//   primary := number | 'π' | 'e' | func '(' expr ')' | '(' expr ')'
// Functions: sin cos tan log (base 10) ln sqrt (√). Angle mode: 'deg' | 'rad'.

export class CalcError extends Error {}

const FUNCTIONS = new Set(["sin", "cos", "tan", "log", "ln", "sqrt"]);

function tokenize(src) {
  const tokens = [];
  let i = 0;
  const s = String(src).replace(/,/g, "");
  while (i < s.length) {
    const ch = s[i];
    if (ch === " " || ch === "\t") { i += 1; continue; }
    if (/[0-9.]/.test(ch)) {
      const m = s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
      if (!m) throw new CalcError("Bad number");
      tokens.push({ type: "num", value: parseFloat(m[0]) });
      i += m[0].length;
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      const m = s.slice(i).match(/^[a-zA-Z]+/);
      const word = m[0].toLowerCase();
      if (FUNCTIONS.has(word)) tokens.push({ type: "func", value: word });
      else if (word === "pi") tokens.push({ type: "num", value: Math.PI });
      else if (word === "e") tokens.push({ type: "num", value: Math.E });
      else if (word === "ans") tokens.push({ type: "ans" });
      else throw new CalcError(`Unknown name: ${word}`);
      i += m[0].length;
      continue;
    }
    switch (ch) {
      case "π": tokens.push({ type: "num", value: Math.PI }); break;
      case "√": tokens.push({ type: "func", value: "sqrt" }); break;
      case "×": case "*": tokens.push({ type: "op", value: "*" }); break;
      case "÷": case "/": tokens.push({ type: "op", value: "/" }); break;
      case "−": case "-": tokens.push({ type: "op", value: "-" }); break;
      case "+": tokens.push({ type: "op", value: "+" }); break;
      case "^": tokens.push({ type: "op", value: "^" }); break;
      case "(": tokens.push({ type: "lparen" }); break;
      case ")": tokens.push({ type: "rparen" }); break;
      case "!": tokens.push({ type: "fact" }); break;
      case "%": tokens.push({ type: "percent" }); break;
      default: throw new CalcError(`Unexpected character: ${ch}`);
    }
    i += 1;
  }
  return tokens;
}

// Lanczos gamma so factorial works for non-integers too (0.5! = √π/2).
function gamma(z) {
  const p = [676.5203681218851, -1259.1392167224028, 771.3234287776531,
    -176.6150291621406, 12.507343278686905, -0.13857109526572012,
    9.984369578019572e-6, 1.5056327351493116e-7];
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
  const zz = z - 1;
  let x = 0.9999999999998099;
  for (let i = 0; i < p.length; i += 1) x += p[i] / (zz + i + 1);
  const t = zz + p.length - 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, zz + 0.5) * Math.exp(-t) * x;
}

function factorial(n) {
  if (Number.isInteger(n) && n < 0) throw new CalcError("Factorial of a negative integer");
  if (n > 170) throw new CalcError("Factorial too large");
  if (Number.isInteger(n)) {
    let r = 1;
    for (let k = 2; k <= n; k += 1) r *= k;
    return r;
  }
  return gamma(n + 1);
}

export function evaluateExpression(src, { angleMode = "deg", ans = 0 } = {}) {
  const tokens = tokenize(src);
  if (tokens.length === 0) throw new CalcError("Empty expression");
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];
  const toRad = (x) => (angleMode === "deg" ? (x * Math.PI) / 180 : x);

  function parseExpr() {
    let v = parseTerm();
    while (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
      const op = next().value;
      const rhs = parseTerm();
      v = op === "+" ? v + rhs : v - rhs;
    }
    return v;
  }

  function startsPrimary(t) {
    return t && (t.type === "num" || t.type === "func" || t.type === "lparen" || t.type === "ans");
  }

  function parseTerm() {
    let v = parseUnary();
    for (;;) {
      const t = peek();
      if (t && t.type === "op" && (t.value === "*" || t.value === "/")) {
        next();
        const rhs = parseUnary();
        if (t.value === "/") {
          if (rhs === 0) throw new CalcError("Division by zero");
          v /= rhs;
        } else v *= rhs;
      } else if (startsPrimary(t)) {
        v *= parseUnary(); // implicit multiplication: 2π, 2(3+1), 3sin(30)
      } else return v;
    }
  }

  function parseUnary() {
    const t = peek();
    if (t && t.type === "op" && t.value === "-") { next(); return -parseUnary(); }
    if (t && t.type === "op" && t.value === "+") { next(); return parseUnary(); }
    return parsePower();
  }

  function parsePower() {
    const base = parsePostfix();
    const t = peek();
    if (t && t.type === "op" && t.value === "^") {
      next();
      return Math.pow(base, parseUnary()); // right-assoc; allows 2^-3
    }
    return base;
  }

  function parsePostfix() {
    let v = parsePrimary();
    for (;;) {
      const t = peek();
      if (t && t.type === "fact") { next(); v = factorial(v); }
      else if (t && t.type === "percent") { next(); v /= 100; }
      else return v;
    }
  }

  function parsePrimary() {
    const t = next();
    if (!t) throw new CalcError("Unexpected end of expression");
    if (t.type === "num") return t.value;
    if (t.type === "ans") return ans;
    if (t.type === "lparen") {
      const v = parseExpr();
      const close = next();
      if (!close || close.type !== "rparen") throw new CalcError("Missing closing parenthesis");
      return v;
    }
    if (t.type === "func") {
      const open = next();
      if (!open || open.type !== "lparen") throw new CalcError(`${t.value} needs ( … )`);
      const arg = parseExpr();
      const close = next();
      if (!close || close.type !== "rparen") throw new CalcError("Missing closing parenthesis");
      switch (t.value) {
        case "sin": return Math.sin(toRad(arg));
        case "cos": return Math.cos(toRad(arg));
        case "tan": {
          const r = Math.tan(toRad(arg));
          if (!Number.isFinite(r) || Math.abs(r) > 1e15) throw new CalcError("tan is undefined there");
          return r;
        }
        case "log":
          if (arg <= 0) throw new CalcError("log of zero or negative");
          return Math.log10(arg);
        case "ln":
          if (arg <= 0) throw new CalcError("ln of zero or negative");
          return Math.log(arg);
        case "sqrt":
          if (arg < 0) throw new CalcError("√ of a negative");
          return Math.sqrt(arg);
        default: throw new CalcError(`Unknown function ${t.value}`);
      }
    }
    throw new CalcError("Unexpected symbol");
  }

  const value = parseExpr();
  if (pos < tokens.length) throw new CalcError("Unexpected trailing input");
  if (typeof value !== "number" || Number.isNaN(value)) throw new CalcError("Not a number");
  if (!Number.isFinite(value)) throw new CalcError("Result too large");
  return value;
}

function groupInt(intPart) {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// Full result formatting: commas for long numbers, scientific notation for
// very large / very small magnitudes. Never ellipsis-truncated — the UI
// shrinks/wraps/scrolls instead. Rounds to 12 significant figures so
// 0.1+0.2 reads 0.3, not 0.30000000000000004.
export function formatResult(n) {
  if (typeof n !== "number" || Number.isNaN(n) || !Number.isFinite(n)) return "Error";
  if (n === 0) return "0";
  const rounded = parseFloat(n.toPrecision(12));
  const abs = Math.abs(rounded);
  if (abs >= 1e12 || abs < 1e-9) {
    const [mant, exp] = rounded.toExponential(11).split("e");
    const cleanMant = mant.includes(".") ? mant.replace(/0+$/, "").replace(/\.$/, "") : mant;
    const e = parseInt(exp, 10);
    return `${cleanMant}e${e >= 0 ? "+" : "−"}${Math.abs(e)}`;
  }
  let s = String(rounded);
  if (s.includes("e") || s.includes("E")) {
    s = rounded.toFixed(15).replace(/0+$/, "").replace(/\.$/, "");
  }
  const neg = s.startsWith("-");
  const [intPart, fracPart] = (neg ? s.slice(1) : s).split(".");
  return `${neg ? "−" : ""}${groupInt(intPart)}${fracPart ? `.${fracPart}` : ""}`;
}

// Group long typed numbers inside an expression for display (1234567 →
// 1,234,567) without touching decimals, function names, or e-notation.
export function formatExpression(expr) {
  return String(expr).replace(/\d+(?:\.\d*)?/g, (m, offset, whole) => {
    const before = whole[offset - 1];
    if (before === "." || before === "e" || before === "E") return m;
    const [intPart, fracPart] = m.split(".");
    if (intPart.length < 4) return m;
    return groupInt(intPart) + (fracPart !== undefined ? `.${fracPart}` : "");
  });
}
