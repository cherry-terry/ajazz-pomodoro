// Pomodoro faces: keys 144x144 and horizontal screens (200x100 Stream Deck +, 176x112 AKP05).
// All text is drawn as outlines, so the font looks the same in every renderer. No rgba(), filters or patterns.
(function (g) {
  const F = typeof module !== 'undefined' ? require('./font.js') : g.FONT;
  const INK = '#0b0b0b', GREY = '#c8c9cb';
  // on = colour field, off = the part of the field that has already run out, dim = faded ink on the field
  const PHASE = {
    focus: { name: 'Focus', on: '#ff3318', off: '#d6240c', dim: '#a81e0c' },
    short: { name: 'Break', on: '#ffd600', off: '#e3b800', dim: '#a68b00' },
    long: { name: 'Rest', on: '#ff8a1c', off: '#e07008', dim: '#a85608' }
  };
  const p2 = (n) => String(n).padStart(2, '0');
  const mm = (s) => Math.floor(Math.ceil(s) / 60), ss = (s) => Math.ceil(s) % 60;
  const n1 = (v) => +v.toFixed(2);

  function width(s, size, f) { let w = 0; for (const c of String(s)) w += (F[f][c] || [300])[0]; return w * size / 1000; }
  function text(s, x, y, size, fill, f = 'txt', anchor = 0) { // anchor 0 left, .5 centre, 1 right; y = baseline
    let cx = 0, out = ''; const k = size / 1000; x -= width(s, size, f) * anchor;
    for (const c of String(s)) { const q = F[f][c]; if (!q) { cx += 300; continue; } if (q[1]) out += `<path transform="translate(${n1(x + cx * k)} ${n1(y)}) scale(${n1(k * 1000) / 1000} ${-n1(k * 1000) / 1000})" d="${q[1]}"/>`; cx += q[0]; }
    return `<g fill="${fill}">${out}</g>`;
  }
  const CORNER = 10; // about 8 pixels on the device; black pieces over the corners, because clipPath is not reliable there
  const corners = (w, h, r) => `<path d="M0 0H${r}Q0 0 0 ${r}ZM${w} 0V${r}Q${w} 0 ${w - r} 0ZM${w} ${h}H${w - r}Q${w} ${h} ${w} ${h - r}ZM0 ${h}V${h - r}Q0 ${h} ${r} ${h}Z" fill="#000000"/>`;
  const svg0 = (s, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">${body}</svg>`;
  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}${corners(w, h, CORNER)}</svg>`;
  const rect = (x, y, w, h, fill, r = 0) => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" fill="${fill}"/>`;

  // colours for the current state
  function look(o) {
    const p = PHASE[o.phase];
    if (o.state === 'done') return o.blink ? { bg: INK, off: INK, ink: p.on, dim: p.on, hot: p.on } : { bg: p.on, off: p.on, ink: INK, dim: p.dim, hot: INK };
    if (o.state === 'paused' || o.state === 'idle') return { bg: INK, off: INK, ink: GREY, dim: '#5b5c5e', hot: p.on, dark: true };
    return { bg: p.on, off: p.off, ink: INK, dim: p.dim, hot: INK };
  }
  const word = (o) => o.state === 'paused' ? 'Paused' : o.state === 'done' ? 'Done' : PHASE[o.phase].name;
  // icons in a 24 box: the small key screens show them better than small words
  const ICON = {
    focus: (c) => `<path d="M1.5 12C7 3.5 17 3.5 22.5 12C17 20.5 7 20.5 1.5 12Z" fill="none" stroke="${c}" stroke-width="2.8" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.8" fill="${c}"/>`,
    short: (c) => `<path d="M3 8.5H17V14.5C17 18 15 20.5 11.5 20.5H8.5C5 20.5 3 18 3 14.5Z" fill="${c}"/><path d="M17 10.5H18.5C22.5 10.5 22.5 16 18.5 16H16.5M7 2.5V5.5M13 2.5V5.5" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`,
    long: (c) => `<path d="M21 14.5C17 16.5 8 14.5 9.5 3C5 4.5 2.5 8 2.5 12.2C2.5 17.5 6.7 21.5 12 21.5C16.2 21.5 19.8 18.8 21 14.5Z" fill="${c}" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/>`,
    paused: (c) => rect(4.5, 3, 5.5, 18, c, 1.5) + rect(14, 3, 5.5, 18, c, 1.5),
    done: (c) => `<path d="M3 12.5L9.5 19L21 5.5" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`
  };
  // the state as an icon or a word; x is the left edge (anchor 0) or the centre (anchor .5), cy the middle of the line
  function label(o, x, cy, size, iconSize, fill, anchor = 0) {
    if (o.label !== 'icon') return text(word(o), x, cy + size * .35, size, fill, 'txt', anchor);
    const k = iconSize / 24;
    return `<g transform="translate(${n1(x - iconSize * anchor)} ${n1(cy - iconSize / 2)}) scale(${n1(k * 100) / 100})">${ICON[o.state === 'paused' || o.state === 'done' ? o.state : o.phase](fill)}</g>`;
  }
  const left = (o) => Math.max(0, Math.min(1, o.left / o.total));
  const time = (o) => p2(mm(o.left)) + ':' + p2(ss(o.left));

  function dots(o, x, y, d, gap, c) { // sessions until the long break
    let s = ''; for (let i = 0; i < o.every; i++) s += rect(x + i * (d + gap), y, d, d, i < o.round ? c.ink : c.dim, d / 2); return s;
  }
  // Progress along the border, clockwise from the top centre. Drawn as plain points: dash offsets are not reliable in every SVG renderer.
  function track(w, h, inset, r, sw, v, rail, hot) {
    const x0 = inset, y0 = inset, x1 = w - inset, y1 = h - inset, pts = [[w / 2, y0]];
    const corner = (cx, cy, from) => { for (let i = 0; i <= 12; i++) { const a = (from + i * 7.5) * Math.PI / 180; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
    corner(x1 - r, y0 + r, -90); corner(x1 - r, y1 - r, 0); corner(x0 + r, y1 - r, 90); corner(x0 + r, y0 + r, 180);
    pts.push([w / 2, y0]);
    const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
    let len = 0; for (let i = 1; i < pts.length; i++) len += dist(pts[i - 1], pts[i]);
    const cut = (part) => { // the first `part` of the outline
      let rest = len * part, d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`;
      for (let i = 1; i < pts.length && rest > 0; i++) {
        const l = dist(pts[i - 1], pts[i]), k = l ? Math.min(1, rest / l) : 1;
        d += `L${n1(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k)} ${n1(pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k)}`; rest -= l;
      }
      return d;
    };
    const a = `fill="none" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`;
    return `<path d="${cut(1)}" ${a} stroke="${rail}"/>` + (v > 0.004 ? `<path d="${cut(v)}" ${a} stroke="${hot}"/>` : '');
  }
  function face(cx, cy, r, v, ink, dim, hand) { // clock face: 60 ticks, the ones still to come are dark
    let s = '';
    for (let i = 0; i < 60; i++) {
      const a = i * 6 * Math.PI / 180, big = i % 5 === 0, r0 = r - (big ? r * .17 : r * .1), sn = Math.sin(a), cs = -Math.cos(a);
      s += `<line x1="${n1(cx + sn * r0)}" y1="${n1(cy + cs * r0)}" x2="${n1(cx + sn * r)}" y2="${n1(cy + cs * r)}" stroke="${i / 60 < v ? ink : dim}" stroke-width="${big ? 3 : 1.6}"/>`;
    }
    if (hand) { const a = v * 2 * Math.PI, sn = Math.sin(a), cs = -Math.cos(a); s += `<line x1="${n1(cx - sn * r * .16)}" y1="${n1(cy - cs * r * .16)}" x2="${n1(cx + sn * r * .72)}" y2="${n1(cy + cs * r * .72)}" stroke="${hand}" stroke-width="4" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="5.5" fill="${hand}"/>`; }
    return s;
  }

  const timer = {
    // Solid colour, the bright field runs out from the top
    block(o) {
      const c = look(o), H = 144, y = H * (1 - left(o));
      return svg(144, 144, rect(0, 0, 144, H, c.off) + rect(0, y, 144, H - y, c.bg) +
        label(o, 12, 22, 23, 28, c.dark ? c.hot : c.ink) + text(time(o), 72, 91, 60, c.ink, 'num', .5) + dots(o, 12, 118, 12, 7, c));
    },
    // Huge minutes, small seconds
    minutes(o) {
      const c = look(o), H = 144, y = H * (1 - left(o));
      return svg(144, 144, rect(0, 0, 144, H, c.off) + rect(0, y, 144, H - y, c.bg) +
        label(o, 12, 20.5, 21, 25, c.dark ? c.hot : c.ink) + text(p2(ss(o.left)), 132, 28, 21, c.ink, 'num', 1) + text(p2(mm(o.left)), 72, 128, 130, c.ink, 'num', .5));
    },
    // Black, progress along the border
    track(o) {
      const p = PHASE[o.phase], done = o.state === 'done', stop = o.state === 'paused' || o.state === 'idle', hot = stop ? '#77787a' : p.on;
      return svg(144, 144, rect(0, 0, 144, 144, done && o.blink ? p.on : '#000000') + track(144, 144, 8.5, 24, 7, done ? 1 : left(o), '#2c2c2e', done && o.blink ? '#000000' : hot) +
        label(o, 72, 38, 23, 28, done && o.blink ? INK : p.on, .5) + text(time(o), 72, 91, 49, done && o.blink ? INK : stop ? GREY : '#ffffff', 'num', .5) + text('Ends ' + o.end, 72, 117, 20, done && o.blink ? INK : '#b4b5b8', 'txt', .5));
    },
    // Clock face
    dial(o) {
      const c = look(o);
      return svg(144, 144, rect(0, 0, 144, 144, c.bg) + face(72, 72, 64, left(o), c.dark ? c.hot : c.ink, c.dim) +
        text(String(mm(o.left) + (ss(o.left) ? 1 : 0)), 72, 87, 62, c.ink, 'num', .5) + label(o, 72, 106, 19, 27, c.dark ? c.hot : c.ink, .5));
    }
  };

  function skip(o) { // colour of the next phase
    const p = PHASE[o.next];
    return svg(144, 144, rect(0, 0, 144, 144, INK) + rect(12, 12, 120, 74, p.on, 24) +
      `<path d="M50 32L70 49L50 66ZM72 32L92 49L72 66Z" fill="${INK}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` + text(p.name, 72, 121, 25, GREY, 'txt', .5));
  }
  function today(o) {
    const n = Math.min(12, o.goal), row = n > 6 ? Math.ceil(n / 2) : n, cell = n > 6 ? 12 : 15, gap = 6; let s = '';
    for (let i = 0; i < n; i++) s += rect(13 + (i % row) * (cell + gap), 101 + Math.floor(i / row) * (cell + 5), cell, cell, i < o.done ? INK : '#9fa0a2', cell / 2);
    return svg(144, 144, rect(0, 0, 144, 144, GREY) + text('Today', 12, 30, 21, INK) + text(String(o.done), 12, 91, 70, INK, 'num') + text('of ' + o.goal, 132, 91, 21, '#5f6062', 'txt', 1) + s);
  }

  function bars(o, x, y, w, h, gap) { // the last 7 days, today on the right; full height = the daily goal or the best day
    const top = Math.max(o.goal, ...o.week), b = (w - gap * 6) / 7;
    return o.week.map((n, i) => { const k = n ? Math.max(b * .9, h * n / top) : 6; return rect(x + i * (b + gap), y + h - k, b, k, !n ? '#9fa0a2' : i === 6 ? PHASE.focus.on : INK, Math.min(4, k / 2)); }).join('');
  }
  const sum = (o) => o.week.reduce((a, b) => a + b, 0);
  function week(o) {
    return svg(144, 144, rect(0, 0, 144, 144, GREY) + text('Week', 12, 30, 23, INK) + text(String(sum(o)), 132, 31, 30, INK, 'num', 1) + bars(o, 12, 44, 120, 88, 6));
  }
  function wideWeek(o, W, H) {
    const n = sum(o);
    return svg(W, H, rect(0, 0, W, H, GREY) + text('Week', 12, 30, 19, INK) + text(String(n), 12, H - 14, n > 99 ? 44 : 58, INK, 'num') + bars(o, 86, 14, W - 98, H - 28, 4));
  }
  function length(o) { // session length: a knob changes it, the key shows it
    const p = PHASE[o.edit];
    return svg(144, 144, rect(0, 0, 144, 144, p.on) + text(p.name, 12, 30, 23, INK) + text(String(o.len), 10, 103, 88, INK, 'num') + text('min', 12, 130, 23, INK));
  }

  // ---------- horizontal screens ----------
  const side = (o, c, x, y, size, lh) => ['focus', 'short', 'long'].map((k, i) => text(PHASE[k].name, x, y + i * lh, size, k === o.phase ? (c.dark ? c.hot : c.ink) : (o.state === 'done' && o.blink ? '#5b5c5e' : c.dim))).join('');
  const wide = {
    block(o, W, H) {
      const c = look(o), x = W * left(o), size = W === 200 ? 58 : 48, lh = 19;
      return svg(W, H, rect(0, 0, W, H, c.off) + rect(0, 0, x, H, c.bg) + side(o, c, 10, H / 2 - 13, 15.5, lh) + text(time(o), W - 9, H / 2 + size * .33, size, c.ink, 'num', 1));
    },
    track(o, W, H) {
      const p = PHASE[o.phase], stop = o.state === 'paused' || o.state === 'idle', fl = o.state === 'done' && o.blink;
      return svg(W, H, rect(0, 0, W, H, fl ? p.on : '#000000') + track(W, H, 7, 22, 6, o.state === 'done' ? 1 : left(o), '#2c2c2e', fl ? '#000000' : stop ? '#77787a' : p.on) +
        text(word(o), W / 2, H / 2 - 20, 15, fl ? INK : p.on, 'txt', .5) + text(time(o), W / 2, H / 2 + 17, 47, fl ? INK : stop ? GREY : '#ffffff', 'num', .5) + text('Ends ' + o.end, W / 2, H / 2 + 34, 14, fl ? INK : '#8b8c8f', 'reg', .5));
    },
    dial(o, W, H) {
      const c = look(o), r = W === 200 ? 41 : 40, hot = c.dark ? c.hot : c.ink;
      return svg(W, H, rect(0, 0, W, H, c.bg) + text(word(o), 11, H / 2 - 13, W === 200 ? 23 : 19, hot) + text(time(o), 11, H / 2 + 11, 23, c.ink, 'num') + text('Ends ' + o.end, 11, H / 2 + 31, 13.5, c.dark ? '#8b8c8f' : c.ink, 'reg') + face(W - r - 9, H / 2, r, left(o), hot, c.dim, c.ink));
    }
  };
  wide.minutes = (o, W, H) => {
    const c = look(o), x = W * left(o);
    return svg(W, H, rect(0, 0, W, H, c.off) + rect(0, 0, x, H, c.bg) + text(word(o), 11, 27, W === 200 ? 19 : 16, c.dark ? c.hot : c.ink) + text(p2(ss(o.left)), 11, H - 14, 30, c.ink, 'num') + text(p2(mm(o.left)), W - 9, H / 2 + (W === 200 ? 38 : 36), W === 200 ? 114 : 102, c.ink, 'num', 1));
  };
  function wideLength(o, W, H) { // turn = minutes, press = next phase
    const p = PHASE[o.edit];
    return svg(W, H, rect(0, 0, W, H, p.on) + text(p.name, 12, H / 2 - 4, 20, INK) + text('min', 12, H / 2 + 20, 20, INK) + text(String(o.len), W - 11, H / 2 + 27, 80, INK, 'num', 1));
  }
  function wideToday(o, W, H) {
    const n = Math.min(8, o.goal), d = 12, gap = 5; let s = '';
    for (let i = 0; i < n; i++) s += rect(12 + (i % 4) * (d + gap), H - 40 + Math.floor(i / 4) * (d + gap), d, d, i < o.done ? INK : '#9fa0a2', d / 2);
    return svg(W, H, rect(0, 0, W, H, GREY) + text('Today', 12, 30, 19, INK) + s + text(String(o.done), W - 12, H / 2 + 28, 84, INK, 'num', 1));
  }
  const icon = (name, fill) => svg0(24, ICON[name](fill)); // for the settings window
  const R = { icon, PHASE, timer, wide, skip, today, week, wideWeek, length, wideLength, wideToday, text, width };
  if (typeof module !== 'undefined') module.exports = R; else g.POMO = R;
})(this);
