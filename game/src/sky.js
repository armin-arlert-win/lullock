// The night sky behind the puzzle: a slow vertical gradient, a
// field of faint stars that breathe almost imperceptibly, and a low
// moon with a soft halo. Nothing moves fast; the sky only dims.

import { makeRng } from "./util.js";

export function makeSky(seed, width, height) {
  const rng = makeRng(seed);
  const stars = [];
  const count = Math.floor((width * height) / 9000);
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * width,
      y: rng() * height * 0.85,
      r: 0.6 + rng() * 1.5,
      phase: rng() * Math.PI * 2,
      speed: 0.05 + rng() * 0.12,
    });
  }
  return { stars, moon: { x: width * 0.82, y: height * 0.16, r: 42 } };
}

export function drawSky(ctx, sky, width, height, time, dim) {
  // dim 0 (bright opening) -> 1 (almost asleep): the gradient sinks
  // from indigo to near-black, and the stars fade with it.
  const top = [20 - dim * 12, 26 - dim * 18, 46 - dim * 34];
  const bottom = [10 - dim * 6, 14 - dim * 10, 28 - dim * 20];
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, `rgb(${top[0] | 0},${top[1] | 0},${top[2] | 0})`);
  grad.addColorStop(1, `rgb(${bottom[0] | 0},${bottom[1] | 0},${bottom[2] | 0})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const starAlpha = 0.85 * (1 - dim * 0.75);
  for (const s of sky.stars) {
    const twinkle = 0.75 + 0.25 * Math.sin(time * s.speed + s.phase);
    ctx.globalAlpha = starAlpha * twinkle;
    ctx.fillStyle = "#cdd6f4";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon: a warm disc with a halo that dims along with the sky.
  const m = sky.moon;
  const halo = ctx.createRadialGradient(m.x, m.y, m.r * 0.4, m.x, m.y, m.r * 3.2);
  halo.addColorStop(0, `rgba(245, 230, 196, ${0.20 * (1 - dim * 0.8)})`);
  halo.addColorStop(1, "rgba(245, 230, 196, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(m.x - m.r * 3.2, m.y - m.r * 3.2, m.r * 6.4, m.r * 6.4);
  ctx.globalAlpha = 0.9 * (1 - dim * 0.7);
  ctx.fillStyle = "#f5e6c4";
  ctx.beginPath();
  ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}
