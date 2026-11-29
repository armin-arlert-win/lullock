// The closing breathing cue: after the last star settles, a soft
// circle grows as the player breathes in and shrinks as they
// breathe out -- four slow breaths, then goodnight.
//
// One breath: inhale 4s, hold 1s, exhale 6s, rest 1s (12s total).

export const BREATHS = 4;
const INHALE = 4;
const HOLD = 1;
const EXHALE = 6;
const REST = 1;
const BREATH_LEN = INHALE + HOLD + EXHALE + REST;

export function makeBreath() {
  return { t: 0, done: false };
}

export function breathPhase(breath) {
  const total = breath.t;
  const breathIndex = Math.floor(total / BREATH_LEN);
  if (breathIndex >= BREATHS) return { label: "goodnight", frac: 1 };
  const within = total % BREATH_LEN;
  if (within < INHALE) {
    return { label: "breathe in", frac: within / INHALE, dir: 1 };
  }
  if (within < INHALE + HOLD) {
    return { label: "hold", frac: 1, dir: 0 };
  }
  if (within < INHALE + HOLD + EXHALE) {
    return {
      label: "breathe out",
      frac: 1 - (within - INHALE - HOLD) / EXHALE,
      dir: -1,
    };
  }
  return { label: "rest", frac: 0, dir: 0 };
}

export function updateBreath(breath, dt) {
  breath.t += dt;
  if (breath.t >= BREATHS * BREATH_LEN) breath.done = true;
}

export function drawBreath(ctx, breath, cx, cy, baseR) {
  const phase = breathPhase(breath);
  const r = baseR * (0.55 + 0.45 * phase.frac);
  // A halo that follows the breath, and a thin ring on top.
  const halo = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.6);
  halo.addColorStop(0, "rgba(232, 200, 120, 0.16)");
  halo.addColorStop(1, "rgba(232, 200, 120, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(cx - r * 1.6, cy - r * 1.6, r * 3.2, r * 3.2);
  ctx.strokeStyle = "rgba(232, 200, 120, 0.85)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#f2efe6";
  ctx.font = "26px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(phase.label, cx, cy + 8);
  ctx.fillStyle = "#aab4d4";
  ctx.font = "17px Georgia, serif";
  const n = Math.min(BREATHS, Math.floor(breath.t / BREATH_LEN) + 1);
  ctx.fillText(`breath ${n} of ${BREATHS}`, cx, cy + r + 44);
}
