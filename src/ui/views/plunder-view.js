// Pirate Plunder view: the tile row, the dice you kept, the dice you rolled (tap one to keep all of that face), and the claim choice.
import { renderDie, REVEAL_MS, SETTLE_MS } from '../dice.js';
import { statusOverride } from '../avatars.js';
import { apply, claimOptions, coinsOf, faceValue, tileNumbers, MAP } from '../../games/plunder.js';

// All the theme words live here so another skin is a small change.
const THEME = {
  title: 'PIRATE PLUNDER',
  coin: '\u{1FA99}',
  map: '\u{1F5FA}️',
  tagline: 'Grab the loot. Beat the rivals to the chests.',
  bust: 'Rough seas! Haul lost.',
  treasure: "Now that's treasure.",
  win: 'Best haul on the seven seas.',
  steal: (tile, name) => `Plundered ${tile} from ${name}!`,
};
const SYMBOLS = [null, null, null, null, null, THEME.map]; // pips on 1 to 5, the map on face 6
const SEAT_COLORS = ['#3b82f6', '#22a55b', '#e5484d', '#f59e0b'];
const colorOf = (view, i) => view.seats[i].color || SEAT_COLORS[i];

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const faceName = (f, n) => (f === MAP ? (n === 1 ? 'map' : 'maps') : `${f}${n === 1 ? '' : 's'}`);
const faceShort = (f) => (f === MAP ? THEME.map : `${f}s`);
const coinsOfStack = (stack) => stack.reduce((a, n) => a + coinsOf(n), 0);
// What a tile shows: its number and one coin picture per coin (used by the sea tiles, the stacks under the players and the flying copies).
const tileFace = (n) => {
  const cg = el('span', 'g' + coinsOf(n));
  for (let k = 0; k < coinsOf(n); k++) cg.appendChild(el('i', null, THEME.coin));
  return [el('b', null, String(n)), cg];
};

export const plunderView = {
  title: THEME.title,

  rulesSheet(sheet, options) {
    sheet.appendChild(el('h2', null, 'How to play Pirate Plunder'));
    sheet.appendChild(el('p', 'tagline', THEME.tagline));
    const last = options.tiles === 'short' ? 32 : 36;
    [
      `The sea holds loot tiles numbered 21 to ${last}. The higher the number, the more coins ${THEME.coin} it is worth (1 coin for 21 to 24, 2 for 25 to 28, 3 for 29 to 32, 4 for 33 to 36).`,
      `On your turn, roll all 8 dice. They show 1 to 5 or a map ${THEME.map} that counts as 5.`,
      'Keep every die that shows one number. You can never keep a number you already kept this turn. Then take a tile or roll the dice that are left.',
      options.mapNeeded === false
        ? 'You can take a tile when your total equals or beats a tile in the sea.'
        : `You can take a tile when you have kept at least one map ${THEME.map} and your total equals or beats a tile in the sea.`,
      'You may take any tile you can reach, not only the highest.',
      options.steal === false ? null : 'Or steal: if your total is exactly the number of another player’s top tile, you can take that tile instead.',
      'Rolled only numbers you already kept? Or all dice kept and you cannot take a tile? Rough seas: the highest tile in the sea is lost, and your top tile goes back to the sea.',
      'When no tile is left in the sea, the most coins wins. A tie goes to the player holding the highest tile.',
      'Solo: play until the sea is empty; your score is your coins.',
    ].filter(Boolean).forEach((t) => sheet.appendChild(el('p', null, t)));
  },

  summary(h, mode) {
    return `${h.tiles === 'short' ? 'Short (21-32)' : 'Standard (21-36)'}${h.mapNeeded === false ? ' · no map needed' : ''}${mode !== 'solo' && h.steal === false ? ' · no stealing' : ''}`;
  },

  init(session) { return this.sync(null, session); },

  sync(prev, session) {
    const st = session.state;
    const t = st.turn;
    return {
      seats: st.seats.map((s) => ({ name: s.name, isBot: s.isBot, turns: s.turns })),
      current: st.current,
      tiles: { ...st.tiles },
      stacks: st.stacks.map((a) => a.slice()),
      dice: st.dice.map((d) => ({ ...d })),
      total: t.total,
      map: t.map,
      kept: t.kept.slice(),
      rolled: [],
      sel: null,
      pick: null,
      viewed: prev ? prev.viewed : null,
      banner: null,
      fly: null, // { kind: 'take' | 'steal' | 'rough', ..., at } while a card flies (Build Log 117)
    };
  },

  build(ui) {
    ui.table.classList.add('pkwrap');
    ui.scores.hidden = true;
    ui.chips = el('div', 'climbchips');
    ui.stackp = el('div', 'stackp');
    const stage = el('div', 'pkstage');
    ui.tiles = el('div', 'pkrow');
    ui.banner = el('div', 'banner');
    ui.banner.hidden = true;
    stage.append(ui.tiles, ui.banner);
    ui.keptTray = el('div', 'trayb');
    ui.rollTray = el('div', 'trayb');
    ui.info = el('div', 'pkinfo');
    ui.steal = el('button', 'secondary small');
    ui.hint = el('div', 'hint');
    ui.table.append(ui.chips, ui.stackp, stage, ui.keptTray, ui.rollTray, ui.info, ui.steal, ui.hint);
  },

  render(ui, view, session, ctx) {
    const st = session.state;
    const cur = view.seats[view.current];
    const phase = st.turn.phase;
    const over = session.isOver();
    const human = !over && !cur.isBot && !ctx.busy;
    const o = st.options;
    ui.controls.classList.add('sticky');
    ui.log.hidden = true;

    // one line per player: colour, face and name, coins and top tile; tap one to see that player's tiles
    ui.chips.innerHTML = '';
    ui.chips.style.setProperty('--n', String(view.seats.length === 1 ? 1 : 2));
    view.seats.forEach((s, i) => {
      const stack = view.stacks[i];
      const coins = coinsOfStack(stack);
      const top = stack.length ? stack[stack.length - 1] : null;
      const chip = el('div', 'cchip' + (i === view.current && !over ? ' active' : '') + (i === view.viewed ? ' viewed' : ''));
      const sw = el('i');
      sw.style.background = colorOf(view, i);
      chip.append(sw, el('span', 'cn', `${s.face || (s.isBot ? '\u{1F916}' : '\u{1F464}')} ${s.name}`), el('b', null, `${THEME.coin}${coins}${top ? ` · ${top}` : ''}`));
      chip.tabIndex = 0;
      chip.setAttribute('role', 'button');
      chip.setAttribute('aria-label', `${s.name}: ${coins} coins${top ? `, top tile ${top}` : ''}. Show their tiles`);
      const show = () => { view.viewed = view.viewed === i ? null : i; this.render(ui, view, session, ctx); };
      chip.addEventListener('click', show);
      chip.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } });
      const wrap = el('div', 'pkplayer');
      wrap.appendChild(chip);
      // the player's stack of tiles under the name: the top tile face up, thin edges behind it for the others
      const stk = el('div', 'pkstack');
      const cw = el('div', 'pkcardwrap');
      for (let k = Math.min(3, Math.max(0, stack.length - 1)); k >= 1; k--) {
        const edge = el('i', 'pkedge');
        edge.style.transform = `translate(${k * 3}px, ${k * 2}px)`;
        cw.appendChild(edge);
      }
      const card = el('div', 'pkcard' + (top === null ? ' empty' : ''));
      card.dataset.stackTop = String(i);
      if (top !== null) {
        card.dataset.tile = String(top);
        tileFace(top).forEach((k) => card.appendChild(k));
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', `${s.name}'s top tile ${top}, ${coinsOf(top)} coin${coinsOf(top) === 1 ? '' : 's'}. ${stack.length} tile${stack.length === 1 ? '' : 's'}. Show their tiles`);
        card.tabIndex = 0;
      } else card.setAttribute('aria-hidden', 'true');
      cw.appendChild(card);
      stk.appendChild(cw);
      if (stack.length > 1) stk.appendChild(el('span', 'pkcount', `\u00D7${stack.length}`));
      wrap.appendChild(stk);
      card.addEventListener('click', () => { if (card.classList.contains('opt')) view.pick = Number(card.dataset.tile); else view.viewed = view.viewed === i ? null : i; this.render(ui, view, session, ctx); });
      ui.chips.appendChild(wrap);
    });
    ui.stackp.hidden = view.viewed === null;
    ui.stackp.innerHTML = '';
    if (view.viewed !== null) {
      const stack = view.stacks[view.viewed];
      ui.stackp.appendChild(el('span', null, `${view.seats[view.viewed].name}'s tiles${stack.length ? ' (top is last)' : ': none yet'}`));
      stack.forEach((n) => ui.stackp.appendChild(el('span', 'mini', `${n} ${THEME.coin.repeat(coinsOf(n))}`)));
    }

    // what the current selection would do (keep the dice, then maybe take a tile)
    const free = view.dice.filter((d) => d.state === 'free');
    const picking = phase === 'pick' && human;
    let pv = null; // { ids, face, count, add, total, options, freeLeft, bust }
    if (picking && view.sel !== null) {
      const ids = free.filter((d) => d.face === view.sel).map((d) => d.id);
      if (ids.length) {
        try {
          const next = apply(st, { type: 'SET_ASIDE', ids }, null).state;
          const decided = !next.over && next.current === st.current && next.turn.phase === 'decide';
          pv = {
            ids, face: view.sel, count: ids.length, add: faceValue(view.sel) * ids.length, total: st.turn.total + faceValue(view.sel) * ids.length,
            options: decided ? claimOptions(next) : [], freeLeft: decided ? next.dice.filter((d) => d.state === 'free').length : 0, bust: !decided,
          };
        } catch { pv = null; }
      }
    }
    // after a keep that is already done (only after a page reload mid-turn) the choice is simply the current options
    const resumeOpts = phase === 'decide' && human ? claimOptions(st) : [];
    const opts = pv ? pv.options : resumeOpts;
    const midOpts = opts.filter((x) => x.from === 'mid');
    const stealOpt = opts.find((x) => x.from !== 'mid') || null;
    if (!opts.some((x) => x.tile === view.pick)) view.pick = midOpts.length ? midOpts[midOpts.length - 1].tile : stealOpt ? stealOpt.tile : null;
    const chosen = opts.find((x) => x.tile === view.pick) || null;
    // a steal on offer: the top card of the player who can be robbed pulses (tap it to choose it)
    if (stealOpt) {
      const sc = ui.chips.querySelector(`.pkcard[data-stack-top="${stealOpt.from}"]`);
      if (sc && sc.dataset.tile) {
        sc.classList.add('opt');
        if (chosen && chosen.tile === stealOpt.tile) sc.classList.add('hot');
        sc.appendChild(el('em', 'pktag', 'STEAL'));
      }
    }

    // the tile row
    const nums = tileNumbers(o.tiles);
    ui.tiles.style.setProperty('--cols', String(nums.length / 2));
    ui.tiles.innerHTML = '';
    nums.forEach((n) => {
      const sv = view.tiles[n];
      const isOpt = sv === 'mid' && midOpts.some((x) => x.tile === n);
      const tile = el('div', 'pk' + (sv === 'down' ? ' down' : sv === 'mid' ? '' : ' gone') + (isOpt ? ' opt' : '') + (chosen && chosen.tile === n ? ' hot' : ''));
      if (sv === 'mid') {
        tileFace(n).forEach((k) => tile.appendChild(k));
        tile.setAttribute('role', isOpt ? 'button' : 'img');
        tile.setAttribute('aria-label', `Tile ${n}, ${coinsOf(n)} coin${coinsOf(n) === 1 ? '' : 's'}${isOpt ? ', you can take it' : ''}`);
        if (isOpt) { tile.tabIndex = 0; tile.addEventListener('click', () => { view.pick = n; this.render(ui, view, session, ctx); }); }
      } else tile.setAttribute('aria-hidden', 'true');
      tile.dataset.tile = String(n);
      ui.tiles.appendChild(tile);
    });
    this.drawFlight(ui, view, ctx);
    ui.banner.hidden = !view.banner;
    ui.banner.textContent = view.banner ? view.banner.text : '';
    ui.banner.className = 'banner' + (view.banner && view.banner.good ? ' hot' : '');

    // the dice you kept
    const kept = view.dice.filter((d) => d.state === 'kept').sort((a, b) => a.face - b.face);
    ui.keptTray.innerHTML = '';
    ui.keptTray.appendChild(el('h4', null, `Kept: total ${view.total}${o.mapNeeded === false ? '' : ` · ${THEME.map} ${view.map ? '✓' : '✗'}`}`));
    const krow = el('div', 'keptrow');
    kept.forEach((d) => krow.appendChild(renderDie(d.face, { danger: false, symbols: SYMBOLS })));
    if (!kept.length) krow.appendChild(el('span', 'none', 'Nothing kept yet'));
    ui.keptTray.appendChild(krow);

    // the dice you rolled: tap one to keep all the dice of that face
    ui.rollTray.innerHTML = '';
    ui.rollTray.appendChild(el('h4', null, 'Rolled'));
    ui.dice = el('div', 'dice pkdice');
    free.forEach((d) => {
      const taken = !ctx.busy && d.face > 0 && view.kept.includes(d.face); // shown only after the dice have settled
      const btn = el('button', 'dieBtn' + (view.sel !== null && d.face === view.sel ? ' sel' : '') + (taken ? ' taken' : ''));
      btn.disabled = !picking || taken || d.face === 0;
      btn.setAttribute('aria-pressed', String(view.sel !== null && d.face === view.sel));
      btn.setAttribute('aria-label', d.face === 0 ? 'Die, not rolled' : `Die showing ${d.face === MAP ? 'a map' : d.face}${taken ? ', already kept' : ''}`);
      btn.appendChild(renderDie(d.face === 0 ? null : d.face, { tumble: ctx.tumble && !ctx.reduced && view.rolled.includes(d.id), danger: false, symbols: SYMBOLS }));
      btn.addEventListener('click', () => { view.sel = d.face; view.pick = null; this.render(ui, view, session, ctx); });
      ui.dice.appendChild(btn);
    });
    ui.rollTray.appendChild(ui.dice);

    // what the selection does, and the steal choice
    let info = '';
    if (over) info = '';
    else if (cur.isBot) info = '';
    else if (ctx.busy) info = 'Rolling…';
    else if (phase === 'roll') info = 'Roll the 8 dice';
    else if (phase === 'pick') {
      info = pv
        ? `Keeping ${faceName(pv.face, pv.count)}: +${pv.add}, total ${pv.total}`
        : 'Tap a number to keep all of those dice';
    } else info = `Total ${view.total}`;
    ui.info.textContent = info;
    ui.info.classList.toggle('bad', !!(pv && pv.bust));
    ui.steal.hidden = !stealOpt;
    if (stealOpt) {
      const victim = view.seats[stealOpt.from].name;
      const on = chosen && chosen.tile === stealOpt.tile;
      ui.steal.textContent = on ? `Stealing ${stealOpt.tile} from ${victim} (tap to take a sea tile instead)` : `Steal ${stealOpt.tile} from ${victim} instead`;
      ui.steal.onclick = () => { view.pick = on && midOpts.length ? midOpts[midOpts.length - 1].tile : stealOpt.tile; this.render(ui, view, session, ctx); };
    }
    ui.hint.textContent = statusOverride(view, cur, over) || (over ? '' : cur.isBot ? `${cur.name} is thinking…` : '');

    // controls
    ui.controls.innerHTML = '';
    ui.controls.style.gridTemplateColumns = '';
    const btn = (label, cls, disabled, onClick, sub) => {
      const b = el('button', cls + (sub ? ' pair' : ''));
      b.appendChild(document.createTextNode(label));
      if (sub) b.appendChild(el('small', 'sub', sub));
      b.disabled = !!disabled;
      b.addEventListener('click', onClick);
      ui.controls.appendChild(b);
      return b;
    };
    const keepAct = pv ? { type: 'SET_ASIDE', ids: pv.ids } : null;
    if (phase === 'roll' || over) {
      btn('ROLL', 'btn-roll span2', !human || over, () => ctx.act([{ type: 'ROLL' }]));
    } else if (phase === 'pick') {
      const subKeep = pv ? `keep ${faceShort(pv.face)}` : 'tap a number first';
      if (pv && pv.bust) {
        btn('KEEP', 'btn-roll span2', !human, () => ctx.act([keepAct]), `${faceShort(pv.face)}: this ends your turn`);
      } else {
        btn('ROLL AGAIN', 'btn-roll', !(picking && pv && pv.freeLeft > 0), () => ctx.act([keepAct, { type: 'ROLL' }]), subKeep);
        const stealing = chosen && chosen.from !== 'mid';
        btn(chosen ? `${stealing ? 'STEAL' : 'TAKE'} ${chosen.tile}` : 'TAKE TILE', 'btn-bank', !(picking && pv && chosen), () => ctx.act([keepAct, { type: 'CLAIM', tile: chosen.tile }]), chosen ? `${subKeep}${stealing ? ` · from ${view.seats[chosen.from].name}` : ''}` : subKeep);
      }
    } else {
      btn('ROLL AGAIN', 'btn-roll', !(human && free.length), () => ctx.act([{ type: 'ROLL' }]));
      const stealing = chosen && chosen.from !== 'mid';
      btn(chosen ? `${stealing ? 'STEAL' : 'TAKE'} ${chosen.tile}` : 'TAKE TILE', 'btn-bank', !(human && chosen), () => ctx.act([{ type: 'CLAIM', tile: chosen.tile }]));
    }
  },

  // The cards that fly (Build Log 117): a tile taken from the sea flies to the taker's stack, a stolen tile flies from the victim's stack to the thief's, and in Rough seas the
  // lost tile flips face down in the sea and the player's top card flies back into the sea. The places are measured from the real elements; the destination is hidden
  // until the copy lands (CSS animation), and a redraw during a flight goes on from where it was (negative animation-delay).
  drawFlight(ui, view, ctx) {
    const f = view.fly;
    if (!f) return;
    const rp = parseFloat(document.documentElement.style.getPropertyValue('--rp')) || 1;
    const elapsed = Math.max(0, performance.now() - f.at);
    const stackOf = (seat) => ui.chips.querySelector(`.pkcard[data-stack-top="${seat}"]`);
    const seaOf = (n) => ui.tiles.querySelector(`.pk[data-tile="${n}"]`);
    const base = ui.table.getBoundingClientRect();
    const fly = (n, src, dst, delayS, durS) => { // a copy of tile n flies from src to dst, and dst stays hidden until it lands
      if (!src || !dst) return;
      dst.style.setProperty('--fdelay', `${delayS * rp * 1000 - elapsed}ms`);
      dst.style.setProperty('--fdur', `${durS * rp}s`);
      dst.classList.add('landing');
      if (ctx.reduced) { dst.classList.add('landing-reduced'); return; } // reduced motion: no flight, the card just appears
      const a = src.getBoundingClientRect();
      const b = dst.getBoundingClientRect();
      const copy = el('div', 'pkfly pk');
      tileFace(n).forEach((k) => copy.appendChild(k));
      copy.style.left = `${a.left - base.left}px`;
      copy.style.top = `${a.top - base.top}px`;
      copy.style.width = `${a.width}px`;
      copy.style.height = `${a.height}px`;
      copy.style.setProperty('--dx', `${b.left - a.left}px`);
      copy.style.setProperty('--dy', `${b.top - a.top}px`);
      copy.style.setProperty('--sx', String(b.width / a.width));
      copy.style.setProperty('--sy', String(b.height / a.height));
      copy.style.setProperty('--fdelay', `${delayS * rp * 1000 - elapsed}ms`);
      copy.style.setProperty('--fdur', `${durS * rp}s`);
      copy.setAttribute('aria-hidden', 'true');
      ui.table.appendChild(copy);
    };
    if (f.kind === 'take') fly(f.tile, seaOf(f.tile), stackOf(f.seat), 0, 0.8);
    else if (f.kind === 'steal') fly(f.tile, stackOf(f.from), stackOf(f.seat), 0, 0.8);
    else if (f.kind === 'rough') {
      if (f.turned !== null) {
        const t = seaOf(f.turned);
        if (t && !ctx.reduced) {
          const front = el('div', 'pkfront');
          tileFace(f.turned).forEach((k) => front.appendChild(k));
          front.style.setProperty('--fdelay', `${-elapsed}ms`);
          front.style.setProperty('--fdur', `${0.7 * rp}s`);
          t.appendChild(front);
          t.classList.add('flip');
          t.style.setProperty('--fdelay', `${-elapsed}ms`);
          t.style.setProperty('--fdur', `${0.7 * rp}s`);
        }
      }
      if (f.returned !== null) {
        fly(f.returned, stackOf(f.seat), seaOf(f.returned), ctx.reduced ? 0 : 0.7, 0.8);
        const back = seaOf(f.returned);
        if (back) back.classList.add('back');
      }
    }
  },

  reduce(view, ev, ctx) {
    const name = (s) => view.seats[s].name;
    let delay = 0;
    let tumble = false;
    let after = null;
    switch (ev.type) {
      case 'ROLLED':
        ev.dice.forEach((d) => { view.dice[d.id].face = d.face; });
        view.rolled = ev.dice.map((d) => d.id);
        view.sel = null;
        view.pick = null;
        view.banner = null;
        tumble = true;
        delay = ctx.reduced ? REVEAL_MS : SETTLE_MS; // nothing result-dependent shows until the dice have stopped and 0.25 s have passed
        after = `${name(ev.seat)} rolled ${ev.dice.map((d) => (d.face === MAP ? 'a map' : d.face)).join(', ')}`; // spoken once the dice have settled
        break;
      case 'SET_ASIDE':
        ev.ids.forEach((id) => { view.dice[id].state = 'kept'; });
        view.kept.push(ev.face);
        view.total = ev.total;
        view.map = ev.map;
        view.sel = null;
        view.pick = null;
        view.rolled = [];
        ctx.log(`${name(ev.seat)} kept ${faceName(ev.face, ev.ids.length)} (total ${ev.total})`);
        delay = ctx.reduced ? 100 : 350;
        break;
      case 'BANKED':
        if (ev.from !== 'mid') view.stacks[ev.from].pop();
        view.stacks[ev.seat].push(ev.tile);
        view.tiles[ev.tile] = ev.seat;
        if (ev.from !== 'mid') view.banner = { text: THEME.steal(ev.tile, name(ev.from)), good: true };
        else if (ev.amount >= 4) view.banner = { text: THEME.treasure, good: true };
        ctx.log(`${name(ev.seat)} took tile ${ev.tile}${ev.from !== 'mid' ? ` from ${name(ev.from)}` : ''}`);
        ctx.announce(`${name(ev.seat)} took tile ${ev.tile}${ev.from !== 'mid' ? ` from ${name(ev.from)}` : ''}`);
        view.fly = { kind: ev.from === 'mid' ? 'take' : 'steal', tile: ev.tile, seat: ev.seat, from: ev.from, at: performance.now() }; // the card flies (see drawFlight)
        delay = view.banner ? (ctx.reduced ? 500 : 1100) : ctx.reduced ? 300 : 900;
        break;
      case 'BUSTED':
        if (ev.turned !== null) view.tiles[ev.turned] = 'down';
        if (ev.returned !== null) { view.stacks[ev.seat].pop(); view.tiles[ev.returned] = 'mid'; }
        {
          // the banner says which tiles: the highest tile in the sea is lost and the player's top tile goes back to the sea
          const who = name(ev.seat);
          const parts = [];
          if (ev.turned !== null) parts.push(`Tile ${ev.turned} is lost.`);
          if (ev.returned !== null) parts.push(`${who === 'You' ? 'Your' : `${who}'s`} tile ${ev.returned} goes back to the sea.`);
          view.banner = { text: parts.length ? `Rough seas! ${parts.join(' ')}` : THEME.bust };
          ctx.announce(`${who} failed to take a tile.${parts.length ? ` ${parts.join(' ')}` : ''}`);
        }
        ctx.log(`${name(ev.seat)} failed${ev.turned !== null ? `: tile ${ev.turned} is lost` : ''}${ev.returned !== null ? `, tile ${ev.returned} goes back` : ''}`);
        view.fly = { kind: 'rough', turned: ev.turned, returned: ev.returned, seat: ev.seat, at: performance.now() };
        ctx.vibrate();
        delay = ctx.reduced ? 1200 : 3000; // twice as long as before (the user could not read it)
        break;
      case 'TURN_ENDED':
        view.banner = null;
        view.fly = null;
        view.seats[ev.seat].turns += 1;
        break;
      case 'TURN_STARTED':
        view.current = ev.seat;
        view.dice.forEach((d) => { d.face = 0; d.state = 'free'; });
        view.total = 0;
        view.map = false;
        view.kept = [];
        view.rolled = [];
        view.sel = null;
        view.pick = null;
        delay = 200;
        break;
      case 'GAME_OVER':
        view.banner = { text: THEME.win, good: true };
        delay = ctx.reduced ? 200 : 600;
        break;
      default:
        break;
    }
    return { delay, tumble, after };
  },
};
