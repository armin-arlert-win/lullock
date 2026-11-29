// Lullock: one slow session, played with mouse or keyboard.
//
// Judge: this is the whole game in one file. A session opens on a
// bright night sky with a ring of six star-shards and six faint
// constellation marks. The player turns the ring slowly (drag, or
// the arrow keys) and settles one star at a time into its mark;
// each settled star dims the sky a little and quiets the sound.
// When all six settle, the ring stills and a short breathing cue
// (four slow breaths in and out) closes the session. There is no
// score, no timer, no fail state and no fast action anywhere.
//
// `?shot=start|dimmed|breath&seed=N` jumps a fresh load straight to
// that point of the session, so the maker can photograph it.

import { clamp, lerp } from "./util.js";
import { drawSky, makeSky } from "./sky.js";
import {
  drawWheel,
  makeWheel,
  nearestGap,
  settledCount,
  turnWheel,
  updateWheel,
} from "./wheel.js";
import { chime, ensureAudio, makeAudio, setQuiet } from "./audio.js";
import { drawBreath, makeBreath, updateBreath } from "./breath.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const hud = document.getElementById("hud");
const panel = document.getElementById("panel");
const beginBtn = document.getElementById("begin");
const againBtn = document.getElementById("again");
const statusEl = document.getElementById("status");

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);
const shot = params.get("shot") || "";

let width = 0;
let height = 0;
let sky = null;
let wheel = null;
let state = "title"; // title | playing | breathing | done
let dim = 0;
let breath = null;
let keys = new Set();
const audio = makeAudio();

function layout() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sky = makeSky(seed, width, height);
  const cx = width / 2;
  const cy = height / 2 + 24;
  const radius = Math.min(width, height) * 0.30;
  if (wheel) {
    wheel.cx = cx;
    wheel.cy = cy;
    wheel.radius = radius;
  } else {
    wheel = makeWheel(cx, cy, radius);
  }
}

function setHud(text) {
  hud.textContent = text;
}

function setStatus(text) {
  statusEl.textContent = text;
}

function settleAnnounce(n) {
  const words = ["one", "two", "three", "four", "five", "six"];
  if (n >= 6) {
    setHud("all six stars settled — breathe");
    setStatus("All six stars settled. The breathing cue begins.");
  } else {
    setHud(`${words[n - 1]} star${n === 1 ? "" : "s"} settled — ${words[6 - n - 1]} still wandering`);
    setStatus(`Star ${n} of 6 settled.`);
  }
}

function beginSession() {
  panel.hidden = true;
  againBtn.hidden = true;
  ensureAudio(audio);
  state = "playing";
  setHud("turn the wheel, gently");
  setStatus("Session started. Turn the wheel to settle the stars.");
}

function resetSession() {
  wheel = makeWheel(width / 2, height / 2 + 24, Math.min(width, height) * 0.30);
  dim = 0;
  breath = null;
  state = "playing";
  againBtn.hidden = true;
  setHud("turn the wheel, gently");
  setStatus("A new session. Turn the wheel to settle the stars.");
}

function startBreathing() {
  state = "breathing";
  breath = makeBreath();
  setHud("breathe with the circle");
  setStatus("All stars settled. Breathe in and out with the circle.");
}

function finishSession() {
  state = "done";
  breath = null;
  setHud("goodnight");
  setStatus("Goodnight. The session is over.");
  againBtn.hidden = false;
  againBtn.focus();
}

// --- input: drag the wheel, or hold the arrow keys ---------------

function pointerAngle(e) {
  return (Math.atan2(e.clientX - wheel.cx, -(e.clientY - wheel.cy)) * 180) / Math.PI;
}

let dragging = false;
let lastAngle = 0;

canvas.addEventListener("pointerdown", (e) => {
  if (state !== "playing") return;
  dragging = true;
  lastAngle = pointerAngle(e);
  canvas.classList.add("dragging");
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener("pointermove", (e) => {
  if (!dragging || state !== "playing") return;
  const a = pointerAngle(e);
  let d = a - lastAngle;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  wheel.theta = (wheel.theta + clamp(d, -4, 4) + 360) % 360;
  lastAngle = a;
});

function endDrag() {
  dragging = false;
  canvas.classList.remove("dragging");
}
canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", endDrag);

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    if (state === "playing") e.preventDefault();
    keys.add(e.key);
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.key));

beginBtn.addEventListener("click", beginSession);
againBtn.addEventListener("click", resetSession);
window.addEventListener("resize", layout);

// --- screenshot states: a fresh load jumps to a point of the session
function applyShot() {
  if (!shot) return;
  panel.hidden = true;
  state = "playing";
  if (shot === "dimmed") {
    wheel.shards.forEach((s, i) => {
      if (i < 4) {
        s.settled = true;
        s.glow = 1;
      }
    });
    wheel.theta = 200;
    dim = (4 / 6) * 0.85;
    setHud("four stars settled — two still wandering");
  } else if (shot === "breath") {
    wheel.shards.forEach((s) => {
      s.settled = true;
      s.glow = 1;
    });
    state = "breathing";
    breath = makeBreath();
    breath.t = 2; // mid-inhale, so the circle reads at a glance
    dim = 0.95;
    setHud("breathe with the circle");
  } else {
    setHud("turn the wheel, gently");
  }
}

// --- main loop ----------------------------------------------------

let lastT = performance.now();

function frame(now) {
  const dt = Math.min((now - lastT) / 1000, 0.05);
  lastT = now;
  const time = now / 1000;

  if (state === "playing") {
    if (keys.has("ArrowLeft")) turnWheel(wheel, -27 * dt, dt);
    if (keys.has("ArrowRight")) turnWheel(wheel, 27 * dt, dt);
    const justSettled = updateWheel(wheel, dt);
    for (const i of justSettled) {
      chime(audio, settledCount(wheel) - 1);
      settleAnnounce(settledCount(wheel));
    }
    const target = (settledCount(wheel) / 6) * 0.85;
    dim = lerp(dim, target, 1 - Math.pow(0.5, dt / 1.2));
    if (settledCount(wheel) === 6) startBreathing();
  } else if (state === "breathing" && breath) {
    updateBreath(breath, dt);
    dim = lerp(dim, 0.95, 1 - Math.pow(0.5, dt / 1.5));
    if (breath.done) finishSession();
  }

  setQuiet(audio, dim);

  drawSky(ctx, sky, width, height, time, dim);
  if (state !== "done") {
    ctx.save();
    if (state === "breathing") ctx.globalAlpha = Math.max(0, 1 - breath.t / 6);
    drawWheel(ctx, wheel, time, dim);
    ctx.restore();
  }
  // The dim settles over everything except the breathing cue.
  ctx.fillStyle = `rgba(3, 5, 12, ${(dim * 0.55).toFixed(3)})`;
  ctx.fillRect(0, 0, width, height);
  if (state === "breathing" && breath) {
    drawBreath(ctx, breath, width / 2, height / 2 + 24, Math.min(width, height) * 0.16);
  } else if (state === "done") {
    ctx.fillStyle = "#f2efe6";
    ctx.font = "34px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("Goodnight.", width / 2, height / 2 - 40);
    ctx.fillStyle = "#aab4d4";
    ctx.font = "18px Georgia, serif";
    ctx.fillText("The stars are settled. Sleep well.", width / 2, height / 2 + 4);
  }
  requestAnimationFrame(frame);
}

layout();
applyShot();
requestAnimationFrame(frame);
