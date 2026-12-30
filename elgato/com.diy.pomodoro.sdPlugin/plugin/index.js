// Pomodoro - focus timer for Stream Dock keys and knobs.
// One timer is shared by all keys. It keeps the moment it ends, not a counter, so page switches,
// sleep and restarts of Stream Dock do not break it.
'use strict';

const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');
const R = require('./render');
const sound = require('./sound');

// ---------- log ----------
const logDir = path.join(__dirname, 'log');
try { fs.mkdirSync(logDir, { recursive: true }); } catch (_) {}
const logFile = path.join(logDir, 'plugin.log');
try { if (fs.statSync(logFile).size > 512 * 1024) fs.unlinkSync(logFile); } catch (_) {}
function log(...a) {
    try { fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')}\n`); } catch (_) {}
}
process.on('uncaughtException', e => log('uncaught', String(e && e.stack || e)));
process.on('unhandledRejection', e => log('unhandled', String(e && e.stack || e)));

sound.setLog(log);

// ---------- arguments from Stream Dock ----------
const arg = (name) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : undefined; };
const port = arg('-port') || process.argv[3];
const pluginUUID = arg('-pluginUUID') || process.argv[5];
const registerEvent = arg('-registerEvent') || process.argv[7];

const PREFIX = 'com.diy.pomodoro.';
const DEFAULTS = { timer: { face: 'block' }, length: {}, skip: {}, today: {}, week: {} };
const LABELS = { block: 'text', minutes: 'text', track: 'icon', dial: 'icon' }; // until the user picks one
const FACES = ['block', 'minutes', 'track', 'dial'];
const PHASES = ['focus', 'short', 'long'];
const HOLD_MS = 500;
const SHOW_LENGTH_MS = 1500;   // timer keys show the new length while a knob changes it
const BLINK_MS = 60000;        // then the finished timer stays lit without blinking
const LATE_MS = 60000;         // ended longer ago than this (PC asleep, Stream Dock closed): no sound, no auto start
const FRESH_MS = 4 * 3600000;  // after such a long break the cycle starts again from the first focus
const MAX_MIN = 90;

// ---------- state ----------
const contexts = new Map();   // context -> { kind, settings, lastSvg, timer, held, multiDone }
const inspectors = new Map(); // context -> action (open settings windows)
let cfg = { focus: 25, short: 5, long: 15, every: 4, goal: 8, auto: false, sound: 'bell', keys: false, volume: 60 };
let t = { phase: 'focus', state: 'idle', left: 1500, total: 1500, endAt: 0, round: 0 }; // left and total in seconds; endAt in ms while running or done
let stats = { day: '', done: 0 };
let history = {};             // day -> finished focus sessions, for the last 60 days
let edit = 'focus', editUntil = 0;
let loaded = false, saved = false;
const queue = [];             // presses that came before the saved state

const clamp = (v, a, b, d) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
const dayOf = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const secondsLeft = () => t.state === 'run' ? Math.max(0, (t.endAt - Date.now()) / 1000) : t.left;

function cleanConfig(c) {
    c = Object.assign({}, cfg, c);
    return {
        focus: clamp(c.focus, 1, MAX_MIN, 25), short: clamp(c.short, 1, MAX_MIN, 5), long: clamp(c.long, 1, MAX_MIN, 15),
        every: clamp(c.every, 2, 6, 4), goal: clamp(c.goal, 1, 12, 8), auto: !!c.auto,
        sound: sound.NAMES.includes(c.sound) || c.sound === 'off' ? c.sound : 'bell', keys: c.keys === true, volume: clamp(c.volume, 5, 100, 60),
    };
}
function load(g) {
    if (g.cfg) cfg = cleanConfig(g.cfg);
    t.left = t.total = cfg.focus * 60;
    const s = g.timer;
    if (s && PHASES.includes(s.phase) && ['idle', 'run', 'paused', 'done'].includes(s.state) && s.total > 0 && s.left >= 0) {
        t = { phase: s.phase, state: s.state, left: +s.left, total: +s.total, endAt: +s.endAt || 0, round: clamp(s.round, 0, 6, 0), at: +s.at || +s.endAt || 0 };
    }
    if (g.stats && typeof g.stats.day === 'string') stats = { day: g.stats.day, done: clamp(g.stats.done, 0, 999, 0) };
    if (g.history && typeof g.history === 'object' && !Array.isArray(g.history)) history = Object.fromEntries(Object.entries(g.history).filter(([, n]) => Number.isInteger(n) && n > 0));
    if (stats.done && !history[stats.day]) history[stats.day] = stats.done;
}
function ready() {
    if (loaded) return;
    loaded = true;
    prepareKeys();
    tick();
    queue.splice(0).forEach(f => f());
    drawAll(); broadcast();
}
function prepareKeys() { if (cfg.keys) sound.prepare(cfg.volume); }
let lastTurn = 0;
function keySound(name) {
    if (!cfg.keys) return;
    if (name === 'turn') { if (Date.now() - lastTurn < 50) return; lastTurn = Date.now(); }
    sound.play('pop', name, cfg.volume);
}
let saveTimer = null;
function save(at) {
    saved = true;
    t.at = at || Date.now(); // last activity
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => send({ event: 'setGlobalSettings', context: pluginUUID, payload: { cfg, timer: t, stats, history } }), 150);
}

// ---------- the timer ----------
function nextPhase() {
    if (t.phase !== 'focus') return 'focus';
    return t.round >= cfg.every ? 'long' : 'short'; // only finished sessions count, so a skipped one leads to a short break
}
function go(phase, state) {
    const sec = cfg[phase] * 60;
    t = { phase, state, left: sec, total: sec, endAt: state === 'run' ? Date.now() + sec * 1000 : 0, round: t.round };
}
function advance() { // to the next phase and start it
    const next = nextPhase();
    if (t.phase === 'long') t.round = 0;
    go(next, 'run');
}
function finish() {
    const late = Date.now() - t.endAt > LATE_MS;
    t.state = 'done'; t.left = 0;
    if (t.phase === 'focus') {
        t.round++;
        const day = dayOf(t.endAt);
        if (stats.day !== day) stats = { day, done: 0 };
        stats.done++;
        history[day] = stats.done;
        for (const old of Object.keys(history).slice(0, -60)) delete history[old];
    }
    log('finished', t.phase, late ? 'late' : '');
    if (!late) {
        if (cfg.sound !== 'off') sound.play(cfg.sound, t.phase === 'focus' ? 'rest' : 'work', cfg.volume);
        if (cfg.auto && t.phase !== 'long') advance(); // a new cycle waits for a press, so an empty chair does not collect sessions
    }
    save(late ? t.endAt : Date.now());
}
function toggle() {
    if (t.state === 'done') advance();
    else if (t.state === 'run') { t.left = secondsLeft(); t.state = 'paused'; t.endAt = 0; }
    else { t.state = 'run'; t.endAt = Date.now() + t.left * 1000; }
}
function reset() {
    if (t.state === 'done') { const n = nextPhase(); if (t.phase === 'long') t.round = 0; go(n, 'idle'); }
    else if (t.state === 'idle') { t.round = 0; go('focus', 'idle'); } // hold again: back to the first session
    else go(t.phase, 'idle');
}
function addMinutes(n) { // this session only
    if (t.state === 'done') return;
    const now = secondsLeft(), left = Math.max(Math.min(60, now), Math.min(MAX_MIN * 60, now + n * 60)); // in the last minute a turn down changes nothing
    t.left = left;
    if (t.state === 'idle' || left > t.total) t.total = left;
    if (t.state === 'run') t.endAt = Date.now() + left * 1000;
}
function setLengths(next) { // a timer that has not started takes the new length at once
    const full = t.state === 'idle' && t.left === cfg[t.phase] * 60;
    cfg = next;
    if (full) go(t.phase, 'idle');
}
function changeLength(n) {
    setLengths(Object.assign({}, cfg, { [edit]: Math.max(1, Math.min(MAX_MIN, cfg[edit] + n)) }));
    editUntil = Date.now() + SHOW_LENGTH_MS;
    broadcast();
}

// ---------- Stream Dock ----------
const sd = new WebSocket('ws://127.0.0.1:' + port);
const send = (o) => { if (sd.readyState === WebSocket.OPEN) sd.send(JSON.stringify(o)); };

sd.on('open', () => {
    send({ event: registerEvent, uuid: pluginUUID });
    send({ event: 'getGlobalSettings', context: pluginUUID });
    setTimeout(ready, 2000); // no answer when nothing is saved yet
    log('registered');
});
sd.on('close', () => process.exit(0));
sd.on('error', e => log('sd error', String(e)));
sd.on('message', raw => {
    let m; try { m = JSON.parse(raw.toString()); } catch (_) { return; }
    const { event, action, context, payload } = m;
    const kind = action && action.startsWith(PREFIX) ? action.slice(PREFIX.length) : null;
    switch (event) {
        case 'didReceiveGlobalSettings':
            if (!saved) { load((payload && payload.settings) || {}); if (loaded) { tick(); drawAll(); broadcast(); } else ready(); }
            break;
        case 'willAppear':
            if (!DEFAULTS[kind]) return;
            contexts.set(context, { kind, knob: !!(payload && payload.controller === 'Encoder'), settings: Object.assign({}, DEFAULTS[kind], payload && payload.settings), lastSvg: null });
            draw(context, true);
            break;
        case 'willDisappear': { const c = contexts.get(context); if (c) clearTimeout(c.timer); contexts.delete(context); break; }
        case 'didReceiveSettings': setSettings(context, payload && payload.settings); break;
        case 'propertyInspectorDidAppear': inspectors.set(context, action); sendState(context, action); break;
        case 'propertyInspectorDidDisappear': inspectors.delete(context); break;
        case 'sendToPlugin':
            if (!payload) return;
            if (payload.type === 'hello') { inspectors.set(context, action); sendState(context, action); }
            else if (payload.type === 'settings') setSettings(context, payload.settings);
            else if (payload.type === 'config') act(() => { setLengths(cleanConfig(payload.cfg)); prepareKeys(); });
            else if (payload.type === 'test' && cfg.sound !== 'off') sound.play(cfg.sound, 'rest', cfg.volume);
            else if (payload.type === 'testKey') keySound('start');
            break;
        case 'keyDown': pressDown(context, payload || {}); break;
        case 'keyUp': pressUp(context, payload || {}); break;
        case 'dialDown': pressDown(context, {}); break;
        case 'dialUp': pressUp(context, {}); break;
        case 'dialPress': (payload && payload.pressed === false ? pressUp : pressDown)(context, {}); break; // older SDKs
        case 'touchTap': // the touch strip works like pressing the dial
            pressDown(context, {});
            if (payload && payload.hold) setTimeout(() => pressUp(context, {}), HOLD_MS + 60); else pressUp(context, {});
            break;
        case 'dialRotate': rotate(context, (payload && payload.ticks) || 0); break;
    }
});
function setSettings(context, s) {
    const c = contexts.get(context);
    if (!c || !s) return;
    c.settings = Object.assign({}, DEFAULTS[c.kind], s);
    draw(context, true);
}

// ---------- presses ----------
function act(f) {
    if (!loaded) { queue.push(() => act(f)); return; }
    tick(); f(); save(); drawAll();
}
function pressDown(context, payload) {
    const c = contexts.get(context);
    if (!c) return;
    if (payload.isInMultiAction) { c.multiDone = true; tap(c); return; } // no hold inside a Multi Action
    c.held = false; c.multiDone = false;
    clearTimeout(c.timer);
    if (c.kind === 'timer') c.timer = setTimeout(() => { c.held = true; act(() => { editUntil = 0; reset(); keySound('reset'); }); }, HOLD_MS);
}
function pressUp(context, payload) {
    const c = contexts.get(context);
    if (!c) return;
    clearTimeout(c.timer);
    if (c.multiDone) { c.multiDone = false; return; }
    if (payload.isInMultiAction || !c.held) tap(c);
}
function tap(c) {
    if (c.kind === 'timer') act(() => { editUntil = 0; toggle(); keySound(t.state === 'run' ? 'start' : 'pause'); });
    else if (c.kind === 'skip') act(() => { editUntil = 0; advance(); keySound('skip'); });
    else if (c.kind === 'length') act(() => { edit = PHASES[(PHASES.indexOf(edit) + 1) % 3]; editUntil = Date.now() + SHOW_LENGTH_MS; keySound('next'); });
}
function rotate(context, ticks) {
    const c = contexts.get(context);
    if (!c || !ticks) return;
    if (c.kind === 'timer') act(() => { editUntil = 0; addMinutes(ticks); keySound('turn'); });
    else if (c.kind === 'length') act(() => { changeLength(ticks); keySound('turn'); });
}

// ---------- drawing ----------
function lastDays() { // finished sessions of the last 7 days, today last
    const d = new Date(Date.now());
    return [6, 5, 4, 3, 2, 1, 0].map(n => history[dayOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12).getTime())] || 0);
}
const clock = (ms) => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
function view() {
    const now = Date.now(), left = Math.ceil(secondsLeft());
    return { phase: t.phase, state: t.state, left, total: t.total, end: clock(t.endAt || now + left * 1000), round: Math.min(t.round, cfg.every), every: cfg.every,
        next: nextPhase(), done: stats.day === dayOf(now) ? stats.done : 0, goal: cfg.goal, week: lastDays(), edit, len: cfg[edit],
        blink: t.state === 'done' && now - t.endAt < BLINK_MS && Math.floor(now / 500) % 2 === 1 };
}
function timerImage(s, o) {
    const face = FACES.includes(s.face) ? s.face : 'block';
    return R.timer[face](Object.assign({}, o, { label: s.label === 'icon' || s.label === 'text' ? s.label : LABELS[face] }));
}
function image(c, o) {
    if (c.knob) return c.kind === 'length' || editUntil > Date.now() ? R.wideLength(o, 200, 100) : R.wide[FACES.includes(c.settings.face) ? c.settings.face : 'block'](o, 200, 100); // touch strip
    switch (c.kind) {
        case 'timer': return editUntil > Date.now() ? R.length(o) : timerImage(c.settings, o);
        case 'length': return R.length(o);
        case 'skip': return R.skip(o);
        case 'today': return R.today(o);
        case 'week': return R.week(o);
    }
}
const uri = (svg) => 'data:image/svg+xml;base64,' + Buffer.from(svg, 'utf8').toString('base64');
function draw(context, force, o) {
    const c = contexts.get(context);
    if (!c) return;
    let svg;
    try { svg = image(c, o || view()); } catch (e) { log('render', String(e && e.stack || e)); return; }
    if (!force && svg === c.lastSvg) return;
    c.lastSvg = svg;
    send(c.knob ? { event: 'setFeedback', context, payload: { strip: uri(svg) } } : { event: 'setImage', context, payload: { target: 0, image: uri(svg) } });
}
function drawAll() { const o = view(); for (const ctx of contexts.keys()) draw(ctx, false, o); }
function tick() {
    if (!loaded) return;
    if (t.state === 'run' && Date.now() >= t.endAt) finish();
    if ((t.state === 'idle' || t.state === 'done') && t.at && Date.now() - t.at > FRESH_MS && (t.round || t.phase !== 'focus' || t.state === 'done')) {
        t.round = 0; go('focus', 'idle'); save();
    }
}
setInterval(() => { tick(); drawAll(); }, 200); // only a changed picture is sent

// ---------- settings window ----------
const EXAMPLE = { phase: 'focus', state: 'run', left: 1122, total: 1500, end: '14:30', round: 2, every: 4 };
const previews = Object.fromEntries(FACES.map(f => [f, { icon: uri(timerImage({ face: f, label: 'icon' }, EXAMPLE)), text: uri(timerImage({ face: f, label: 'text' }, EXAMPLE)) }]));
const icons = Object.fromEntries([['focus', '#ff3318'], ['short', '#ffd600'], ['long', '#ff8a1c'], ['paused', '#c8c9cb'], ['done', '#c8c9cb']].map(([k, c]) => [k, uri(R.icon(k, c))]));
function sendState(context, action) {
    send({ event: 'sendToPropertyInspector', action, context, payload: { type: 'state', cfg, previews, icons } });
}
function broadcast() { for (const [ctx, action] of inspectors) sendState(ctx, action); }
