// The night wheel: one slow ring the player turns to settle six
// star-shards into their constellation marks, one at a time.
//
// Each shard sits at its own irregular angle on the ring, and each
// mark sits at its own irregular angle in the sky, so each shard
// lines up at a different ring rotation (about 60 degrees apart):
// the player turns, pauses, settles one star, and turns on. A shard
// that comes within 5 degrees of its mark settles by itself with a
// soft chime and stays in the sky while the ring keeps turning.

import { angleDiff, clamp } from "./util.js";

// Shard angles on the ring (irregular, degrees, 0 = straight up).
const SHARD_ANGLES = [0, 48, 101, 167, 229, 296];
// Ring rotations at which each shard meets its mark.
const SETTLE_ROTATIONS = [0, 58, 121, 178, 250, 307];
// Mark angles in the sky, derived: mark = shard + settle rotation.
const MARK_ANGLES = SHARD_ANGLES.map((s, i) => (s + SETTLE_ROTATIONS[i]) % 360);

const SETTLE_WINDOW = 5; // degrees: inside this, a shard settles
const NEAR_WINDOW = 12; // degrees: inside this, its mark brightens
const MAX_TURN_DEG_PER_SEC = 40; // the wheel never spins fast

export function makeWheel(cx, cy, radius) {
  return {
    cx, cy, radius,
    theta: 0, // current ring rotation, degrees
    shards: SHARD_ANGLES.map((a, i) => ({
      angle: a,
      mark: MARK_ANGLES[i],
      settled: false,
      glow: 0, // settle flash, decays to a steady glow
    })),
  };
}

export function settledCount(wheel) {
  return wheel.shards.filter((s) => s.settled).length;
}

export function turnWheel(wheel, deltaDeg, dt) {
  const maxStep = MAX_TURN_DEG_PER_SEC * Math.max(dt, 0.001);
  wheel.theta = (wheel.theta + clamp(deltaDeg, -maxStep, maxStep)) % 360;
}

// Check every unsettled shard against its mark; settle the ones
// that line up. Returns the indices that just settled.
export function updateWheel(wheel, dt) {
  const settled = [];
  for (let i = 0; i < wheel.shards.length; i++) {
    const s = wheel.shards[i];
    if (s.settled) {
      s.glow = Math.min(1, s.glow + dt * 0.5);
      continue;
    }
    const at = (s.angle + wheel.theta + 360) % 360;
    if (Math.abs(angleDiff(at, s.mark)) <= SETTLE_WINDOW) {
      s.settled = true;
      s.glow = 1;
      settled.push(i);
    }
  }
  return settled;
}

// How close the nearest unsettled shard is to its mark (for hints).
export function nearestGap(wheel) {
  let best = 180;
  for (const s of wheel.shards) {
    if (s.settled) continue;
    const at = (s.angle + wheel.theta + 360) % 360;
    best = Math.min(best, Math.abs(angleDiff(at, s.mark)));
  }
  return best;
}

function pointOn(cx, cy, radius, angleDeg) {
  const a = (angleDeg * Math.PI) / 180;
  return [cx + radius * Math.sin(a), cy - radius * Math.cos(a)];
}

export function drawWheel(ctx, wheel, time, dim) {
  const { cx, cy, radius: R } = wheel;
  const markR = R + 30;

  // Constellation: faint lines joining the marks in circle order.
  const ordered = wheel.shards
    .map((s, i) => i)
    .sort((a, b) => wheel.shards[a].mark - wheel.shards[b].mark);
  ctx.lineWidth = 1.5;
  for (let k = 0; k < ordered.length; k++) {
    const a = wheel.shards[ordered[k]];
    const b = wheel.shards[ordered[(k + 1) % ordered.length]];
    const lit = a.settled && b.settled ? 0.45 : 0.14;
    ctx.strokeStyle = `rgba(205, 214, 244, ${lit * (1 - dim * 0.4)})`;
    const [x1, y1] = pointOn(cx, cy, markR, a.mark);
    const [x2, y2] = pointOn(cx, cy, markR, b.mark);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Marks: hollow circles in the sky; the one a shard nears glows.
  for (const s of wheel.shards) {
    const [x, y] = pointOn(cx, cy, markR, s.mark);
    const at = (s.angle + wheel.theta + 360) % 360;
    const near = !s.settled && Math.abs(angleDiff(at, s.mark)) <= NEAR_WINDOW;
    const alpha = s.settled ? 0.9 : near ? 0.75 : 0.35;
    ctx.strokeStyle = `rgba(205, 214, 244, ${alpha})`;
    ctx.lineWidth = s.settled ? 3 : 2;
    ctx.beginPath();
    ctx.arc(x, y, s.settled ? 13 : 10, 0, Math.PI * 2);
    ctx.stroke();
    if (near) {
      ctx.fillStyle = "rgba(232, 200, 120, 0.25)";
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The ring itself: two quiet circles and a soft band between them.
  ctx.strokeStyle = `rgba(170, 180, 212, ${0.5 * (1 - dim * 0.3)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, R - 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, R + 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `rgba(170, 180, 212, ${0.16 * (1 - dim * 0.3)})`;
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  // Shards: unsettled ones ride the ring; settled ones stay at
  // their marks, glowing warm gold.
  for (const s of wheel.shards) {
    let x, y;
    if (s.settled) {
      [x, y] = pointOn(cx, cy, markR, s.mark);
    } else {
      [x, y] = pointOn(cx, cy, R, (s.angle + wheel.theta + 360) % 360);
    }
    const glow = s.settled ? 0.55 + 0.45 * s.glow : 0;
    if (glow > 0) {
      const halo = ctx.createRadialGradient(x, y, 2, x, y, 34);
      halo.addColorStop(0, `rgba(232, 200, 120, ${0.5 * glow})`);
      halo.addColorStop(1, "rgba(232, 200, 120, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(x - 34, y - 34, 68, 68);
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(((s.settled ? s.mark : s.angle + wheel.theta) * Math.PI) / 180);
    ctx.fillStyle = s.settled ? "#e8c878" : "#dfe4f2";
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(9, 0);
    ctx.lineTo(0, 13);
    ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
