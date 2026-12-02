// lib/earth-bolt/expressions.js
//
// Bolt's face — pure data + state mapping. The 3D scene renders
// these poses; nothing here touches three.js or the DOM, so node
// tests drive it directly.
//
// A pose is a rig target the scene eases toward each frame:
//   eyes:  scaleY (1 = open, 0.15 = joyful squint, 1.3 = wide),
//          scaleX (1 = normal), lookX/lookY (-1..1, pupil direction)
//   brows: raise (0 = rest, 0.5 = fully raised), tilt (-1..1)
//   mouth: shape 'smile' | 'open' | 'o' | 'flat', open (0..1)
//   cheeks: flush (0..1, pink intensity)
//
// Expressions are driven by the Q&A state machine, never random:
// asking -> thinking, answering -> speaking, error -> surprised,
// fresh answer -> happy, otherwise idle.

export const EXPRESSIONS = ['idle', 'happy', 'thinking', 'speaking', 'surprised'];

/** The face pose for one expression. Every value is a plain number. */
export function expressionPose(name) {
  switch (name) {
    case 'happy':
      return {
        eyes: { scaleY: 0.72, scaleX: 1.05, lookX: 0, lookY: 0.1 },
        brows: { raise: 0.12, tilt: 0 },
        mouth: { shape: 'smile', open: 0.55 },
        cheeks: { flush: 1 },
      };
    case 'thinking':
      return {
        eyes: { scaleY: 1, scaleX: 1, lookX: 0.55, lookY: 0.55 },
        brows: { raise: 0.32, tilt: 0.35 },
        mouth: { shape: 'o', open: 0.28 },
        cheeks: { flush: 0.2 },
      };
    case 'speaking':
      return {
        eyes: { scaleY: 1, scaleX: 1, lookX: 0, lookY: 0 },
        brows: { raise: 0.05, tilt: 0 },
        mouth: { shape: 'open', open: 0.7 },
        cheeks: { flush: 0.6 },
      };
    case 'surprised':
      return {
        eyes: { scaleY: 1.3, scaleX: 1.12, lookX: 0, lookY: 0.15 },
        brows: { raise: 0.5, tilt: 0 },
        mouth: { shape: 'o', open: 0.85 },
        cheeks: { flush: 0.3 },
      };
    case 'idle':
    default:
      return {
        eyes: { scaleY: 1, scaleX: 1, lookX: 0, lookY: 0 },
        brows: { raise: 0, tilt: 0 },
        mouth: { shape: 'smile', open: 0.18 },
        cheeks: { flush: 0.45 },
      };
  }
}

/** True when the name is one of Bolt's five expressions. */
export function isExpression(name) {
  return EXPRESSIONS.includes(name);
}

/** How long after an answer lands Bolt stays happy before easing back to idle. */
export const HAPPY_AFTER_ANSWER_MS = 6000;

/**
 * The expression for the Q&A state. Pure — the page passes its state
 * and the clock, the scene renders what comes back.
 *   asking: a question is in flight (Gemini thinking)
 *   speaking: an answer is showing
 *   error: the last ask failed
 *   answeredAtMs: when the current answer landed (null when none)
 *   nowMs: the clock (Date.now())
 */
export function expressionForState(state = {}) {
  if (state.asking) return 'thinking';
  if (state.error) return 'surprised';
  if (state.speaking) return 'speaking';
  const answeredAt = Number(state.answeredAtMs);
  const now = Number(state.nowMs);
  if (Number.isFinite(answeredAt) && Number.isFinite(now)
    && now - answeredAt >= 0 && now - answeredAt < HAPPY_AFTER_ANSWER_MS) {
    return 'happy';
  }
  return 'idle';
}
