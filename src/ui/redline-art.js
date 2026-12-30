// Redline art: the user's formula car (docs/art/formula-car.svg, drawn once as a sprite and reused for every car, its player colour set by the CSS variable --car),
// the sample track (docs/art/sample-track.svg) with the maths to put a space on it, and the winner's trophy. No game rules here.
import { LENGTH, CORNERS } from '../games/redline.js';

export const CAR_VIEWBOX = '296 64 408 868'; // the car, nose pointing down
export const CAR_W = 408;
export const CAR_H = 868;
export const CAR_CX = 500;
export const CAR_CY = 498;
const CAR_DEFS = '<linearGradient id="rlc-visor-grad" gradientUnits="userSpaceOnUse" x1="468" y1="0" x2="532" y2="0"><stop offset="0" stop-color="#1f4fa3" /><stop offset="1" stop-color="#0a1740" /></linearGradient><clipPath id="rlc-helmet-clip"><path d="M 468,424 C 468,397 482,384 500,384 C 518,384 532,397 532,424 C 532,451 518,470 500,470 C 482,470 468,451 468,424 Z" /></clipPath>';
const CAR_INNER = ' <g><g><path class="rlc-o rlc-dg" d="M 401,184 L 491,158 L 493,167 L 401,197 Z" /><path class="rlc-o rlc-dg" d="M 401,199 L 485,193 L 485,205 L 401,209 Z" /><path class="rlc-o rlc-dg" d="M 401,216 L 474,237 L 468,246 L 401,226 Z" /><path class="rlc-o rlc-dg" d="M 401,228 L 456,261 L 448,268 L 401,238 Z" /></g><g><path class="rlc-o rlc-dg" d="M 599,184 L 509,158 L 507,167 L 599,197 Z" /><path class="rlc-o rlc-dg" d="M 599,199 L 515,193 L 515,205 L 599,209 Z" /><path class="rlc-o rlc-dg" d="M 599,216 L 526,237 L 532,246 L 599,226 Z" /><path class="rlc-o rlc-dg" d="M 599,228 L 544,261 L 552,268 L 599,238 Z" /></g></g><g><g><path class="rlc-o rlc-blk" d=" M 332,144 C 356,144 378,144 391,148 C 399,151 402,162 402,182 L 402,240 C 402,258 398,269 389,272 C 374,275 352,275 330,273 C 314,272 308,262 305,240 C 302,216 303,186 308,165 C 312,149 320,144 332,144 Z" /><path class="rlc-l rlc-tl" d="M 395,154 C 392,185 391,232 395,264" /></g><g><path class="rlc-o rlc-blk" d=" M 668,144 C 644,144 622,144 609,148 C 601,151 598,162 598,182 L 598,240 C 598,258 602,269 611,272 C 626,275 648,275 670,273 C 686,272 692,262 695,240 C 698,216 697,186 692,165 C 688,149 680,144 668,144 Z" /><path class="rlc-l rlc-tl" d="M 605,154 C 608,185 609,232 605,264" /></g></g><g><path class="rlc-o" d="M 490,136 L 510,136 L 508,160 L 492,160 Z" /><path class="rlc-o rlc-pc" d="M 407,74 L 593,74 L 593,103 L 407,103 Z" /><path class="rlc-o rlc-pc" d="M 407,103 L 593,103 L 593,139 L 407,139 Z" /><path class="rlc-l" d="M 500,99 L 501,119" /><path class="rlc-o rlc-blk" d=" M 404,72 L 409,72 L 412,170 C 412,175 408,176 406,170 L 402,135 L 404,72 Z" /><path class="rlc-o rlc-blk" d=" M 596,72 L 591,72 L 588,170 C 588,175 592,176 594,170 L 598,135 L 596,72 Z" /></g><g><g><path class="rlc-o rlc-dg" d="M 381,712 L 452,654 L 457,664 L 381,722 Z" /><path class="rlc-o rlc-dg" d="M 381,715 L 459,688 L 462,698 L 381,726 Z" /><path class="rlc-o rlc-dg" d="M 381,719 L 465,730 L 465,741 L 381,729 Z" /><path class="rlc-o rlc-dg" d="M 389,745 L 465,768 L 465,778 L 387,755 Z" /><path class="rlc-o rlc-yl" d="M 382,732 L 395,732 L 395,776 L 382,776 Z" /></g><g><path class="rlc-o rlc-dg" d="M 619,712 L 548,654 L 543,664 L 619,722 Z" /><path class="rlc-o rlc-dg" d="M 619,715 L 541,688 L 538,698 L 619,726 Z" /><path class="rlc-o rlc-dg" d="M 619,719 L 535,730 L 535,741 L 619,729 Z" /><path class="rlc-o rlc-dg" d="M 611,745 L 535,768 L 535,778 L 613,755 Z" /><path class="rlc-o rlc-yl" d="M 618,732 L 605,732 L 605,776 L 618,776 Z" /></g></g><g><g><path class="rlc-o rlc-blk" d=" M 336,681 C 350,680 364,681 372,684 C 379,687 383,698 383,718 L 383,766 C 383,784 378,793 368,795 C 355,797 341,796 330,794 C 320,791 315,779 315,758 L 315,716 C 315,693 322,682 336,681 Z" /><path class="rlc-l rlc-tl" d="M 376,690 C 374,720 374,760 377,788" /></g><g><path class="rlc-o rlc-blk" d=" M 664,681 C 650,680 636,681 628,684 C 621,687 617,698 617,718 L 617,766 C 617,784 622,793 632,795 C 645,797 659,796 670,794 C 680,791 685,779 685,758 L 685,716 C 685,693 678,682 664,681 Z" /><path class="rlc-l rlc-tl" d="M 624,690 C 626,720 626,760 623,788" /></g></g><g><path class="rlc-o rlc-pc" d=" M 480,224 C 464,234 446,258 430,278 C 424,284 416,288 410,278 L 409,248 C 409,241 402,240 393,245 L 378,255 C 375,268 375,295 375,332 C 375,375 367,418 367,458 C 367,498 379,532 400,558 C 414,574 429,587 441,596 L 559,596 C 571,587 586,574 600,558 C 621,532 633,498 633,458 C 633,418 625,375 625,332 C 625,295 625,268 622,255 L 607,245 C 598,240 591,241 591,248 L 590,278 C 584,288 576,284 570,278 C 554,258 536,234 520,224 Z" /><path class="rlc-l" d=" M 483,228 C 452,272 428,332 426,412" /><path class="rlc-l" d=" M 517,228 C 548,272 572,332 574,412" /><path class="rlc-i" d=" M 392,512 C 386,515 385,524 391,534 C 400,550 417,566 436,576 C 441,562 440,542 434,522 C 424,515 405,509 392,512 Z" /><path class="rlc-i" d=" M 608,512 C 614,515 615,524 609,534 C 600,550 583,566 564,576 C 559,562 560,542 566,522 C 576,515 595,509 608,512 Z" /></g><g><path class="rlc-o rlc-pc" d=" M 493,144 L 507,144 C 514,162 522,190 521,220 C 520,252 511,278 500,298 C 489,278 480,252 479,220 C 478,190 486,162 493,144 Z" /><path class="rlc-l" d="M 500,148 L 500,258" /><path class="rlc-o rlc-blk" d=" M 482,354 C 485,326 490,298 500,294 C 510,298 515,326 518,354 Z" /><path class="rlc-l" d=" M 465,297 C 456,304 456,326 466,342 C 471,350 478,358 488,361" /><path class="rlc-l" d=" M 476,312 C 474,326 474,342 477,354" /><path class="rlc-l" d=" M 535,297 C 544,304 544,326 534,342 C 529,350 522,358 512,361" /><path class="rlc-l" d=" M 524,312 C 526,326 526,342 523,354" /><path class="rlc-o" d=" M 485,346 L 491,348 L 484,383 C 483,386 477,385 478,381 Z" /><path class="rlc-o" d=" M 515,346 L 509,348 L 516,383 C 517,386 523,385 522,381 Z" /></g><g><path class="rlc-o rlc-pc" d=" M 432,510 L 568,510 C 562,576 551,648 541,718 C 535,758 534,804 532,846 C 529,894 522,926 500,926 C 478,926 471,894 468,846 C 466,804 465,758 459,718 C 449,648 438,576 432,510 Z" /><path class="rlc-l" d="M 476,727 C 492,724 508,724 524,727" /><path class="rlc-l" d="M 465,763 C 476,748 488,749 500,749 C 512,749 524,748 535,763" /><path class="rlc-ot" d="M 498,604 L 502,604 L 501,636 L 499,636 Z" /><ellipse class="rlc-ot" cx="486" cy="898" rx="3" ry="4" /><ellipse class="rlc-ot" cx="514" cy="898" rx="3" ry="4" /></g><g><path class="rlc-o" d=" M 428,415 C 433,407 446,408 456,412 L 544,412 C 554,408 567,407 572,415 L 570,490 C 562,530 551,558 542,580 C 539,583 534,581 533,576 C 512,584 488,584 467,576 C 466,581 461,583 458,580 C 449,558 438,530 430,490 Z" /><path class="rlc-o rlc-dg" d=" M 455,412 L 458,524 C 460,554 466,574 470,578 L 530,578 C 534,574 540,554 542,524 L 545,412 Z" /><g><path class="rlc-o rlc-lg" d=" M 465,508 L 465,460 C 465,450 475,442 486,442 L 514,442 C 525,442 535,450 535,460 L 535,508 Z" /><path class="rlc-o rlc-dg" d=" M 454,522 C 456,506 476,498 500,498 C 524,498 544,506 546,522 L 546,536 L 454,536 Z" /><path class="rlc-o rlc-bl" d=" M 453,536 C 457,524 476,521 500,521 C 524,521 543,524 547,536 L 541,562 C 526,554 474,554 459,562 Z" /><path class="rlc-o rlc-pc" d="M 490,551 C 495,546 505,546 510,551 L 506,568 C 502,571 498,571 494,568 Z" /><path class="rlc-o rlc-dg" d="M 493,522 C 495,515 505,515 507,522 Z" /></g><g><path class="rlc-o rlc-pc" d=" M 468,424 C 468,397 482,384 500,384 C 518,384 532,397 532,424 C 532,451 518,470 500,470 C 482,470 468,451 468,424 Z" /><path class="rlc-l" d=" M 470,414 C 478,398 489,394 500,394 C 511,394 522,398 530,414" /><path class="rlc-dg" clip-path="url(#rlc-helmet-clip)" d=" M 460,414 L 470,414 C 478,398 489,394 500,394 C 511,394 522,398 530,414 L 540,414 L 540,370 L 460,370 Z" /><path class="rlc-vz" clip-path="url(#rlc-helmet-clip)" d=" M 460,430 L 469,430 C 481,440 519,440 531,430 L 540,430 L 540,454 L 524,454 C 514,464 486,464 476,454 L 460,454 Z" /><path class="rlc-l" d=" M 469,430 C 481,440 519,440 531,430" /><path class="rlc-l" d=" M 476,454 C 486,464 514,464 524,454" /></g></g><g><g><path class="rlc-o rlc-dg" d="M 434,501 L 440,501 L 449,520 L 442,523 Z" /><path class="rlc-o rlc-dg" d=" M 402,489 C 402,486 405,485 409,486 L 436,492 C 440,493 442,497 440,501 L 437,507 C 435,510 431,510 426,509 L 405,503 C 402,502 401,499 402,489 Z" /></g><g><path class="rlc-o rlc-dg" d="M 566,501 L 560,501 L 551,520 L 558,523 Z" /><path class="rlc-o rlc-dg" d=" M 598,489 C 598,486 595,485 591,486 L 564,492 C 560,493 558,497 560,501 L 563,507 C 565,510 569,510 574,509 L 595,503 C 598,502 599,499 598,489 Z" /></g></g><g><g><path class="rlc-o rlc-pc" d=" M 332,794 L 422,799 C 438,814 452,824 467,824 L 473,880 L 332,835 Z" /><path class="rlc-o rlc-pc" d=" M 332,835 L 473,880 L 480,916 L 332,882 Z" /><path class="rlc-o rlc-blk" d=" M 329,787 L 335,787 L 335,882 C 335,887 328,887 327,881 L 329,787 Z" /></g><g><path class="rlc-o rlc-pc" d=" M 668,794 L 578,799 C 562,814 548,824 533,824 L 527,880 L 668,835 Z" /><path class="rlc-o rlc-pc" d=" M 668,835 L 527,880 L 520,916 L 668,882 Z" /><path class="rlc-o rlc-blk" d=" M 671,787 L 665,787 L 665,882 C 665,887 672,887 673,881 L 671,787 Z" /></g></g> ';
export const CAR_SPRITE = `<defs>${CAR_DEFS}</defs><symbol id="rl-car" viewBox="${CAR_VIEWBOX}" overflow="visible">${CAR_INNER}</symbol>`;

// The class names used inside the car (prefixed so they never touch the rest of the app).
const CAR_CSS = `
.rlc-o{fill:#fff;stroke:#0a0a0a;stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round}
.rlc-ot{fill:#fff;stroke:#0a0a0a;stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round}
.rlc-l{fill:none;stroke:#0a0a0a;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}
.rlc-i{fill:#0a0a0a;stroke:#0a0a0a;stroke-width:2;stroke-linejoin:round}
.rlc-pc{fill:var(--car,#e5484d)}
.rlc-blk{fill:#0a0a0a}
.rlc-dg{fill:#4a4d57}
.rlc-lg{fill:#b9bcc2}
.rlc-bl{fill:#3b8fe0}
.rlc-yl{fill:#f5c518}
.rlc-vz{fill:url(#rlc-visor-grad);stroke:none}
.rlc-tl{stroke:#4a4d57}`;

// ---- The sample track: one closed path along the middle of the road (viewBox 600 x 510, the road is 44 wide) ----
export const TRACK_W = 600;
export const TRACK_H = 510;
export const TRACK_D = 'M 100,50 L 504,50 A 52,52 0 0,1 556,102 L 556,410 A 54,54 0 0,1 448,410 L 448,228 A 54,54 0 0,0 340,228 A 54,54 0 0,1 232,228 A 54,54 0 0,0 124,228 L 124,302 A 54,54 0 0,0 178,356 L 256,356 A 54,54 0 0,1 256,464 L 100,464 A 52,52 0 0,1 48,412 L 48,102 A 52,52 0 0,1 100,50 Z';
// The same path as a list: ['L', x, y] or ['A', radius, sweep, x, y].
const SEGS = [['L', 504, 50], ['A', 52, 1, 556, 102], ['L', 556, 410], ['A', 54, 1, 448, 410], ['L', 448, 228], ['A', 54, 0, 340, 228], ['A', 54, 1, 232, 228], ['A', 54, 0, 124, 228], ['L', 124, 302], ['A', 54, 0, 178, 356], ['L', 256, 356], ['A', 54, 1, 256, 464], ['L', 100, 464], ['A', 52, 1, 48, 412], ['L', 48, 102], ['A', 52, 1, 100, 50]];

const TAU = Math.PI * 2;
const parts = [];
let total = 0;
(function build() {
  let x = 100;
  let y = 50;
  for (const s of SEGS) {
    if (s[0] === 'L') {
      const len = Math.hypot(s[1] - x, s[2] - y);
      parts.push({ type: 'L', x1: x, y1: y, ux: (s[1] - x) / len, uy: (s[2] - y) / len, len, start: total });
      total += len;
      x = s[1];
      y = s[2];
    } else {
      const [, r, sweep, x2, y2] = s;
      const dx = x2 - x;
      const dy = y2 - y;
      const c = Math.hypot(dx, dy);
      const h = Math.sqrt(Math.max(0, r * r - (c * c) / 4));
      const mx = (x + x2) / 2;
      const my = (y + y2) / 2;
      const ux = -dy / c;
      const uy = dx / c;
      for (const sg of [1, -1]) { // the centre is the one from which the turn of this sweep is 180 degrees or less
        const cx = mx + sg * h * ux;
        const cy = my + sg * h * uy;
        const a1 = Math.atan2(y - cy, x - cx);
        const a2 = Math.atan2(y2 - cy, x2 - cx);
        let d = sweep ? a2 - a1 : a1 - a2;
        d = ((d % TAU) + TAU) % TAU;
        if (d <= Math.PI + 1e-6) {
          const len = r * d;
          parts.push({ type: 'A', cx, cy, r, a1, delta: sweep ? d : -d, len, start: total });
          total += len;
          break;
        }
      }
      x = x2;
      y = y2;
    }
  }
})();
export const TRACK_LENGTH = total;
export const SPACE_LEN = total / LENGTH; // the average length of a space (the real spaces differ a little: 37 to 52 units)
export const CAR_LEN = 40; // the car is drawn a little shorter than the shortest spaces
export const START_D = 359; // where the checkered line is along the path (the line is on the top straight at x 459, on the edge of a space)

// The 62 spaces, in order from the line: [first path segment, how many spaces]. The road is cut at the exact ends of every turn, so a corner starts and ends where the road is
// heading straight up, down, left or right; a straight is cut into equal spaces. A 90 degree turn is 2 spaces, a 180 degree turn 4.
const RUNS = [['line', 1], [1, 2], [2, 7], [3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [8, 2], [9, 2], [10, 2], [11, 4], [12, 3], [13, 2], [14, 7], [15, 2], ['start', 8]];
export const EDGES = [START_D]; // EDGES[p] is where space p ends (EDGES[0] is the line); space p covers EDGES[p-1] to EDGES[p]
(function edges() {
  for (const [seg, n] of RUNS) {
    const a = EDGES[EDGES.length - 1];
    const b = seg === 'line' ? parts[0].start + parts[0].len : seg === 'start' ? START_D + total : parts[seg].start + parts[seg].len;
    for (let k = 1; k <= n; k++) EDGES.push(a + ((b - a) * k) / n);
  }
})();

// The point on the path `d` units from its start (it wraps around), and the way the road is heading there (radians, screen coordinates).
export function pointAt(d) {
  d = ((d % total) + total) % total;
  let p = parts[parts.length - 1];
  for (const q of parts) if (d < q.start + q.len) { p = q; break; }
  const t = d - p.start;
  if (p.type === 'L') return { x: p.x1 + p.ux * t, y: p.y1 + p.uy * t, a: Math.atan2(p.uy, p.ux) };
  const ang = p.a1 + (p.delta / p.len) * t;
  return { x: p.cx + p.r * Math.cos(ang), y: p.cy + p.r * Math.sin(ang), a: ang + (p.delta > 0 ? Math.PI / 2 : -Math.PI / 2) };
}
// Where space `p` is on the path (space 1 is the first after the line, space 62 the last before it; 0 and below are the grid behind the line, 63 is past the line).
export function spaceDist(p) {
  const lap = Math.floor((p - 1) / LENGTH);
  const r = p - lap * LENGTH;
  return (EDGES[r - 1] + EDGES[r]) / 2 + lap * total;
}
export const spacePoint = (p) => pointAt(spaceDist(p));
// The stretch of path a corner covers: [start, end] in distance.
export const cornerRange = (k) => [EDGES[CORNERS[k][0] - 1], EDGES[CORNERS[k][1]]];

// The road, drawn as strokes along the path (so it scales), the white centre marks, the corner overlays and the checkered line. The class names are `rlt-*` (theme.css).
const CENTER_MARKS = '<line x1="178" y1="50" x2="206" y2="50"/><line x1="228" y1="50" x2="256" y2="50"/><line x1="280" y1="50" x2="308" y2="50"/><line x1="332" y1="50" x2="360" y2="50"/><line x1="382" y1="50" x2="410" y2="50"/><path d="M 124,50 L 100,50 A 52,52 0 0,0 48,102 L 48,132"/><path d="M 462,50 L 504,50 A 52,52 0 0,1 556,102 L 556,132"/><line x1="556" y1="258" x2="556" y2="286"/><line x1="556" y1="308" x2="556" y2="336"/><line x1="556" y1="358" x2="556" y2="384"/><path d="M 556,384 L 556,410 A 54,54 0 0,1 448,410"/><line x1="448" y1="258" x2="448" y2="282"/><path d="M 448,228 A 54,54 0 0,0 340,228 A 54,54 0 0,1 232,228 A 54,54 0 0,0 124,228"/><path d="M 124,302 A 54,54 0 0,0 178,356"/><path d="M 228,356 L 256,356 A 54,54 0 0,1 256,464 L 228,464"/><path d="M 128,464 L 100,464 A 52,52 0 0,1 48,412 L 48,384"/>';
const CHECKER = '<g transform="translate(452.5,28)"><rect x="0" y="6.3" width="6.5" height="6.3"/><rect x="0" y="18.9" width="6.5" height="6.3"/><rect x="0" y="31.5" width="6.5" height="6.3"/><rect x="6.5" y="0" width="6.5" height="6.3"/><rect x="6.5" y="12.6" width="6.5" height="6.3"/><rect x="6.5" y="25.2" width="6.5" height="6.3"/><rect x="6.5" y="37.8" width="6.5" height="6.3"/></g>';
export function trackMarkup() {
  const corners = CORNERS.map((_, k) => {
    const [a, b] = cornerRange(k);
    return `<path class="rlt-corner" d="${TRACK_D}" stroke-dasharray="${(b - a).toFixed(2)} ${(total + 10).toFixed(2)}" stroke-dashoffset="${(-a).toFixed(2)}"/>`;
  }).join('');
  const cuts = [];
  CORNERS.forEach((_, k) => {
    const r = cornerRange(k);
    for (const d of r) if (!cuts.some((c) => Math.abs(c - d) < 0.01)) cuts.push(d);
  });
  const cutLines = cuts.map((d) => {
    const q = pointAt(d);
    const nx = Math.cos(q.a + Math.PI / 2) * 16.5;
    const ny = Math.sin(q.a + Math.PI / 2) * 16.5;
    return `<line x1="${(q.x - nx).toFixed(1)}" y1="${(q.y - ny).toFixed(1)}" x2="${(q.x + nx).toFixed(1)}" y2="${(q.y + ny).toFixed(1)}"/>`;
  }).join('');
  return `<defs><path id="rlt-path" d="${TRACK_D}"/></defs>`
    + '<rect class="rlt-grass" width="600" height="510"/>'
    + '<use href="#rlt-path" class="rlt-shoulder"/><use href="#rlt-path" class="rlt-edge"/><use href="#rlt-path" class="rlt-road"/>'
    + `<g class="rlt-corners">${corners}</g><g class="rlt-cuts">${cutLines}</g>`
    + `<g class="rlt-marks">${CENTER_MARKS}</g><g class="rlt-check">${CHECKER}</g>`;
}

// ---- The winner's trophy (the cup has a band in the winner's colour, --tc) ----
export function trophyMarkup() {
  return '<svg class="rltrophy" viewBox="0 0 100 110" role="img" aria-label="Trophy" xmlns="http://www.w3.org/2000/svg">'
    + '<defs><clipPath id="rlt-cup"><path d="M22 14H78V44C78 62 66 74 50 74C34 74 22 62 22 44Z"/></clipPath></defs>'
    + '<path d="M22 24H9C9 42 15 52 29 56" fill="none" stroke="#92400e" stroke-width="9" stroke-linecap="round"/><path d="M22 24H9C9 42 15 52 29 56" fill="none" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>'
    + '<path d="M78 24H91C91 42 85 52 71 56" fill="none" stroke="#92400e" stroke-width="9" stroke-linecap="round"/><path d="M78 24H91C91 42 85 52 71 56" fill="none" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>'
    + '<path d="M22 14H78V44C78 62 66 74 50 74C34 74 22 62 22 44Z" fill="#fbbf24"/>'
    + '<g clip-path="url(#rlt-cup)"><rect x="20" y="30" width="60" height="14" fill="var(--tc,#e5484d)"/><path d="M30 18V44C30 54 36 62 44 66" fill="none" stroke="#fde68a" stroke-width="5" stroke-linecap="round"/></g>'
    + '<path d="M22 14H78V44C78 62 66 74 50 74C34 74 22 62 22 44Z" fill="none" stroke="#92400e" stroke-width="3.5" stroke-linejoin="round"/>'
    + '<rect x="43" y="74" width="14" height="14" fill="#f59e0b" stroke="#92400e" stroke-width="3.5" stroke-linejoin="round"/>'
    + '<path d="M28 88H72V102H28Z" fill="#b45309" stroke="#78350f" stroke-width="3.5" stroke-linejoin="round"/><rect x="38" y="93" width="24" height="5" rx="1.5" fill="#fde68a"/>'
    + '</svg>';
}

// Writes the car sprite and the car classes into the page once.
export function ensureRedlineArt() {
  if (typeof document === 'undefined' || document.getElementById('redline-art-css')) return;
  const st = document.createElement('style');
  st.id = 'redline-art-css';
  st.textContent = CAR_CSS;
  document.head.appendChild(st);
  const sp = document.createElement('div');
  sp.id = 'redline-sprite';
  sp.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  sp.setAttribute('aria-hidden', 'true');
  sp.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0">${CAR_SPRITE}</svg>`;
  document.body.appendChild(sp);
}

// Build Logs 134, 135 and 137: the track, the collision die and the shared spaces changed, so a Redline game saved by an older version is cleared once.
(function dropOldTrackSave() {
  try {
    if (typeof localStorage === 'undefined' || localStorage.getItem('diceverse:redline:track') === '4') return;
    localStorage.removeItem('diceverse:redline:save');
    localStorage.setItem('diceverse:redline:track', '4');
  } catch { /* storage may be blocked */ }
})();
