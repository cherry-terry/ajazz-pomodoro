// End-of-session melodies and key sounds. They are synthesised into small WAV files;
// bin/pomosound.exe stays open while needed and plays them without a delay.
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const RATE = 44100;
// ---------- melodies ----------
// partials: [frequency ratio, level, decay speed]
const VOICES = {
    bell: { gap: .32, tail: 1.6, partials: [[1, 1, 3], [2.01, .5, 4.5], [3.02, .25, 7], [4.2, .12, 10]] },
    marimba: { gap: .17, tail: .7, partials: [[1, 1, 7], [3.9, .35, 18]] },
    beep: { gap: .2, tail: .16, partials: [[1, 1, 0], [3, .2, 0]] },
};
const TUNES = { rest: [783.99, 659.25, 523.25], work: [523.25, 659.25, 783.99] }; // down = rest, up = back to work
function melody(voice, tune) {
    const v = VOICES[voice], notes = TUNES[tune], n = Math.ceil(RATE * (v.gap * (notes.length - 1) + v.tail)), mix = new Float64Array(n);
    notes.forEach((f, i) => {
        const start = Math.floor(i * v.gap * RATE), len = Math.min(n - start, Math.floor(v.tail * RATE));
        for (let k = 0; k < len; k++) {
            const t = k / RATE, edge = Math.min(1, t / .004, (len - k) / RATE / .02); let s = 0;
            for (const [r, a, d] of v.partials) s += a * Math.exp(-d * t) * Math.sin(2 * Math.PI * f * r * t);
            mix[start + k] += s * edge;
        }
    });
    return mix;
}
// ---------- key sounds ----------
const POP = { from: 420, to: 980, len: .06, level: .5 }; // a short bubble: the pitch slides from `from` to `to`
// per press: [start in seconds, pitch, loudness]
const PRESSES = {
    start: [[0, 1, .8], [.085, 1.5, 1]],   // up
    pause: [[0, 1.5, 1], [.085, 1, .8]],   // down
    skip: [[0, 1.25, .9], [.055, 1.25, .9]],
    reset: [[0, 1.3, .9], [.07, 1, .9], [.14, .75, 1]],
    next: [[0, 1.2, .9]],
    turn: [[0, 1.7, .5]],
};
function press(name) {
    const v = POP, hits = PRESSES[name], n = Math.ceil(RATE * (hits[hits.length - 1][0] + v.len + .04)), mix = new Float64Array(n);
    for (const [at, pitch, loud] of hits) {
        const start = Math.floor((at + .004) * RATE), len = Math.floor(v.len * RATE);
        let phase = 0;
        for (let k = 0; k < len; k++) {
            const p = k / len;
            phase += 2 * Math.PI * pitch * v.from * Math.pow(v.to / v.from, p) / RATE;
            mix[start + k] += loud * Math.min(1, k / RATE / .002) * Math.exp(-5 * p) * (1 - p) * Math.sin(phase);
        }
    }
    return mix;
}
// ---------- WAV ----------
function wav(mix, level, volume) {
    const n = mix.length; let peak = 0; for (const x of mix) peak = Math.max(peak, Math.abs(x));
    const gain = level * 32767 * Math.pow(volume / 100, 2) / peak, b = Buffer.alloc(44 + n * 2); // squared: closer to how loud it feels
    b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
    b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(mix[i] * gain), 44 + i * 2);
    return b;
}
const render = (set, name, volume) => VOICES[set] ? wav(melody(set, name), .9, volume) : wav(press(name), POP.level * Math.max(...PRESSES[name].map(h => h[2])), volume);

// ---------- playing ----------
const dir = path.join(os.tmpdir(), 'ajazz-pomodoro'); // one small folder, written again on every start
const exe = path.join(__dirname, '..', 'bin', 'pomosound.exe');
const made = new Set();
let helper = null, log = () => {};

function start() {
    if (helper) return;
    fs.mkdirSync(dir, { recursive: true });
    const p = helper = spawn(exe, [dir], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    p.stdout.on('data', d => { const bad = String(d).split('\n').filter(l => l.startsWith('fail')); if (bad.length) log('sound', bad.join(' ').trim()); });
    p.stdin.on('error', () => {});
    p.on('error', e => { log('sound', String(e)); if (helper === p) helper = null; });
    p.on('exit', code => { log('sound exit', String(code)); if (helper === p) helper = null; });
}
function file(set, name, volume) {
    const f = `${set}-${name}-${volume}.wav`;
    if (!made.has(f)) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, f), render(set, name, volume)); made.add(f); }
    return f;
}
function play(set, name, volume) {
    try { const f = file(set, name, volume); start(); helper.stdin.write(f + '\n'); } catch (e) { log('sound', String(e)); }
}
function prepare(volume) { // so that the first press is not late
    try { for (const name of Object.keys(PRESSES)) file('pop', name, volume); start(); } catch (e) { log('sound', String(e)); }
}

module.exports = { NAMES: Object.keys(VOICES), PRESSES: Object.keys(PRESSES), render, play, prepare, setLog: (f) => { log = f; } };
