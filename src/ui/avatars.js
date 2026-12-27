// Player avatars are SVG parts objects (see ./avatar/avatar-core.js). This file keeps what the game shell needs around them: the stored avatar without the name,
// the seat colours (a player's Favorite is the player's colour), the tiny head tile that goes in front of a name, and the helpers for bot faces (a bot still
// shows its emoji).
import { AI_ROSTER } from '../ai/roster.js';
import { FAVORITES, cleanAvatar, avatarTinySVG } from './avatar/avatar-core.js';

export const PLAIN_FACE = '\u{1F464}'; // the plain 👤: shown only where a seat has no avatar and is not a bot
export const FAVORITE_KEYS = Object.keys(FAVORITES);
export const TINY_EM = 1.25; // the tiny head is this many times the text size: about the size the emoji faces had (the one number to change to make heads bigger)
export const DEFAULT_AVATAR = { age: 'none', style: 'none', tone: 0, hair: 'bald', hairColor: 'brown', beard: 'none', favorite: 'none' }; // not chosen yet

// The stored look of a player: the parts without the name. Anything that is not a new-style avatar (an old emoji `look` save has no `favorite`) opens as not chosen.
// `taken` are the Favorites of other players: a chosen look that has one of them gets a free one.
export function cleanLook(a, taken) {
  if (!a || typeof a !== 'object' || typeof a.favorite !== 'string') return { ...DEFAULT_AVATAR };
  const { name, ...look } = cleanAvatar(a, taken || []); // eslint-disable-line no-unused-vars
  return look;
}

// The colours of the seats from their avatars (a list of looks). A player's Favorite is their colour; a player with none takes the first colour nobody has.
export function seatColorsFor(looks) {
  const used = new Set(looks.map((a) => a && a.favorite).filter((f) => FAVORITES[f]));
  return looks.map((a) => {
    if (a && FAVORITES[a.favorite]) return FAVORITES[a.favorite];
    const key = FAVORITE_KEYS.find((k) => !used.has(k)) || FAVORITE_KEYS[0];
    used.add(key);
    return FAVORITES[key];
  });
}
// Colours for `count` seats in a game against bots: seat 0 gets your Favorite (the first colour when you have none), the bots take the remaining colours in palette order.
export function seatColors(count, mineLook) {
  const fav = mineLook && FAVORITES[mineLook.favorite] ? mineLook.favorite : FAVORITE_KEYS[0];
  const rest = FAVORITE_KEYS.filter((k) => k !== fav);
  return Array.from({ length: count }, (_, i) => FAVORITES[i === 0 ? fav : rest[i - 1]]);
}

// The tiny head tile of a human seat as an element (static, the size of the surrounding text).
export function tinyHead(look) {
  const wrap = document.createElement('span');
  wrap.className = 'tinyhead';
  wrap.innerHTML = avatarTinySVG(cleanLook(look), { size: `${TINY_EM}em`, label: null });
  return wrap;
}
// A seat's face as a node: the tiny head for a person, the emoji for a bot. `seat.avatar` is the look of a person; `seat.face` is the emoji a view got from the shell.
export function faceNode(seat) {
  if (seat && !seat.isBot) return tinyHead(seat.avatar);
  const t = document.createElement('span');
  t.textContent = (seat && seat.face) || '\u{1F916}';
  return t;
}
// A label with the face first: <span class=cls>[face] text</span>.
export function faceLabel(seat, cls, text) {
  const n = document.createElement('span');
  if (cls) n.className = cls;
  n.append(faceNode(seat), document.createTextNode(` ${text}`));
  return n;
}

// Keep a typed name valid: trimmed, single spaces, at most 12 characters, empty means "You".
export function cleanName(raw) {
  const n = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim().slice(0, 12).trim();
  return n || 'You';
}

// A seat is "me" (shown as "Your turn", "You win") only when exactly one human plays. Older saves have no flag, so the
// name "You" still counts.
export const isMe = (seat) => !!seat && (seat.me === true || (seat.me === undefined && seat.name === 'You'));

// The roster id of a bot seat. Older saves have no botId, so the old name is matched to the roster.
const OLD_NAMES = { Pip: 'pip', Dottie: 'dottie', Rook: 'chance', Mabel: 'nat', Juno: 'alea', Fitch: 'snake' };
export function botIdOf(seat) {
  if (!seat || !seat.isBot) return null;
  if (seat.botId && AI_ROSTER[seat.botId]) return seat.botId;
  const byName = Object.values(AI_ROSTER).find((b) => b.name === seat.name);
  return byName ? byName.id : OLD_NAMES[seat.name] || null;
}

// Can this phone draw the emoji as one glyph? (older phones draw a 2020 emoji as two). Cached; true if we cannot tell.
const drawable = {};
export function canDraw(emoji) {
  if (emoji in drawable) return drawable[emoji];
  let ok = true;
  try {
    const parts = Array.from(emoji).filter((c) => c !== '‍');
    if (parts.length > 1 && emoji.includes('‍') && typeof document !== 'undefined') {
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = '40px sans-serif';
      const whole = ctx.measureText(emoji).width;
      const split = parts.reduce((a, c) => a + ctx.measureText(c).width, 0);
      ok = whole < split * 0.9;
    }
  } catch { ok = true; }
  drawable[emoji] = ok;
  return ok;
}

// The face a seat shows right now. `mood` only matters for the bots that change face.
export function faceFor(seat, mood) {
  const id = botIdOf(seat);
  if (id) {
    const bot = AI_ROSTER[id];
    const m = mood && bot.moods[mood];
    if (m && m.emoji) return m.fallback && !canDraw(m.emoji) ? m.fallback : m.emoji;
    return bot.defaultEmoji;
  }
  if (seat && seat.isBot) return '\u{1F916}';
  return PLAIN_FACE; // a person's face is the SVG head (faceNode), not an emoji
}

// The status text that replaces a view's normal turn line while a bot is thinking (talk now shows in a speech bubble).
export function statusOverride(view, cur, over) {
  if (!over && cur && cur.isBot) {
    const t = view.thinking;
    if (t) return t.startsWith(cur.name) ? t : `${cur.name}: ${t}`;
    return `${cur.name} is thinking\u2026`;
  }
  return null;
}
