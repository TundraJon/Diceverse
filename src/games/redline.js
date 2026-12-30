// Redline: pure rules module. No DOM, no timers, no Math.random.
// One lap of a 62-space track (one space is one car length), cars in single file. Each turn: shift one gear up or down (or stay), roll that gear's die and move that many
// spaces. Three special six-sided dice: 1st gear 1,1,1,2,2,3; 2nd gear 2,3,3,4,4,5; 3rd gear 4,5,5,6,6,7. A black six-sided die decides the start and the collisions (one die per collision: a 1 hurts the car that moved and the car or cars it hit).
// The track has 9 corners (2 spaces for a 90 degree turn, 4 for a 180 degree turn). A car must end a turn inside each corner once; a car carried past a corner
// takes 1 LP for each space beyond it. A car that takes 2 LP in one turn spins out: it stops where the second LP was taken, misses its next turn and restarts in
// 1st gear. 7 LP and a car is out. The first car across the finish line wins (the last car still running also wins).
import { createRng } from '../core/rng.js';

const clone = (v) => JSON.parse(JSON.stringify(v));

export const LENGTH = 62; // spaces 1..62; the checkered line is right after space 60 (and right before space 1)
export const FINISH = LENGTH + 1; // a car that reaches this (or more) has crossed the line
export const MAX_LP = 7;
export const FAST_START = 4; // spaces moved by a fast start
export const GEAR_FACES = { 1: [1, 1, 1, 2, 2, 3], 2: [2, 3, 3, 4, 4, 5], 3: [4, 5, 5, 6, 6, 7] }; // the six faces of each gear die
export const GEAR_NAMES = { 1: '1st', 2: '2nd', 3: '3rd' };
// The nine corners as [first space, last space] on the sample track (the 90 degree turns are 2 spaces, the 180 degree turns 4); see the Build Queue.
export const CORNERS = [[2, 3], [11, 12], [13, 14], [19, 20], [21, 22], [23, 24], [25, 26], [27, 28], [29, 30], [33, 34], [37, 38], [39, 40], [44, 45], [53, 54]];

export const meta = {
  id: 'redline',
  name: 'Redline',
  players: { min: 1, max: 4 },
  soloOK: true,
  estMinutes: 12,
  tier: 'A',
  soloKey: () => 'sample', // the personal best is the fewest turns on the sample track
  soloHide: [],
  soloValue: (res) => res.soloTurns, // null when the run was lost
  soloTitle: (v) => (v === null || v === undefined ? 'Out of the race' : `Finished in ${v} turns`),
  soloLabel: (v) => `${v} turns`,
  houseRules: [],
};

export function defaultOptions() {
  return {};
}

export function setup(options, rng) {
  const opts = { ...defaultOptions(), ...options };
  const names = (opts.seats || [{ name: 'You', isBot: false }]);
  const seats = names.map((s, i) => ({
    name: s.name,
    isBot: !!s.isBot,
    preset: s.preset || null,
    total: -i, // the space the car is on (same as pos; the score strip reads it)
    turns: 0,
    pos: -i, // the grid: seat 1 on space 0, the others on -1, -2, -3
    gear: 1,
    lp: 0,
    next: 0, // the next corner this car has to stop in (an index into CORNERS)
    started: false, // has done its start roll
    skip: false, // misses its next turn (a spin-out)
    rot: false, // spun out and not moved since (the car is drawn turned)
    out: false,
    finished: false,
    arr: 0, // the order cars arrived on their space (a bigger number arrived later); the screen puts the later car to the left
  }));
  const n = seats.length;
  const drawn = n === 1 ? 0 : rng.die(n) - 1;
  const starter = Number.isInteger(opts.first) && opts.first >= 0 && opts.first < n ? opts.first : drawn;
  return {
    options: { ...opts, seats: seats.map(({ name, isBot, preset }) => ({ name, isBot, preset })) },
    seats,
    current: starter,
    starter,
    phase: 'start', // start (the first turn: the start roll), gear (pick a gear and roll)
    winner: null,
    winners: [],
    over: false,
    seq: 0,
  };
}

export function observe(state) {
  return state; // no hidden information
}

export function legalActions(state, seat) {
  if (state.over || seat !== state.current) return [];
  if (state.phase === 'start') return [{ type: 'START' }];
  const g = state.seats[seat].gear;
  return [g - 1, g, g + 1].filter((x) => x >= 1 && x <= 3).map((n) => ({ type: 'ROLL', n }));
}

export function isOver(state) {
  return state.over;
}

export function result(state) {
  const order = state.seats.map((s, i) => i).sort((a, b) => {
    const A = state.seats[a];
    const B = state.seats[b];
    if (state.winners.includes(a) !== state.winners.includes(b)) return state.winners.includes(a) ? -1 : 1;
    if (A.out !== B.out) return A.out ? 1 : -1;
    return B.pos - A.pos || a - b;
  });
  const standings = order.map((i) => {
    const s = state.seats[i];
    return { seat: i, name: s.name, total: s.pos, turns: s.turns, lp: s.lp, out: s.out, finished: s.finished };
  });
  const solo = state.seats.length === 1;
  return {
    winner: state.winner,
    winners: state.winners.slice(),
    standings,
    soloTurns: solo && state.seats[0].finished ? state.seats[0].turns : null,
  };
}

// The LP a car takes for the spaces it was carried past corners it has not stopped in (capped at 2: at the second LP the car spins out).
function overshootLP(car, from, pos) {
  let cum = 0;
  for (let q = from + 1; q <= pos; q++) for (let k = car.next; k < CORNERS.length; k++) if (CORNERS[k][1] < q) cum++;
  return Math.min(2, cum);
}

// What a move of `roll` spaces does, with no dice in it (the collision is the only dice-roll left): where the car ends, the overshoot, the corner it stops in.
export function planMove(s, idx, roll) {
  const car = s.seats[idx];
  const from = car.pos;
  const at = (p) => s.seats.map((c, j) => j).filter((j) => j !== idx && !s.seats[j].out && !s.seats[j].finished && s.seats[j].pos === p); // the other cars on space p
  const occ = (p) => at(p).length >= 2; // two cars is the most a space holds
  let pos = Math.min(from + roll, FINISH);
  if (pos < FINISH) while (pos > from && occ(pos)) pos -= 1; // a full space (two cars): stop right behind it
  // the second LP of an overshoot is where the car stops
  let cum = 0;
  let cut = false;
  for (let q = from + 1; q <= pos && !cut; q++) {
    for (let k = car.next; k < CORNERS.length; k++) if (CORNERS[k][1] < q) cum++;
    if (cum >= 2) { pos = q; cut = true; }
  }
  if (cut && pos < FINISH) while (pos > from && occ(pos)) pos -= 1;
  const over = overshootLP(car, from, pos);
  let lastMissed = -1;
  for (let k = car.next; k < CORNERS.length; k++) if (CORNERS[k][1] < pos) lastMissed = k;
  let stop = null;
  if (lastMissed < 0 && car.next < CORNERS.length && pos >= CORNERS[car.next][0] && pos <= CORNERS[car.next][1]) stop = car.next;
  // after an overshoot, ending the turn inside the very next corner is that corner's stop (no spin-out: that car has no stop to give)
  if (lastMissed >= 0 && over < 2 && lastMissed + 1 < CORNERS.length && pos >= CORNERS[lastMissed + 1][0] && pos <= CORNERS[lastMissed + 1][1]) stop = lastMissed + 1;
  let hits = []; // a collision: ending on a space with a car on it, or right behind a car (then every car on the space in front)
  if (pos < FINISH && pos !== from) {
    hits = at(pos);
    if (!hits.length) hits = at(pos + 1);
  }
  const front = hits.length ? hits[0] : null;
  return { from, pos, over, lastMissed, stop, front, hits, spin: over >= 2, next: stop !== null ? stop + 1 : lastMissed >= 0 ? lastMissed + 1 : car.next };
}

function nextTurn(s, events) {
  const n = s.seats.length;
  for (let step = 1; step <= n * 2; step++) {
    const cand = (s.current + step) % n;
    const c = s.seats[cand];
    if (c.out || c.finished) continue;
    if (c.skip) { // a spun-out car misses this turn
      c.skip = false;
      c.turns += 1;
      events.push({ type: 'TURN_SKIPPED', seat: cand });
      continue;
    }
    s.current = cand;
    s.phase = c.started ? 'gear' : 'start';
    events.push({ type: 'TURN_STARTED', seat: cand });
    return;
  }
}

function gameOver(s, events, winners) {
  s.over = true;
  s.winners = winners.slice();
  s.winner = winners.length ? winners[0] : null;
  events.push({ type: 'GAME_OVER', winner: s.winner, winners: s.winners.slice() });
}

function endTurn(s, events) {
  const car = s.seats[s.current];
  car.turns += 1;
  events.push({ type: 'TURN_ENDED', seat: s.current });
  const n = s.seats.length;
  const alive = s.seats.map((c, i) => (c.out ? -1 : i)).filter((i) => i >= 0);
  if (car.finished) { gameOver(s, events, [s.current]); return; }
  if (n === 1) { if (car.out) gameOver(s, events, []); else nextTurn(s, events); return; }
  if (alive.length === 1) { gameOver(s, events, [alive[0]]); return; }
  if (alive.length === 0) { // the last two cars were both put out at once: the one that was further along wins
    let best = 0;
    s.seats.forEach((c, i) => { if (c.pos > s.seats[best].pos) best = i; });
    gameOver(s, events, [best]);
    return;
  }
  nextTurn(s, events);
}

// Moves the current car `roll` spaces and plays out the corners, the damage and the collision.
function resolveMove(s, rng, events, roll, kind) {
  const idx = s.current;
  const car = s.seats[idx];
  const plan = planMove(s, idx, roll);
  let turnLP = 0;
  car.pos = plan.pos;
  car.total = plan.pos;
  if (plan.pos !== plan.from) { s.seq += 1; car.arr = s.seq; } // arrived on this space now
  if (plan.pos !== plan.from) car.rot = false; // it is moving again
  events.push({ type: 'MOVED', seat: idx, from: plan.from, to: plan.pos, kind });
  car.next = plan.next;
  if (plan.stop !== null) events.push({ type: 'CORNER_STOPPED', seat: idx, corner: plan.stop });
  if (plan.over > 0) {
    car.lp += plan.over;
    turnLP += plan.over;
    events.push({ type: 'OVERSHOT', seat: idx, corner: plan.lastMissed, lp: plan.over, at: plan.pos });
    events.push({ type: 'DAMAGE', seat: idx, lp: plan.over, total: car.lp, cause: 'overshoot' });
  }
  if (plan.hits.length) {
    const roll = rng.die(6); // one black die for the whole collision: a 1 hurts the mover and every car it hit
    events.push({ type: 'COLLISION_ROLLED', seat: idx, other: plan.hits[0], others: plan.hits.slice(), roll });
    if (roll === 1) {
      car.lp += 1;
      turnLP += 1;
      events.push({ type: 'DAMAGE', seat: idx, lp: 1, total: car.lp, cause: 'collision' });
      for (const other of plan.hits) {
        const o = s.seats[other];
        o.lp += 1;
        events.push({ type: 'DAMAGE', seat: other, lp: 1, total: o.lp, cause: 'collision' });
        if (o.lp >= MAX_LP) {
          o.out = true;
          events.push({ type: 'ELIMINATED', seat: other, by: idx });
          car.lp += 1; // putting a car out costs the car that did it 1 LP, with no roll
          turnLP += 1;
          events.push({ type: 'DAMAGE', seat: idx, lp: 1, total: car.lp, cause: 'elimination' });
        }
      }
    }
  }
  if (car.lp >= MAX_LP) {
    car.out = true;
    events.push({ type: 'ELIMINATED', seat: idx, by: null });
    return;
  }
  if (turnLP >= 2) { // two LP in one turn: a spin-out (the car stays where the second LP was taken)
    car.skip = true;
    car.rot = true;
    car.gear = 1;
    events.push({ type: 'SPUN_OUT', seat: idx, at: car.pos });
  }
  if (car.pos >= FINISH) {
    car.finished = true;
    events.push({ type: 'FINISHED', seat: idx });
  }
}

export function apply(state, action, rng) {
  const s = clone(state);
  const events = [];
  if (s.over) throw new Error('Game is over');
  const idx = s.current;
  const car = s.seats[idx];
  if (action.type === 'START') {
    if (s.phase !== 'start') throw new Error('Already started');
    const die = rng.die(6);
    const res = die === 1 ? 'bad' : die === 6 ? 'fast' : 'normal';
    car.started = true;
    events.push({ type: 'START_ROLLED', seat: idx, die, result: res });
    events.push({ type: 'START_RESULT', seat: idx, result: res }); // (what the roll means: shown after the die has stopped)
    if (res === 'bad') {
      endTurn(s, events);
    } else if (res === 'fast') {
      car.gear = 1;
      resolveMove(s, rng, events, FAST_START, 'fast');
      endTurn(s, events);
    } else {
      s.phase = 'gear';
    }
  } else if (action.type === 'ROLL') {
    if (s.phase !== 'gear') throw new Error('Cannot roll now');
    const g = action.n;
    if (![1, 2, 3].includes(g) || Math.abs(g - car.gear) > 1) throw new Error('Cannot shift to that gear');
    if (g !== car.gear) events.push({ type: 'SHIFTED', seat: idx, from: car.gear, to: g });
    car.gear = g;
    const index = rng.die(6);
    const roll = GEAR_FACES[g][index - 1];
    events.push({ type: 'GEAR_ROLLED', seat: idx, gear: g, index, roll });
    resolveMove(s, rng, events, roll, 'gear');
    endTurn(s, events);
  } else {
    throw new Error(`Unknown action ${action.type}`);
  }
  return { state: s, events };
}

// ---- Bot hooks (used by src/ai/brain.js: this game decides by its own odds, not by a simulation search) ----
export const botHints = { riskScale: 1 };
const LP_COST = { cautious: 5, balanced: 3.5, bold: 2.4 }; // spaces one LP is worth to a bot of each style
const SPIN_COST = 4.5; // a missed turn and a restart in 1st gear, in spaces

// One move further: a car on `pos` that must still stop in corner `nk` can shift one gear and roll. The best gear's average of: +1.5 for a stop, minus the LP cost for each corner it is carried past (cars ignored).
const LOOK_WEIGHT = 0.6;
function nextCornerValue(pos, nk, g, lpCost) {
  if (nk >= CORNERS.length) return 0;
  let best = -Infinity;
  for (let g2 = Math.max(1, g - 1); g2 <= Math.min(3, g + 1); g2++) {
    let sum = 0;
    for (let i = 0; i < 6; i++) {
      const q = pos + GEAR_FACES[g2][i];
      if (q >= FINISH) continue;
      if (q >= CORNERS[nk][0] && q <= CORNERS[nk][1]) { sum += 1.5; continue; }
      let cum = 0;
      for (let k = nk; k < CORNERS.length; k++) if (CORNERS[k][1] < q) cum++;
      sum -= lpCost * Math.min(2, cum);
    }
    best = Math.max(best, sum / 6);
  }
  return best;
}

// How good it is to roll in gear `g`: the average, over the six faces, of the spaces gained minus what the face costs (LP, a spin-out).
export function gearValue(s, seat, g, presetKey) {
  const car = s.seats[seat];
  const lpCost = LP_COST[presetKey] || LP_COST.balanced;
  const danger = 1 + (car.lp >= 5 ? 0.8 : car.lp >= 3 ? 0.3 : 0); // a hurt car is more careful
  let sum = 0;
  for (let i = 0; i < 6; i++) {
    const p = planMove(s, seat, GEAR_FACES[g][i]);
    let v = p.pos - p.from;
    if (p.pos >= FINISH) v += 60; // across the line
    let lp = p.over + (p.front !== null ? 1 / 6 : 0);
    if (p.spin) v -= SPIN_COST;
    if (p.stop !== null) v += 1.5; // a stop in a corner is done with
    v -= lpCost * danger * lp;
    if (p.pos < FINISH) v += LOOK_WEIGHT * nextCornerValue(p.pos, p.next, g, lpCost * danger); // a look one move further
    sum += v;
  }
  return sum / 6;
}

export function choose(obs, seat, presetKey, seed) {
  const legal = legalActions(obs, seat);
  if (legal.length === 1) return { actions: legal, margin: null };
  const noise = ({ cautious: 0.6, balanced: 1, bold: 1.2 }[presetKey] || 1) * 0.5;
  const rng = createRng(seed);
  const scores = legal.map((a) => gearValue(obs, seat, a.n, presetKey) + rng.gauss() * noise);
  let best = 0;
  scores.forEach((v, i) => { if (v > scores[best]) best = i; });
  const second = scores.reduce((m, v, i) => (i !== best && v > m ? v : m), -Infinity);
  return { actions: [legal[best]], margin: scores[best] - second };
}
