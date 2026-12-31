// Redline view: the sample track (turned upright for a phone), the formula cars (one per seat, in the player's colour), the gear buttons, the dice and the corner help.
// Nothing that depends on a roll shows until the dice have stopped and a short pause has passed (every roll event waits SETTLE_MS before the next event moves a car,
// changes the LP or says what happened). A car drives along the real road path: the view animates it from space to space (instantly in the fast test mode and with reduced motion).
import { renderDie, SETTLE_MS, REVEAL_MS } from '../dice.js';
import { renderScoreStrip, renderTurnBar } from '../panels.js';
import { isMe, statusOverride, tinyHead, faceFor } from '../avatars.js';
import { GEAR_FACES, GEAR_NAMES, CORNERS, LENGTH, MAX_LP } from '../../games/redline.js';
import { ensureRedlineArt, trackMarkup, trophyMarkup, spacePoint, spaceDist, pointAt, TRACK_LENGTH, SPACE_LEN, CAR_LEN, CAR_W, CAR_H, TRACK_W, TRACK_H } from '../redline-art.js';

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const NS = 'http://www.w3.org/2000/svg';
const sv = (tag, attrs) => {
  const e = document.createElementNS(NS, tag);
  Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, String(v)));
  return e;
};

const BANNER_MS = 2500; // every banner stays at least this long
const FALLBACK = ['#e5484d', '#3b82f6', '#22c55e', '#facc15']; // a car's colour when an older save has none
const GEAR_COLORS = { 1: '#22c55e', 2: '#facc15', 3: '#ef4444' };
const GEAR_CLASS = { 1: 'rlg1', 2: 'rlg2', 3: 'rlg3' };
const LANE = 9.5; // two cars on one space: each this far from the middle of the road (to its right or left)
const SPUN_BACK = 20; // a spun-out car (sideways, 19 across the road) and a car that is not spun on one space: the spun car this far back,
const FRONT_OF_SPUN = 9.5; // the other car this far forward, so they do not overlap (a little of each reaches into the next space)
let sparkCount = 0; // every collision with damage gets a new number, so its sparks play once
const SPIN_MS = 2000; // a spin-out turns the car 450 degrees in about two seconds
const TYRE = 6; // and the later car is set back one tyre length, so the tyres do not overlap
const MS_PER_SPACE = 140; // how long a car takes for one space

const seatsView = (st) => st.seats.map((s) => ({ arr: s.arr, name: s.name, isBot: s.isBot, total: Math.max(0, s.pos), turns: s.turns, pos: s.pos, gear: s.gear, lp: s.lp, next: s.next, started: s.started, skip: s.skip, rot: s.rot, out: s.out, finished: s.finished }));
const cornerText = (k) => (CORNERS[k][0] === CORNERS[k][1] ? `space ${CORNERS[k][0]}` : `spaces ${CORNERS[k][0]} to ${CORNERS[k][1]}`);
const gearDie = (g, index, ctx, tumble) => renderDie(index, { tumble: !!tumble && !ctx.reduced, cls: `cream rlg ${GEAR_CLASS[g]}`, symbols: GEAR_FACES[g].map(String), labels: GEAR_FACES[g].map((n) => String(n)) });
const blackDie = (value, ctx, tumble) => renderDie(value, { tumble: !!tumble && !ctx.reduced, cls: 'rlblack', danger: true });

// The label of each 5th space goes on whichever side of the road has more room (not next to another stretch of road).
let numberSpots = null;
function spotsForNumbers() {
  if (numberSpots) return numberSpots;
  const samples = [];
  for (let d = 0; d < TRACK_LENGTH; d += 3) samples.push({ d, ...pointAt(d) });
  numberSpots = [];
  for (let p = 5; p <= LENGTH; p += 5) {
    const d0 = spaceDist(p);
    const c = pointAt(d0);
    let best = null;
    for (const [sg, off] of [[1, 38], [-1, 38], [1, 50], [-1, 50]]) {
      const x = c.x + Math.cos(c.a + (sg * Math.PI) / 2) * off;
      const y = c.y + Math.sin(c.a + (sg * Math.PI) / 2) * off;
      let near = Infinity;
      for (const q of samples) {
        const dd = Math.abs((((q.d - d0) % TRACK_LENGTH) + TRACK_LENGTH * 1.5) % TRACK_LENGTH - TRACK_LENGTH / 2);
        if (TRACK_LENGTH / 2 - dd < 90) continue; // the stretch of road this label belongs to
        near = Math.min(near, Math.hypot(q.x - x, q.y - y) + (off - 38) * 0.5);
      }
      for (const o of numberSpots) near = Math.min(near, Math.hypot(o.x - x, o.y - y) * 1.6); // keep clear of the labels already placed
      if (x < 22 || y < 22 || x > TRACK_W - 22 || y > TRACK_H - 22) near = -1; // and inside the picture
      if (!best || near > best.near) best = { x, y, near };
    }
    numberSpots.push({ p, x: best.x, y: best.y });
  }
  return numberSpots;
}

export const redlineView = {
  title: 'REDLINE',

  rulesSheet(sheet) {
    sheet.appendChild(el('h2', null, 'How to play Redline'));
    [`Race one lap of the track: ${LENGTH} spaces. One space is one car length. The first car across the checkered line wins.`,
     'Start: on your first turn, roll the black die first. A 1 is a bad start: you miss that turn. 2 to 5 is a normal start. A 6 is a fast start: you move 4 spaces and stay in 1st gear.',
     `Each turn: stay in your gear, or shift up or down one gear. Then roll that gear's die and move that many spaces. 1st gear (green) is slow and safe: ${GEAR_FACES[1].join(', ')}. 2nd gear (yellow): ${GEAR_FACES[2].join(', ')}. 3rd gear (red) is fast and wild: ${GEAR_FACES[3].join(', ')}.`,
     'Two cars can share a space, but not three. You can drive past cars. If your move would end on a space that already has two cars, you stop right behind it.',
     `Corners are the orange parts of the road: ${CORNERS.length} corners, 2 spaces each. A half circle is two corners. You must end a turn inside each corner once. If a move carries you past a corner you did not stop in, you take 1 LP for each space past it. LP means Life Points. At ${MAX_LP} LP you are out of the race.`,
     'Collisions: if you end on the same space as another car, or right behind one, roll the black die once. A 1 costs you and each car you hit 1 LP. If your hit puts a car out, you take 1 LP more for each.',
     'Spin-out: if a car takes 2 LP in one turn, it spins out. It stops where the second LP was taken, misses its next turn and restarts in 1st gear. If it spins out inside a corner, that counts as its stop in that corner. A spun-out car is drawn turned sideways.',
     'If only one car is still running, it wins. Solo: finish the lap in as few turns as you can. If you reach 7 LP the run is lost.']
      .forEach((t) => sheet.appendChild(el('p', null, t)));
  },

  summary() {
    return `${LENGTH} spaces · ${MAX_LP} LP`;
  },

  // The trophy on the result sheet (the cup has a band in the winner's colour); the shell draws it above the heading.
  winnerArt(winners, st, optSeats) {
    if (!winners.length) return null;
    const i = winners[0];
    const rs = (optSeats && optSeats[i]) || {};
    const box = el('div', 'rlwin');
    box.style.setProperty('--tc', rs.color || FALLBACK[i % FALLBACK.length]);
    box.innerHTML = trophyMarkup();
    const who = el('div', 'rlwho');
    who.append(rs && !rs.isBot ? tinyHead(rs.avatar) : document.createTextNode(faceFor(rs, 'DEFAULT')), document.createTextNode(` ${st.seats[i].name}`));
    box.appendChild(who);
    return box;
  },

  resultLine(r) {
    return el('span', null, r.finished ? `Finished · ${r.lp} LP · ${r.turns} turns` : r.out ? `Out · space ${Math.max(0, r.total)}` : `Space ${Math.max(0, r.total)} · ${r.lp} LP`);
  },

  init(session) {
    return this.sync(null, session);
  },

  sync(old, session) {
    const st = session.state;
    const cur = st.seats[st.current];
    return {
      seats: seatsView(st),
      current: st.current,
      phase: st.over ? 'over' : st.phase,
      rolling: null, // 'start', 'gear' or 'coll' while those dice are in the air
      dice: old && old.dice ? old.dice : null, // { gear: {g, index}, black: [values] } shown until the next turn
      pick: cur.gear, // the gear the person has chosen (starts as the car's own gear)
      banner: null,
      note: '',
    };
  },

  build(ui) {
    ensureRedlineArt();
    ui.table.classList.add('rltable');
    ui.banner = el('div', 'banner');
    ui.banner.hidden = true;
    ui.board = el('div', 'rlboard');
    ui.svg = sv('svg', { viewBox: `0 0 ${TRACK_H} ${TRACK_W}`, role: 'img', 'aria-label': 'Race track, one lap of 62 spaces' });
    ui.root = sv('g', { transform: `translate(${TRACK_H} 0) rotate(90)` }); // the track is turned a quarter turn so it stands upright on a phone
    ui.root.innerHTML = trackMarkup();
    ui.nums = sv('g', { class: 'rlnums' });
    spotsForNumbers().forEach((s) => {
      const t = sv('text', { x: s.x.toFixed(1), y: s.y.toFixed(1), class: 'rlt-num', 'text-anchor': 'middle', 'dominant-baseline': 'central', transform: `rotate(-90 ${s.x.toFixed(1)} ${s.y.toFixed(1)})` });
      t.textContent = String(s.p);
      ui.nums.appendChild(t);
    });
    ui.carsG = sv('g', { class: 'rlcars' });
    ui.root.append(ui.nums);
    ui.smokeG = sv('g', { class: 'rlsmokes' });
    ui.sparkG = sv('g', { class: 'rlsparks' });
    ui.root.append(ui.carsG, ui.smokeG, ui.sparkG);
    ui.svg.appendChild(ui.root);
    ui.board.appendChild(ui.svg);
    ui.cars = [];
    ui.dist = [];
    ui.lane = [];
    ui.spin = {};
    ui.rotWas = [];
    ui.wreck = [];
    ui.sparkSeen = 0;
    ui.anim = {};
    ui.lastCurrent = -1;
    ui.help = el('div', 'rlhelp');
    ui.gears = el('div', 'rlgears');
    ui.dicebox = el('div', 'rldice');
    ui.status = el('div', 'rlstatus');
    ui.turnline = el('div', 'turnline');
    ui.table.append(ui.banner, ui.board, ui.help, ui.gears, ui.dicebox, ui.status, ui.turnline);
  },

  render(ui, view, session, ctx) {
    const over = session.isOver();
    const cur = view.seats[view.current];
    const opts = session.options.seats || [];
    ui.view = view; // the animation loop reads the newest view
    const fast = typeof document !== 'undefined' && document.body.classList.contains('fast');
    const human = !over && !cur.isBot && !ctx.busy;
    const colorOf = (i) => (view.seats[i].color || (opts[i] && opts[i].color) || FALLBACK[i % FALLBACK.length]);

    // the score strip: the space each car is on, its gear and LP
    const strip = view.seats.map((s, i) => Object.assign({}, s, {
      swatch: colorOf(i),
      note: s.out ? 'OUT' : s.finished ? 'Finished' : `${GEAR_NAMES[s.gear]} · LP ${s.lp}/${MAX_LP}`,
    }));
    renderScoreStrip(ui.scores, strip, view.current, 0, undefined);
    ui.scores.querySelectorAll('.chip').forEach((chip, i) => { // no "x / 62" line: the car on the track shows where it is (the chip keeps the words for a screen reader)
      const tot = chip.querySelector('.total');
      if (tot) tot.remove();
      const q = view.seats[i];
      chip.setAttribute('aria-label', `${q.name}: space ${Math.max(0, q.pos)} of ${LENGTH}, ${strip[i].note}`);
    });
    ui.scores.classList.add('rlscores');
    ui.scores.style.setProperty('--n', String(strip.length <= 3 ? strip.length : 2)); // one row of chips for up to 3 cars
    ui.controls.classList.add('sticky');
    ui.board.style.setProperty('--rlx', strip.length > 3 ? '478px' : '445px'); // the room the rest of the screen needs (4 cars = two rows of chips), so the board does not push the page into a scroll

    // the number labels keep a readable size (at least 12 px, in rem) however much the track is scaled
    const boardW = ui.svg.getBoundingClientRect().width;
    const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    if (boardW > 0) ui.nums.style.fontSize = `${((rootPx * 0.75 * 1.05) / (boardW / TRACK_H)).toFixed(1)}px`;

    // the cars
    const carH = CAR_LEN;
    const carW = (CAR_LEN * CAR_W) / CAR_H;
    view.seats.forEach((s, i) => {
      if (!ui.cars[i]) {
        const g = sv('g', { class: 'rlcar' });
        g.appendChild(sv('ellipse', { class: 'rlhalo', rx: (carH * 0.62).toFixed(1), ry: (carH * 0.7).toFixed(1) }));
        const u = sv('use', { href: '#rl-car', x: (-carW / 2).toFixed(2), y: (-carH / 2).toFixed(2), width: carW.toFixed(2), height: carH.toFixed(2) });
        g.appendChild(u);
        ui.carsG.appendChild(g);
        ui.cars[i] = g;
      }
      const g = ui.cars[i];
      g.style.setProperty('--car', colorOf(i));
      g.setAttribute('class', `rlcar${i === view.current && !over ? ' on' : ''}${s.rot ? ' spun' : ''}${s.out ? ' out' : ''}`);
      g.setAttribute('aria-label', `${s.name}${s.out ? ', out' : `, space ${Math.max(0, s.pos)}`}`);
      ui.lane[i] = laneFor(view, i);
      if (s.out && !ui.wreck[i]) ui.wreck[i] = wreckSpot(ui, view, i);
      if (!s.out && ui.wreck[i]) { delete ui.wreck[i]; if (ui.smokes && ui.smokes[i]) { ui.smokes[i].remove(); delete ui.smokes[i]; } }
      if (s.out && ui.wreck[i] && !(ui.smokes && ui.smokes[i])) ui.smokes = Object.assign(ui.smokes || {}, { [i]: smokeAt(ui, ui.wreck[i]) });
      if (s.rot && ui.rotWas[i] === false && !fast && !ctx.reduced) { ui.spin[i] = { t0: performance.now() }; runAnim(ui); } // it has just spun out: the 450 degree turn
      ui.rotWas[i] = !!s.rot;
      const target = spaceDist(s.pos);
      if (ui.dist[i] === undefined || fast || ctx.reduced || Math.abs(target - ui.dist[i]) < 0.01) {
        ui.dist[i] = target;
        delete ui.anim[i];
        placeCar(ui, i, target, s.rot);
      } else if (!ui.anim[i] || ui.anim[i].to !== target) {
        const steps = Math.abs(target - ui.dist[i]) / SPACE_LEN;
        ui.anim[i] = { from: ui.dist[i], to: target, t0: performance.now(), dur: Math.min(1400, 160 + steps * MS_PER_SPACE) };
        runAnim(ui);
      } else {
        placeCar(ui, i, ui.dist[i], s.rot);
      }
    });
    if (view.spark && view.spark.n !== ui.sparkSeen) { // damage in a collision: sparks between the two cars for about a second
      ui.sparkSeen = view.spark.n;
      sparksBetween(ui, view.spark.a, view.spark.b, ctx.reduced);
    }
    if (ui.lastCurrent !== view.current && ui.cars[view.current]) { ui.carsG.appendChild(ui.cars[view.current]); ui.lastCurrent = view.current; } // the car to move is drawn on top

    // help line: what the orange road is, and the next corner of the car to move
    ui.help.innerHTML = '';
    ui.help.appendChild(el('span', 'rlswatch'));
    const nextK = !over && !cur.out && !cur.finished ? cur.next : CORNERS.length;
    ui.help.appendChild(document.createTextNode(nextK < CORNERS.length ? ` Orange = corner. Next: ${cornerText(nextK)}. Stop in it.` : ' Orange = corner. No corners left.'));

    // the gear buttons (each shows the six faces of its die)
    ui.gears.innerHTML = '';
    const allowed = (g) => Math.abs(g - cur.gear) <= 1;
    [1, 2, 3].forEach((g) => {
      const b = el('button', `rlgear ${GEAR_CLASS[g]}${(human ? view.pick : cur.gear) === g ? ' sel' : ''}`);
      b.type = 'button';
      b.style.setProperty('--gc', GEAR_COLORS[g]);
      b.append(el('b', null, GEAR_NAMES[g]), el('small', null, GEAR_FACES[g].join(' ')));
      b.disabled = !(human && view.phase === 'gear' && allowed(g));
      b.setAttribute('aria-pressed', String((human ? view.pick : cur.gear) === g));
      b.addEventListener('click', () => { view.pick = g; redlineView.render(ui, view, session, ctx); });
      ui.gears.appendChild(b);
    });

    // the dice (a result shows only when the dice have stopped; the die itself tumbles)
    ui.dicebox.innerHTML = '';
    const rolling = view.rolling;
    const d = view.dice;
    const gslot = el('div', 'rldslot');
    gslot.append(el('div', 'mdlab', 'Gear die'), d && d.gear ? gearDie(d.gear.g, d.gear.index, ctx, rolling === 'gear' && ctx.tumble) : renderDie(null, { cls: 'cream rlg' , symbols: ['1', '1', '1', '1', '1', '1'] }));
    const bslot = el('div', 'rldslot');
    const blacks = el('div', 'rlblacks');
    if (d && d.black && d.black.length) d.black.forEach((v) => blacks.appendChild(blackDie(v, ctx, rolling && rolling !== 'gear' && ctx.tumble)));
    else blacks.appendChild(renderDie(null, { cls: 'rlblack' }));
    bslot.append(el('div', 'mdlab', rolling === 'coll' ? 'Collision die' : 'Black die'), blacks);
    ui.dicebox.append(gslot, bslot);

    ui.status.innerHTML = '';
    const said = statusOverride(view, cur, over);
    ui.turnline.innerHTML = '';
    if (said) ui.turnline.textContent = said;
    else if (!over) {
      if (view.note) ui.turnline.textContent = view.note;
      else if (isMe(cur)) ui.turnline.append(document.createTextNode(view.phase === 'start' ? 'Your turn: roll the black die for the start' : 'Your turn: pick a gear, then roll'));
      else ui.turnline.append(el('strong', null, cur.name), document.createTextNode(cur.isBot ? ' is thinking…' : "'s turn"));
    }
    ui.banner.hidden = !view.banner;
    ui.banner.textContent = view.banner ? view.banner.text : '';
    ui.banner.className = 'banner' + (view.banner && view.banner.good ? ' hot' : '');

    // the button at the bottom
    if (view.phase === 'start') {
      renderTurnBar(ui.controls, [{ label: 'START ROLL', cls: 'btn-roll span2', disabled: !human, onClick: () => ctx.act([{ type: 'START' }]) }]);
    } else {
      renderTurnBar(ui.controls, [{ label: 'ROLL', cls: 'btn-roll span2', disabled: !(human && view.phase === 'gear'), onClick: () => ctx.act([{ type: 'ROLL', n: view.pick }]) }]);
    }
  },

  // Mutates the view for one event; returns how long to show it and whether dice tumble.
  reduce(view, ev, ctx) {
    const name = (s) => view.seats[s].name;
    const verb = (s, one, many) => (name(s) === 'You' ? many : one);
    let delay = 0;
    let tumble = false;
    let after = null;
    const seat = ev.seat !== undefined ? view.seats[ev.seat] : null;
    if (ev.type !== 'START_ROLLED' && ev.type !== 'GEAR_ROLLED' && ev.type !== 'COLLISION_ROLLED') view.rolling = null;
    switch (ev.type) {
      case 'TURN_STARTED':
        view.current = ev.seat;
        view.phase = seat.started ? 'gear' : 'start';
        view.pick = seat.gear;
        view.dice = null;
        view.banner = null;
        view.note = '';
        delay = ctx.reduced ? 150 : 300;
        break;
      case 'TURN_SKIPPED':
        seat.turns += 1;
        view.note = `${name(ev.seat)} ${verb(ev.seat, 'misses', 'miss')} this turn (spun out)`;
        ctx.announce(view.note);
        delay = ctx.reduced ? 800 : 1400;
        break;
      case 'START_ROLLED':
        view.rolling = 'start';
        view.dice = { gear: null, black: [ev.die] };
        view.note = '';
        tumble = true;
        delay = ctx.reduced ? REVEAL_MS : SETTLE_MS;
        after = `Start roll: ${ev.die}`;
        break;
      case 'START_RESULT':
        seat.started = true;
        if (ev.result === 'bad') {
          view.banner = { text: `BAD START! ${name(ev.seat)} ${verb(ev.seat, 'misses', 'miss')} the turn`, good: false };
          ctx.announce(`Bad start. ${name(ev.seat)} ${verb(ev.seat, 'misses', 'miss')} the turn`);
          delay = ctx.reduced ? 1500 : BANNER_MS;
        } else if (ev.result === 'fast') {
          view.banner = { text: `FAST START! ${name(ev.seat)} ${verb(ev.seat, 'moves', 'move')} 4`, good: true };
          ctx.announce(`Fast start. ${name(ev.seat)} ${verb(ev.seat, 'moves', 'move')} 4 spaces`);
          delay = ctx.reduced ? 800 : 1500;
        } else {
          view.phase = 'gear';
          view.note = 'Normal start';
          view.pick = seat.gear;
          delay = ctx.reduced ? 300 : 600;
        }
        break;
      case 'SHIFTED':
        seat.gear = ev.to;
        view.pick = ev.to;
        delay = ctx.reduced ? 100 : 250;
        break;
      case 'GEAR_ROLLED':
        view.rolling = 'gear';
        view.dice = { gear: { g: ev.gear, index: ev.index }, black: [] };
        view.note = '';
        tumble = true;
        delay = ctx.reduced ? REVEAL_MS : SETTLE_MS;
        after = `${GEAR_NAMES[ev.gear]} gear die: ${ev.roll}`;
        break;
      case 'MOVED': {
        const steps = Math.abs(ev.to - ev.from);
        seat.pos = ev.to;
        if (ev.to !== ev.from) seat.arr = 1 + Math.max(0, ...view.seats.map((x) => x.arr || 0));
        seat.total = Math.max(0, ev.to);
        if (ev.to !== ev.from) seat.rot = false;
        view.banner = ev.kind === 'fast' ? view.banner : null;
        view.note = steps ? `${name(ev.seat)} ${verb(ev.seat, 'moves', 'move')} ${steps}` : `${name(ev.seat)} cannot move (the road is blocked)`;
        ctx.announce(view.note);
        delay = steps ? (ctx.reduced ? 250 : Math.min(1400, 160 + steps * MS_PER_SPACE) + 150) : (ctx.reduced ? 400 : 800);
        break;
      }
      case 'CORNER_STOPPED':
        seat.next = ev.corner + 1;
        view.note = `${name(ev.seat)} ${verb(ev.seat, 'stops', 'stop')} in the corner. Done with it!`;
        ctx.announce(view.note);
        delay = ctx.reduced ? 400 : 800;
        break;
      case 'OVERSHOT':
        seat.next = ev.corner + 1;
        view.note = `Overshot the corner by ${ev.lp >= 2 ? '2 or more spaces' : '1 space'}!`;
        delay = ctx.reduced ? 400 : 700;
        break;
      case 'COLLISION_ROLLED':
        view.rolling = 'coll';
        view.dice = { gear: view.dice && view.dice.gear, black: [ev.roll] };
        view.coll = { seat: ev.seat, other: ev.other };
        view.note = '';
        tumble = true;
        delay = ctx.reduced ? REVEAL_MS : SETTLE_MS;
        after = `Collision: the black die shows ${ev.roll}${ev.roll === 1 ? `, ${[ev.seat].concat(ev.others || [ev.other]).map(name).join(' and ')} are hit` : ''}`;
        break;
      case 'DAMAGE':
        seat.lp = ev.total;
        view.note = `${name(ev.seat)} ${verb(ev.seat, 'takes', 'take')} 1 LP (${ev.cause === 'overshoot' ? 'corner' : ev.cause === 'collision' ? 'collision' : 'put a car out'})`;
        if (ev.cause === 'overshoot') view.note = `${name(ev.seat)} ${verb(ev.seat, 'takes', 'take')} ${ev.lp} LP (corner)`;
        ctx.announce(`${view.note}. ${ev.total} of ${MAX_LP}`);
        if (isMe(seat)) ctx.vibrate();
        if (ev.cause === 'collision' && view.coll && ev.seat === view.coll.seat) view.spark = { n: ++sparkCount, a: view.coll.seat, b: view.coll.other }; // once per collision, at the car that moved
        delay = ctx.reduced ? 500 : 800;
        break;
      case 'ELIMINATED':
        seat.out = true;
        view.banner = { text: `${name(ev.seat)} ${verb(ev.seat, 'is', 'are')} OUT!`, good: false };
        ctx.announce(`${name(ev.seat)} ${verb(ev.seat, 'is', 'are')} out of the race`);
        delay = ctx.reduced ? 1500 : BANNER_MS;
        break;
      case 'SPUN_OUT':
        seat.rot = true;
        seat.gear = 1;
        seat.skip = true;
        view.banner = { text: `${name(ev.seat)} ${verb(ev.seat, 'SPINS', 'SPIN')} OUT!`, good: false };
        ctx.announce(`${name(ev.seat)} ${verb(ev.seat, 'spins', 'spin')} out and ${verb(ev.seat, 'misses', 'miss')} the next turn`);
        ctx.vibrate();
        delay = ctx.reduced ? 1500 : BANNER_MS;
        break;
      case 'FINISHED':
        seat.finished = true;
        view.banner = { text: `${name(ev.seat)} ${verb(ev.seat, 'crosses', 'cross')} the line!`, good: true };
        ctx.announce(`${name(ev.seat)} ${verb(ev.seat, 'crosses', 'cross')} the finish line`);
        delay = ctx.reduced ? 300 : 800;
        break;
      case 'TURN_ENDED':
        seat.turns += 1;
        if (!view.banner || !view.banner.good) view.banner = null;
        break;
      case 'GAME_OVER':
        view.phase = 'over';
        view.banner = ev.winners.length ? { text: `${name(ev.winner)} ${verb(ev.winner, 'wins', 'win')}!`, good: true } : { text: 'Out of the race', good: false };
        delay = ctx.reduced ? 200 : 600;
        break;
      default:
        break;
    }
    return { delay, tumble, after };
  },
};

// Where car i sits on its space. Alone: the middle. Two cars on a space: side by side (the later one on the left of the way it heads and one tyre length back); two spun-out cars face across the
// road, so their left is the way the road runs: one behind the other, the later one ahead; a spun-out car with a car that is not spun: the spun car at the back, the other in front of it.
function laneFor(view, i) {
  const s = view.seats[i];
  const mates = view.seats.map((q, k) => k).filter((k) => k !== i && !view.seats[k].out && !view.seats[k].finished && view.seats[k].pos === s.pos && s.pos < 63);
  if (!mates.length || s.out) return { lat: 0, back: 0 };
  const m = view.seats[mates[0]];
  const later = (s.arr || 0) > Math.max(...mates.map((k) => view.seats[k].arr || 0));
  if (s.rot && m.rot) return { lat: 0, back: later ? -LANE : LANE };
  if (s.rot) return { lat: 0, back: SPUN_BACK };
  if (m.rot) return { lat: 0, back: -FRONT_OF_SPUN };
  return later ? { lat: LANE, back: TYRE } : { lat: -LANE, back: 0 };
}

// A car that is out leaves the road: it goes on the grass beside the space where it went out, on the side with more room (away from other roads, other wrecks and the number labels), turned a little.
function wreckSpot(ui, view, i) {
  const c = pointAt(spaceDist(view.seats[i].pos));
  const road = [];
  for (let d = 0; d < TRACK_LENGTH; d += 4) road.push(pointAt(d));
  const labels = spotsForNumbers();
  let best = null;
  for (const [sg, off] of [[1, 46], [-1, 46], [1, 60], [-1, 60]]) {
    const x = c.x + Math.cos(c.a + (sg * Math.PI) / 2) * off;
    const y = c.y + Math.sin(c.a + (sg * Math.PI) / 2) * off;
    let near = Infinity;
    for (const q of road) near = Math.min(near, Math.hypot(q.x - x, q.y - y) - 38);
    for (const l of labels) near = Math.min(near, Math.hypot(l.x - x, l.y - y) - 22);
    ui.wreck.forEach((w, k) => { if (w && k !== i) near = Math.min(near, Math.hypot(w.x - x, w.y - y) - 34); });
    if (x < 24 || y < 24 || x > TRACK_W - 24 || y > TRACK_H - 24) near = -999;
    if (!best || near > best.near) best = { x, y, near, sg };
  }
  return { x: best.x, y: best.y, deg: (c.a * 180) / Math.PI - 90 + best.sg * 35 };
}

// Grey smoke from a wreck: three puffs that rise, grow and fade, in a loop (still puffs with reduced motion).
function smokeAt(ui, w) {
  const g = sv('g', { class: 'rlsmoke', transform: `translate(${w.x.toFixed(1)} ${w.y.toFixed(1)})` });
  [[0, 0, -6], [0.6, 1, 5], [1.2, 0, -2]].forEach(([delay, dark, sy]) => {
    const c = sv('circle', { r: 5, class: dark ? 'rlpuff dark' : 'rlpuff' });
    c.style.animationDelay = `${delay}s`;
    c.style.setProperty('--sy', `${sy}px`);
    g.appendChild(c);
  });
  ui.smokeG.appendChild(g);
  return g;
}

// Sparks where two cars hit (about a second; one short flash with reduced motion).
function sparksBetween(ui, a, b, reduced) {
  const at = (k) => { const m = ui.cars[k] && /translate\(([-\d.]+) ([-\d.]+)\)/.exec(ui.cars[k].getAttribute('transform') || ''); return m ? [Number(m[1]), Number(m[2])] : null; };
  const pa = at(a);
  const pb = at(b);
  if (!pa || !pb) return;
  const g = sv('g', { class: 'rlspark', transform: `translate(${((pa[0] + pb[0]) / 2).toFixed(1)} ${((pa[1] + pb[1]) / 2).toFixed(1)})` });
  if (reduced) g.appendChild(sv('circle', { r: 18, class: 'rlflash' }));
  else {
    for (let n = 0; n < 10; n++) {
      const ang = ((n * 36 + (n % 2) * 11) * Math.PI) / 180;
      const dist = 32 + (n % 3) * 10; // twice as far as before
      const l = sv('line', { x1: 0, y1: 0, x2: (Math.cos(ang) * 9).toFixed(2), y2: (Math.sin(ang) * 9).toFixed(2), class: n % 2 ? 'rlsp b' : 'rlsp' });
      l.style.setProperty('--dx', `${(Math.cos(ang) * dist).toFixed(1)}px`);
      l.style.setProperty('--dy', `${(Math.sin(ang) * dist).toFixed(1)}px`);
      g.appendChild(l);
    }
  }
  ui.sparkG.appendChild(g);
  setTimeout(() => g.remove(), reduced ? 400 : 1100);
}

// Puts car i at `d` units along the road, nose along the road (turned a quarter turn when it has spun out).
function placeCar(ui, i, d, spun) {
  const g = ui.cars[i];
  if (!g) return;
  const w = ui.wreck && ui.wreck[i];
  if (w && g.classList.contains('out')) { // a wreck: on the grass, turned a little
    g.setAttribute('transform', `translate(${w.x.toFixed(2)} ${w.y.toFixed(2)}) rotate(${w.deg.toFixed(1)})`);
    return;
  }
  const ln = ui.lane[i] || { lat: 0, back: 0 };
  const p = pointAt(d); // two cars on a space share the heading of the middle of the space, so they sit parallel (also on a bend)
  const x = p.x - Math.cos(p.a) * ln.back + Math.sin(p.a) * ln.lat; // back: along the road; lat > 0: the left of the way the car is heading
  const y = p.y - Math.sin(p.a) * ln.back - Math.cos(p.a) * ln.lat;
  let deg = (p.a * 180) / Math.PI - 90 + (spun ? 90 : 0);
  const sp = ui.spin && ui.spin[i];
  if (sp) { // the spin-out: 450 degrees to the right (a full turn and 90 more), fast at first and slowing down
    const t = Math.min(1, (performance.now() - sp.t0) / SPIN_MS);
    deg = (p.a * 180) / Math.PI - 90 + 450 * (1 - (1 - t) ** 3);
  }
  g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${deg.toFixed(1)})`);
}

// Drives the cars that have a move to make (one animation loop at a time).
function runAnim(ui) {
  if (ui.animRunning) return;
  ui.animRunning = true;
  const step = (now) => {
    let any = false;
    Object.keys(ui.anim).forEach((k) => {
      const a = ui.anim[k];
      const t = Math.min(1, (now - a.t0) / a.dur);
      const e = t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2; // ease in and out
      ui.dist[k] = a.from + (a.to - a.from) * e;
      placeCar(ui, Number(k), ui.dist[k], ui.view && ui.view.seats[k] && ui.view.seats[k].rot);
      if (t >= 1) delete ui.anim[k]; else any = true;
    });
    Object.keys(ui.spin).forEach((k) => {
      const done = now - ui.spin[k].t0 >= SPIN_MS;
      placeCar(ui, Number(k), ui.dist[k], ui.view && ui.view.seats[k] && ui.view.seats[k].rot);
      if (done) delete ui.spin[k]; else any = true;
    });
    if (any && ui.table && ui.table.isConnected) requestAnimationFrame(step); else ui.animRunning = false;
  };
  requestAnimationFrame(step);
}
