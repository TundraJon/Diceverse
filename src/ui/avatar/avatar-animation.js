// Diceverse avatar animation — Stage 8. One shared scheduler for all seats.
// Timing (Jon, 2026-12-26): centre 12-28s; 85% quick glance 0.7-1.2s,
// 15% thinking glance 2.5-4s tilt up; smirk+eyelid locked to the one glance
// amount; blink 2.5-5.5s, 12% double, deferred out of glances, 35% blink on
// return; pauses while hidden; prefers-reduced-motion = neutral still face.
// Adult female: eyelids stay hidden (stationary liner in core art), smirk locks.
export const FACE = {
  centreMin: 12000, centreMax: 28000,
  quickHoldMin: 700, quickHoldMax: 1200,
  thinkingChance: 0.15, thinkingHoldMin: 2500, thinkingHoldMax: 4000,
  shift: 8, tilt: 1, transitionMs: 200,
  blinkMin: 2500, blinkMax: 5500,
  doubleBlinkChance: 0.12, returnBlinkChance: 0.35,
  blinkMs: 220, doubleBlinkGapMs: 80, blinkClosedScaleY: 0.12,
};
const num3 = v => Math.round(v * 1000) / 1000;
// cubic-bezier(0.25,0.1,0.25,1)
export function easeGlance(x) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const x1 = .25, y1 = .1, x2 = .25, y2 = 1;
  const bx = t => { const u = 1 - t; return 3*u*u*t*x1 + 3*u*t*t*x2 + t*t*t; };
  const by = t => { const u = 1 - t; return 3*u*u*t*y1 + 3*u*t*t*y2 + t*t*t; };
  const dbx = t => { const u = 1 - t; return 3*u*u*x1 + 6*u*t*(x2-x1) + 3*t*t*(1-x2); };
  let t = x;
  for (let i = 0; i < 8; i++) {
    const err = bx(t) - x; if (Math.abs(err) < 1e-6) break;
    const slope = dbx(t); if (Math.abs(slope) < 1e-6) break;
    t = Math.max(0, Math.min(1, t - err / slope));
  }
  if (Math.abs(bx(t) - x) > 1e-4) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 24; i++) { t = (lo + hi) / 2; if (bx(t) < x) lo = t; else hi = t; }
  }
  return by(t);
}
export function blinkScaleY(p) {
  const closed = FACE.blinkClosedScaleY;
  const smooth = t => t * t * (3 - 2 * t);
  if (p < .36) return 1 - (1 - closed) * smooth(p / .36);
  if (p > .64) return closed + (1 - closed) * smooth((p - .64) / .36);
  return closed;
}
// env injectable for tests: {rng, now, setTimeout, clearTimeout, raf, caf,
// document, matchMedia}. Defaults are the browser globals.
export function createAvatarAnimator(env = {}) {
  const rng = env.rng || Math.random;
  const now = env.now || (() => performance.now());
  const setT = env.setTimeout || setTimeout, clearT = env.clearTimeout || clearTimeout;
  const raf = env.raf || (typeof requestAnimationFrame !== "undefined" ? requestAnimationFrame : null);
  const caf = env.caf || (typeof cancelAnimationFrame !== "undefined" ? cancelAnimationFrame : null);
  const doc = env.document !== undefined ? env.document :
    (typeof document !== "undefined" ? document : null);
  const mq = env.matchMedia ? env.matchMedia("(prefers-reduced-motion: reduce)") :
    (typeof matchMedia !== "undefined" ? matchMedia("(prefers-reduced-motion: reduce)") : null);
  const rand = (a, b) => a + rng() * (b - a);
  const seats = new Set();
  let running = false, paused = !!(doc && doc.hidden), rafId = null, lastFrame = null;

  function applyGlance(s) {
    const a = s.glance.amount, dir = s.glance.dir;
    if (s.els.glance) s.els.glance.style.transform =
      `translate(${num3(dir * FACE.shift * a)}px,${num3(s.glance.tilt * FACE.tilt * a)}px)`;
    if (s.els.eyelidsL) s.els.eyelidsL.style.opacity = dir < 0 ? String(num3(a)) : "0";
    if (s.els.eyelidsR) s.els.eyelidsR.style.opacity = dir > 0 ? String(num3(a)) : "0";
    const ly = dir > 0 ? 136 + 6 * a : 136, ry = dir < 0 ? 136 + 6 * a : 136;
    if (s.els.mouthL) s.els.mouthL.setAttribute("d", `M100 ${num3(ly)} Q110 144 120 144`);
    if (s.els.mouthR) s.els.mouthR.setAttribute("d", `M120 144 Q130 144 140 ${num3(ry)}`);
  }
  function applyBlink(s) {
    if (s.els.blink) s.els.blink.style.transform = `scaleY(${num3(s.blink.scaleY)})`;
  }
  function arm(s, name, timer) {
    timer.deadline = now() + timer.remaining;
    timer.id = setT(() => { delete s.timers[name]; timer.fn(); }, timer.remaining);
  }
  function schedule(s, name, delay, fn) {
    cancel(s, name);
    const timer = { fn, remaining: delay, deadline: 0, id: null };
    s.timers[name] = timer;
    if (running && !paused) arm(s, name, timer);
  }
  function cancel(s, name) {
    const t = s.timers[name];
    if (t) { if (t.id !== null) clearT(t.id); delete s.timers[name]; }
  }
  function ensureLoop() {
    if (raf && rafId === null && running && !paused &&
        [...seats].some(s => s.animations.length)) {
      lastFrame = null; rafId = raf(tick);
    }
  }
  function animate(s, duration, onUpdate, onComplete) {
    s.animations.push({ duration, elapsed: 0, onUpdate, onComplete, done: false });
    ensureLoop();
  }
  function tick(t) {
    rafId = null;
    if (!running || paused) return;
    const delta = lastFrame === null ? 0 : t - lastFrame;
    lastFrame = t;
    for (const s of [...seats]) {
      for (const anim of s.animations.slice()) {
        if (anim.done) continue;
        anim.elapsed += delta;
        const p = Math.min(1, anim.elapsed / anim.duration);
        anim.onUpdate(p);
        if (p >= 1) { anim.done = true; if (anim.onComplete) anim.onComplete(); }
      }
      s.animations = s.animations.filter(a => !a.done);
    }
    if ([...seats].some(s => s.animations.length)) rafId = raf(tick);
    else lastFrame = null;
  }
  function scheduleCentre(s) {
    schedule(s, "centre", rand(FACE.centreMin, FACE.centreMax), () => startGlance(s));
  }
  function startGlance(s) {
    if (!running || !seats.has(s)) return;
    if (s.blink.active) { s.glance.waitingForBlink = true; return; }
    const g = s.glance;
    g.waitingForBlink = false; g.phase = "shifting";
    g.dir = rng() < .5 ? -1 : 1;
    g.thinking = rng() < FACE.thinkingChance;
    g.tilt = g.thinking ? -1 : (rng() < .5 ? -1 : 1);
    g.holdMs = g.thinking ? rand(FACE.thinkingHoldMin, FACE.thinkingHoldMax)
                           : rand(FACE.quickHoldMin, FACE.quickHoldMax);
    animate(s, FACE.transitionMs, p => { g.amount = easeGlance(p); applyGlance(s); }, () => {
      g.amount = 1; applyGlance(s); g.phase = "holding";
      schedule(s, "hold", g.holdMs, () => returnGlance(s));
    });
  }
  function returnGlance(s) {
    if (!running || !seats.has(s)) return;
    const g = s.glance; g.phase = "returning";
    animate(s, FACE.transitionMs, p => { g.amount = 1 - easeGlance(p); applyGlance(s); }, () => {
      Object.assign(g, { amount: 0, dir: 0, tilt: 0, thinking: false, holdMs: 0, phase: "centre" });
      applyGlance(s);
      const blinkNow = s.blink.deferred || rng() < FACE.returnBlinkChance;
      s.blink.deferred = false;
      scheduleCentre(s);
      if (blinkNow) startBlink(s);
    });
  }
  function scheduleBlink(s) {
    schedule(s, "blink", rand(FACE.blinkMin, FACE.blinkMax), () => {
      if (s.glance.phase !== "centre" || s.blink.active) { s.blink.deferred = true; return; }
      startBlink(s);
    });
  }
  function runBlinkOnce(s, done) {
    animate(s, FACE.blinkMs, p => { s.blink.scaleY = blinkScaleY(p); applyBlink(s); },
      () => { s.blink.scaleY = 1; applyBlink(s); done(); });
  }
  function startBlink(s) {
    cancel(s, "blink");
    s.blink.active = true; s.blink.deferred = false;
    const dbl = rng() < FACE.doubleBlinkChance;
    runBlinkOnce(s, () => {
      if (!running || !seats.has(s)) return;
      if (dbl) animate(s, FACE.doubleBlinkGapMs, () => {}, () => {
        if (running && seats.has(s)) runBlinkOnce(s, () => finishBlink(s));
      });
      else finishBlink(s);
    });
  }
  function finishBlink(s) {
    s.blink.active = false;
    if (!running || !seats.has(s)) return;
    if (s.blink.deferred && s.glance.phase === "centre") { startBlink(s); return; }
    scheduleBlink(s);
    if (s.glance.waitingForBlink) { s.glance.waitingForBlink = false; startGlance(s); }
  }
  function neutral(s) {
    Object.keys(s.timers).forEach(n => cancel(s, n));
    s.animations = [];
    Object.assign(s.glance, { phase: "centre", dir: 0, tilt: 0, amount: 0,
      thinking: false, holdMs: 0, waitingForBlink: false });
    Object.assign(s.blink, { active: false, deferred: false, scaleY: 1 });
    applyGlance(s); applyBlink(s);
  }
  function startSeat(s) { scheduleCentre(s); scheduleBlink(s); }
  function start() {
    if (mq && mq.matches) { seats.forEach(neutral); return; }
    if (running) return;
    running = true; seats.forEach(startSeat);
  }
  function stop() {
    running = false;
    if (rafId !== null && caf) caf(rafId);
    rafId = null; lastFrame = null;
    seats.forEach(neutral);
  }
  function onVisibility() {
    paused = !!(doc && doc.hidden);
    if (paused) {
      const t = now();
      for (const s of seats) for (const timer of Object.values(s.timers))
        if (timer.id !== null) {
          clearT(timer.id); timer.id = null;
          timer.remaining = Math.max(0, timer.deadline - t);
        }
      if (rafId !== null && caf) caf(rafId);
      rafId = null; lastFrame = null;
    } else {
      for (const s of seats) for (const [name, timer] of Object.entries(s.timers))
        if (timer.id === null && running) arm(s, name, timer);
      ensureLoop();
    }
  }
  if (doc && doc.addEventListener) doc.addEventListener("visibilitychange", onVisibility);
  const onMotion = () => { if (mq && mq.matches) stop(); else start(); };
  if (mq && mq.addEventListener) mq.addEventListener("change", onMotion);
  else if (mq && mq.addListener) mq.addListener(onMotion);

  return {
    // svg: element from avatarSVG() markup. Returns detach().
    attach(svg) {
      const q = sel => svg.querySelector ? svg.querySelector(sel) : null;
      const s = {
        els: { glance: q(".dv-glance"), blink: q(".dv-blink"),
          eyelidsL: q(".dv-eyelids-l"), eyelidsR: q(".dv-eyelids-r"),
          mouthL: q(".dv-mouth-l"), mouthR: q(".dv-mouth-r") },
        glance: { phase: "centre", dir: 0, tilt: 0, amount: 0,
          thinking: false, holdMs: 0, waitingForBlink: false },
        blink: { active: false, deferred: false, scaleY: 1 },
        timers: {}, animations: [],
      };
      seats.add(s);
      neutral(s);
      if (running && !(mq && mq.matches)) startSeat(s);
      else if (!running) start();
      return () => { neutral(s); seats.delete(s); };
    },
    start, stop,
    get size() { return seats.size; },
    _seats: seats, // test introspection
  };
}
