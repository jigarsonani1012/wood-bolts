"use strict";

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i++) { h = (Math.imul(31, h) + s.charCodeAt(i)) | 0; } return h >>> 0; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function shadeColor(hex, percent) {
  const num = parseInt(hex.replace('#', ''), 16);
  let r = (num >> 16) + Math.round(2.55 * percent), g = ((num >> 8) & 0xff) + Math.round(2.55 * percent), b = (num & 0xff) + Math.round(2.55 * percent);
  r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
  return '#' + (0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1);
}
const Ease = {
  linear: t => t,
  inOutQuad: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  outCubic: t => 1 - Math.pow(1 - t, 3),
  inQuad: t => t * t,
  inCubic: t => t * t * t,
  outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  outElastic: t => { const c4 = (2 * Math.PI) / 3; return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1; },
};

let animators = [];
function addAnimator(duration, ease, onUpdate, onComplete, tag) {
  animators.push({ start: performance.now(), duration, ease, onUpdate, onComplete, tag, done: false });
}
function killAnimatorsByTag(tag) { for (const a of animators) if (a.tag === tag) a.done = true; }
function tickAnimators(now) {
  for (let i = animators.length - 1; i >= 0; i--) {
    const a = animators[i];
    if (a.done) { animators.splice(i, 1); continue; }
    const t = clamp((now - a.start) / a.duration, 0, 1);
    a.onUpdate(a.ease(t));
    if (t >= 1) { a.done = true; a.onComplete && a.onComplete(); }
  }
}

let particles = [];
function spawnPopParticles(x, y, color) {
  for (let i = 0; i < 6; i++) {
    const ang = Math.random() * Math.PI * 2;
    particles.push({ x, y, vx: Math.cos(ang) * 90, vy: Math.sin(ang) * 90 - 40, size: 2.5 + Math.random() * 2, color, life: 0, maxLife: .35 + Math.random() * .2, rot: Math.random() * 6, vrot: (Math.random() - .5) * 10 });
  }
}
function spawnChipParticles(x, y, color) {
  const n = reduceMotion ? 3 : 8;
  for (let i = 0; i < n; i++) {
    particles.push({ x, y, vx: (Math.random() - .5) * 240, vy: -Math.random() * 220 - 60, size: 4 + Math.random() * 5, color, life: 0, maxLife: .5 + Math.random() * .3, rot: Math.random() * 6, vrot: (Math.random() - .5) * 10 });
  }
}
function spawnConfetti(x, y) {
  const n = reduceMotion ? 8 : 26;
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 0.9;
    const speed = 220 + Math.random() * 260;
    particles.push({
      x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, size: 4 + Math.random() * 5,
      color: PLANK_COLORS[Math.floor(Math.random() * PLANK_COLORS.length)],
      life: 0, maxLife: 1 + Math.random() * .6, rot: Math.random() * 6, vrot: (Math.random() - .5) * 14
    });
  }
}
let glints = [];
function spawnGlint(x, y) {
  glints.push({ x, y, life: 0, maxLife: .22 });
}
function updateGlints(dt) {
  for (let i = glints.length - 1; i >= 0; i--) { glints[i].life += dt; if (glints[i].life >= glints[i].maxLife) glints.splice(i, 1); }
}
function drawGlints(ctx) {
  for (const g of glints) {
    const t = g.life / g.maxLife;
    const r = 6 + t * 22;
    ctx.save();
    ctx.globalAlpha = (1 - t) * 0.9;
    ctx.translate(g.x, g.y);
    ctx.strokeStyle = '#fff2cf'; ctx.lineWidth = 2.2 * (1 - t * .6);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = (1 - t) * 0.7;
    ctx.rotate(t * 2.4);
    ctx.lineWidth = 1.6;
    for (let k = 0; k < 4; k++) {
      const a = (Math.PI / 2) * k;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4);
      ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15);
      ctx.stroke();
    }
    ctx.restore();
  }
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.vy += 780 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vrot * dt; p.life += dt;
    if (p.life >= p.maxLife) particles.splice(i, 1);
  }
  updateGlints(dt);
}
function drawParticles(ctx) {
  for (const p of particles) {
    const a = 1 - p.life / p.maxLife;
    ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
    ctx.restore();
  }
  drawGlints(ctx);
}

let actx = null, soundOn = true;
function ensureAudio() {
  if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
  if (actx && actx.state === 'suspended') actx.resume();
}
function playTone(freq, dur, type, peak, delay) {
  if (!actx || !soundOn) return;
  type = type || 'sine'; peak = peak == null ? .3 : peak; delay = delay || 0;
  const t0 = actx.currentTime + delay;
  const o = actx.createOscillator(); o.type = type; o.frequency.value = freq;
  const g = actx.createGain();
  o.connect(g); g.connect(actx.destination);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + .01);
  g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  o.start(t0); o.stop(t0 + dur + .03);
}
function playNoiseBurst(dur, filterFreq, type, peak) {
  if (!actx || !soundOn) return;
  type = type || 'bandpass'; peak = peak == null ? .25 : peak;
  const t0 = actx.currentTime;
  const bufSize = Math.max(1, Math.floor(actx.sampleRate * dur));
  const buf = actx.createBuffer(1, bufSize, actx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
  const src = actx.createBufferSource(); src.buffer = buf;
  const filt = actx.createBiquadFilter(); filt.type = type; filt.frequency.value = filterFreq;
  const g = actx.createGain();
  src.connect(filt); filt.connect(g); g.connect(actx.destination);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + .008); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  src.start(t0); src.stop(t0 + dur + .02);
}
function sndUnscrew(pitch) { pitch = pitch || 1; for (let i = 0; i < 4; i++) setTimeout(() => playNoiseBurst(.05, (1900 - i * 140) * pitch, 'highpass', .16), i * 65); }
function sndPop(pitch) { pitch = pitch || 1; playNoiseBurst(.09, 3200 * pitch, 'highpass', .2); playTone(520 * pitch, .08, 'triangle', .14); }
function sndPress() { playTone(900, .03, 'sine', .1); }
function sndCombo(step) { playTone(680 + step * 70, .06, 'square', .12); }
function sndRelease() { playNoiseBurst(.35, 220, 'bandpass', .3); setTimeout(() => playTone(85, .22, 'sine', .32), 190); }
function sndDenied() { playTone(140, .12, 'sawtooth', .1); playTone(132, .12, 'sawtooth', .08, .02); }
function sndUi() { playTone(720, .05, 'triangle', .16); }
function sndSettle() { playTone(1100, .05, 'triangle', .14); playNoiseBurst(.04, 4200, 'highpass', .1); }
function sndWin() { [0, 4, 7, 12].forEach((semi, i) => setTimeout(() => playTone(440 * Math.pow(2, semi / 12), .35, 'triangle', .22), i * 90)); }

const GRID_COLS = 3, GRID_ROWS = 8;
const PLANK_COLORS = ['#e08a2e', '#5c8a3a', '#a8382e', '#aeb4bc', '#d9a53c', '#3f7d8c'];

function mkPlank(id, r, c, len, dir, layer, color) {
  let cells, orientation, slideDir;
  if (dir === 'tri') {
    cells = [{ row: r, col: c }, { row: r + len, col: c }, { row: r + len, col: c + len }];
    orientation = 'tri';
    slideDir = { x: -0.4, y: 1 };
  } else {
    cells = [];
    for (let i = 0; i < len; i++) {
      if (dir === 'h') cells.push({ row: r, col: c + i });
      else if (dir === 'v') cells.push({ row: r + i, col: c });
      else if (dir === 'dd') cells.push({ row: r + i, col: c + i });
      else cells.push({ row: r - i, col: c + i }); // 'du'
    }
    orientation = dir === 'h' ? 'h' : dir === 'v' ? 'v' : dir === 'dd' ? 'diag-down' : 'diag-up';
    slideDir = dir === 'h' ? { x: 1, y: 0 } : dir === 'v' ? { x: 0, y: 1 } : dir === 'dd' ? { x: 1, y: 1 } : { x: 1, y: -1 };
  }
  return {
    id, orientation, color, cells, layer, screwIds: new Array(cells.length).fill(null), state: 'PINNED',
    slideDir, // level-design metadata only now - physics no longer reads this
    releaseOffsetPx: { x: 0, y: 0 }, releaseWobble: 0, sagAngle: 0, sagPivotX: 0, sagPivotY: 0,
    wobbleSeed: Math.random() * 10,
    phys: { angle: 0, angularVelocity: 0, x: 0, y: 0, vx: 0, vy: 0, pivotX: 0, pivotY: 0, mode: 'STATIC' },
    introScale: 1, releaseSquash: { x: 1, y: 1 }, jiggle: 0,
    _physFree: false, _reclaimed: false,
    slotOccupant: new Array(cells.length).fill(null)
  };
}
function buildLevel(name, specs) {
  const planks = specs.map((s, i) => mkPlank('p' + i, s.r, s.c, s.len, s.dir, i, s.color));
  const rng = mulberry32(hashStr(name));
  const byCell = new Map();
  planks.forEach(p => {
    p.cells.forEach((cell, ci) => {
      const key = cell.row + '_' + cell.col;
      if (!byCell.has(key)) byCell.set(key, []);
      byCell.get(key).push({ plank: p, index: ci });
    });
  });
  const screws = [], cellOwners = {};
  let n = 0;
  for (const [key, entries] of byCell) {
    entries.sort((a, b) => b.plank.layer - a.plank.layer); // topmost owner first
    const owners = entries.map(e => ({ plankId: e.plank.id, homeIndex: e.index }));
    cellOwners[key] = owners;
    const top = entries[0], topCell = top.plank.cells[top.index];
    const screw = {
      id: 's' + (n++), row: topCell.row, col: topCell.col, layer: top.plank.layer,
      plankId: top.plank.id, homeIndex: top.index, owners,
      state: 'LOCKED', rot: (rng() - .5) * .5, animRot: 0, animY: 0, animScale: 1, pressScale: 1,
      travelX: 0, travelY: 0, hintScale: 1,
      parkedHostId: null, parkedIndex: -1
    }; // where it ends up once settled (a plank id, or 'deco')
    screws.push(screw);
    entries.forEach(e => { e.plank.screwIds[e.index] = screw.id; e.plank.slotOccupant[e.index] = screw.id; });
  }
  const lvl = { name, planks, screws, cellOwners };
  lvl.decoSlots = computeDecoSlots(lvl);
  return lvl;
}
function setOccupant(plank, index, screwIdOrNull) {
  const cell = plank.cells[index];
  const owners = level.cellOwners[cell.row + '_' + cell.col];
  if (owners) { for (const o of owners) planksById[o.plankId].slotOccupant[o.homeIndex] = screwIdOrNull; }
  else plank.slotOccupant[index] = screwIdOrNull;
}
function computeDecoSlots(lvl) {
  const used = new Set();
  for (const p of lvl.planks) for (const cell of p.cells) used.add(cell.row + '_' + cell.col);
  const slots = [];
  for (let r = 0; r < GRID_ROWS; r++) for (let c = 0; c < GRID_COLS; c++) {
    if (!used.has(r + '_' + c)) slots.push({ row: r, col: c, occupant: null });
  }
  return slots;
}
function getTopScrewAt(lvl, row, col) {
  let best = null;
  for (const s of lvl.screws) {
    if (s.state !== 'LOCKED') continue;
    if (s.row !== row || s.col !== col) continue;
    if (!best || s.layer > best.layer) best = s;
  }
  return best;
}
function isLevelSolvableCapacity(lvl) {
  const nPlanks = lvl.planks.length;
  const st = lvl.planks.map(p => ({ N: p.screwIds.length, lockedRemaining: p.screwIds.length, emptyOwn: 0, released: false }));
  let deco = lvl.decoSlots.length;
  const screws = lvl.screws.map(s => ({
    removed: false,
    ownerIdxs: s.owners.map(o => lvl.planks.findIndex(p => p.id === o.plankId))
  }));
  let removedCount = 0, guard = 0, progressed = true;
  while (progressed && removedCount < screws.length && guard < 20000) {
    guard++; progressed = false;
    const candidates = [];
    for (let i = 0; i < screws.length; i++) if (!screws[i].removed) candidates.push(i);
    candidates.sort((a, b) => st[screws[b].ownerIdxs[0]].lockedRemaining - st[screws[a].ownerIdxs[0]].lockedRemaining);
    for (const idx of candidates) {
      const totalEmpty = st.reduce((sum, pl) => sum + (pl.released ? 0 : pl.emptyOwn), 0) + deco;
      if (totalEmpty <= 0) continue;
      const owners = screws[idx].ownerIdxs;
      let destPi = -1, destLocked = -1;
      for (let pi = 0; pi < nPlanks; pi++) {
        if (st[pi].released) continue;
        if (st[pi].emptyOwn > 0 && st[pi].lockedRemaining > destLocked) { destLocked = st[pi].lockedRemaining; destPi = pi; }
      }
      if (destPi >= 0) st[destPi].emptyOwn--; else deco--;
      screws[idx].removed = true; removedCount++;
      st[owners[0]].emptyOwn++;
      owners.forEach(pi => { st[pi].lockedRemaining--; if (st[pi].lockedRemaining === 0) st[pi].released = true; });
      progressed = true;
    }
  }
  return removedCount === screws.length;
}
function specCells(spec) {
  const cells = [];
  for (let i = 0; i < spec.len; i++) {
    if (spec.dir === 'h') cells.push({ row: spec.r, col: spec.c + i });
    else if (spec.dir === 'v') cells.push({ row: spec.r + i, col: spec.c });
    else if (spec.dir === 'dd') cells.push({ row: spec.r + i, col: spec.c + i });
    else cells.push({ row: spec.r - i, col: spec.c + i }); // 'du'
  }
  return cells;
}
function generateLevel(seed, plankCount) {
  const rng = mulberry32(seed);
  const specs = []; const specCellCache = []; let tries = 0; let totalCrossings = 0;
  while (specs.length < plankCount && tries < plankCount * 25) {
    tries++;
    const dirs = ['h', 'v', 'dd', 'du'];
    const dir = dirs[Math.floor(rng() * dirs.length)];
    const len = 2 + Math.floor(rng() * 2);
    let r, c;
    if (dir === 'h') { r = Math.floor(rng() * GRID_ROWS); c = Math.floor(rng() * (GRID_COLS - len + 1)); }
    else if (dir === 'v') { r = Math.floor(rng() * (GRID_ROWS - len + 1)); c = Math.floor(rng() * GRID_COLS); }
    else if (dir === 'dd') { r = Math.floor(rng() * (GRID_ROWS - len + 1)); c = Math.floor(rng() * (GRID_COLS - len + 1)); }
    else { r = len - 1 + Math.floor(rng() * (GRID_ROWS - len + 1)); c = Math.floor(rng() * (GRID_COLS - len + 1)); }
    const cand = { r, c, len, dir };
    const candCells = specCells(cand);
    let overlapsTooMuch = false;
    const crossingPartners = [];
    for (let si = 0; si < specCellCache.length; si++) {
      const otherCells = specCellCache[si];
      let shared = 0;
      for (const cc of candCells) for (const oc of otherCells) if (cc.row === oc.row && cc.col === oc.col) shared++;
      if (shared > 1) { overlapsTooMuch = true; break; }
      if (shared === 1) crossingPartners.push(si);
    }
    if (overlapsTooMuch) continue;
    const forbiddenColors = new Set(crossingPartners.map(si => specs[si].color));
    let color = PLANK_COLORS[Math.floor(rng() * PLANK_COLORS.length)];
    for (let colorTries = 0; forbiddenColors.has(color) && colorTries < 12; colorTries++) {
      color = PLANK_COLORS[Math.floor(rng() * PLANK_COLORS.length)];
    }
    specs.push({ ...cand, color });
    specCellCache.push(candCells);
    totalCrossings += crossingPartners.length;
  }
  const built = buildLevel('Board #' + seed, specs);
  if (!isLevelSolvableCapacity(built)) return generateLevel(seed + 7919, plankCount);
  const minCrossings = Math.max(1, Math.floor(plankCount / 2));
  if (totalCrossings < minCrossings) return generateLevel(seed + 104729, plankCount);
  return built;
}

const HAND_LEVELS = [
  [{ r: 3, c: 0, len: 2, dir: 'h', color: '#e08a2e' }],
  [{ r: 1, c: 0, len: 3, dir: 'h', color: '#5c8a3a' }, { r: 5, c: 0, len: 3, dir: 'h', color: '#e08a2e' }],
  [{ r: 1, c: 1, len: 5, dir: 'v', color: '#aeb4bc' }, { r: 3, c: 0, len: 3, dir: 'h', color: '#e08a2e' }],
  [{ r: 1, c: 0, len: 3, dir: 'dd', color: '#a8382e' }, { r: 3, c: 0, len: 3, dir: 'du', color: '#3f7d8c' }],
  [{ r: 0, c: 1, len: 3, dir: 'v', color: '#d9a53c' }, { r: 1, c: 0, len: 3, dir: 'h', color: '#e08a2e' },
  { r: 3, c: 0, len: 3, dir: 'dd', color: '#a8382e' }, { r: 5, c: 0, len: 3, dir: 'du', color: '#3f7d8c' }],
];
const TOTAL_LEVELS = 10000;
function difficultyForLevelV2(idx) {
  const levelNum = idx + 1;
  const config = {
    levelNum,
    dependencyDepth: 1,
    targetSharedScrews: 0,
    plateCount: 4,
    safeMoves: 3,
    baitMoves: 0,
    holePressure: 'low',
    cols: 3,
    rows: 8
  };

  if (levelNum === 2) {
    config.dependencyDepth = 2;
    config.targetSharedScrews = 1;
    config.plateCount = 5;
    config.safeMoves = 2;
    config.baitMoves = 0;
    config.holePressure = 'low';
    config.cols = 4;
    config.rows = 10;
  } else if (levelNum === 3) {
    config.dependencyDepth = 2;
    config.targetSharedScrews = 1;
    config.plateCount = 6;
    config.safeMoves = 2;
    config.baitMoves = 1;
    config.holePressure = 'medium';
    config.cols = 4;
    config.rows = 12;
  } else if (levelNum === 4) {
    config.dependencyDepth = 3;
    config.targetSharedScrews = 2;
    config.plateCount = 8;
    config.safeMoves = 2;
    config.baitMoves = 1;
    config.holePressure = 'medium';
    config.cols = 5;
    config.rows = 12;
  } else if (levelNum === 5) {
    config.dependencyDepth = 3;
    config.targetSharedScrews = 2;
    config.plateCount = 10;
    config.safeMoves = 1;
    config.baitMoves = 2;
    config.holePressure = 'medium';
    config.cols = 5;
    config.rows = 14;
  } else if (levelNum > 5) {
    config.dependencyDepth = Math.min(6, 3 + Math.floor((levelNum - 5) / 5));
    config.targetSharedScrews = Math.min(5, 2 + Math.floor((levelNum - 5) / 4));
    config.plateCount = Math.min(40, 10 + Math.floor((levelNum - 5) * 1.5));
    config.safeMoves = 1;
    config.baitMoves = Math.min(3, 1 + Math.floor((levelNum - 5) / 5));
    config.holePressure = levelNum > 10 ? 'high' : 'medium';
    config.cols = Math.min(7, 5 + Math.floor(levelNum / 15));
    config.rows = Math.min(20, 14 + Math.floor(levelNum / 5));
  }
  return config;
}
function getLevel(idx) {
  if (idx < V2_LEVELS.length) return V2_LEVELS[idx]();
  const config = difficultyForLevelV2(idx);
  LATTICE_COLS = config.cols;
  LATTICE_ROWS = config.rows;
  return generateV2Level(4000 + idx, config);
}

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
let DPR = Math.min(window.devicePixelRatio || 1, 2);
let boardRect = { x: 0, y: 0, w: 0, h: 0, cell: 0 };
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  canvas.width = Math.round(w * DPR); canvas.height = Math.round(h * DPR);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  layoutBoard(w, h);
  layoutWorldBoard(w, h);
}
function layoutBoard(w, h) {
  const topGap = h < 450 ? 40 : (h < 600 ? 50 : 60);
  const bottomGap = h < 450 ? 34 : (h < 600 ? 42 : 50);
  const sidePad = Math.max(8, Math.min(28, w * 0.05));
  let cell = 40;
  let framePad = 20, availW = 0;
  for (let i = 0; i < 3; i++) {
    framePad = Math.max(20, cell * 0.55);
    availW = w - sidePad * 2 - framePad * 2;
    const availH = h - topGap - bottomGap - framePad * 2;
    cell = Math.max(20, Math.min(availW / GRID_COLS, availH / GRID_ROWS));
  }
  const colPitch = Math.min(cell * 1.28, availW / GRID_COLS);
  const boardW = colPitch * GRID_COLS, boardH = cell * GRID_ROWS;
  const totalV = h - topGap - bottomGap;
  boardRect = { x: (w - boardW) / 2, y: topGap + (totalV - boardH) / 2, w: boardW, h: boardH, cell, colPitch };
}
window.addEventListener('resize', resize);
function cellToXY(row, col) { return { x: boardRect.x + col * boardRect.colPitch + boardRect.colPitch / 2, y: boardRect.y + row * boardRect.cell + boardRect.cell / 2 }; }

function roundRectPath(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

const grainCache = {};
function getGrain(color, w, h) {
  w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
  const key = color + '_' + w + '_' + h;
  if (grainCache[key]) return grainCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  const rng = mulberry32(hashStr(key));
  g.strokeStyle = 'rgba(0,0,0,.16)';
  for (let i = 0; i < Math.max(5, h / 7); i++) {
    g.lineWidth = 1 + rng() * 1.3;
    g.globalAlpha = .12 + rng() * .16;
    g.beginPath();
    let y = rng() * h;
    g.moveTo(0, y);
    for (let x = 0; x <= w; x += 9) { y += (rng() - .5) * 4.5; g.lineTo(x, y); }
    g.stroke();
  }
  g.globalAlpha = 1;
  grainCache[key] = c;
  return c;
}
function getPlankGrain(color, w, h) {
  w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
  const key = 'plank_' + color + '_' + w + '_' + h;
  if (grainCache[key]) return grainCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  const rng = mulberry32(hashStr(key));
  g.strokeStyle = 'rgba(0,0,0,.2)';
  for (let i = 0; i < Math.max(6, h / 5); i++) {
    g.lineWidth = 1 + rng() * 1.4;
    g.globalAlpha = .16 + rng() * .22;
    g.beginPath();
    let y = rng() * h;
    g.moveTo(0, y);
    for (let x = 0; x <= w; x += 7) { y += (rng() - .5) * 7.5; g.lineTo(x, y); }
    g.stroke();
  }
  g.globalAlpha = 1;
  grainCache[key] = c;
  return c;
}
const METAL_COLOR = '#aeb4bc';
function isMetalColor(color) { return color === METAL_COLOR; }
function getBrushedMetal(color, w, h) {
  w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
  const key = 'metal_' + color + '_' + w + '_' + h;
  if (grainCache[key]) return grainCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  const rng = mulberry32(hashStr(key));
  g.strokeStyle = 'rgba(20,22,26,.22)';
  for (let i = 0; i < Math.max(10, h / 2.2); i++) {
    g.lineWidth = .6 + rng() * .7;
    g.globalAlpha = .08 + rng() * .14;
    const y = rng() * h;
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (rng() - .5) * 1.4); g.stroke();
  }
  g.globalAlpha = 1;
  const sheen = g.createLinearGradient(0, 0, w * 0.4, h);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(.5, 'rgba(255,255,255,.35)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sheen; g.fillRect(0, 0, w, h);
  grainCache[key] = c;
  return c;
}

function boardFrameRect() {
  const { x, y, w, h } = boardRect;
  const pad = Math.max(20, boardRect.cell * 0.55);
  return { fx: x - pad, fy: y - pad, fw: w + pad * 2, fh: h + pad * 2, pad };
}
function drawBoardBase() {
  const { fx, fy, fw, fh, pad } = boardFrameRect();
  const radius = pad * 0.85;
  ctx.save();
  roundRectPath(ctx, fx, fy, fw, fh, radius);
  ctx.fillStyle = '#190402';
  ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 12;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.clip();
  const grain = getGrain('#f0dcae', fw, fh);
  ctx.drawImage(grain, fx, fy, fw, fh);
  const vign = ctx.createRadialGradient(fx + fw / 2, fy + fh / 2, Math.min(fw, fh) * 0.25, fx + fw / 2, fy + fh / 2, Math.max(fw, fh) * 0.75);
  vign.addColorStop(0, 'rgba(0,0,0,0)'); vign.addColorStop(1, 'rgba(60,32,12,.22)');
  ctx.fillStyle = vign; ctx.fillRect(fx, fy, fw, fh);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(60,32,12,.4)'; ctx.lineWidth = 2;
  roundRectPath(ctx, fx, fy, fw, fh, radius); ctx.stroke();
  ctx.restore();
}
function drawSocketHole(x, y, r, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha == null ? 1 : alpha;
  ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  const hole = ctx.createRadialGradient(0, 0, r * 0.05, 0, 0, r);
  hole.addColorStop(0, '#0a0603');
  hole.addColorStop(0.4, '#150e07');
  hole.addColorStop(0.75, '#241a10');
  hole.addColorStop(1, '#3c2a1a');
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = hole; ctx.fill();
  const shade = ctx.createRadialGradient(r * 0.4, r * 0.4, 0, r * 0.4, r * 0.4, r * 0.9);
  shade.addColorStop(0, 'rgba(0,0,0,.22)');
  shade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shade; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.32)';
  ctx.lineWidth = Math.max(1, r * 0.075);
  ctx.beginPath(); ctx.arc(0, 0, r - ctx.lineWidth / 2, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,224,170,.3)';
  ctx.lineWidth = Math.max(1, r * 0.055);
  ctx.beginPath(); ctx.arc(0, 0, r - ctx.lineWidth / 2, Math.PI * 1.0, Math.PI * 1.8);
  ctx.stroke();
  ctx.restore();
}
function drawPlankHoleCutout(lx, ly, r, worldX, worldY) {
  ctx.save();
  ctx.translate(lx, ly);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); // back to the same base transform resize() sets - everything from here is in real board/screen coordinates, not plank-local ones
  const { fx, fy, fw, fh } = boardFrameRect();
  ctx.fillStyle = '#f0dcae';
  ctx.fillRect(worldX - r - 2, worldY - r - 2, r * 2 + 4, r * 2 + 4);
  const grain = getGrain('#f0dcae', fw, fh);
  ctx.drawImage(grain, fx, fy, fw, fh);
  const vign = ctx.createRadialGradient(fx + fw / 2, fy + fh / 2, Math.min(fw, fh) * 0.25, fx + fw / 2, fy + fh / 2, Math.max(fw, fh) * 0.75);
  vign.addColorStop(0, 'rgba(0,0,0,0)'); vign.addColorStop(1, 'rgba(60,32,12,.22)');
  ctx.fillStyle = vign; ctx.fillRect(fx, fy, fw, fh);
  ctx.strokeStyle = 'rgba(0,0,0,.3)';
  ctx.lineWidth = Math.max(1, r * 0.12);
  ctx.beginPath(); ctx.arc(worldX, worldY, r - ctx.lineWidth / 2, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
function drawScrewVisual(x, y, rot, r, bright, idleSeed) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath(); ctx.ellipse(0, r * 0.5, r * 0.85, r * 0.32, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = bright ? '#f1e2b8' : '#b9ad8e';
  ctx.fill();
  ctx.lineWidth = Math.max(1, r * 0.13);
  ctx.strokeStyle = bright ? '#8a6a3a' : '#5c4e38';
  ctx.stroke();
  ctx.strokeStyle = '#241a0d';
  ctx.lineWidth = Math.max(1.8, r * 0.24);
  ctx.lineCap = 'round';
  const g = r * 0.5;
  ctx.beginPath(); ctx.moveTo(-g, -g); ctx.lineTo(g, g); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(g, -g); ctx.lineTo(-g, g); ctx.stroke();
  ctx.restore();
}
function drawScrewVisualWorld(worldX, worldY, rot, r, bright, idleSeed) {
  ctx.save();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawScrewVisual(worldX, worldY, rot, r, bright, idleSeed);
  ctx.restore();
}
function drawDecoSlots(lvl) {
  const r = boardRect.cell * 0.18;
  for (const ds of lvl.decoSlots) {
    const { x, y } = cellToXY(ds.row, ds.col);
    drawSocketHole(x, y, r);
    if (ds.occupant) {
      const s = screwsById[ds.occupant];
      if (s && s.state === 'REMOVED') drawScrewVisual(x, y, s.rot || 0, boardRect.cell * 0.15, true, (s.rot || 0) * 37);
    }
  }
}
function isHoleBlockedByPlank(x, y, ownerPlank) {
  for (const other of level.planks) {
    if (other === ownerPlank || other.state === 'GONE') continue;
    if (pointInConvexPolygon({ x, y }, plankCorePolygon(other))) return true;
  }
  return false;
}
function isSharedCellCoherent(plank, index) {
  const cell = plank.cells[index];
  const owners = level.cellOwners[cell.row + '_' + cell.col];
  if (!owners || owners.length < 2) return true;
  const pos = getHoleWorldPosition(plank, index);
  for (const o of owners) {
    const op = planksById[o.plankId];
    if (op === plank || op.state === 'GONE') continue;
    const opos = getHoleWorldPosition(op, o.homeIndex);
    if (Math.hypot(pos.x - opos.x, pos.y - opos.y) > 0.5) return false;
  }
  return true;
}
function isCoincidentSharedHole(plank, index) {
  const cell = plank.cells[index];
  const owners = level.cellOwners[cell.row + '_' + cell.col];
  if (!owners || owners.length < 2) return false;
  const pos = getHoleWorldPosition(plank, index);
  for (const o of owners) {
    const op = planksById[o.plankId];
    if (op === plank || op.state === 'GONE') continue;
    const opos = getHoleWorldPosition(op, o.homeIndex);
    if (Math.hypot(pos.x - opos.x, pos.y - opos.y) <= 0.5) return true;
  }
  return false;
}
function findEmptySlotWorld(fromX, fromY, excludePlank, excludeIndex) {
  let best = null, bestD = Infinity;
  for (const p of level.planks) {
    if (p.state !== 'PINNED') continue;
    if (p._physFree && !isPlankSettled(p)) continue;
    for (let i = 0; i < p.slotOccupant.length; i++) {
      if (p.slotOccupant[i] !== null) continue;
      if (p === excludePlank && i === excludeIndex) continue; // the screw's own home it's leaving right now - not a real destination
      if (!isSharedCellCoherent(p, i)) continue; // a lattice-crossing hole whose owning planks have physically diverged - ambiguous, not a real single destination
      const { x, y } = getHoleWorldPosition(p, i); // the hole's CURRENT position - live, not a cached/static one, even though a still-supported plank never actually moves
      if (isHoleBlockedByPlank(x, y, p)) continue; // another moving plank is currently sitting on top of this hole
      const d = Math.hypot(fromX - x, fromY - y);
      if (d < bestD) { bestD = d; best = { type: 'plank', plank: p, index: i, x, y }; }
    }
  }
  for (let i = 0; i < level.decoSlots.length; i++) {
    const ds = level.decoSlots[i];
    if (ds.occupant !== null) continue;
    const { x, y } = cellToXY(ds.row, ds.col);
    if (isHoleBlockedByPlank(x, y, null)) continue; // a plank is currently covering this deco hole
    const d = Math.hypot(fromX - x, fromY - y);
    if (d < bestD) { bestD = d; best = { type: 'deco', index: i, x, y }; }
  }
  return best;
}
function pickEmptyHole(pt) {
  if (!level || !liftedScrew) return null;
  const R = boardRect.cell * 0.5 * 1.3;
  let best = null, bestD = Infinity;
  const srcLoc = liftedScrew._liftSrc;
  if (srcLoc) {
    if (srcLoc.type === 'plank' && srcLoc.plank) {
      const srcPos = getHoleWorldPosition(srcLoc.plank, srcLoc.index);
      const srcD = Math.hypot(pt.x - srcPos.x, pt.y - srcPos.y);
      if (srcD < R) {
        return { type: 'plank', plank: srcLoc.plank, index: srcLoc.index, x: srcPos.x, y: srcPos.y, isSource: true };
      }
    } else if (srcLoc.type === 'deco') {
      const ds = level.decoSlots[srcLoc.index];
      if (ds) {
        const srcPos = cellToXY(ds.row, ds.col);
        const srcD = Math.hypot(pt.x - srcPos.x, pt.y - srcPos.y);
        if (srcD < R) {
          return { type: 'deco', index: srcLoc.index, x: srcPos.x, y: srcPos.y, isSource: true };
        }
      }
    }
  }
  for (const p of level.planks) {
    if (p.state !== 'PINNED') continue;
    if (p._physFree && !isPlankSettled(p)) continue; // see findEmptySlotWorld - only a STILL-MOVING free plank's holes are excluded, not a zero-support one that's already come to rest or is merely on capacity-hold
    for (let i = 0; i < p.slotOccupant.length; i++) {
      if (p.slotOccupant[i] !== null) continue;
      if (!isSharedCellCoherent(p, i)) continue; // see findEmptySlotWorld - a diverged lattice-crossing hole isn't a real single destination
      const { x, y } = getHoleWorldPosition(p, i); // live position via the shared authority, not the plank's static grid cell (items 13/39/67)
      if (isHoleBlockedByPlank(x, y, p)) continue; // another moving plank is currently sitting on top of this hole
      const d = Math.hypot(pt.x - x, pt.y - y);
      if (d < R && d < bestD) { bestD = d; best = { type: 'plank', plank: p, index: i, x, y }; }
    }
  }
  for (let i = 0; i < level.decoSlots.length; i++) {
    const ds = level.decoSlots[i];
    if (ds.occupant !== null) continue;
    const { x, y } = cellToXY(ds.row, ds.col);
    if (isHoleBlockedByPlank(x, y, null)) continue; // a plank is currently covering this deco hole
    const d = Math.hypot(pt.x - x, pt.y - y);
    if (d < R && d < bestD) { bestD = d; best = { type: 'deco', index: i, x, y }; }
  }
  return best;
}

function drawPlank(p) {
  if (p.orientation === 'tri') drawTriPlank(p); else drawBarPlank(p);
}
function drawBarPlank(p) {
  if (p.state === 'GONE') return;
  const a = cellToXY(p.cells[0].row, p.cells[0].col);
  const b = cellToXY(p.cells[p.cells.length - 1].row, p.cells[p.cells.length - 1].col);
  const ox = p.releaseOffsetPx.x, oy = p.releaseOffsetPx.y;
  const ax = a.x + ox, ay = a.y + oy, bx = b.x + ox, by = b.y + oy;
  const midx = (ax + bx) / 2, midy = (ay + by) / 2;
  const len = Math.hypot(bx - ax, by - ay) + boardRect.cell * 0.9;
  const thick = boardRect.cell * 0.48;
  const angle = Math.atan2(by - ay, bx - ax);
  const idleBreath = p.state === 'PINNED' ? 1 + Math.sin(idleT * 0.7 + p.wobbleSeed) * 0.004 : 1;
  const introScale = p.introScale != null ? p.introScale : 1;
  const squash = p.releaseSquash || { x: 1, y: 1 };
  ctx.save();
  if (p.sagAngle) {
    ctx.translate(p.sagPivotX, p.sagPivotY);
    ctx.rotate(p.sagAngle);
    ctx.translate(-p.sagPivotX, -p.sagPivotY);
  }
  ctx.translate(midx, midy);
  ctx.rotate(angle + ((p.state === 'RELEASING' || p._physFree) ? p.releaseWobble : 0) + (p.jiggle || 0));
  ctx.scale(introScale * squash.x, introScale * squash.y * idleBreath);
  const r = thick * 0.3;
  ctx.shadowColor = 'rgba(0,0,0,.5)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 4 + p.layer * 0.8;
  roundRectPath(ctx, -len / 2, -thick / 2, len, thick, r);
  ctx.fillStyle = p.color; ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save(); ctx.clip();
  const metal = isMetalColor(p.color);
  ctx.globalAlpha = metal ? 0.7 : .55;
  const grain = metal ? getBrushedMetal(p.color, len, thick) : getPlankGrain(p.color, len, thick);
  ctx.drawImage(grain, -len / 2, -thick / 2, len, thick);
  ctx.globalAlpha = 1;
  ctx.restore();
  const coreLen = Math.hypot(bx - ax, by - ay);
  const n = p.cells.length;
  const holeR = boardRect.cell * 0.16;
  for (let i = 0; i < n; i++) {
    const frac = n > 1 ? i / (n - 1) : 0.5;
    const lx = (frac - 0.5) * coreLen;
    const occId = p.slotOccupant[i];
    const wp = getHoleWorldPosition(p, i);
    if (isCoincidentSharedHole(p, i)) drawSocketHole(lx, 0, holeR);
    else drawPlankHoleCutout(lx, 0, holeR, wp.x, wp.y);
    if (!occId) continue;
    const s = screwsById[occId];
    if (!s) continue;
    if (s.state === 'LOCKED') {
      const top = getTopScrewAt(level, s.row, s.col);
      const isTop = top && top.id === s.id;
      const baseR = boardRect.cell * 0.15;
      const idleBob = (isTop) ? Math.sin(idleT * 1.6 + (s.rot || 0) * 37) * boardRect.cell * 0.006 : 0;
      const scale = (isTop ? 1 : 0.72) * (s.pressScale || 1) * (s.hintScale || 1);
      drawScrewVisualWorld(wp.x, wp.y + idleBob, s.rot || 0, baseR * scale, isTop, (s.rot || 0) * 37);
    } else if (s.state === 'REMOVED') {
      drawScrewVisualWorld(wp.x, wp.y, s.rot || 0, boardRect.cell * 0.15, true, (s.rot || 0) * 37);
    }
  }
  ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 1.6;
  roundRectPath(ctx, -len / 2, -thick / 2, len, thick, r); ctx.stroke();
  ctx.restore();
}
function roundedPolygonPath(c, pts, outset, radius) {
  const expanded = pts.map(p => {
    const d = Math.hypot(p.x, p.y) || 1;
    const f = (d + outset) / d;
    return { x: p.x * f, y: p.y * f };
  });
  const n = expanded.length;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const prev = expanded[(i - 1 + n) % n], cur = expanded[i], next = expanded[(i + 1) % n];
    const v1x = cur.x - prev.x, v1y = cur.y - prev.y, len1 = Math.hypot(v1x, v1y) || 1;
    const v2x = next.x - cur.x, v2y = next.y - cur.y, len2 = Math.hypot(v2x, v2y) || 1;
    const r = Math.min(radius, len1 * 0.4, len2 * 0.4);
    const p1x = cur.x - (v1x / len1) * r, p1y = cur.y - (v1y / len1) * r;
    const p2x = cur.x + (v2x / len2) * r, p2y = cur.y + (v2y / len2) * r;
    if (i === 0) c.moveTo(p1x, p1y); else c.lineTo(p1x, p1y);
    c.arcTo(cur.x, cur.y, p2x, p2y, r);
  }
  c.closePath();
}
function drawTriPlank(p) {
  if (p.state === 'GONE') return;
  const ox = p.releaseOffsetPx.x, oy = p.releaseOffsetPx.y;
  const world = p.cells.map(cell => { const w = cellToXY(cell.row, cell.col); return { x: w.x + ox, y: w.y + oy }; });
  const cx = (world[0].x + world[1].x + world[2].x) / 3, cy = (world[0].y + world[1].y + world[2].y) / 3;
  const local = world.map(w => ({ x: w.x - cx, y: w.y - cy }));
  const idleBreath = p.state === 'PINNED' ? 1 + Math.sin(idleT * 0.7 + p.wobbleSeed) * 0.004 : 1;
  const introScale = p.introScale != null ? p.introScale : 1;
  const squash = p.releaseSquash || { x: 1, y: 1 };
  ctx.save();
  if (p.sagAngle) {
    ctx.translate(p.sagPivotX, p.sagPivotY);
    ctx.rotate(p.sagAngle);
    ctx.translate(-p.sagPivotX, -p.sagPivotY);
  }
  ctx.translate(cx, cy);
  ctx.rotate(((p.state === 'RELEASING' || p._physFree) ? p.releaseWobble : 0) + (p.jiggle || 0));
  ctx.scale(introScale * squash.x, introScale * squash.y * idleBreath);
  const pad = boardRect.cell * 0.26, radius = boardRect.cell * 0.22;
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 4 + p.layer * 0.8;
  roundedPolygonPath(ctx, local, pad, radius);
  ctx.fillStyle = p.color; ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save(); ctx.clip();
  const metal = isMetalColor(p.color);
  ctx.globalAlpha = metal ? 0.7 : .55;
  const minX = Math.min(...local.map(q => q.x)) - pad, maxX = Math.max(...local.map(q => q.x)) + pad;
  const minY = Math.min(...local.map(q => q.y)) - pad, maxY = Math.max(...local.map(q => q.y)) + pad;
  const gw = maxX - minX, gh = maxY - minY;
  const grain = metal ? getBrushedMetal(p.color, gw, gh) : getPlankGrain(p.color, gw, gh);
  ctx.drawImage(grain, minX, minY, gw, gh);
  ctx.globalAlpha = 1;
  ctx.restore();
  const holeR = boardRect.cell * 0.16;
  for (let i = 0; i < 3; i++) {
    const lx = local[i].x, ly = local[i].y;
    const occId = p.slotOccupant[i];
    const wp = getHoleWorldPosition(p, i);
    if (isCoincidentSharedHole(p, i)) drawSocketHole(lx, ly, holeR);
    else drawPlankHoleCutout(lx, ly, holeR, wp.x, wp.y);
    if (!occId) continue;
    const s = screwsById[occId];
    if (!s) continue;
    if (s.state === 'LOCKED') {
      const top = getTopScrewAt(level, s.row, s.col);
      const isTop = top && top.id === s.id;
      const baseR = boardRect.cell * 0.15;
      const idleBob = isTop ? Math.sin(idleT * 1.6 + (s.rot || 0) * 37) * boardRect.cell * 0.006 : 0;
      const scale = (isTop ? 1 : 0.72) * (s.pressScale || 1) * (s.hintScale || 1);
      drawScrewVisualWorld(wp.x, wp.y + idleBob, s.rot || 0, baseR * scale, isTop, (s.rot || 0) * 37);
    } else if (s.state === 'REMOVED') {
      drawScrewVisualWorld(wp.x, wp.y, s.rot || 0, boardRect.cell * 0.15, true, (s.rot || 0) * 37);
    }
  }
  ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 1.8;
  roundedPolygonPath(ctx, local, pad, radius); ctx.stroke();
  ctx.restore();
}

function drawInFlightScrew(s) {
  const { x, y } = getScrewWorldPosition(s);
  const baseR = boardRect.cell * 0.15;
  const scale = (s.animScale != null ? s.animScale : 1) * (s.pressScale || 1);
  const r = baseR * scale;
  drawScrewVisual(x, y, (s.rot || 0) + (s.animRot || 0), r, true, (s.rot || 0) * 37);
}
function render(lvl) {
  if (lvl && lvl.engine === 'v2') { renderV2(lvl); return; }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!lvl) return;
  ctx.save();
  if (celebrationScale !== 1) {
    const cx = boardRect.x + boardRect.w / 2, cy = boardRect.y + boardRect.h / 2;
    ctx.translate(cx, cy); ctx.scale(celebrationScale, celebrationScale); ctx.translate(-cx, -cy);
  }
  drawBoardBase();
  drawDecoSlots(lvl);
  const planksSorted = [...lvl.planks].sort((a, b) => {
    const ra = a.state === 'RELEASING' ? 0 : 1, rb = b.state === 'RELEASING' ? 0 : 1;
    return ra !== rb ? ra - rb : a.layer - b.layer;
  });
  for (const p of planksSorted) { drawPlank(p); }
  for (const s of lvl.screws) {
    if (s.state === 'LIFTING' || s.state === 'WAITING' || s.state === 'TRAVELING') drawInFlightScrew(s);
  }
  drawParticles(ctx);
  if (DEBUG_PHYSICS) drawDebugPhysics(lvl);
  ctx.restore();
}
function plankWorldCenterOfMass(p) {
  const ox = p.releaseOffsetPx.x, oy = p.releaseOffsetPx.y;
  let sx = 0, sy = 0;
  for (const c of p.cells) { const w = cellToXY(c.row, c.col); sx += w.x + ox; sy += w.y + oy; }
  let com = { x: sx / p.cells.length, y: sy / p.cells.length };
  if (p.sagAngle) com = rotateAroundPoint(com, p.sagPivotX, p.sagPivotY, p.sagAngle);
  return com;
}
let lastPointerPt = null; // set on every pointerdown - purely for the debug overlay's hit-radius ring
function drawDebugPhysics(lvl) {
  ctx.save();
  ctx.font = '10px monospace';
  ctx.fillStyle = '#ff5fd6';
  for (const s of lvl.screws) {
    const { x, y } = getScrewWorldPosition(s);
    ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 2.5;
  for (const s of lvl.screws) {
    if (s.state !== 'LOCKED') continue;
    const { x, y } = getScrewWorldPosition(s);
    ctx.beginPath(); ctx.arc(x, y, boardRect.cell * SCREW_R_FACTOR + 3, 0, Math.PI * 2); ctx.stroke();
  }
  for (const p of lvl.planks) {
    if (p.state === 'GONE') continue;
    const poly = plankWorldPolygon(p);
    ctx.strokeStyle = p.state === 'RELEASING' ? '#ff5252' : (p._physFree ? '#ff9f4f' : '#4fc3f7');
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    poly.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1;
    for (let i = 0; i < p.cells.length; i++) {
      const { x, y } = getHoleWorldPosition(p, i);
      ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    const { x: comX, y: comY } = plankWorldCenterOfMass(p);
    ctx.fillStyle = '#ff5252';
    ctx.beginPath(); ctx.arc(comX, comY, 3.5, 0, Math.PI * 2); ctx.fill();
    if (p.state === 'RELEASING' || p._physFree) {
      const vecColor = p._physFree && p.state !== 'RELEASING' ? '#ff9f4f' : '#4fc3f7';
      ctx.strokeStyle = vecColor;
      ctx.beginPath(); ctx.moveTo(comX, comY); ctx.lineTo(comX + p.phys.vx * 0.15, comY + p.phys.vy * 0.15); ctx.stroke();
      ctx.fillStyle = vecColor;
      const tag = p._physFree && p.state !== 'RELEASING' ? ' [free, gated by puzzle]' : '';
      ctx.fillText('v=(' + p.phys.vx.toFixed(0) + ',' + p.phys.vy.toFixed(0) + ') Ï‰=' + p.phys.angularVelocity.toFixed(2) + tag, comX + 8, comY + 14);
    }
    const supports = getActiveSupports(p);
    ctx.fillStyle = '#59c97a';
    for (const i of supports) {
      const { x, y } = getHoleWorldPosition(p, i);
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
    }
    if (p._debugPredicted) {
      ctx.strokeStyle = 'rgba(255,159,79,.8)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(comX, comY); ctx.lineTo(p._debugPredicted.x, p._debugPredicted.y); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (p._debugContact) {
      ctx.fillStyle = '#4fe3ff';
      ctx.beginPath(); ctx.arc(p._debugContact.x, p._debugContact.y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(79,227,255,.7)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(comX, comY); ctx.lineTo(p._debugContact.x, p._debugContact.y); ctx.stroke();
      ctx.fillStyle = '#4fe3ff';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('CONTACT', p._debugContact.x + 7, p._debugContact.y - 7);
      ctx.font = '10px monospace';
    }
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.fillText(p.phys.mode + ' supports=' + supports.length + (p._touchingScrew ? ' [touching]' : ''), comX + 8, comY - 18);
  }
  if (lastPointerPt) {
    ctx.strokeStyle = 'rgba(190,120,255,.85)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(lastPointerPt.x, lastPointerPt.y, boardRect.cell * 0.5 * 1.35, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(190,120,255,.85)';
    ctx.beginPath(); ctx.arc(lastPointerPt.x, lastPointerPt.y, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}


const WORLD = { width: 320, height: 620 };
let boardScale = 1, boardOriginX = 0, boardOriginY = 0;
function worldToScreen(x, y) { return { x: boardOriginX + x * boardScale, y: boardOriginY + y * boardScale }; }
function screenToWorld(x, y) { return { x: (x - boardOriginX) / boardScale, y: (y - boardOriginY) / boardScale }; }
function layoutWorldBoard(w, h) {
  const topGap = h < 450 ? 40 : (h < 600 ? 50 : 60);
  const bottomGap = h < 450 ? 34 : (h < 600 ? 42 : 50);
  const sidePad = Math.max(8, Math.min(28, w * 0.05)), pad = 20;
  const availW = w - sidePad * 2 - pad * 2, availH = h - topGap - bottomGap - pad * 2;
  boardScale = Math.max(0.1, Math.min(availW / WORLD.width, availH / WORLD.height));
  const boardW = WORLD.width * boardScale, boardH = WORLD.height * boardScale;
  boardOriginX = (w - boardW) / 2;
  boardOriginY = topGap + pad + (availH - boardH) / 2;
}

function getPlateLocalPolygon(plate) {
  if (plate.shape === 'tri') {
    return plate.holes.map(h => ({ x: h.x, y: h.y }));
  }
  const hw = plate.width / 2, hh = plate.height / 2;
  return [{ x: -hw, y: -hh }, { x: hw, y: -hh }, { x: hw, y: hh }, { x: -hw, y: hh }];
}
function polygonMassProperties(poly) {
  let twiceArea = 0, cx = 0, cy = 0, inertiaTerm = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const cross = p.x * q.y - q.x * p.y;
    twiceArea += cross;
    cx += (p.x + q.x) * cross;
    cy += (p.y + q.y) * cross;
    inertiaTerm += cross * (
      p.x * p.x + p.x * q.x + q.x * q.x +
      p.y * p.y + p.y * q.y + q.y * q.y
    );
  }
  const signedArea = twiceArea / 2;
  const area = Math.abs(signedArea);
  if (area < 1e-6) {
    return { area: 1, com: { x: 0, y: 0 }, inertia: 1 };
  }
  const com = { x: cx / (3 * twiceArea), y: cy / (3 * twiceArea) };
  const density = 1;
  const mass = area * density;
  const inertiaOrigin = Math.abs(inertiaTerm) * density / 12;
  const inertia = Math.max(1, inertiaOrigin - mass * (com.x * com.x + com.y * com.y));
  return { area, com, inertia };
}
function getPlateWorldCOM(plate) {
  const localCOM = plate.localCOM || { x: 0, y: 0 };
  const b = plate.body, cos = Math.cos(b.angle), sin = Math.sin(b.angle);
  return {
    x: b.x + localCOM.x * cos - localCOM.y * sin,
    y: b.y + localCOM.x * sin + localCOM.y * cos,
  };
}
function plateWorldPolygon(plate) {
  const b = plate.body, cos = Math.cos(b.angle), sin = Math.sin(b.angle);
  return getPlateLocalPolygon(plate).map(pt => ({ x: b.x + pt.x * cos - pt.y * sin, y: b.y + pt.x * sin + pt.y * cos }));
}
function plateHoleById(plate, holeId) { return plate.holes.find(h => h.id === holeId); }
function getPlateHoleWorldPosition(plate, holeId) {
  const hole = plateHoleById(plate, holeId), b = plate.body;
  const cos = Math.cos(b.angle), sin = Math.sin(b.angle);
  return { x: b.x + hole.x * cos - hole.y * sin, y: b.y + hole.x * sin + hole.y * cos };
}
function createPlate(id, config) {
  const plate = {
    id, shape: config.shape, color: config.color,
    width: config.width, height: config.height,
    holes: config.holes.map(h => ({ id: h.id, x: h.x, y: h.y, occupant: h.occupant || null })),
    layer: config.layer || 0,
    state: 'PINNED', // puzzle-facing: PINNED | RELEASING | GONE
    introScale: 1,
    body: {
      x: config.x, y: config.y, angle: config.rotation || 0, // ONE authoritative transform -
      vx: 0, vy: 0, angularVelocity: 0,
      mass: 1, inertia: 1, mode: 'STATIC',
    },
    _physFree: false, _touchingScrew: false,
    _ownScrewIds: [], // filled in by whoever builds the level (see buildV2Level1)
  };
  const props = polygonMassProperties(getPlateLocalPolygon(plate));
  plate.localCOM = props.com;
  plate.body.mass = props.area;
  plate.body.inertia = props.inertia;
  return plate;
}

function screwHoleRefFor(screw, plateId) { return screw.holeRefs.find(r => r.plateId === plateId); }
function locateScrewV2(screw) {
  if (screw.currentLocation) {
    if (screw.currentLocation.type === 'plateStack') {
      return { type: 'plateStack', hostPlates: screw.currentLocation.hostPlates, boardHoleId: screw.currentLocation.boardHoleId };
    } else if (screw.currentLocation.type === 'plate') {
      return { type: 'plateStack', hostPlates: [{ plateId: screw.currentLocation.plateId, holeId: screw.currentLocation.holeId }], boardHoleId: screw.currentLocation.boardHoleId };
    } else {
      const bh = level.boardHoles.find(h => h.id === screw.currentLocation.boardHoleId);
      if (bh) return { type: 'board', hole: bh };
    }
  }
  return null; // mid-flight
}
function getScrewWorldPositionV2(screw, structuralOnly = false) {
  if (structuralOnly) return getScrewStructuralAnchorV2(screw);

  if (screw.state === 'LOCKED' || screw.state === 'REMOVED') {
    if (screw.currentLocation) {
      if (screw.currentLocation.type === 'plateStack' && screw.currentLocation.hostPlates && screw.currentLocation.hostPlates.length > 0) {
        const topHost = screw.currentLocation.hostPlates[0];
        const p = platesByIdV2[topHost.plateId];
        if (p) return getPlateHoleWorldPosition(p, topHost.holeId);
      } else if (screw.currentLocation.type === 'plate') {
        const p = platesByIdV2[screw.currentLocation.plateId];
        if (p) return getPlateHoleWorldPosition(p, screw.currentLocation.holeId);
      }
      const bh = level.boardHoles.find(h => h.id === screw.currentLocation.boardHoleId);
      if (bh) return { x: bh.x, y: bh.y };
    }
    return { x: screw.x, y: screw.y };
  }

  const loc = screw._liftSrc;
  const base = screw._liftHome || (loc && loc.type === 'plateStack' ? getPlateHoleWorldPosition(platesByIdV2[loc.hostPlates[0].plateId], loc.hostPlates[0].holeId) :
    loc && loc.type === 'plate' ? getPlateHoleWorldPosition(platesByIdV2[loc.plateId], loc.holeId) :
      loc ? { x: loc.hole.x, y: loc.hole.y } :
        { x: screw.x, y: screw.y });

  if (structuralOnly) return base;
  const waitElapsed = screw.state === 'WAITING' ? (idleT - (screw._waitStart || idleT)) : 0;
  const hoverBob = screw.state === 'WAITING' ? Math.sin(waitElapsed * 3) * 4 * Math.min(1, waitElapsed / 0.4) : 0;
  return { x: base.x + (screw.travelX || 0), y: base.y + (screw.animY || 0) + (screw.travelY || 0) + hoverBob };
}
function getScrewStructuralAnchorV2(screw) {
  return screw.boardAnchor ? { x: screw.boardAnchor.x, y: screw.boardAnchor.y } : { x: screw.anchorX || screw.x || 0, y: screw.anchorY || screw.y || 0 };
}
function isSeatedScrewV2(s) {
  if (s.state === 'LOCKED' || s.state === 'REMOVED') return true;
  if (s.state === 'LIFTING' && !s._sourceCleared) return true;
  return false;
}
function isPickableScrewV2(screw) {
  return !!screw && (screw.state === 'LOCKED' || screw.state === 'REMOVED');
}
function setHoleOccupant(plateId, holeId, screwId) {
  const hole = plateHoleById(platesByIdV2[plateId], holeId);
  if (hole) hole.occupant = screwId;
}

function arePlatesConnected(a, b) {
  return level.screws.some(s => s.state === 'LOCKED' && s.plates.includes(a.id) && s.plates.includes(b.id));
}
function getActiveSupportsV2(plate) {
  return level.screws.filter(s => {
    if (s.state === 'LOCKED') {
      const ref = screwHoleRefFor(s, plate.id);
      if (ref) {
        const hole = plateHoleById(plate, ref.holeId);
        if (hole && hole.occupant === s.id) return true;
      }
    }
    if ((s.state === 'LIFTING' || s.state === 'WAITING' || s.state === 'TRAVELING') && s._liftSrcPlates && s._liftSrcPlates.includes(plate.id)) return true;
    return false;
  });
}
function getPhysicalMountsV2(plate) {
  return level.screws.filter(s => {
    if (s.state === 'LOCKED') {
      const ref = screwHoleRefFor(s, plate.id);
      if (ref) {
        const hole = plateHoleById(plate, ref.holeId);
        if (hole && hole.occupant === s.id) return true;
      }
    }
    if ((s.state === 'LIFTING' || s.state === 'WAITING' || s.state === 'TRAVELING') && s._liftSrcPlates && s._liftSrcPlates.includes(plate.id)) return true;

    if (s.state === 'REMOVED' && s.currentLocation && s.currentLocation.type === 'plateStack' && s.currentLocation.hostPlates.some(hp => hp.plateId === plate.id)) {
      if (s.currentLocation.boardHoleId) return true;
    } else if (s.state === 'REMOVED' && s.currentLocation && s.currentLocation.type === 'plate' && s.currentLocation.plateId === plate.id) {
      if (s.currentLocation.boardHoleId) return true;
    }
    return false;
  });
}

function closestPointOnPolygon(px, py, poly) {
  let best = null, bestDistSq = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const abx = b.x - a.x, aby = b.y - a.y;
    const lenSq = abx * abx + aby * aby || 1;
    let t = ((px - a.x) * abx + (py - a.y) * aby) / lenSq;
    t = clamp(t, 0, 1);
    const cx = a.x + abx * t, cy = a.y + aby * t;
    const dx = cx - px, dy = cy - py, d = dx * dx + dy * dy;
    if (d < bestDistSq) { bestDistSq = d; best = { x: cx, y: cy }; }
  }
  return best || { x: px, y: py };
}
function findScrewHitsV2(selfPlate, poly) {
  const hits = [];
  const ownScrewIds = new Set(getActiveSupportsV2(selfPlate).map(s => s.id));
  for (const s of level.screws) {
    if (!isSeatedScrewV2(s) || ownScrewIds.has(s.id)) continue;
    if (s.currentLocation && s.currentLocation.type === 'plateStack' && s.currentLocation.hostPlates.some(hp => hp.plateId === selfPlate.id)) continue;
    if (s.currentLocation && s.currentLocation.type === 'plate' && s.currentLocation.plateId === selfPlate.id) continue;
    const pos = getScrewWorldPositionV2(s);
    const res = satCirclePolygon(pos.x, pos.y, s.radius, poly);
    if (res) {
      const contact = closestPointOnPolygon(pos.x, pos.y, poly);
      hits.push({ normal: res.normal, depth: res.depth, sx: pos.x, sy: pos.y, cx: contact.x, cy: contact.y });
    }
  }
  return hits;
}
function findObstacleHitsV2(selfPlate, poly) {
  let hits = findScrewHitsV2(selfPlate, poly);
  for (const p of level.plates) {
    if (p.state !== 'PINNED' && p.state !== 'FALLING' && p.state !== 'HINGED') continue;
    if (p.id === selfPlate.id || p.layer !== selfPlate.layer) continue;
    if (arePlatesConnected(p, selfPlate)) continue;
    const pPoly = plateWorldPolygon(p);
    const res = satPolygonPolygon(poly, pPoly);
    if (res) {
      const contact = closestPointOnPolygon(res.cx, res.cy, poly);
      hits.push({ normal: res.normal, depth: res.depth, sx: res.cx, sy: res.cy, cx: contact.x, cy: contact.y });
    }
  }
  return hits;
}
function plateMomentOfInertia(p) {
  const poly = getPlateLocalPolygon(p); // already centered on the plate's own origin - no offset needed
  let sum = 0;
  for (const v of poly) sum += v.x * v.x + v.y * v.y;
  return Math.max(1, sum / poly.length);
}

const GRAVITY_V2 = 900, FREE_LINEAR_DAMPING_V2 = 1.1, FREE_ANGULAR_DAMPING_V2 = 1.4, HINGE_PIVOT_DAMPING_V2 = 1.6;
function isPlateSettledV2(p) { return Math.abs(p.body.vx) < 2 && Math.abs(p.body.vy) < 2; }
function applyHingeDelta(p, delta) {
  const cos = Math.cos(delta), sin = Math.sin(delta);
  const dx0 = p._hingeLocalOffsetX, dy0 = p._hingeLocalOffsetY;
  p.body.x = p._hingePivotX + (dx0 * cos - dy0 * sin);
  p.body.y = p._hingePivotY + (dx0 * sin + dy0 * cos);
  p.body.angle = p._hingeBaseAngle + delta;
}
const MAX_CONTACT_ITERATIONS_V2 = 8, FRICTION_V2 = 0.22;
const FIXED_PHYSICS_DT_V2 = 1 / 120;
const TOI_MAX_DEPTH_V2 = 4;
const TOI_MIN_DT_V2 = 1 / 960;
const POSITION_SLOP_V2 = 0.12;
const POSITION_CORRECTION_V2 = 0.34;
const CONTACT_RESTITUTION_V2 = 0.04;
let v2PhysicsAccumulator = 0;

function snapshotPlateBodyV2(p) {
  return { x: p.body.x, y: p.body.y, angle: p.body.angle, vx: p.body.vx, vy: p.body.vy, angularVelocity: p.body.angularVelocity };
}
function restorePlateBodyV2(p, s) {
  p.body.x = s.x; p.body.y = s.y; p.body.angle = s.angle; p.body.vx = s.vx; p.body.vy = s.vy; p.body.angularVelocity = s.angularVelocity;
}
function buildStructuralJointsV2(p) {
  const supports = p.state === 'PINNED' ? getPhysicalMountsV2(p) : [];
  return supports.map(s => {
    let localHole, anchorX, anchorY;
    if (s.state === 'REMOVED' && s.currentLocation && s.currentLocation.type === 'plateStack' && s.currentLocation.hostPlates.some(hp => hp.plateId === p.id)) {
      const hp = s.currentLocation.hostPlates.find(hp => hp.plateId === p.id);
      localHole = plateHoleById(p, hp.holeId);
      const bh = level.boardHoles.find(h => h.id === s.currentLocation.boardHoleId);
      anchorX = bh.x;
      anchorY = bh.y;
    } else if (s.state === 'REMOVED' && s.currentLocation && s.currentLocation.type === 'plate' && s.currentLocation.plateId === p.id) {
      localHole = plateHoleById(p, s.currentLocation.holeId);
      const bh = level.boardHoles.find(h => h.id === s.currentLocation.boardHoleId);
      anchorX = bh.x;
      anchorY = bh.y;
    } else if (s.state === 'LIFTING' && s._liftSrc && s._liftSrc.type === 'plateStack' && s._liftSrc.hostPlates.some(hp => hp.plateId === p.id) && !screwHoleRefFor(s, p.id)) {
      const hp = s._liftSrc.hostPlates.find(hp => hp.plateId === p.id);
      localHole = plateHoleById(p, hp.holeId);
      const bh = level.boardHoles.find(h => h.id === s._liftSrc.boardHoleId);
      anchorX = bh.x;
      anchorY = bh.y;
    } else if (s.state === 'LIFTING' && s._liftSrc && s._liftSrc.type === 'plate' && s._liftSrc.plateId === p.id && !screwHoleRefFor(s, p.id)) {
      localHole = plateHoleById(p, s._liftSrc.holeId);
      const bh = level.boardHoles.find(h => h.id === s._liftSrc.boardHoleId);
      anchorX = bh.x;
      anchorY = bh.y;
    } else {
      const ref = screwHoleRefFor(s, p.id);
      localHole = plateHoleById(p, ref.holeId);
      const anchor = getScrewStructuralAnchorV2(s);
      anchorX = anchor.x;
      anchorY = anchor.y;
    }
    return { screwId: s.id, localX: localHole.x, localY: localHole.y, anchorX, anchorY };
  });
}
function solveStructuralVelocityV2(p, joints, dt, invM, invI) {
  for (const joint of joints) {
    const cos = Math.cos(p.body.angle), sin = Math.sin(p.body.angle);
    const rx = joint.localX * cos - joint.localY * sin;
    const ry = joint.localX * sin + joint.localY * cos;
    const currentX = p.body.x + rx;
    const currentY = p.body.y + ry;
    const errX = currentX - joint.anchorX;
    const errY = currentY - joint.anchorY;
    const pointVx = p.body.vx - p.body.angularVelocity * ry;
    const pointVy = p.body.vy + p.body.angularVelocity * rx;
    const beta = 0.28;
    const dvx = -pointVx - (beta / Math.max(dt, TOI_MIN_DT_V2)) * errX;
    const dvy = -pointVy - (beta / Math.max(dt, TOI_MIN_DT_V2)) * errY;
    const k11 = invM + ry * ry * invI;
    const k12 = -rx * ry * invI;
    const k22 = invM + rx * rx * invI;
    const det = Math.max(k11 * k22 - k12 * k12, 1e-6);
    const jx = (k22 * dvx - k12 * dvy) / det;
    const jy = (-k12 * dvx + k11 * dvy) / det;
    p.body.vx += jx * invM;
    p.body.vy += jy * invM;
    p.body.angularVelocity += (rx * jy - ry * jx) * invI;
    if (DEBUG_PHYSICS && Math.hypot(errX, errY) > 0.75) {
      console.error('STRUCTURAL JOINT VIOLATION', p.id, joint.screwId, { anchorX: joint.anchorX, anchorY: joint.anchorY, holeX: currentX, holeY: currentY, error: Math.hypot(errX, errY) });
    }
  }
}
function solveStructuralPositionV2(p, joints, invM, invI) {
  for (const joint of joints) {
    const cos = Math.cos(p.body.angle), sin = Math.sin(p.body.angle);
    const rx = joint.localX * cos - joint.localY * sin;
    const ry = joint.localX * sin + joint.localY * cos;
    const currentX = p.body.x + rx;
    const currentY = p.body.y + ry;
    const errX = currentX - joint.anchorX;
    const errY = currentY - joint.anchorY;
    const err = Math.hypot(errX, errY);
    if (err <= POSITION_SLOP_V2) continue;
    const corr = err * POSITION_CORRECTION_V2;
    const nx = errX / err, ny = errY / err;
    const rCrossN = rx * ny - ry * nx;
    const denom = invM + rCrossN * rCrossN * invI;
    const impulse = corr / Math.max(denom, 1e-6);
    p.body.x -= impulse * nx * invM;
    p.body.y -= impulse * ny * invM;
    p.body.angularVelocity += 0;
    p.body.angle -= rCrossN * impulse * invI;
  }
}
function solveContactVelocityV2(p, hits, invM, invI) {
  let anyTouch = false;
  for (const hit of hits) {
    anyTouch = true;
    const nx = -hit.normal.x, ny = -hit.normal.y;
    const rx = hit.cx - p.body.x, ry = hit.cy - p.body.y;
    const pointVx = p.body.vx - p.body.angularVelocity * ry;
    const pointVy = p.body.vy + p.body.angularVelocity * rx;
    const vAlongNormal = pointVx * nx + pointVy * ny;
    if (vAlongNormal >= 0) continue;
    const rCrossN = rx * ny - ry * nx;
    const denom = invM + rCrossN * rCrossN * invI;
    const j = -(1 + CONTACT_RESTITUTION_V2) * vAlongNormal / Math.max(denom, 1e-6);
    p.body.vx += j * nx * invM;
    p.body.vy += j * ny * invM;
    p.body.angularVelocity += rCrossN * j * invI;
    const tx = -ny, ty = nx;
    const vt = (p.body.vx - p.body.angularVelocity * ry) * tx + (p.body.vy + p.body.angularVelocity * rx) * ty;
    const rCrossT = rx * ty - ry * tx;
    const denomT = invM + rCrossT * rCrossT * invI;
    let jt = -vt / Math.max(denomT, 1e-6);
    const maxFriction = Math.abs(j) * FRICTION_V2;
    jt = clamp(jt, -maxFriction, maxFriction);
    p.body.vx += jt * tx * invM;
    p.body.vy += jt * ty * invM;
    p.body.angularVelocity += rCrossT * jt * invI;
  }
  return anyTouch;
}
function solveContactPositionV2(p, hits, invM, invI) {
  for (const hit of hits) {
    const nx = -hit.normal.x, ny = -hit.normal.y;
    const penetration = Math.max(0, hit.depth || 0);
    if (penetration <= POSITION_SLOP_V2) continue;
    const corr = (penetration - POSITION_SLOP_V2) * POSITION_CORRECTION_V2;
    const rx = hit.cx - p.body.x, ry = hit.cy - p.body.y;
    const rCrossN = rx * ny - ry * nx;
    const denom = invM + rCrossN * rCrossN * invI;
    const move = corr / Math.max(denom, 1e-6);
    p.body.x += nx * move * invM;
    p.body.y += ny * move * invM;
    p.body.angle += rCrossN * move * invI;
  }
}
function solvePlateConstraintsV2(p, dt) {
  const invM = 1 / Math.max(1e-6, p.body.mass || 1);
  const invI = 1 / Math.max(1e-6, p.body.inertia || 1);
  const joints = buildStructuralJointsV2(p);
  const poly = plateWorldPolygon(p);
  const hits = findObstacleHitsV2(p, poly);
  p._debugContacts = hits;
  for (let pass = 0; pass < MAX_CONTACT_ITERATIONS_V2; pass++) {
    solveStructuralVelocityV2(p, joints, dt, invM, invI);
    if (!hits.length) break;
    solveContactVelocityV2(p, hits, invM, invI);
    solveStructuralPositionV2(p, joints, invM, invI);
    solveContactPositionV2(p, hits, invM, invI);
  }
  p.body.angularVelocity = clamp(p.body.angularVelocity, -12, 12);
  return hits;
}
function simulatePlateStepV2(p, dt, depth) {
  if (dt <= 0) return [];
  const start = snapshotPlateBodyV2(p);
  p.body.vy += GRAVITY_V2 * dt;
  p.body.vx *= Math.exp(-FREE_LINEAR_DAMPING_V2 * dt);
  p.body.angularVelocity *= Math.exp(-FREE_ANGULAR_DAMPING_V2 * dt);
  p.body.x += p.body.vx * dt;
  p.body.y += p.body.vy * dt;
  p.body.angle += p.body.angularVelocity * dt;
  let hits = findObstacleHitsV2(p, plateWorldPolygon(p));
  if (hits.length && dt > TOI_MIN_DT_V2 && depth < TOI_MAX_DEPTH_V2) {
    restorePlateBodyV2(p, start);
    const half = dt / 2;
    const leftHits = simulatePlateStepV2(p, half, depth + 1);
    const rightHits = simulatePlateStepV2(p, dt - half, depth + 1);
    return leftHits.length ? leftHits : rightHits;
  }
  hits = solvePlateConstraintsV2(p, dt);
  return hits;
}
function stepPlateUnified(p, dt) {
  const speed = Math.hypot(p.body.vx, p.body.vy) + Math.abs(p.body.angularVelocity) * 40;
  const SUBSTEPS = clamp(Math.ceil(speed / 180), 8, 12);
  const subDt = dt / SUBSTEPS;
  let lastHits = [];

  if (p.state === 'PINNED' && Math.abs(p.body.angularVelocity) < 0.05 && Math.abs(p.body.vx) < 0.1 && Math.abs(p.body.vy) < 0.1) {
    const supports = getActiveSupportsV2(p);
    if (supports.length === 1) {
      const joints = buildStructuralJointsV2(p);
      if (joints.length === 1 && p.body.y < joints[0].anchorY) {
        const kick = (p.body.x % 2 > 1) ? 1 : -1;
        p.body.angle += kick * 0.05;
        p.body.angularVelocity += kick * 2.5;
        p._sleeping = false;
        p._restFrames = 0;
      }
    }
  }

  for (let sub = 0; sub < SUBSTEPS; sub++) {
    lastHits = simulatePlateStepV2(p, subDt, 0);
  }

  const currentlyTouching = lastHits.length > 0 || findObstacleHitsV2(p, plateWorldPolygon(p)).length > 0;
  if (currentlyTouching && !p._touchingScrew) {
    p._touchingScrew = true;
    sndSettle();
    triggerSettleVibration(p);
  } else if (!currentlyTouching) {
    p._touchingScrew = false;
  }

  const stableSupport = p.state === 'PINNED' && getActiveSupportsV2(p).length > 0;
  const lowLinear = Math.hypot(p.body.vx, p.body.vy);
  const lowAngular = Math.abs(p.body.angularVelocity);
  const supportCount = stableSupport ? getActiveSupportsV2(p).length : 0;
  const contactCount = currentlyTouching ? lastHits.length : 0;
  const isEquilibrium = lowLinear < 0.35 && lowAngular < 0.015 && (stableSupport || contactCount > 0);
  if (isEquilibrium) {
    p._restFrames = (p._restFrames || 0) + 1;
    if (p._restFrames >= 30) {
      p.body.vx = 0;
      p.body.vy = 0;
      p.body.angularVelocity = 0;
      p._sleeping = true;
    }
  } else {
    p._restFrames = 0;
    p._sleeping = false;
  }
  p._sleepSupportCount = supportCount;
  p._sleepContactCount = contactCount;

  if (p.body.y > WORLD.height + 120) {
    p.state = 'GONE';
    checkWinV2();
  }
}
function runGapClearanceTestV2() {
  const plateW = 90, plateH = 26, screwR = 13;
  const cases = [
    { label: 'WIDE GAP', gap: plateW + 2 * screwR + 60, expect: 'pass' },
    { label: 'BARELY CLEAR', gap: plateW + 2 * screwR + 4, expect: 'pass' },
    { label: 'EXACT CONTACT', gap: plateW + 2 * screwR, expect: 'pass' },
    { label: 'JUST PENETRATING', gap: plateW + 2 * screwR - 2, expect: 'blocked' },
    { label: 'TOO NARROW', gap: plateW - 10, expect: 'blocked' },
  ];
  console.log('--- gap clearance test (plate ' + plateW + 'x' + plateH + ', screw r=' + screwR + ') ---');
  let allOk = true;
  for (const c of cases) {
    const half = c.gap / 2;
    const poly = [{ x: -plateW / 2, y: -plateH / 2 }, { x: plateW / 2, y: -plateH / 2 }, { x: plateW / 2, y: plateH / 2 }, { x: -plateW / 2, y: plateH / 2 }];
    const hitL = satCirclePolygon(-half, 0, screwR, poly);
    const hitR = satCirclePolygon(half, 0, screwR, poly);
    const blocked = !!(hitL || hitR);
    const result = blocked ? 'blocked' : 'pass';
    const ok = result === c.expect;
    allOk = allOk && ok;
    console.log((ok ? 'OK  ' : 'FAIL') + ' ' + c.label + ' (gap=' + c.gap.toFixed(1) + 'px): expected ' + c.expect + ', got ' + result);
  }
  console.log(allOk ? '--- all gap clearance cases passed ---' : '--- gap clearance test FAILED - investigate collision primitives ---');
  toast(allOk ? 'Gap test: all passed (console)' : 'Gap test: FAILED (see console)');
  return allOk;
}
function withTempPhysicsLevelV2(tempLevel, fn) {
  const prevLevel = level;
  const prevPlatesByIdV2 = platesByIdV2;
  const prevScrewsByIdV2 = screwsByIdV2;
  const prevSoundOn = soundOn;
  const prevReduceMotion = reduceMotion;
  try {
    level = tempLevel;
    platesByIdV2 = {}; tempLevel.plates.forEach(p => { platesByIdV2[p.id] = p; });
    screwsByIdV2 = {}; tempLevel.screws.forEach(s => { screwsByIdV2[s.id] = s; });
    soundOn = false;
    reduceMotion = false;
    return fn();
  } finally {
    level = prevLevel;
    platesByIdV2 = prevPlatesByIdV2;
    screwsByIdV2 = prevScrewsByIdV2;
    soundOn = prevSoundOn;
    reduceMotion = prevReduceMotion;
  }
}
function runOneSupportRegressionV2() {
  const plate = createPlate('reg_one_support', {
    shape: 'bar', color: '#c28a42', x: 160, y: 180, width: 240, height: 40, rotation: 0, layer: 0,
    holes: [{ id: 'h1', x: -100, y: 0 }]
  });
  const screw = mkScrewV2('reg_support', [{ plateId: 'reg_one_support', holeId: 'h1' }], 0);
  const tempLevel = finishV2Level('Regression One Support', [plate], [screw], []);
  return withTempPhysicsLevelV2(tempLevel, () => {
    const startAngle = plate.body.angle;
    let maxAnchorErr = 0;
    let maxAngleDelta = 0;
    for (let i = 0; i < 480; i++) {
      stepPlateUnified(plate, FIXED_PHYSICS_DT_V2);
      const hole = getPlateHoleWorldPosition(plate, 'h1');
      const anchor = screw.boardAnchor;
      maxAnchorErr = Math.max(maxAnchorErr, Math.hypot(hole.x - anchor.x, hole.y - anchor.y));
      maxAngleDelta = Math.max(maxAngleDelta, Math.abs(plate.body.angle - startAngle));
    }
    const ok = maxAnchorErr < 0.5 && maxAngleDelta > 0.03;
    console.log((ok ? 'OK  ' : 'FAIL') + ' one-support regression: anchorErr=' + maxAnchorErr.toFixed(3) + ' angleDelta=' + maxAngleDelta.toFixed(3));
    toast(ok ? 'One-support regression: passed' : 'One-support regression: FAILED');
    return ok;
  });
}
function runPhysicsRegressionSuiteV2() {
  const results = [
    ['ONE SUPPORT', runOneSupportRegressionV2()],
    ['NARROW GAP', runGapClearanceTestV2()],
  ];
  const ok = results.every(([, pass]) => pass);
  console.log('--- V2 physics regression suite ---');
  for (const [name, pass] of results) console.log((pass ? 'OK  ' : 'FAIL') + ' ' + name);
  toast(ok ? 'Physics regression suite: all passed' : 'Physics regression suite: FAILED');
  return ok;
}
function triggerReactionBeat(p) {
}
function triggerSettleVibration(p) {
}
function updatePlatePhysics(dt) {
  if (!level) return;
  v2PhysicsAccumulator = Math.min(v2PhysicsAccumulator + dt, 0.25);
  if (reduceMotion) {
    v2PhysicsAccumulator = 0;
    return;
  }
  while (v2PhysicsAccumulator >= FIXED_PHYSICS_DT_V2) {
    const step = FIXED_PHYSICS_DT_V2;

    for (const s of level.screws) {
      if ((s.state === 'LOCKED' || s.state === 'REMOVED') && s.currentLocation && s.currentLocation.type === 'plateStack') {
        const bh = level.boardHoles.find(h => h.id === s.currentLocation.boardHoleId);
        if (bh) {
          const validHosts = [];
          for (const hp of s.currentLocation.hostPlates) {
            const p = platesByIdV2[hp.plateId];
            if (p && p.state !== 'GONE') {
              const pPos = getPlateHoleWorldPosition(p, hp.holeId);
              if (Math.hypot(pPos.x - bh.x, pPos.y - bh.y) <= HOLE_ALIGNMENT_TOLERANCE_V2) {
                validHosts.push(hp);
              } else {
                const hole = plateHoleById(p, hp.holeId);
                if (hole && hole.occupant === s.id) hole.occupant = null;
              }
            }
          }
          if (validHosts.length !== s.currentLocation.hostPlates.length) {
            if (validHosts.length > 0) {
              s.currentLocation.hostPlates = validHosts;
            } else {
              s.currentLocation = { type: 'board', boardHoleId: bh.id };
            }
          }
        }
      }
    }

    for (const p of level.plates) {
      if (p.state === 'GONE') continue;
      const currentSupports = p.state === 'PINNED' ? getPhysicalMountsV2(p) : [];
      const currentHits = findObstacleHitsV2(p, plateWorldPolygon(p));
      const currentLowMotion = Math.hypot(p.body.vx, p.body.vy) < 0.05 && Math.abs(p.body.angularVelocity) < 0.01;
      if (p._sleeping) {
        const sleepSupports = p._sleepSupportCount || 0;
        const sleepContacts = p._sleepContactCount || 0;
        if (currentLowMotion && currentSupports.length === sleepSupports && currentHits.length === sleepContacts) {
          continue;
        }
        p._sleeping = false;
        p._restFrames = 0;
      }

      if (p.state === 'PINNED') {
        const supports = currentSupports;
        if (supports.length === 0) {
          if (!p._physFree) {
            p._physFree = true;
            sndRelease();
            triggerReactionBeat(p);
          }
        }
        stepPlateUnified(p, step);
      } else if (p.state === 'RELEASING') {
        stepPlateUnified(p, step);
      }

      const b = p.body;
      if (!(Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.angle) && Number.isFinite(b.vx) && Number.isFinite(b.vy) && Number.isFinite(b.angularVelocity))) {
        console.error('invalid V2 physics state on plate', p.id, { ...b });
        b.x = Number.isFinite(b.x) ? b.x : 0; b.y = Number.isFinite(b.y) ? b.y : 0; b.angle = Number.isFinite(b.angle) ? b.angle : 0;
        b.vx = 0; b.vy = 0; b.angularVelocity = 0;
      }
      if (p._sleeping && currentHits.length === 0 && currentSupports.length === 0) {
        p.body.vx = 0; p.body.vy = 0; p.body.angularVelocity = 0;
      }
    }
    updateHoleReclamationV2();
    v2PhysicsAccumulator -= step;
  }
}

function checkPlateReleaseV2(plateId) {
  const p = platesByIdV2[plateId];
  if (!p || p.state !== 'PINNED') return;
  if (getPhysicalMountsV2(p).length > 0) return;
  releasePlateV2(p);
}
function releasePlateV2(p) {
  p.state = 'RELEASING';
  if (!p._physFree) {
    p._physFree = true;
    p.body.mode = 'FREE';
    if (Math.abs(p.body.angularVelocity) < 0.5) {
      p.body.angularVelocity += (p.wobbleSeed > 5 ? 0.2 : -0.2);
    }
    sndRelease();
  }
  if (reduceMotion) { p.state = 'GONE'; checkWinV2(); }
}
function updateHoleReclamationV2() {
  for (const bh of level.boardHoles) {
    const covered = level.plates.some(o => o.state !== 'GONE' &&
      pointInConvexPolygon({ x: bh.x, y: bh.y }, plateWorldPolygon(o)));
    bh._visuallyExposed = !covered;
  }
}
function checkWinV2() {
  if (!level || liftedScrewV2 || gameState !== 'playing') return;
  if (level.plates.every(p => p.state === 'GONE')) {
    gameState = 'won';
    celebrateWin();
    setTimeout(showWinModal, reduceMotion ? 250 : 900);
  }
}

let liftedScrewV2 = null;
const HOLE_BLOCK_RADIUS_V2 = 11;
function isBoardHoleExposedThroughPlateV2(x, y, plate) {
  if (!plate || plate.state === 'GONE') return false;
  return plate.holes.some(h => {
    const pos = getPlateHoleWorldPosition(plate, h.id);
    return Math.hypot(pos.x - x, pos.y - y) <= HOLE_ALIGNMENT_TOLERANCE_V2;
  });
}
function isHoleBlockedByPlateV2(x, y, ignorePlateIds) {
  const ignoreList = Array.isArray(ignorePlateIds) ? ignorePlateIds : (ignorePlateIds ? [ignorePlateIds] : []);
  for (const other of level.plates) {
    if (ignoreList.includes(other.id) || other.state === 'GONE') continue;
    if (satCirclePolygon(x, y, HOLE_BLOCK_RADIUS_V2, plateWorldPolygon(other)) && !isBoardHoleExposedThroughPlateV2(x, y, other)) return true;
  }
  return false;
}
const HOLE_ALIGNMENT_TOLERANCE_V2 = 12;
function isPlaceableBoardHoleV2(boardHole) {
  return !!boardHole && boardHole._visuallyExposed !== false;
}
function validateScrewDestinationV2(screw, boardHole) {
  if (!screw || !boardHole) return { valid: false, reason: 'missing' };
  if (!isPlaceableBoardHoleV2(boardHole)) return { valid: false, reason: 'hidden', boardHole };
  if (boardHole.occupant !== null && boardHole.occupant !== screw.id) return { valid: false, reason: 'occupied', boardHole };
  if (isHoleBlockedByPlateV2(boardHole.x, boardHole.y, null)) return { valid: false, reason: 'blocked', boardHole };
  return { valid: true, reason: 'ok', boardHole, placementX: boardHole.x, placementY: boardHole.y, coveringPlates: [], alignedPlateHoles: [] };
}
function getLiftSourceRefsV2(screw) {
  const src = screw && screw._liftSrc;
  if (!src) return [];
  if (src.type === 'plateStack') return src.hostPlates.map(hp => ({ plateId: hp.plateId, holeId: hp.holeId }));
  if (src.type === 'plate') return [{ plateId: src.plateId, holeId: src.holeId }];
  return [];
}
function setLiftSourceSealStateV2(screw, state) {
  for (const ref of getLiftSourceRefsV2(screw)) {
    const plate = platesByIdV2[ref.plateId];
    const hole = plate ? plateHoleById(plate, ref.holeId) : null;
    if (hole) {
      const oldState = hole._sealedState;
      hole._sealedState = state;
      hole._sealedBy = state ? screw.id : null;
      if (oldState === 'undoable' && state === 'permanent') {
        hole._sealAnim = 0;
        addAnimator(350, Ease.inOutQuad, t => { hole._sealAnim = t; }, () => { hole._sealAnim = 1; }, 'seal_' + plate.id + '_' + hole.id);
      } else if (state === 'permanent') {
        hole._sealAnim = 1;
      } else {
        hole._sealAnim = 0;
      }
    }
  }
}
function findLiftSourceMatchV2(screw, plateId, holeId) {
  const src = screw && screw._liftSrc;
  if (!src) return null;
  if (src.type === 'plateStack') return src.hostPlates.find(hp => hp.plateId === plateId && hp.holeId === holeId) || null;
  if (src.type === 'plate' && src.plateId === plateId && src.holeId === holeId) return { plateId, holeId };
  return null;
}
function findEmptySlotWorldV2(fromX, fromY, screw) {
  let best = null, bestD = Infinity;
  for (const bh of level.boardHoles) {
    if (!isPlaceableBoardHoleV2(bh)) continue;
    if (bh.occupant !== null && bh.occupant !== screw.id) continue;
    const validation = validateScrewDestinationV2(screw, bh);
    if (!validation.valid) continue;
    const d = Math.hypot(fromX - bh.x, fromY - bh.y);
    if (d < bestD) { bestD = d; best = { type: 'board', hole: bh, x: bh.x, y: bh.y, validation }; }
  }
  return best;
}
function pickEmptyHoleV2(worldPt) {
  if (!level || !liftedScrewV2) return null;
  const R = 28;
  let best = null, bestD = Infinity;
  for (const ref of getLiftSourceRefsV2(liftedScrewV2)) {
    const plate = platesByIdV2[ref.plateId];
    if (!plate || plate.state === 'GONE') continue;
    const hole = plateHoleById(plate, ref.holeId);
    if (!hole) continue;
    const pos = getPlateHoleWorldPosition(plate, ref.holeId);
    const d = Math.hypot(worldPt.x - pos.x, worldPt.y - pos.y);
    if (d < R && d < bestD) {
      bestD = d;
      best = { type: 'undo', plate, plateId: plate.id, holeId: ref.holeId, hole, x: pos.x, y: pos.y };
    }
  }
  for (const bh of level.boardHoles) {
    if (!isPlaceableBoardHoleV2(bh)) continue;
    if (bh.occupant !== null && bh.occupant !== liftedScrewV2.id) continue;
    const validation = validateScrewDestinationV2(liftedScrewV2, bh);
    if (!validation.valid) continue;
    const d = Math.hypot(worldPt.x - bh.x, worldPt.y - bh.y);
    if (d < R && d < bestD) { bestD = d; best = { type: 'board', hole: bh, x: bh.x, y: bh.y, validation }; }
  }
  return best;
}
function hasRoomForV2(s) {
  const loc = locateScrewV2(s);
  if (!loc) return false;
  const pos = loc.type === 'plateStack' ? getPlateHoleWorldPosition(platesByIdV2[loc.hostPlates[0].plateId], loc.hostPlates[0].holeId) : (loc.type === 'plate' ? getPlateHoleWorldPosition(platesByIdV2[loc.plateId], loc.holeId) : { x: loc.hole.x, y: loc.hole.y });
  return !!findEmptySlotWorldV2(pos.x, pos.y, s);
}
function pickScrewV2(worldPt) {
  if (!level) return null;
  const R = 28;
  let best = null, bestD = Infinity;
  for (const s of level.screws) {
    if (!isPickableScrewV2(s)) continue;
    let pos = getScrewWorldPositionV2(s);
    const d = Math.hypot(worldPt.x - pos.x, worldPt.y - pos.y);
    const rank = s.state === 'LOCKED' ? 0 : 1;
    if (d < R && (d < bestD || (d === bestD && best && rank < (best.state === 'LOCKED' ? 0 : 1)))) {
      bestD = d;
      best = s;
    }
  }
  return best;
}
function findPlateAtPointV2(worldPt) {
  if (!level) return null;
  let best = null, bestLayer = -1;
  for (const p of level.plates) {
    if (p.state === 'GONE') continue;
    if (pointInConvexPolygon(worldPt, plateWorldPolygon(p)) && p.layer > bestLayer) { bestLayer = p.layer; best = p; }
  }
  return best;
}
function deniedFeedbackPlateV2(plate) {
  sndDenied();
  toast("Can't place it there! Must go into an empty board hole.");
  killAnimatorsByTag('denied_' + plate.id);
  addAnimator(0.3, Ease.outElastic,
    t => { plate.jiggle = Math.sin(t * Math.PI * 6) * 0.05 * (1 - t); },
    () => { plate.jiggle = 0; },
    'denied_' + plate.id
  );
}
function beginLiftV2(s) {
  if (tutorialStep === 1) tutorialStep = 2;
  const loc = locateScrewV2(s);
  const home = loc && loc.type === 'plateStack' ? getPlateHoleWorldPosition(platesByIdV2[loc.hostPlates[0].plateId], loc.hostPlates[0].holeId) : (loc && loc.type === 'plate' ? getPlateHoleWorldPosition(platesByIdV2[loc.plateId], loc.holeId) : (loc ? { x: loc.hole.x, y: loc.hole.y } : { x: s.x, y: s.y }));
  const homeScreen = worldToScreen(home.x, home.y);
  s._liftSrc = loc;
  s._liftHome = home;
  const liftedFromPlates = [];
  if (s.state === 'LOCKED') {
    for (const ref of s.holeRefs) {
      const p = platesByIdV2[ref.plateId];
      if (p && plateHoleById(p, ref.holeId).occupant === s.id) liftedFromPlates.push(p.id);
    }
  } else if (s.state === 'REMOVED' && s.currentLocation && s.currentLocation.type === 'plateStack') {
    for (const hp of s.currentLocation.hostPlates) liftedFromPlates.push(hp.plateId);
  } else if (s.state === 'REMOVED' && s.currentLocation && s.currentLocation.type === 'plate') {
    liftedFromPlates.push(s.currentLocation.plateId);
  }
  s._liftSrcPlates = liftedFromPlates;
  if (s.currentLocation) {
    const bh = level.boardHoles.find(h => h.id === s.currentLocation.boardHoleId);
    if (bh && bh.occupant === s.id) bh.occupant = null;
    if (s.currentLocation.type === 'plateStack') {
      for (const hp of s.currentLocation.hostPlates) {
        const p = platesByIdV2[hp.plateId];
        const hole = p ? plateHoleById(p, hp.holeId) : null;
        if (hole && hole.occupant === s.id) hole.occupant = null;
      }
    } else if (s.currentLocation.type === 'plate') {
      const p = platesByIdV2[s.currentLocation.plateId];
      const hole = p ? plateHoleById(p, s.currentLocation.holeId) : null;
      if (hole && hole.occupant === s.id) hole.occupant = null;
    }
  }
  setLiftSourceSealStateV2(s, 'undoable');
  history.push({ v2: true, screwId: s.id, srcType: loc ? loc.type : null, srcPlateId: loc && loc.type === 'plateStack' ? loc.hostPlates[0].plateId : (loc && loc.type === 'plate' ? loc.plateId : null), srcHoleId: loc && loc.type === 'plateStack' ? loc.hostPlates[0].holeId : (loc && loc.type === 'plate' ? loc.holeId : null) });
  movesUsed++;
  startLevelTimer();
  const now = performance.now();
  comboCount = (now - lastRemovalAt < 900) ? Math.min(6, comboCount + 1) : 0;
  lastRemovalAt = now;
  const pitch = 1 + comboCount * 0.045;
  if (comboCount > 0) sndCombo(comboCount);
  sndUnscrew(pitch);
  spawnGlint(homeScreen.x, homeScreen.y);
  s.state = 'LIFTING';
  const baseSpin = Math.PI * 2 * 2.2;
  s._sourceCleared = false;
  addAnimator(reduceMotion ? 90 : 230, Ease.outCubic, t => {
    s.animRot = t * baseSpin; s.animY = -Math.pow(t, 1.6) * 16; s.animScale = 1 + t * 0.14;
    if (t > 0.8 && !s._sourceCleared) {
      s._sourceCleared = true;
    }
  }, () => {
    s._sourceCleared = true; // guarantee
    sndPop(pitch);
    spawnPopParticles(homeScreen.x, homeScreen.y, '#d8b262');
    s.currentLocation = null;

    for (const ref of s.holeRefs) {
      const p = platesByIdV2[ref.plateId];
      const hole = p ? plateHoleById(p, ref.holeId) : null;
      if (hole && hole.occupant === s.id) hole.occupant = null;
    }
    s.state = 'WAITING';
    liftedScrewV2 = s;
    updateHUD();
    const fromY = s.animY, fromScale = s.animScale;
    s._waitStart = idleT;
    addAnimator(reduceMotion ? 1 : 180, Ease.outCubic, t3 => { s.animY = lerp(fromY, 0, t3); s.animScale = lerp(fromScale, 1, t3); }, () => { s.animY = 0; s.animScale = 1; }, 'settle_wait_' + s.id);
  }, 'remove_' + s.id);
}
function resolvePlacementV2(screw, rawHole) {
  if (rawHole.type === 'undo') {
    const match = findLiftSourceMatchV2(screw, rawHole.plateId, rawHole.holeId);
    if (!match) return { valid: false };
    const plate = rawHole.plate || platesByIdV2[rawHole.plateId];
    const pos = plate ? getPlateHoleWorldPosition(plate, rawHole.holeId) : null;
    const boardHole = pos ? level.boardHoles.find(bh => Math.hypot(bh.x - pos.x, bh.y - pos.y) <= 2) || null : null;
    if (!boardHole) return { valid: false };
    if (boardHole.occupant !== null && boardHole.occupant !== screw.id) return { valid: false, reason: 'occupied', boardHole };
    const sourceRefs = getLiftSourceRefsV2(screw);
    return {
      valid: true,
      boardHole,
      boardHoleId: boardHole.id,
      isStructural: true,
      isUndo: true,
      hostPlates: sourceRefs,
      primaryHost: sourceRefs.length > 0 ? sourceRefs[0] : null,
      sourcePlateId: rawHole.plateId,
      sourceHoleId: rawHole.holeId,
      worldX: pos ? pos.x : boardHole.x,
      worldY: pos ? pos.y : boardHole.y
    };
  }
  const boardHole = rawHole.type === 'board' ? rawHole.hole : null;
  const validation = validateScrewDestinationV2(screw, boardHole);
  if (!validation.valid) return { valid: false };
  return {
    valid: true,
    boardHole: boardHole,
    boardHoleId: boardHole.id,
    isStructural: false,
    isUndo: false,
    hostPlates: [],
    primaryHost: null,
    worldX: boardHole.x,
    worldY: boardHole.y
  };
}

function commitPlacementResultV2(screw, placement) {
  screw.state = placement.isStructural ? 'LOCKED' : 'REMOVED';
  screw._destinationBoardId = null;

  if (placement.isUndo) {
    screw.currentLocation = {
      type: 'plateStack',
      boardHoleId: placement.boardHoleId,
      hostPlates: placement.hostPlates
    };
    for (const hp of placement.hostPlates) {
      const p = platesByIdV2[hp.plateId];
      if (p) {
        const h = plateHoleById(p, hp.holeId);
        if (h) h.occupant = screw.id;
      }
    }
    setLiftSourceSealStateV2(screw, null);
  } else {
    screw.currentLocation = {
      type: 'board',
      boardHoleId: placement.boardHoleId
    };
    if (screw._liftSrc && screw._liftSrc.type !== 'board') setLiftSourceSealStateV2(screw, 'permanent');
  }
  placement.boardHole.occupant = screw.id;

  if (placement.isStructural && !placement.isUndo) {
    const structuralRefs = screw.holeRefs.filter(ref => {
      const p = platesByIdV2[ref.plateId];
      if (!p || p.state === 'GONE') return false;
      const pPos = getPlateHoleWorldPosition(p, ref.holeId);
      return Math.hypot(pPos.x - placement.boardHole.x, pPos.y - placement.boardHole.y) <= HOLE_ALIGNMENT_TOLERANCE_V2;
    });
    for (const ref of structuralRefs) setHoleOccupant(ref.plateId, ref.holeId, screw.id);
  }
}

function placeScrewInHoleV2(hole) {
  if (tutorialStep === 2) {
    tutorialStep = 0;
    tutorialScrewId = null;
    tutorialHoleId = null;
  }
  const s = liftedScrewV2;
  if (!s) return;
  const placement = resolvePlacementV2(s, hole);
  if (!placement.valid) {
    return;
  }
  placement.boardHole.occupant = s.id;
  s._destinationBoardId = placement.boardHoleId;

  const last = history[history.length - 1];
  if (last && last.screwId === s.id) {
    last.destType = 'board';
    last.destBoardId = placement.boardHoleId;
  }

  liftedScrewV2 = null;
  s.state = 'TRAVELING';
  const baseSpin = s.animRot || 0;
  sndUi();

  const srcLoc = s._liftSrc;
  const home = srcLoc && srcLoc.type === 'plateStack' ? getPlateHoleWorldPosition(platesByIdV2[srcLoc.hostPlates[0].plateId], srcLoc.hostPlates[0].holeId) : (srcLoc ? { x: srcLoc.hole.x, y: srcLoc.hole.y } : { x: s.x, y: s.y });

  addAnimator(reduceMotion ? 90 : 260, Ease.inOutQuad, t2 => {
    let liveHole = { x: placement.boardHole.x, y: placement.boardHole.y };
    if (placement.primaryHost) {
      const p = platesByIdV2[placement.primaryHost.plateId];
      if (p) liveHole = getPlateHoleWorldPosition(p, placement.primaryHost.holeId);
    }
    s.travelX = lerp(0, liveHole.x - home.x, t2);
    s.travelY = lerp(0, liveHole.y - home.y, t2) - Math.sin(t2 * Math.PI) * 20;
    s.animRot = baseSpin + t2 * Math.PI * 2 * 1.4;
  }, () => {
    commitPlacementResultV2(s, placement);

    s._liftSrc = null;

    s.travelX = 0; s.travelY = 0; s.animRot = 0;
    updateHUD();
    sndSettle();
    const landedAt = { x: placement.boardHole.x, y: placement.boardHole.y };
    const landedScreen = worldToScreen(landedAt.x, landedAt.y);
    spawnPopParticles(landedScreen.x, landedScreen.y, '#f1e2b8');

    addAnimator(180, Ease.linear, t => {
      s.pressScale = t < 0.3 ? lerp(1, 0.86, t / 0.3) : t < 0.6 ? lerp(0.86, 1.1, (t - 0.3) / 0.3) : lerp(1.1, 1, (t - 0.6) / 0.4);
    }, () => { s.pressScale = 1; }, 'settle_' + s.id);

    if (!placement.isStructural) {
      if (srcLoc) {
        if (srcLoc.type === 'plateStack' && srcLoc.hostPlates) {
          srcLoc.hostPlates.forEach(hp => checkPlateReleaseV2(hp.plateId));
        } else if (srcLoc.type === 'plate') {
          checkPlateReleaseV2(srcLoc.plateId);
        }
      }
      if (s._liftSrcPlates) {
        s._liftSrcPlates.forEach(pid => checkPlateReleaseV2(pid));
      }
      checkWinV2();
    }
  }, 'remove_' + s.id);
}

function drawWorldBoardBase() {
  const pad = 20;
  const fx = boardOriginX - pad, fy = boardOriginY - pad, fw = WORLD.width * boardScale + pad * 2, fh = WORLD.height * boardScale + pad * 2;
  const radius = pad * 0.85;
  ctx.save();
  roundRectPath(ctx, fx, fy, fw, fh, radius);
  ctx.fillStyle = '#190402';
  ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 12;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.clip();
  const grain = getGrain('#f0dcae', fw, fh);
  ctx.drawImage(grain, fx, fy, fw, fh);
  const vign = ctx.createRadialGradient(fx + fw / 2, fy + fh / 2, Math.min(fw, fh) * 0.25, fx + fw / 2, fy + fh / 2, Math.max(fw, fh) * 0.75);
  vign.addColorStop(0, 'rgba(0,0,0,0)'); vign.addColorStop(1, 'rgba(60,32,12,.22)');
  ctx.fillStyle = vign; ctx.fillRect(fx, fy, fw, fh);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(60,32,12,.4)'; ctx.lineWidth = 2;
  roundRectPath(ctx, fx, fy, fw, fh, radius); ctx.stroke();
  ctx.restore();
}
function drawBoardHolesV2(lvl) {
  const r = 11;
  for (const bh of lvl.boardHoles) {
    const blocked = isHoleBlockedByPlateV2(bh.x, bh.y, null);
    drawSocketHole(bh.x, bh.y, r, 1);
    if (bh.occupant) {
      const s = screwsByIdV2[bh.occupant];
      if (!s) continue;
      const isMirroredByPlate = lvl.plates.some(p =>
        p.state !== 'GONE' && p.holes.some(h => {
          if (h.occupant !== s.id) return false;
          const worldPos = getPlateHoleWorldPosition(p, h.id);
          return Math.hypot(worldPos.x - bh.x, worldPos.y - bh.y) <= HOLE_ALIGNMENT_TOLERANCE_V2;
        })
      );
      if (isMirroredByPlate) continue;
      drawScrewVisual(bh.x, bh.y, s.rot || 0, 10 * (s.pressScale || 1), true, (s.rot || 0) * 37);
    }
  }
}
function drawSealedPlateHole(x, y, r, undoable) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  const hole = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
  hole.addColorStop(0, undoable ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.3)');
  hole.addColorStop(0.55, undoable ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.15)');
  hole.addColorStop(1, undoable ? 'rgba(0,0,0,0.0)' : 'rgba(0,0,0,0.0)');
  ctx.fillStyle = hole;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = undoable ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.15)';
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  ctx.beginPath(); ctx.arc(0, 0, r - ctx.lineWidth / 2, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = undoable ? 'rgba(255,235,190,.08)' : 'rgba(0,0,0,.18)';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2); ctx.fill();
  if (undoable) {
    ctx.strokeStyle = undoable ? 'rgba(0,0,0,.1)' : 'rgba(255,255,255,.2)';
    ctx.lineWidth = Math.max(1, r * 0.05);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.8, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
  }
  ctx.restore();
}
function drawPlateV2(p) {
  if (p.state === 'GONE') return;
  ctx.save();
  ctx.translate(p.body.x, p.body.y);
  ctx.rotate(p.body.angle + (p.jiggle || 0) + (p._reactionTilt || 0));
  ctx.scale(p.introScale != null ? p.introScale : 1, p.introScale != null ? p.introScale : 1);
  const poly = getPlateLocalPolygon(p);
  const radius = p.shape === 'tri' ? 14 : Math.min(p.width, p.height) * 0.28;
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = (4 + p.layer * 0.8) / boardScale;
  if (p.shape === 'tri') roundedPolygonPath(ctx, poly, 16, radius);
  else roundRectPath(ctx, -p.width / 2, -p.height / 2, p.width, p.height, radius);
  ctx.fillStyle = p.color; ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save(); ctx.clip();
  const metal = isMetalColor(p.color);
  ctx.globalAlpha = metal ? 0.7 : .55;
  const xs = poly.map(v => v.x), ys = poly.map(v => v.y);
  const bw = (Math.max(...xs) - Math.min(...xs)) + 20, bh = (Math.max(...ys) - Math.min(...ys)) + 20;
  const grain = metal ? getBrushedMetal(p.color, Math.max(2, bw * boardScale), Math.max(2, bh * boardScale)) : getPlankGrain(p.color, Math.max(2, bw * boardScale), Math.max(2, bh * boardScale));
  ctx.drawImage(grain, -bw / 2, -bh / 2, bw, bh);
  ctx.globalAlpha = 1;
  ctx.restore();
  const holeR = 11;
  for (const h of p.holes) {
    const screwSealing = h._sealedBy ? screwsByIdV2[h._sealedBy] : null;
    const isScrewInFlight = screwSealing && (screwSealing.state === 'LIFTING' || screwSealing.state === 'WAITING' || screwSealing.state === 'TRAVELING');

    if (h.occupant) {
      drawSocketHole(h.x, h.y, holeR);
    } else if (h._sealedState) {
      if (h._sealedState === 'undoable' && isScrewInFlight) {
        drawSocketHole(h.x, h.y, holeR);
      } else {
        if (h._sealAnim !== undefined && h._sealAnim < 1) {
          drawSocketHole(h.x, h.y, holeR, 1 - h._sealAnim);
          ctx.save();
          ctx.globalAlpha = h._sealAnim;
          drawSealedPlateHole(h.x, h.y, holeR, h._sealedState === 'undoable');
          ctx.restore();
        } else {
          drawSealedPlateHole(h.x, h.y, holeR, h._sealedState === 'undoable');
        }
      }
    } else {
      drawSocketHole(h.x, h.y, holeR);
    }
    const occId = h.occupant;
    if (!occId) continue;
    const s = screwsByIdV2[occId];
    if (!s) continue;

    if (s.state === 'LIFTING' || s.state === 'WAITING' || s.state === 'TRAVELING') continue;

    const isCoveredByHigherPlate = level.plates.some(other => {
      if (other.state === 'GONE' || other.layer <= p.layer || other.id === p.id) return false;
      return other.holes.some(otherHole => otherHole.occupant === s.id);
    });
    if (isCoveredByHigherPlate) continue;

    drawScrewVisual(h.x, h.y, s.rot || 0, 10 * (s.pressScale || 1), true, (s.rot || 0) * 37);
  }
  ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 1.4 / boardScale;
  if (p.shape === 'tri') roundedPolygonPath(ctx, poly, 16, radius);
  else roundRectPath(ctx, -p.width / 2, -p.height / 2, p.width, p.height, radius);
  ctx.stroke();
  ctx.restore();
}
function drawInFlightScrewV2(s) {
  const pos = getScrewWorldPositionV2(s);
  const scale = (s.animScale != null ? s.animScale : 1) * (s.pressScale || 1);
  drawScrewVisual(pos.x, pos.y, (s.rot || 0) + (s.animRot || 0), 10 * scale, true, (s.rot || 0) * 37);
}
function plateRenderOrderV2(p) {
  return p.layer + p.body.y * 0.0001;
}
let lastPointerPtWorldV2 = null;
function drawDebugPhysicsV2(lvl) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.lineWidth = 1 / boardScale;
  for (const s of lvl.screws) {
    const pos = getScrewWorldPositionV2(s);
    const anchor = getScrewStructuralAnchorV2(s);
    ctx.beginPath(); ctx.moveTo(pos.x, pos.y); ctx.lineTo(anchor.x, anchor.y); ctx.stroke();
    ctx.fillStyle = '#ff5fd6';
    ctx.beginPath(); ctx.arc(pos.x, pos.y, 2 / boardScale, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#59c97a';
    ctx.beginPath(); ctx.arc(anchor.x, anchor.y, 2.6 / boardScale, 0, Math.PI * 2); ctx.fill();
  }
  for (const p of lvl.plates) {
    if (p.state === 'GONE') continue;
    const poly = plateWorldPolygon(p);
    const supportCount = p.state === 'PINNED' ? getActiveSupportsV2(p).length : 0;
    ctx.strokeStyle = p.state === 'RELEASING' ? '#ff5252' : (p._physFree ? '#ff9f4f' : (supportCount === 1 ? '#ffd23f' : '#4fc3f7'));
    ctx.lineWidth = 1.5 / boardScale;
    ctx.beginPath();
    poly.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (const h of p.holes) { const pos = getPlateHoleWorldPosition(p, h.id); ctx.beginPath(); ctx.arc(pos.x, pos.y, 3 / boardScale, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ff5252';
    ctx.beginPath(); ctx.arc(p.body.x, p.body.y, 3 / boardScale, 0, Math.PI * 2); ctx.fill();
    const com = getPlateWorldCOM(p);
    ctx.fillStyle = '#ff8a80';
    ctx.beginPath(); ctx.arc(com.x, com.y, 3 / boardScale, 0, Math.PI * 2); ctx.fill();
    const supports = getActiveSupportsV2(p);
    const contactCount = p._debugContacts ? p._debugContacts.length : 0;
    ctx.fillStyle = '#59c97a';
    for (const s of supports) { const ref = screwHoleRefFor(s, p.id); const pos = getPlateHoleWorldPosition(p, ref.holeId); ctx.beginPath(); ctx.arc(pos.x, pos.y, 4 / boardScale, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.font = (10 / boardScale) + 'px monospace';
    ctx.fillText('supports=' + supports.length + ' contacts=' + contactCount + ' sleep=' + (p._sleeping ? '1' : '0') + ' mass=' + p.body.mass.toFixed(1) + ' I=' + p.body.inertia.toFixed(1), p.body.x + 8 / boardScale, p.body.y - 14 / boardScale);
  }
  if (lastPointerPtWorldV2) {
    ctx.strokeStyle = 'rgba(190,120,255,.85)'; ctx.lineWidth = 1.5 / boardScale;
    ctx.beginPath(); ctx.arc(lastPointerPtWorldV2.x, lastPointerPtWorldV2.y, 28, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
function renderV2(lvl) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!lvl) return;
  ctx.save();
  if (celebrationScale !== 1) {
    const cx = boardOriginX + WORLD.width * boardScale / 2, cy = boardOriginY + WORLD.height * boardScale / 2;
    ctx.translate(cx, cy); ctx.scale(celebrationScale, celebrationScale); ctx.translate(-cx, -cy);
  }
  drawWorldBoardBase();
  ctx.save();
  ctx.translate(boardOriginX, boardOriginY);
  ctx.scale(boardScale, boardScale);
  drawBoardHolesV2(lvl);
  const platesSorted = [...lvl.plates].sort((a, b) => {
    const da = plateRenderOrderV2(a), db = plateRenderOrderV2(b);
    return da !== db ? da - db : a.layer - b.layer;
  });
  for (const p of platesSorted) drawPlateV2(p);
  for (const s of lvl.screws) { if (s.state === 'LIFTING' || s.state === 'WAITING' || s.state === 'TRAVELING') drawInFlightScrewV2(s); }
  if (DEBUG_PHYSICS) drawDebugPhysicsV2(lvl);
  ctx.restore();
  ctx.restore();
  drawTutorialOverlayV2(lvl);
}

function findTutorialMoveV2() {
  if (!level || level.engine !== 'v2') return;
  tutorialStep = 0;
  tutorialScrewId = null;
  tutorialHoleId = null;

  let targetScrew = null;
  for (const s of level.screws) {
    if (isPickableScrewV2(s) && s.state === 'LOCKED') {
      targetScrew = s;
      break;
    }
  }
  if (!targetScrew) return;

  const openHole = level.boardHoles.find(h => !h.occupant);
  if (!openHole) return;

  tutorialScrewId = targetScrew.id;
  tutorialHoleId = openHole.id;
  tutorialStep = 1;
}

function drawTutorialOverlayV2(lvl) {
  if (tutorialStep === 0) return;

  const s = tutorialScrewId ? screwsByIdV2[tutorialScrewId] : null;
  const h = tutorialHoleId ? lvl.boardHoles.find(bh => bh.id === tutorialHoleId) : null;
  if (!s || !h) return;

  const screwPosW = getScrewWorldPositionV2(s);
  const holePosW = { x: h.x, y: h.y };

  const p1 = worldToScreen(screwPosW.x, screwPosW.y);
  const p2 = worldToScreen(holePosW.x, holePosW.y);

  const t = performance.now() / 1000;

  ctx.save();

  if (tutorialStep === 1) {
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy);
    const nx = -dy / len;
    const ny = dx / len;
    const arcHeight = Math.max(80, len * 0.3);
    const cp = { x: midX + nx * arcHeight, y: midY + ny * arcHeight };

    ctx.save();
    ctx.translate(p1.x, p1.y);
    ctx.rotate(t * 0.8);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(90 * boardScale, 15 * boardScale);
      ctx.lineTo(90 * boardScale, -15 * boardScale);
      ctx.fillStyle = 'rgba(255, 255, 100, 0.2)';
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(p2.x, p2.y);
    ctx.rotate(-t * 1.5);
    ctx.beginPath();
    ctx.arc(0, 0, 30 * boardScale, 0, Math.PI * 2);
    ctx.setLineDash([10, 10]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0, 255, 200, 0.8)';
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.quadraticCurveTo(cp.x, cp.y, p2.x, p2.y);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 8;
    ctx.setLineDash([20, 20]);
    ctx.lineDashOffset = -t * 100;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.setLineDash([]);

    const wiggle = Math.sin(t * 15) * 5;
    ctx.beginPath();
    ctx.arc(p1.x + wiggle, p1.y, 35 * boardScale, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(51, 255, 51, 0.6)';
    ctx.lineWidth = 4;
    ctx.stroke();

    const cycle = (t % 2.5) / 2.5;
    let handX, handY, handScale = 1;
    let showText = '';
    let showGhost = false;
    let ghostScale = 1;
    let progress = 0;

    if (cycle < 0.2) {
      handX = p1.x; handY = p1.y;
      handScale = 1 - Math.sin((cycle / 0.2) * Math.PI) * 0.2;
      showText = "Tap to unscrew";
      showGhost = true;
      ghostScale = 1 + Math.sin((cycle / 0.2) * Math.PI) * 0.3; // lift effect
    } else if (cycle < 0.7) {
      progress = (cycle - 0.2) / 0.5;
      const inv = 1 - progress;
      handX = inv * inv * p1.x + 2 * inv * progress * cp.x + progress * progress * p2.x;
      handY = inv * inv * p1.y + 2 * inv * progress * cp.y + progress * progress * p2.y;
      showGhost = true;
      ghostScale = 1.3;
    } else if (cycle < 0.9) {
      handX = p2.x; handY = p2.y;
      handScale = 1 - Math.sin(((cycle - 0.7) / 0.2) * Math.PI) * 0.2;
      showText = "Tap to place";
      showGhost = true;
      ghostScale = 1.3 - ((cycle - 0.7) / 0.2) * 0.3; // drop effect
    } else {
      handX = p2.x; handY = p2.y;
      showGhost = false;
    }

    if (cycle < 0.9) {
      if (showGhost && progress > 0) {
        for (let i = 1; i <= 4; i++) {
          let pr = progress - (i * 0.04);
          if (pr > 0) {
            let inv = 1 - pr;
            let tx = inv * inv * p1.x + 2 * inv * pr * cp.x + pr * pr * p2.x;
            let ty = inv * inv * p1.y + 2 * inv * pr * cp.y + pr * pr * p2.y;
            ctx.beginPath();
            ctx.arc(tx, ty, (15 - i * 3) * boardScale, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(51, 255, 51, ${0.6 - i * 0.1})`;
            ctx.fill();
          }
        }
      }

      if (showGhost) {
        ctx.globalAlpha = 0.8;
        drawScrewVisual(handX, handY, t * 2, 10 * boardScale * ghostScale, true, 0);
        ctx.globalAlpha = 1.0;
      }

      ctx.font = `${60 * handScale}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('👆', handX + 20, handY + 50);

      if (showText) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(handX - 90, handY - 100, 180, 40, 20);
        else ctx.rect(handX - 90, handY - 100, 180, 40);
        ctx.fill();
        ctx.fillStyle = 'white';
        ctx.font = 'bold 20px "Fredoka One", sans-serif';
        ctx.fillText(showText, handX, handY - 80);
      }
    }

  } else if (tutorialStep === 2) {
    const pulse = 1 + Math.sin(t * 8) * 0.1;
    const bounceY = Math.sin(t * 10) * 10;

    const holePulse = 1 + Math.sin(t * 6) * 0.15;
    ctx.save();
    ctx.translate(p2.x, p2.y);
    ctx.rotate(-t * 1.5);
    ctx.beginPath();
    ctx.arc(0, 0, 30 * boardScale, 0, Math.PI * 2);
    ctx.setLineDash([10, 10]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0, 255, 200, 0.8)';
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(p2.x, p2.y, 40 * pulse * boardScale, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(51, 255, 51, 0.6)';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.font = '60px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('👆', p2.x + 10, p2.y + 60 * boardScale + bounceY);

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(p2.x - 90, p2.y - 100 * boardScale - bounceY - 20, 180, 40, 20);
    else ctx.rect(p2.x - 90, p2.y - 100 * boardScale - bounceY - 20, 180, 40);
    ctx.fill();
    ctx.fillStyle = 'white';
    ctx.font = 'bold 20px "Fredoka One", sans-serif';
    ctx.fillText('Tap to place', p2.x, p2.y - 100 * boardScale - bounceY);
  }

  ctx.restore();
}

function mkScrewV2(id, plateRefs, rot) {
  return {
    id, radius: 12, state: 'LOCKED', plates: plateRefs.map(r => r.plateId),
    holeRefs: plateRefs, rot, x: 0, y: 0, animRot: 0, animY: 0, animScale: 1, pressScale: 1, travelX: 0, travelY: 0, hintScale: 1
  };
}
function finishV2Level(name, plates, screws, boardHoles) {
  for (const s of screws) for (const ref of s.holeRefs) plateHoleById(platesByIdLocal(plates, ref.plateId), ref.holeId).occupant = s.id;
  for (const p of plates) {
    p._ownScrewIds = screws.filter(s => s.plates.includes(p.id)).map(s => s.id);
    for (const h of p.holes) {
      const pos = getPlateHoleWorldPosition(p, h.id);
      h._homeX = pos.x; h._homeY = pos.y;
    }
  }
  for (const s of screws) {
    const firstRef = s.holeRefs[0];
    const firstPlate = platesByIdLocal(plates, firstRef.plateId);
    const anchor = getPlateHoleWorldPosition(firstPlate, firstRef.holeId);
    s.boardAnchor = { x: anchor.x, y: anchor.y };
    s.anchorX = anchor.x;
    s.anchorY = anchor.y;
  }

  const canonicalHoles = [...boardHoles];

  for (const p of plates) {
    for (const h of p.holes) {
      if (h._homeX == null) continue;
      const already = canonicalHoles.find(bh => Math.hypot(bh.x - h._homeX, bh.y - h._homeY) < 0.5);
      if (!already) {
        canonicalHoles.push({ id: 'reclaimed_' + p.id + '_' + h.id, x: h._homeX, y: h._homeY, occupant: null, _visuallyExposed: false });
      }
    }
  }
  for (const bh of canonicalHoles) {
    if (bh._visuallyExposed === undefined) bh._visuallyExposed = true;
  }

  for (const s of screws) {
    if (s.state === 'LOCKED') {
      const bh = canonicalHoles.find(h => Math.hypot(h.x - s.boardAnchor.x, h.y - s.boardAnchor.y) < 0.5);
      if (bh) {
        bh.occupant = s.id;
        s._originalBoardMountId = bh.id;
        s.currentLocation = {
          type: 'plateStack',
          boardHoleId: bh.id,
          hostPlates: s.holeRefs.map(ref => ({ plateId: ref.plateId, holeId: ref.holeId }))
        };
      }
    } else {
      s.currentLocation = null;
    }
  }

  return { engine: 'v2', name, plates, screws, boardHoles: canonicalHoles };
}
function platesByIdLocal(plates, id) { return plates.find(p => p.id === id); }

function buildV2Level1() {
  const pA = createPlate('pA', {
    shape: 'bar', color: '#e08a2e', x: 150, y: 220, width: 220, height: 40, rotation: 0, layer: 0,
    holes: [{ id: 'hA1', x: -100, y: 0 }, { id: 'hA2', x: 0, y: 0 }, { id: 'hA3', x: 100, y: 0 }]
  });
  const pB = createPlate('pB', {
    shape: 'bar', color: '#3f7d8c', x: 250, y: 310, width: 40, height: 220, rotation: 0, layer: 1,
    holes: [{ id: 'hB1', x: 0, y: -90 }, { id: 'hB2', x: 0, y: 90 }]
  });
  const screws = [
    mkScrewV2('s1', [{ plateId: 'pA', holeId: 'hA1' }], 0.05),
    mkScrewV2('s2', [{ plateId: 'pA', holeId: 'hA2' }], -0.12),
    mkScrewV2('s3', [{ plateId: 'pA', holeId: 'hA3' }, { plateId: 'pB', holeId: 'hB1' }], 0.2),
    mkScrewV2('s4', [{ plateId: 'pB', holeId: 'hB2' }], -0.08),
  ];
  const boardHoles = [
    { id: 'bh1', x: 60, y: 90, occupant: null }, { id: 'bh2', x: 150, y: 90, occupant: null }, { id: 'bh3', x: 260, y: 90, occupant: null },
    { id: 'bh4', x: 60, y: 520, occupant: null }, { id: 'bh5', x: 150, y: 520, occupant: null }, { id: 'bh6', x: 260, y: 520, occupant: null },
  ];
  return finishV2Level('Test Level 1', [pA, pB], screws, boardHoles);
}
const V2_LEVELS = [buildV2Level1];

let LATTICE_COLS = 3, LATTICE_ROWS = 8;
function latticeToWorld(row, col) {
  const cw = WORLD.width / LATTICE_COLS, ch = WORLD.height / LATTICE_ROWS;
  return { x: cw * (col + 0.5), y: ch * (row + 0.5) };
}
function specCellsV2(spec) {
  const cells = [];
  for (let i = 0; i < spec.len; i++) {
    if (spec.dir === 'h') cells.push({ row: spec.r, col: spec.c + i });
    else if (spec.dir === 'v') cells.push({ row: spec.r + i, col: spec.c });
    else if (spec.dir === 'dd') cells.push({ row: spec.r + i, col: spec.c + i });
    else cells.push({ row: spec.r - i, col: spec.c + i }); // 'du'
  }
  return cells;
}
function boardHoleBudgetV2(plateCount, screwCount, sharedCount, extraBias) {
  extraBias = extraBias || 0;
  const structuralCount = Math.max(0, screwCount - sharedCount);
  const budget = 1
    + Math.floor(structuralCount / 7)
    + Math.floor(sharedCount / 3)
    + Math.floor(plateCount / 8)
    + extraBias;
  return clamp(budget, 1, 4);
}
function nearestPointDistanceV2(pos, anchors) {
  if (!anchors || !anchors.length) return 0;
  let best = Infinity;
  for (const a of anchors) {
    const d = Math.hypot(pos.x - a.x, pos.y - a.y);
    if (d < best) best = d;
  }
  return best;
}
function selectStrategicBoardHolesV2(candidates, desiredCount, anchors, rng, minSpacing) {
  minSpacing = minSpacing || 56;
  const scored = candidates.map(c => ({
    c,
    anchorDist: nearestPointDistanceV2(c, anchors),
    tie: rng()
  })).sort((a, b) => a.anchorDist - b.anchorDist || a.tie - b.tie);
  const picked = [];
  for (const item of scored) {
    const cand = item.c;
    if (picked.some(p => Math.hypot(p.x - cand.x, p.y - cand.y) < minSpacing)) continue;
    picked.push(cand);
    if (picked.length >= desiredCount) break;
  }
  return picked;
}
function buildV2LevelFromSpecs(name, specs) {
  const rng = mulberry32(hashStr(name));
  const plateWraps = specs.map((s, i) => {
    const cellsRC = specCellsV2(s);
    const worldPts = cellsRC.map(cc => latticeToWorld(cc.row, cc.col));
    const a = worldPts[0], b = worldPts[worldPts.length - 1];
    const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const coreLen = Math.hypot(b.x - a.x, b.y - a.y);
    const n = cellsRC.length;
    const holes = cellsRC.map((cc, hi) => {
      const frac = n > 1 ? hi / (n - 1) : 0.5;
      return { id: 'h' + hi, x: (frac - 0.5) * coreLen, y: 0 };
    });
    return { plate: createPlate('p' + i, { shape: 'bar', color: s.color, x: cx, y: cy, width: coreLen + 30, height: 34, rotation: angle, layer: i, holes }), cellsRC };
  });
  const byCell = new Map();
  plateWraps.forEach(({ plate, cellsRC }) => {
    cellsRC.forEach((cc, hi) => {
      const key = cc.row + '_' + cc.col;
      if (!byCell.has(key)) byCell.set(key, []);
      byCell.get(key).push({ plateId: plate.id, holeId: 'h' + hi });
    });
  });
  const screws = []; let n = 0;
  for (const [, entries] of byCell) screws.push(mkScrewV2('gs' + (n++), entries, (rng() - 0.5) * 0.5));
  const plates = plateWraps.map(w => w.plate);
  const anchors = [];
  for (const p of plates) {
    for (const h of p.holes) {
      const w = getPlateHoleWorldPosition(p, h.id);
      anchors.push({ x: w.x, y: w.y });
    }
  }
  const candidates = []; let bhN = 0;
  for (let r = 0; r < LATTICE_ROWS; r++) for (let c = 0; c < LATTICE_COLS; c++) {
    if (byCell.has(r + '_' + c)) continue;
    const w = latticeToWorld(r, c);
    candidates.push({ id: 'bh' + (bhN++), x: w.x, y: w.y, occupant: null });
  }
  const sharedCount = screws.filter(s => s.plates.length > 1).length;
  const targetCount = boardHoleBudgetV2(plates.length, screws.length, sharedCount, 1);
  const boardHoles = selectStrategicBoardHolesV2(candidates, targetCount, anchors, rng, 60);
  return finishV2Level(name, plates, screws, boardHoles);
}
function estimateV2SolutionTime(lvl) {
  const plates = lvl.plates, nPlates = plates.length;
  const st = plates.map(p => ({ lockedRemaining: p.holes.length, emptyOwn: 0, released: false }));
  let deco = lvl.boardHoles.length;
  const idxOf = {}; plates.forEach((p, i) => idxOf[p.id] = i);
  const screws = lvl.screws.map(s => ({ removed: false, ownerIdxs: s.plates.map(id => idxOf[id]) }));

  let timeElapsed = 0;
  let removedCount = 0, guard = 0, progressed = true;

  const SCREW_TIME = 350; // ms
  const FALL_TIME = 450; // ms
  const MOVE_DELAY = 250; // ms reaction time

  while (progressed && removedCount < screws.length && guard < 20000) {
    guard++; progressed = false;

    const candidates = [];
    for (let i = 0; i < screws.length; i++) {
      if (!screws[i].removed) candidates.push(i);
    }

    candidates.sort((a, b) => st[screws[b].ownerIdxs[0]].lockedRemaining - st[screws[a].ownerIdxs[0]].lockedRemaining);

    for (const idx of candidates) {
      const totalEmpty = st.reduce((sum, pl) => sum + (pl.released ? 0 : pl.emptyOwn), 0) + deco;
      if (totalEmpty <= 0) continue;

      const owners = screws[idx].ownerIdxs;
      let destPi = -1, destLocked = -1;
      for (let pi = 0; pi < nPlates; pi++) {
        if (st[pi].released) continue;
        if (st[pi].emptyOwn > 0 && st[pi].lockedRemaining > destLocked) { destLocked = st[pi].lockedRemaining; destPi = pi; }
      }

      if (destPi >= 0) st[destPi].emptyOwn--; else deco--;
      screws[idx].removed = true; removedCount++;
      st[owners[0]].emptyOwn++;

      timeElapsed += SCREW_TIME + MOVE_DELAY;
      let fell = false;
      owners.forEach(pi => {
        st[pi].lockedRemaining--;
        if (st[pi].lockedRemaining === 0) { st[pi].released = true; fell = true; }
      });
      if (fell) timeElapsed += FALL_TIME;

      progressed = true;
      break; // Re-evaluate after each move to simulate step-by-step
    }
  }
  return removedCount === screws.length ? timeElapsed : -1;
}

function generateV2Level(seed, config) {
  if (typeof config === 'number') {
    config = { plateCount: config, cols: 5, rows: 12, targetSharedScrews: 0, dependencyDepth: 1, timerLimit: 30000 };
  } else {
    config.timerLimit = Math.max(30000, config.plateCount * 3000);
  }

  let solvableFallback = null;
  const MAX_ATTEMPTS = 150;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const rng = mulberry32(seed + attempt * 7919);
    const specs = []; const specCellCache = []; let tries = 0; let totalCrossings = 0;

    while (specs.length < config.plateCount && tries < config.plateCount * 25) {
      tries++;
      const dirs = ['h', 'v', 'dd', 'du'];
      const dir = dirs[Math.floor(rng() * dirs.length)];
      const len = 2 + Math.floor(rng() * 2);
      let r, c;
      if (dir === 'h') { r = Math.floor(rng() * LATTICE_ROWS); c = Math.floor(rng() * (LATTICE_COLS - len + 1)); }
      else if (dir === 'v') { r = Math.floor(rng() * (LATTICE_ROWS - len + 1)); c = Math.floor(rng() * LATTICE_COLS); }
      else if (dir === 'dd') { r = Math.floor(rng() * (LATTICE_ROWS - len + 1)); c = Math.floor(rng() * (LATTICE_COLS - len + 1)); }
      else { r = len - 1 + Math.floor(rng() * (LATTICE_ROWS - len + 1)); c = Math.floor(rng() * (LATTICE_COLS - len + 1)); }

      const cand = { r, c, len, dir };
      const candCells = specCellsV2(cand);

      let overlapsTooMuch = false;
      const crossingPartners = [];
      for (let si = 0; si < specCellCache.length; si++) {
        const otherCells = specCellCache[si];
        let shared = 0;
        for (const cc of candCells) for (const oc of otherCells) if (cc.row === oc.row && cc.col === oc.col) shared++;
        if (shared > 1) { overlapsTooMuch = true; break; }
        if (shared === 1) crossingPartners.push(si);
      }

      if (overlapsTooMuch) continue;

      const forbiddenColors = new Set(crossingPartners.map(si => specs[si].color));
      let color = PLANK_COLORS[Math.floor(rng() * PLANK_COLORS.length)];
      for (let ct = 0; forbiddenColors.has(color) && ct < 12; ct++) color = PLANK_COLORS[Math.floor(rng() * PLANK_COLORS.length)];

      specs.push({ ...cand, color });
      specCellCache.push(candCells);
      totalCrossings += crossingPartners.length;
    }

    const built = buildV2LevelFromSpecs('Board V2 #' + seed + '_' + attempt, specs);

    const estimatedTime = estimateV2SolutionTime(built);
    const solvable = estimatedTime > 0;

    if (solvable && !solvableFallback) solvableFallback = built;

    if (solvable) {
      const hasEnoughCrossings = totalCrossings >= (config.targetSharedScrews || 1);

      const realLimitMs = (25000 + built.screws.length * 2500 + Math.min(10, Math.floor((config.levelNum || 1) / 12)) * 1000);
      const isWithinTimeLimit = estimatedTime <= (realLimitMs * 0.90);

      if (hasEnoughCrossings && isWithinTimeLimit) {
        return built;
      }
    }
  }
  return solvableFallback || buildV2LevelFromSpecs('Board V2 #' + seed + '_last', []);
}

const PLATE_HOLE_SPACING_V2 = 92, PLATE_THICKNESS_V2 = 40;
function buildBarHolesV2(len) {
  const holes = [];
  for (let i = 0; i < len; i++) {
    const frac = len > 1 ? i / (len - 1) : 0.5;
    holes.push({ id: 'h' + i, x: (frac - 0.5) * (len - 1) * PLATE_HOLE_SPACING_V2, y: 0 });
  }
  return holes;
}
function candidatePolygonV2(shape, holesLocal, x, y, angle) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const xs = holesLocal.map(h => h.x);
  const hw = (Math.max(...xs) - Math.min(...xs)) / 2 + 20, hh = PLATE_THICKNESS_V2 / 2;
  const local = [{ x: -hw, y: -hh }, { x: hw, y: -hh }, { x: hw, y: hh }, { x: -hw, y: hh }];
  return local.map(pt => ({ x: x + pt.x * cos - pt.y * sin, y: y + pt.x * sin + pt.y * cos }));
}
function generateV2LevelFreeform(seed, plateCount) {
  const rng = mulberry32(seed);
  const margin = 55;
  const plans = []; // {shape,holesLocal,x,y,angle,color,anchorIdx,polygon}
  const holeWorldIndex = []; // every placed hole's world position, for future anchoring
  let tries = 0, totalCrossings = 0;
  while (plans.length < plateCount && tries < plateCount * 50) {
    tries++;
    const shape = 'bar';
    const len = 2 + Math.floor(rng() * 2);
    const holesLocal = buildBarHolesV2(len);

    let x, y, angle, anchorIdx = -1;
    if (plans.length > 0 && rng() < 0.72) {
      const anchor = holeWorldIndex[Math.floor(rng() * holeWorldIndex.length)];
      const myHole = holesLocal[Math.floor(rng() * holesLocal.length)];
      const otherAngle = plans[anchor.planIdx].angle;
      angle = rng() * Math.PI * 2;
      for (let a = 0; a < 10; a++) {
        const diff = Math.abs(((angle - otherAngle + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
        if (diff > 0.35 && diff < Math.PI - 0.35) break; // steer away from near-parallel crossings (long overlap, not a clean point)
        angle = rng() * Math.PI * 2;
      }
      const cos = Math.cos(angle), sin = Math.sin(angle);
      x = anchor.x - (myHole.x * cos - myHole.y * sin);
      y = anchor.y - (myHole.x * sin + myHole.y * cos);
      anchorIdx = anchor.planIdx;
    } else {
      angle = rng() * Math.PI * 2;
      x = margin + rng() * (WORLD.width - margin * 2);
      y = margin + rng() * (WORLD.height - margin * 2);
    }

    const poly = candidatePolygonV2(shape, holesLocal, x, y, angle);
    if (poly.some(pt => pt.x < margin || pt.x > WORLD.width - margin || pt.y < margin || pt.y > WORLD.height - margin)) continue;

    let reject = false;
    const crossingPartners = [];
    for (let i = 0; i < plans.length; i++) {
      const res = satPolygonPolygon(poly, plans[i].polygon);
      if (!res) continue;
      if (i === anchorIdx && res.depth < PLATE_THICKNESS_V2 * 1.4) { crossingPartners.push(i); continue; }
      reject = true; break;
    }
    if (reject) continue;
    if (anchorIdx >= 0 && !crossingPartners.includes(anchorIdx)) continue; // the anchor overlap must itself still be a real, bounded crossing

    const forbiddenColors = new Set(crossingPartners.map(i => plans[i].color));
    let color = PLANK_COLORS[Math.floor(rng() * PLANK_COLORS.length)];
    for (let ct = 0; forbiddenColors.has(color) && ct < 12; ct++) color = PLANK_COLORS[Math.floor(rng() * PLANK_COLORS.length)];

    const planIdx = plans.length;
    plans.push({ shape, len, holesLocal, x, y, angle, color, polygon: poly });
    for (const h of holesLocal) {
      const cos = Math.cos(angle), sin = Math.sin(angle);
      holeWorldIndex.push({ planIdx, holeId: h.id, x: x + h.x * cos - h.y * sin, y: y + h.x * sin + h.y * cos });
    }
    totalCrossings += crossingPartners.length;
  }
  const built = buildV2LevelFromFreeformPlans('Board V2F #' + seed, plans, holeWorldIndex, rng);
  if (!(estimateV2SolutionTime(built) > 0)) return generateV2LevelFreeform(seed + 7919, plateCount);
  const minCrossings = Math.max(1, Math.floor(plateCount / 2));
  if (totalCrossings < minCrossings) return generateV2LevelFreeform(seed + 104729, plateCount);
  return built;
}
function buildV2LevelFromFreeformPlans(name, plans, holeWorldIndex, rng) {
  const plates = plans.map((pl, i) => createPlate('p' + i, {
    shape: pl.shape, color: pl.color, x: pl.x, y: pl.y, rotation: pl.angle, layer: i,
    width: (Math.max(...pl.holesLocal.map(h => h.x)) - Math.min(...pl.holesLocal.map(h => h.x))) + 40,
    height: PLATE_THICKNESS_V2,
    holes: pl.holesLocal,
  }));
  const groups = []; const used = new Array(holeWorldIndex.length).fill(false);
  for (let i = 0; i < holeWorldIndex.length; i++) {
    if (used[i]) continue;
    const group = [holeWorldIndex[i]]; used[i] = true;
    for (let j = i + 1; j < holeWorldIndex.length; j++) {
      if (used[j]) continue;
      if (Math.hypot(holeWorldIndex[i].x - holeWorldIndex[j].x, holeWorldIndex[i].y - holeWorldIndex[j].y) < 3) { group.push(holeWorldIndex[j]); used[j] = true; }
    }
    groups.push(group);
  }
  const screws = groups.map((g, i) => mkScrewV2('gf' + i, g.map(e => ({ plateId: plates[e.planIdx].id, holeId: e.holeId })), (rng() - 0.5) * 0.5));
  const boardHoles = []; let bhTries = 0, bhN = 0;
  const sharedCount = screws.filter(s => s.plates.length > 1).length;
  const targetCount = boardHoleBudgetV2(plates.length, screws.length, sharedCount, 0);
  while (boardHoles.length < targetCount && bhTries < 800) {
    bhTries++;
    const x = 30 + rng() * (WORLD.width - 60), y = 30 + rng() * (WORLD.height - 60);
    if (boardHoles.some(bh => Math.hypot(bh.x - x, bh.y - y) < 55)) continue;
    if (holeWorldIndex.some(h => Math.hypot(h.x - x, h.y - y) < 40)) continue;
    if (plates.some(p => pointInConvexPolygon({ x, y }, plateWorldPolygon(p)))) continue;
    boardHoles.push({ id: 'bhf' + (bhN++), x, y, occupant: null });
  }
  return finishV2Level(name, plates, screws, boardHoles);
}

let level = null, planksById = {}, screwsById = {};
let platesByIdV2 = {}, screwsByIdV2 = {}; // V2 plate/screw model id maps - populated in loadLevel when level.engine==='v2'
let history = [], movesUsed = 0, undosUsed = 0;
let tutorialStep = 0, tutorialScrewId = null, tutorialHoleId = null;
let gameState = 'menu'; // menu | playing | won
let currentLevelIndex = 0;
let reduceMotion = false;
let idleT = 0; // seconds - drives the constant, very-subtle idle motion (item 4)
let comboCount = 0, lastRemovalAt = 0; // escalating feedback for quick successive pulls
let celebrationScale = 1; // brief "pull back" zoom on win
let charges = { undo: 5, screwdriver: 3, quickclear: 2 }; // per-level tool charges, matches the HUD's badge counts
let liftedScrew = null; // the bolt currently popped out and waiting for the player to tap an open hole
let levelTimerStarted = false;
let levelTimerExpired = false;
let levelTimeLimit = 0;
let levelTimeRemaining = 0;

function getUndoChargesForLevel(idx) {
  return idx < 4 ? 2 : 1;
}
function getLevelTimeLimit(levelData, idx) {
  const screwCount = levelData && Array.isArray(levelData.screws) ? levelData.screws.length : 0;
  return clamp(25 + screwCount * 2.5 + Math.min(10, Math.floor(idx / 12)), 30, 300);
}
function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return mins + ':' + String(secs).padStart(2, '0');
}
function refreshTimerHUD() {
  const hudTimer = $('hud-timer');
  const hudTimerText = $('hud-timer-text');
  if (!hudTimer || !hudTimerText) return;
  hudTimer.classList.remove('ready', 'running', 'expired');
  if (levelTimerExpired) {
    hudTimer.classList.add('expired');
    hudTimerText.textContent = '0:00';
    return;
  }
  if (!levelTimerStarted) {
    hudTimer.classList.add('ready');
    hudTimerText.textContent = 'READY';
    return;
  }
  hudTimer.classList.add('running');
  hudTimerText.textContent = formatClock(levelTimeRemaining);
}
function startLevelTimer() {
  if (levelTimerStarted || levelTimerExpired || gameState !== 'playing') return;
  levelTimerStarted = true;
  refreshTimerHUD();
}
function showLoseModal() {
  $('modal-lose').hidden = false;
}
function triggerTimeUp() {
  if (gameState !== 'playing' || levelTimerExpired) return;
  levelTimerExpired = true;
  levelTimerStarted = true;
  levelTimeRemaining = 0;
  gameState = 'lost';
  liftedScrew = null;
  liftedScrewV2 = null;
  $('hud').hidden = true;
  $('bottombar').hidden = true;
  $('modal-win').hidden = true;
  $('modal-confirm').hidden = true;
  refreshTimerHUD();
  showLoseModal();
}
function updateLevelTimer(dt) {
  if (!levelTimerStarted || levelTimerExpired || gameState !== 'playing') {
    refreshTimerHUD();
    return;
  }
  levelTimeRemaining = Math.max(0, levelTimeRemaining - dt);
  refreshTimerHUD();
  if (levelTimeRemaining <= 0) {
    triggerTimeUp();
  }
}
function calculateWinStars() {
  const timeRatio = levelTimeLimit > 0 ? clamp(levelTimeRemaining / levelTimeLimit, 0, 1) : 0;
  const moveTarget = Math.max(4, Math.ceil((level && level.screws ? level.screws.length : 0) * 0.8));
  if (timeRatio >= 0.65 && movesUsed <= moveTarget) return 3;
  if (timeRatio >= 0.35 && movesUsed <= moveTarget + 2) return 2;
  return 1;
}

function loadLevel(idx) {
  idx = clamp(idx, 0, TOTAL_LEVELS - 1);
  currentLevelIndex = idx;
  try { level = getLevel(idx); }
  catch (err) { console.error('getLevel failed for idx', idx, err); level = generateV2Level(9000 + idx, 4); }
  history = []; movesUsed = 0; undosUsed = 0;
  charges = { undo: getUndoChargesForLevel(idx), screwdriver: 3, quickclear: 2 };
  levelTimeLimit = getLevelTimeLimit(level, idx);
  levelTimeRemaining = levelTimeLimit;
  levelTimerStarted = false;
  levelTimerExpired = false;
  particles = []; animators = []; glints = []; comboCount = 0; lastRemovalAt = 0; celebrationScale = 1;
  gameState = 'playing';
  pendingConfirmAction = null;
  $('modal-win').hidden = true;
  $('modal-lose').hidden = true;
  $('modal-confirm').hidden = true;
  liftedScrew = null;
  liftedScrewV2 = null;
  tutorialStep = 0; tutorialScrewId = null; tutorialHoleId = null;
  showScreen(null);
  document.getElementById('hud').hidden = false;
  document.getElementById('bottombar').hidden = false;
  updateHUD();
  if (level.engine === 'v2') {
    platesByIdV2 = {}; level.plates.forEach(p => platesByIdV2[p.id] = p);
    screwsByIdV2 = {}; level.screws.forEach(s => screwsByIdV2[s.id] = s);
    planksById = {}; screwsById = {}; // the old grid model's maps stay empty - nothing V2 should ever read them
    liftedScrew = null; liftedScrewV2 = null;
    level.plates.forEach(p => { p.introScale = 1; });
    if (idx === 0 && !localStorage.getItem('tutorialShown_lvl1')) {
      localStorage.setItem('tutorialShown_lvl1', '1');
      findTutorialMoveV2();
    }
    return;
  }
  planksById = {}; level.planks.forEach(p => planksById[p.id] = p);
  screwsById = {}; level.screws.forEach(s => screwsById[s.id] = s);
  liftedScrew = null;
  level.planks.forEach(p => { p.introScale = 1; });
  toast('Level ' + (idx + 1));
}

function locateScrew(s) {
  if (s.state === 'LOCKED') return { type: 'plank', plank: planksById[s.plankId], index: s.homeIndex };
  for (const p of level.planks) {
    const i = p.slotOccupant.indexOf(s.id);
    if (i >= 0) return { type: 'plank', plank: p, index: i };
  }
  for (let i = 0; i < level.decoSlots.length; i++) {
    if (level.decoSlots[i].occupant === s.id) return { type: 'deco', index: i };
  }
  return null; // mid-flight (LIFTING/WAITING/TRAVELING) - not sitting in a hole right now
}
function pickScrew(pt) {
  if (!level) return null;
  let best = null, bestD = Infinity;
  const R = boardRect.cell * 0.5 * 1.35;
  for (const s of level.screws) {
    if (s.state !== 'LOCKED') continue;
    const { x, y } = getScrewWorldPosition(s);
    const d = Math.hypot(pt.x - x, pt.y - y);
    if (d < R && d < bestD) { bestD = d; best = s; }
  }
  if (best) return getTopScrewAt(level, best.row, best.col);
  let bestParked = null; bestD = Infinity;
  for (const p of level.planks) {
    if (p.state === 'GONE') continue;
    for (let i = 0; i < p.slotOccupant.length; i++) {
      const occId = p.slotOccupant[i];
      if (!occId) continue;
      const s = screwsById[occId];
      if (!s || s.state !== 'REMOVED') continue;
      const { x, y } = getHoleWorldPosition(p, i); // a parked screw rides its host plank's live transform - tap-testing it must too
      if (isHoleBlockedByPlank(x, y, p)) continue; // hidden underneath some other moving plank right now - can't be tapped through it
      const d = Math.hypot(pt.x - x, pt.y - y);
      if (d < R && d < bestD) { bestD = d; bestParked = s; }
    }
  }
  for (let i = 0; i < level.decoSlots.length; i++) {
    const ds = level.decoSlots[i];
    if (!ds.occupant) continue;
    const s = screwsById[ds.occupant];
    if (!s || s.state !== 'REMOVED') continue;
    const { x, y } = cellToXY(ds.row, ds.col);
    if (isHoleBlockedByPlank(x, y, null)) continue;
    const d = Math.hypot(pt.x - x, pt.y - y);
    if (d < R && d < bestD) { bestD = d; bestParked = s; }
  }
  return bestParked;
}
function pointInConvexPolygon(pt, poly) {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const cross = (b.x - a.x) * (pt.y - a.y) - (b.y - a.y) * (pt.x - a.x);
    if (cross !== 0) {
      const s = cross > 0 ? 1 : -1;
      if (sign === 0) sign = s; else if (sign !== s) return false;
    }
  }
  return true;
}
function findPlankAtPoint(pt) {
  if (!level) return null;
  let best = null, bestLayer = -1;
  for (const p of level.planks) {
    if (p.state === 'GONE') continue;
    if (pointInConvexPolygon(pt, plankWorldPolygon(p)) && p.layer > bestLayer) { bestLayer = p.layer; best = p; }
  }
  return best;
}
function pressPulse(s) {
  sndPress();
  addAnimator(110, Ease.outCubic, t => { s.pressScale = 1 - Math.sin(t * Math.PI) * 0.24; }, () => { s.pressScale = 1; }, 'press_' + s.id);
}
function deniedFeedbackPlank(plank) {
  sndDenied();
  killAnimatorsByTag('denied_' + plank.id);
  addAnimator(0.3, Ease.outElastic,
    t => { plank.jiggle = Math.sin(t * Math.PI * 6) * 0.05 * (1 - t); },
    () => { plank.jiggle = 0; },
    'denied_' + plank.id
  );
}
function beginLift(s) {
  const loc = locateScrew(s);
  const home = loc.type === 'plank' ? getHoleWorldPosition(loc.plank, loc.index) : cellToXY(level.decoSlots[loc.index].row, level.decoSlots[loc.index].col);
  s._liftSrc = loc;
  s._liftHome = home;
  history.push({ screwId: s.id, srcType: loc.type, srcPlankId: loc.type === 'plank' ? loc.plank.id : null, srcIndex: loc.index });
  movesUsed++;
  startLevelTimer();
  const now = performance.now();
  comboCount = (now - lastRemovalAt < 900) ? Math.min(6, comboCount + 1) : 0;
  lastRemovalAt = now;
  const pitch = 1 + comboCount * 0.045;
  if (comboCount > 0) sndCombo(comboCount);
  sndUnscrew(pitch);
  spawnGlint(home.x, home.y); // implies a driver bit made contact a beat before it backs out
  s.state = 'LIFTING';
  const baseSpin = Math.PI * 2 * 2.2;
  addAnimator(reduceMotion ? 90 : 210, Ease.outCubic, t => {
    s.animRot = t * baseSpin;
    s.animY = -t * boardRect.cell * 0.3;
    s.animScale = 1 + t * 0.14;
  }, () => {
    sndPop(pitch);
    spawnPopParticles(home.x, home.y, '#d8b262');
    if (loc.type === 'plank') setOccupant(loc.plank, loc.index, null);
    else level.decoSlots[loc.index].occupant = null;
    s.state = 'WAITING';
    liftedScrew = s;
    updateHUD();
    const fromY = s.animY, fromScale = s.animScale;
    s._waitStart = idleT; // sync hoverBob's phase so it starts at 0, not mid-wave
    addAnimator(reduceMotion ? 1 : 180, Ease.outCubic, t3 => {
      s.animY = lerp(fromY, 0, t3);
      s.animScale = lerp(fromScale, 1, t3);
    }, () => { s.animY = 0; s.animScale = 1; }, 'settle_wait_' + s.id);
  }, 'remove_' + s.id);
}
function placeScrewInHole(hole) {
  const s = liftedScrew;
  if (!s) return;
  const srcLoc = s._liftSrc;
  const home = srcLoc.type === 'plank' ? getHoleWorldPosition(srcLoc.plank, srcLoc.index) : cellToXY(level.decoSlots[srcLoc.index].row, level.decoSlots[srcLoc.index].col);
  const plankId = s.plankId;
  const holeCell = hole.type === 'plank' ? hole.plank.cells[hole.index] : level.decoSlots[hole.index];
  const isOwnHome = hole.type === 'plank' && holeCell.row === s.row && holeCell.col === s.col;
  const isExactReturn =
    (srcLoc && srcLoc.type === 'plank' && hole.type === 'plank' && srcLoc.plank && hole.plank &&
      srcLoc.plank.id === hole.plank.id && srcLoc.index === hole.index) ||
    (srcLoc && srcLoc.type === 'deco' && hole.type === 'deco' && srcLoc.index === hole.index);
  if (hole.type === 'plank') setOccupant(hole.plank, hole.index, s.id);
  else level.decoSlots[hole.index].occupant = s.id;
  const last = history[history.length - 1];
  if (last && last.screwId === s.id) {
    last.destType = hole.type;
    last.destPlankId = hole.type === 'plank' ? hole.plank.id : null;
    last.destIndex = hole.index;
  }
  liftedScrew = null;
  s.state = 'TRAVELING';
  const baseSpin = s.animRot || 0;
  sndUi();
  addAnimator(reduceMotion ? 90 : 260, Ease.inOutQuad, t2 => {
    const liveHole = hole.type === 'plank' ? getHoleWorldPosition(hole.plank, hole.index) : { x: hole.x, y: hole.y };
    s.travelX = lerp(0, liveHole.x - home.x, t2);
    s.travelY = lerp(0, liveHole.y - home.y, t2) - Math.sin(t2 * Math.PI) * boardRect.cell * 0.45;
    s.animRot = baseSpin + t2 * Math.PI * 2 * 1.4;
  }, () => {
    s._liftSrc = null;
    s.state = isOwnHome ? 'LOCKED' : 'REMOVED';
    s.travelX = 0; s.travelY = 0; s.animRot = 0;
    if (isExactReturn) {
      history.pop();
      movesUsed = Math.max(0, movesUsed - 1);
    }
    updateHUD();
    sndSettle();
    const landedAt = hole.type === 'plank' ? getHoleWorldPosition(hole.plank, hole.index) : { x: hole.x, y: hole.y };
    spawnPopParticles(landedAt.x, landedAt.y, '#f1e2b8');
    addAnimator(160, Ease.outBack, t => { s.pressScale = 1 + Math.sin(t * Math.PI) * 0.3; }, () => { s.pressScale = 1; }, 'settle_' + s.id);
    if (!isOwnHome) {
      const owningIds = s.owners ? s.owners.map(o => o.plankId) : [plankId];
      owningIds.forEach(checkPlankRelease);
      if (srcLoc.type === 'plank' && !owningIds.includes(srcLoc.plank.id)) checkPlankRelease(srcLoc.plank.id);
      checkWin();
    }
  }, 'remove_' + s.id);
}
function autoRemoveScrew(s) {
  const home = getScrewWorldPosition(s); // tools use the exact same authority as manual removal (item 10/40)
  const homePlank = planksById[s.plankId];
  const dest = findEmptySlotWorld(home.x, home.y, homePlank, s.homeIndex);
  if (!dest) return; // defensive - callers must pre-check capacity before calling this
  setOccupant(homePlank, s.homeIndex, null);
  if (dest.type === 'plank') setOccupant(dest.plank, dest.index, s.id);
  else level.decoSlots[dest.index].occupant = s.id;

  history.push({ screwId: s.id, destType: dest.type, destPlankId: dest.type === 'plank' ? dest.plank.id : null, destIndex: dest.index });
  movesUsed++;
  startLevelTimer();
  const now = performance.now();
  comboCount = (now - lastRemovalAt < 900) ? Math.min(6, comboCount + 1) : 0;
  lastRemovalAt = now;
  const pitch = 1 + comboCount * 0.045;
  if (comboCount > 0) sndCombo(comboCount);
  sndUnscrew(pitch);
  spawnGlint(home.x, home.y);
  s.state = 'LIFTING';
  const baseSpin = Math.PI * 2 * 2.2;
  addAnimator(reduceMotion ? 90 : 210, Ease.outCubic, t => {
    s.animRot = t * baseSpin;
    s.animY = -t * boardRect.cell * 0.3;
    s.animScale = 1 + t * 0.14;
  }, () => {
    sndPop(pitch);
    spawnPopParticles(home.x, home.y, '#d8b262');
    s.state = 'TRAVELING';
    s.animY = 0; s.animScale = 1;
    addAnimator(reduceMotion ? 90 : 260, Ease.inOutQuad, t2 => {
      const liveDest = dest.type === 'plank' ? getHoleWorldPosition(dest.plank, dest.index) : { x: dest.x, y: dest.y };
      s.travelX = lerp(0, liveDest.x - home.x, t2);
      s.travelY = lerp(0, liveDest.y - home.y, t2) - Math.sin(t2 * Math.PI) * boardRect.cell * 0.45;
      s.animRot = baseSpin + t2 * Math.PI * 2 * 1.4;
    }, () => {
      s.state = 'REMOVED';
      s.travelX = 0; s.travelY = 0; s.animRot = 0; s.pressScale = 1;
      updateHUD();
      (s.owners ? s.owners.map(o => o.plankId) : [s.plankId]).forEach(checkPlankRelease);
      checkWin();
    }, 'remove_' + s.id);
  }, 'remove_' + s.id);
}
function checkPlankRelease(plankId) {
  const p = planksById[plankId];
  if (!p || p.state !== 'PINNED') return;
  const stillPinning = p.screwIds.some(id => screwsById[id].state === 'LOCKED');
  if (stillPinning) return;
  const anyOccupied = p.slotOccupant.some(occ => occ !== null);
  if (!anyOccupied) releasePlank(p);
}
const GRAVITY = 1500;           // px/s^2
const HINGE_DAMPING = 3.2;      // angular damping for a rigidly-supported plank relaxing residual lean back flat
const STATIC_RELAX_SPRING = 260; // a rigid (any own screw still LOCKED) plank has no rotational freedom at all - this just snaps a residual lean (e.g. right after Undo restores a screw) back flat
const FREE_ANGULAR_DAMPING = 1.4; // strong (item 24) - a released plate should not tumble like a coin; residual spin dies out quickly
const FREE_LINEAR_DAMPING_X = 1.1;
let DEBUG_PHYSICS = false; // toggled with the 'D' key - draws collision polygons, COM, pivots, supports

function isPlankSettled(p) {
  return Math.abs(p.phys.vx) < 2 && Math.abs(p.phys.vy) < 2 && Math.abs(p.phys.angularVelocity) < 0.05;
}
function getActiveSupports(p) {
  const idx = [];
  for (let i = 0; i < p.cells.length; i++) {
    const scr = screwsById[p.screwIds[i]];
    if (scr && scr.state === 'LOCKED') idx.push(i);
  }
  return idx;
}
function plankCenterOfMass(p) {
  let sx = 0, sy = 0;
  for (const c of p.cells) { const { x, y } = cellToXY(c.row, c.col); sx += x; sy += y; }
  return { x: sx / p.cells.length, y: sy / p.cells.length };
}
function plankMomentOfInertiaFactor(p) {
  const poly = plankWorldPolygon(p);
  const com = plankCenterOfMass(p);
  const ox = p.phys.x, oy = p.phys.y; // poly is in current world space; com is the UNTRANSLATED grid-cell center, so offset it to match
  let sum = 0;
  for (const v of poly) sum += (v.x - com.x - ox) ** 2 + (v.y - com.y - oy) ** 2;
  return Math.max(1, sum / poly.length);
}
function releasePlank(p) {
  p.state = 'RELEASING';
  if (!p._physFree) beginPhysicalFreedom(p);
  if (!p._reclaimed) { reclaimVacatedCells(p); p._reclaimed = true; }
  if (reduceMotion) { p.state = 'GONE'; checkWin(); }
}
function rotateAroundPoint(pt, cx, cy, ang) {
  if (!ang) return pt;
  const cos = Math.cos(ang), sin = Math.sin(ang);
  const lx = pt.x - cx, ly = pt.y - cy;
  return { x: cx + lx * cos - ly * sin, y: cy + lx * sin + ly * cos };
}
function plankBarFrame(p) {
  const a = cellToXY(p.cells[0].row, p.cells[0].col);
  const b = cellToXY(p.cells[p.cells.length - 1].row, p.cells[p.cells.length - 1].col);
  const ox = p.releaseOffsetPx.x, oy = p.releaseOffsetPx.y;
  let pa = { x: a.x + ox, y: a.y + oy }, pb = { x: b.x + ox, y: b.y + oy };
  if (p.sagAngle) {
    pa = rotateAroundPoint(pa, p.sagPivotX, p.sagPivotY, p.sagAngle);
    pb = rotateAroundPoint(pb, p.sagPivotX, p.sagPivotY, p.sagAngle);
  }
  return { midx: (pa.x + pb.x) / 2, midy: (pa.y + pb.y) / 2, coreLen: Math.hypot(pb.x - pa.x, pb.y - pa.y), baseAngle: Math.atan2(pb.y - pa.y, pb.x - pa.x) };
}
function plankTriFrame(p) {
  const ox = p.releaseOffsetPx.x, oy = p.releaseOffsetPx.y;
  let world = p.cells.map(cell => { const w = cellToXY(cell.row, cell.col); return { x: w.x + ox, y: w.y + oy }; });
  if (p.sagAngle) world = world.map(pt => rotateAroundPoint(pt, p.sagPivotX, p.sagPivotY, p.sagAngle));
  const cx = (world[0].x + world[1].x + world[2].x) / 3, cy = (world[0].y + world[1].y + world[2].y) / 3;
  return { world, cx, cy };
}
function plankLocalRot(p) { return (p.state === 'RELEASING' || p._physFree) ? p.releaseWobble : 0; }
function plankWorldPolygon(p) {
  const localRot = plankLocalRot(p);
  if (p.orientation === 'tri') {
    const { world, cx, cy } = plankTriFrame(p);
    return localRot ? world.map(pt => rotateAroundPoint(pt, cx, cy, localRot)) : world;
  }
  const { midx, midy, coreLen, baseAngle } = plankBarFrame(p);
  const len = coreLen + boardRect.cell * 0.9;
  const thick = boardRect.cell * 0.48;
  const angle = baseAngle + localRot;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const hl = len / 2, ht = thick / 2;
  return [{ x: -hl, y: -ht }, { x: hl, y: -ht }, { x: hl, y: ht }, { x: -hl, y: ht }].map(pt =>
    ({ x: midx + pt.x * cos - pt.y * sin, y: midy + pt.x * sin + pt.y * cos }));
}
function plankCorePolygon(p) {
  if (p.orientation === 'tri') return plankWorldPolygon(p); // no such overshoot for triangles - see item 44 note above plankWorldPolygon
  const localRot = plankLocalRot(p);
  const { midx, midy, coreLen, baseAngle } = plankBarFrame(p);
  const thick = boardRect.cell * 0.48;
  const angle = baseAngle + localRot;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const hl = coreLen / 2, ht = thick / 2;
  return [{ x: -hl, y: -ht }, { x: hl, y: -ht }, { x: hl, y: ht }, { x: -hl, y: ht }].map(pt =>
    ({ x: midx + pt.x * cos - pt.y * sin, y: midy + pt.x * sin + pt.y * cos }));
}
function getHoleWorldPosition(p, index) {
  const localRot = plankLocalRot(p);
  if (p.orientation === 'tri') {
    const { world, cx, cy } = plankTriFrame(p);
    return localRot ? rotateAroundPoint(world[index], cx, cy, localRot) : world[index];
  }
  const { midx, midy, coreLen, baseAngle } = plankBarFrame(p);
  const n = p.cells.length;
  const frac = n > 1 ? index / (n - 1) : 0.5;
  const lx = (frac - 0.5) * coreLen;
  const angle = baseAngle + localRot;
  return { x: midx + lx * Math.cos(angle), y: midy + lx * Math.sin(angle) };
}
function getScrewWorldPosition(screw) {
  if (screw.state === 'LOCKED' || screw.state === 'REMOVED') {
    const loc = locateScrew(screw);
    if (!loc) return cellToXY(screw.row, screw.col);
    if (loc.type === 'plank') return getHoleWorldPosition(loc.plank, loc.index);
    const ds = level.decoSlots[loc.index];
    return cellToXY(ds.row, ds.col); // deco slots are fixed board geometry, never move
  }
  const loc = screw._liftSrc;
  const base = screw._liftHome || (loc && loc.type === 'plank' ? getHoleWorldPosition(loc.plank, loc.index)
    : loc ? cellToXY(level.decoSlots[loc.index].row, level.decoSlots[loc.index].col)
      : cellToXY(screw.row, screw.col));
  const waitElapsed = screw.state === 'WAITING' ? (idleT - (screw._waitStart || idleT)) : 0;
  const hoverBob = screw.state === 'WAITING' ? Math.sin(waitElapsed * 3) * boardRect.cell * 0.05 * Math.min(1, waitElapsed / 0.4) : 0;
  return { x: base.x + (screw.travelX || 0), y: base.y + (screw.animY || 0) + (screw.travelY || 0) + hoverBob };
}
function polygonAxes(poly) {
  const axes = [];
  for (let i = 0; i < poly.length; i++) {
    const p1 = poly[i], p2 = poly[(i + 1) % poly.length];
    const ex = p2.x - p1.x, ey = p2.y - p1.y;
    const len = Math.hypot(ex, ey) || 1;
    axes.push({ x: -ey / len, y: ex / len });
  }
  return axes;
}
function projectPolygon(poly, axis) {
  let min = Infinity, max = -Infinity;
  for (const p of poly) { const d = p.x * axis.x + p.y * axis.y; if (d < min) min = d; if (d > max) max = d; }
  return { min, max };
}
function satCirclePolygon(cx, cy, radius, poly) {
  const axes = polygonAxes(poly);
  let nearest = null, nearestDist = Infinity;
  for (const v of poly) { const d = Math.hypot(v.x - cx, v.y - cy); if (d < nearestDist) { nearestDist = d; nearest = v; } }
  if (nearest) {
    const ax = nearest.x - cx, ay = nearest.y - cy, alen = Math.hypot(ax, ay) || 1;
    axes.push({ x: -ax / alen, y: -ay / alen });
  }
  let minOverlap = Infinity, mtvAxis = null;
  for (const axis of axes) {
    const pp = projectPolygon(poly, axis);
    const c = cx * axis.x + cy * axis.y;
    const overlap = Math.min(pp.max, c + radius) - Math.max(pp.min, c - radius);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) { minOverlap = overlap; mtvAxis = axis; }
  }
  const pc = poly.reduce((s, p) => ({ x: s.x + p.x / poly.length, y: s.y + p.y / poly.length }), { x: 0, y: 0 });
  let normal = mtvAxis;
  const dx = cx - pc.x, dy = cy - pc.y;
  if (dx * normal.x + dy * normal.y < 0) normal = { x: -normal.x, y: -normal.y };
  return { normal, depth: minOverlap };
}
function satPolygonPolygon(polyA, polyB) {
  const axes = polygonAxes(polyA).concat(polygonAxes(polyB));
  let minOverlap = Infinity, mtvAxis = null;
  for (const axis of axes) {
    const pa = projectPolygon(polyA, axis), pb = projectPolygon(polyB, axis);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) { minOverlap = overlap; mtvAxis = axis; }
  }
  const ca = polyA.reduce((s, p) => ({ x: s.x + p.x / polyA.length, y: s.y + p.y / polyA.length }), { x: 0, y: 0 });
  const cb = polyB.reduce((s, p) => ({ x: s.x + p.x / polyB.length, y: s.y + p.y / polyB.length }), { x: 0, y: 0 });
  let normal = mtvAxis;
  const dx = ca.x - cb.x, dy = ca.y - cb.y;
  if (dx * normal.x + dy * normal.y < 0) normal = { x: -normal.x, y: -normal.y };
  let vA = null, dA = -Infinity; for (const v of polyA) { const d = -(v.x * normal.x + v.y * normal.y); if (d > dA) { dA = d; vA = v; } }
  let vB = null, dB = -Infinity; for (const v of polyB) { const d = (v.x * normal.x + v.y * normal.y); if (d > dB) { dB = d; vB = v; } }
  const contact = vA && vB ? { x: (vA.x + vB.x) / 2, y: (vA.y + vB.y) / 2 } : { x: (ca.x + cb.x) / 2, y: (ca.y + cb.y) / 2 };
  return { normal, depth: minOverlap, cx: contact.x, cy: contact.y };
}
function structurallyLinked(a, b) {
  for (const ca of a.cells) for (const cb of b.cells) {
    if (ca.row === cb.row && ca.col === cb.col && getTopScrewAt(level, ca.row, ca.col)) return true;
  }
  return false;
}
function findPlankHits(selfPlank, poly) {
  const hits = [];
  for (const other of level.planks) {
    if (other === selfPlank || other.state === 'GONE') continue;
    if (structurallyLinked(selfPlank, other)) continue;
    const res = satPolygonPolygon(poly, plankWorldPolygon(other));
    if (res) hits.push({ normal: res.normal, depth: res.depth, sx: res.cx, sy: res.cy, other });
  }
  return hits;
}
const ENABLE_PLANK_VS_PLANK_COLLISION = false;
function findObstacleHits(selfPlank, poly) {
  const hits = findScrewHits(selfPlank, poly);
  if (ENABLE_PLANK_VS_PLANK_COLLISION) return hits.concat(findPlankHits(selfPlank, poly));
  return hits;
}
const SCREW_R_FACTOR = 0.2;
function findScrewHits(selfPlank, poly) {
  const screwR = boardRect.cell * SCREW_R_FACTOR;
  const hits = [];
  const ownScrewIds = new Set(selfPlank.screwIds);
  for (const other of level.planks) {
    if (other === selfPlank || other.state === 'GONE') continue;
    for (let i = 0; i < other.cells.length; i++) {
      const screwId = other.screwIds[i];
      if (!screwId || ownScrewIds.has(screwId)) continue;
      const scr = screwsById[screwId];
      if (!scr || scr.state !== 'LOCKED') continue;
      const { x: sx, y: sy } = getHoleWorldPosition(other, i);
      const res = satCirclePolygon(sx, sy, screwR, poly);
      if (res) hits.push({ normal: res.normal, depth: res.depth, sx, sy });
    }
  }
  return hits;
}
function beginPhysicalFreedom(p) {
  p._physFree = true;
  p.phys.mode = 'FREE';
  const isTri = p.orientation === 'tri';
  const beforeFrame = isTri ? plankTriFrame(p) : plankBarFrame(p);
  p.sagAngle = 0; p.sagPivotX = 0; p.sagPivotY = 0;
  const afterFrame = isTri ? plankTriFrame(p) : plankBarFrame(p);
  const dMidX = isTri ? (beforeFrame.cx - afterFrame.cx) : (beforeFrame.midx - afterFrame.midx);
  const dMidY = isTri ? (beforeFrame.cy - afterFrame.cy) : (beforeFrame.midy - afterFrame.midy);
  p.phys.x += dMidX; p.phys.y += dMidY;
  p.releaseOffsetPx.x = p.phys.x; p.releaseOffsetPx.y = p.phys.y;
  if (typeof console !== 'undefined') {
    const verifyFrame = isTri ? plankTriFrame(p) : plankBarFrame(p);
    const vx = isTri ? verifyFrame.cx : verifyFrame.midx, vy = isTri ? verifyFrame.cy : verifyFrame.midy;
    const bx = isTri ? beforeFrame.cx : beforeFrame.midx, by = isTri ? beforeFrame.cy : beforeFrame.midy;
    if (Math.abs(vx - bx) > 0.25 || Math.abs(vy - by) > 0.25) {
      console.assert(false, 'hinge->free geometry discontinuity', p.id, vx - bx, vy - by);
    }
  }
  sndRelease();
  if (reduceMotion) return;
  p.phys.vx = 0; p.phys.vy = 0;
  p.phys.angularVelocity = clamp(p.phys.angularVelocity, -4, 4);
  if (Math.abs(p.phys.angularVelocity) < 0.5) {
    p.phys.angularVelocity += (p.wobbleSeed > 5 ? 0.2 : -0.2);
  }
}
function stepFreeBody(p, dt) {
  const margin = boardRect.cell * 2;
  const FREE_SUBSTEPS = 4;
  const subDt = dt / FREE_SUBSTEPS;
  const applyPhysFrac = (safeX, safeY, safeAngle, candX, candY, candAngle, f) => {
    p.phys.x = lerp(safeX, candX, f); p.phys.y = lerp(safeY, candY, f); p.phys.angle = lerp(safeAngle, candAngle, f);
    p.releaseOffsetPx.x = p.phys.x; p.releaseOffsetPx.y = p.phys.y; p.releaseWobble = p.phys.angle;
  };
  for (let sub = 0; sub < FREE_SUBSTEPS; sub++) {
    p.phys.vy += GRAVITY * subDt;
    p.phys.vx *= Math.exp(-FREE_LINEAR_DAMPING_X * subDt);
    p.phys.angularVelocity *= Math.exp(-FREE_ANGULAR_DAMPING * subDt);
    const safeX = p.phys.x, safeY = p.phys.y, safeAngle = p.phys.angle;
    const candX = safeX + p.phys.vx * subDt, candY = safeY + p.phys.vy * subDt, candAngle = safeAngle + p.phys.angularVelocity * subDt;
    if (DEBUG_PHYSICS) {
      const com = plankCenterOfMass(p);
      p._debugPredicted = { x: com.x + candX, y: com.y + candY }; // the UNCLAMPED prediction, purely for the debug overlay's orange path line
    }
    applyPhysFrac(safeX, safeY, safeAngle, candX, candY, candAngle, 1);
    if (findObstacleHits(p, plankWorldPolygon(p)).length) {
      let lo = 0, hi = 1, safeFrac = 0;
      for (let iter = 0; iter < 7; iter++) {
        const mid = (lo + hi) / 2;
        applyPhysFrac(safeX, safeY, safeAngle, candX, candY, candAngle, mid);
        if (findObstacleHits(p, plankWorldPolygon(p)).length) hi = mid; else { safeFrac = mid; lo = mid; }
      }
      applyPhysFrac(safeX, safeY, safeAngle, candX, candY, candAngle, hi);
      const contactHits = findObstacleHits(p, plankWorldPolygon(p));
      applyPhysFrac(safeX, safeY, safeAngle, candX, candY, candAngle, safeFrac);
      if (DEBUG_PHYSICS) p._debugContact = contactHits.length ? { x: contactHits[0].sx, y: contactHits[0].sy } : null;
      const comWorldX = plankCenterOfMass(p).x + p.phys.x, comWorldY = plankCenterOfMass(p).y + p.phys.y;
      const invI = 1 / plankMomentOfInertiaFactor(p);
      for (const hit of contactHits) {
        let { normal } = hit;
        const moveDot = (candX - safeX) * normal.x + (candY - safeY) * normal.y;
        if (moveDot < 0) normal = { x: -normal.x, y: -normal.y };
        const rx = hit.sx - comWorldX, ry = hit.sy - comWorldY; // lever arm: contact point relative to COM
        const pointVx = p.phys.vx - p.phys.angularVelocity * ry, pointVy = p.phys.vy + p.phys.angularVelocity * rx; // velocity of the contact point itself, not just the COM
        const vAlongNormal = pointVx * normal.x + pointVy * normal.y;
        if (vAlongNormal > 0) {
          const rCrossN = rx * normal.y - ry * normal.x;
          const denom = 1 + rCrossN * rCrossN * invI; // invMass=1
          const j = -vAlongNormal / denom; // restitution 0 - wood meeting a screw: THUD, not BOUNCE
          p.phys.vx += j * normal.x; p.phys.vy += j * normal.y;
          p.phys.angularVelocity += rCrossN * j * invI;
          const tx = -normal.y, ty = normal.x;
          const vt = pointVx * tx + pointVy * ty;
          const jt = clamp(-vt * 0.4, -Math.abs(j), Math.abs(j));
          const rCrossT = rx * ty - ry * tx;
          p.phys.vx += jt * tx; p.phys.vy += jt * ty;
          p.phys.angularVelocity += rCrossT * jt * invI;
          if (Math.hypot(p.phys.vx, p.phys.vy) < 8 && Math.abs(p.phys.angularVelocity) < 0.15) { p.phys.vx = 0; p.phys.vy = 0; p.phys.angularVelocity = 0; }
          p.phys.angularVelocity = clamp(p.phys.angularVelocity, -8, 8);
          if (!p._touchingScrew) {
            p._touchingScrew = true;
            sndSettle();
          }
        }
      }
    } else {
      p._touchingScrew = false;
      if (DEBUG_PHYSICS) p._debugContact = null;
    }
  }
  const com = plankCenterOfMass(p);
  const wx = com.x + p.phys.x, wy = com.y + p.phys.y;
  const leftWall = boardRect.x - boardRect.cell * 0.5, rightWall = boardRect.x + boardRect.w + boardRect.cell * 0.5;
  if (wx < leftWall && p.phys.vx < 0) p.phys.vx = 0;
  if (wx > rightWall && p.phys.vx > 0) p.phys.vx = 0;
  p.releaseOffsetPx.x = p.phys.x; p.releaseOffsetPx.y = p.phys.y;
  p.releaseWobble = p.phys.angle;
  if (wy > window.innerHeight + margin) {
    if (!p._reclaimed) { reclaimVacatedCells(p); p._reclaimed = true; }
    p.state = 'GONE';
    checkWin();
  }
}
function updatePlankPhysics(dt) {
  if (!level) return;
  if (level.engine === 'v2') { updatePlatePhysics(dt); return; }
  for (const p of level.planks) {
    if (p.state === 'GONE') continue;
    if (p.state === 'PINNED') {
      const ownScrewSettling = p.screwIds.some(id => screwsById[id].state === 'LIFTING');
      if (ownScrewSettling) continue;
      const supports = getActiveSupports(p);
      if (supports.length > 0 && p._physFree) {
        p._physFree = false;
        p.releaseOffsetPx = { x: 0, y: 0 }; p.releaseWobble = 0;
        p.phys.x = 0; p.phys.y = 0; p.phys.vx = 0; p.phys.vy = 0;
      }
      if (supports.length > 1) {
        p.phys.mode = 'STATIC';
        p._debugPredicted = null; p._debugContact = null; // rigid - nothing predicted/contacted to show
        p.phys.angularVelocity += -p.phys.angle * STATIC_RELAX_SPRING * dt;
        p.phys.angularVelocity *= Math.exp(-HINGE_DAMPING * dt);
        p.phys.angle += p.phys.angularVelocity * dt;
        p.sagAngle = p.phys.angle; p.sagPivotX = p.phys.pivotX; p.sagPivotY = p.phys.pivotY;
      } else if (supports.length === 1) {
        p.phys.mode = 'STATIC';
        p._debugPredicted = null; p._debugContact = null;
        const pivotCell = p.cells[supports[0]];
        const pivot = cellToXY(pivotCell.row, pivotCell.col);
        const com = plankCenterOfMass(p); // this is unrotated COM
        let targetAngle = Math.PI / 2 - Math.atan2(com.y - pivot.y, com.x - pivot.x);

        while (targetAngle - p.phys.angle > Math.PI) targetAngle -= Math.PI * 2;
        while (targetAngle - p.phys.angle < -Math.PI) targetAngle += Math.PI * 2;

        if (Math.abs(targetAngle - p.phys.angle) > Math.PI - 0.05) {
          targetAngle += (p.wobbleSeed > 5 ? 0.05 : -0.05);
        }

        p.phys.pivotX = pivot.x; p.phys.pivotY = pivot.y;
        p.phys.angularVelocity += (targetAngle - p.phys.angle) * 80 * dt;
        p.phys.angularVelocity *= Math.exp(-HINGE_DAMPING * dt);
        p.phys.angle += p.phys.angularVelocity * dt;
        p.sagAngle = p.phys.angle; p.sagPivotX = p.phys.pivotX; p.sagPivotY = p.phys.pivotY;
      } else {
        if (!p._physFree) beginPhysicalFreedom(p);
        if (!reduceMotion) stepFreeBody(p, dt);
      }
    } else if (p.state === 'RELEASING') {
      if (!reduceMotion) stepFreeBody(p, dt);
    }
    const ph = p.phys;
    if (!(Number.isFinite(ph.x) && Number.isFinite(ph.y) && Number.isFinite(ph.angle) &&
      Number.isFinite(ph.vx) && Number.isFinite(ph.vy) && Number.isFinite(ph.angularVelocity))) {
      console.error('invalid physics state on plank', p.id, { ...ph });
      ph.x = Number.isFinite(ph.x) ? ph.x : 0; ph.y = Number.isFinite(ph.y) ? ph.y : 0;
      ph.angle = Number.isFinite(ph.angle) ? ph.angle : 0;
      ph.vx = 0; ph.vy = 0; ph.angularVelocity = 0;
      p.releaseOffsetPx.x = ph.x; p.releaseOffsetPx.y = ph.y; p.releaseWobble = ph.angle;
      if (Number.isFinite(p.sagAngle) === false) p.sagAngle = 0;
    }
  }
}

function reclaimVacatedCells(p) {
  for (const cell of p.cells) {
    const stillClaimed = level.planks.some(o =>
      o !== p && o.state === 'PINNED' && o.cells.some(c => c.row === cell.row && c.col === cell.col));
    if (stillClaimed) continue;
    const alreadyDeco = level.decoSlots.some(ds => ds.row === cell.row && ds.col === cell.col);
    if (alreadyDeco) continue;
    level.decoSlots.push({ row: cell.row, col: cell.col, occupant: null });
  }
}
function checkWin() {
  if (!level || gameState !== 'playing') return;
  if (liftedScrew) return;
  if (level.planks.every(p => p.state === 'GONE')) {
    gameState = 'won';
    celebrateWin();
    setTimeout(showWinModal, reduceMotion ? 250 : 900);
  }
}
function celebrateWin() {
  sndWin();
  addAnimator(reduceMotion ? 1 : 700, Ease.outCubic, t => {
    celebrationScale = 1 - Math.sin(t * Math.PI) * 0.07;
  }, () => { celebrationScale = 1; }, 'celebration');
  if (!reduceMotion) {
    [0, 110, 220, 340, 470].forEach((delay, i) => {
      setTimeout(() => spawnConfetti(
        boardRect.x + boardRect.w * (0.15 + i * 0.175),
        boardRect.y + boardRect.h * (0.1 + (i % 2) * 0.06)
      ), delay);
    });
  }
}
function undo() {
  if (level && level.engine === 'v2') { toast('Power-up not available in this level'); return; }
  if (charges.undo <= 0) { toast('No undo charges left'); return; }
  const last = history[history.length - 1];
  if (!last) { toast('Nothing to undo'); return; }
  const s = screwsById[last.screwId];
  const srcType = last.srcType || 'plank';
  const srcPlankId = last.srcType ? last.srcPlankId : s.plankId;
  const srcIndex = last.srcType != null ? last.srcIndex : s.homeIndex;
  const srcPlank = srcType === 'plank' ? planksById[srcPlankId] : null;
  if (srcPlank && srcPlank.state === 'GONE') { toast("Too late - that plank already slid away"); return; }
  history.pop();
  killAnimatorsByTag('remove_' + s.id);
  if (srcPlank) killAnimatorsByTag('release_' + srcPlank.id);
  if (liftedScrew === s) liftedScrew = null; // it was still waiting, never placed
  s._liftSrc = null;
  if (last.destType === 'plank') {
    const destPlank = planksById[last.destPlankId];
    if (destPlank && destPlank.slotOccupant[last.destIndex] === s.id) {
      const destCell = destPlank.cells[last.destIndex];
      const owners = level.cellOwners[destCell.row + '_' + destCell.col];
      setOccupant(destPlank, last.destIndex, null);
      (owners ? owners.map(o => o.plankId) : [destPlank.id]).forEach(checkPlankRelease);
    }
  } else if (last.destType === 'deco') {
    const ds = level.decoSlots[last.destIndex];
    if (ds && ds.occupant === s.id) ds.occupant = null;
  }
  const srcCell = srcType === 'plank' ? srcPlank.cells[srcIndex] : level.decoSlots[srcIndex];
  const isOwnHome = srcType === 'plank' && srcCell.row === s.row && srcCell.col === s.col;
  if (srcType === 'plank') setOccupant(srcPlank, srcIndex, s.id);
  else level.decoSlots[srcIndex].occupant = s.id;
  s.state = isOwnHome ? 'LOCKED' : 'REMOVED';
  s.animRot = 0; s.animY = 0; s.animScale = 1; s.pressScale = 1;
  s.travelX = 0; s.travelY = 0;
  if (srcPlank && srcPlank.state === 'RELEASING') {
    srcPlank.state = 'PINNED'; srcPlank.releaseOffsetPx = { x: 0, y: 0 }; srcPlank.releaseWobble = 0; srcPlank.releaseSquash = { x: 1, y: 1 };
    srcPlank.phys = { angle: 0, angularVelocity: 0, x: 0, y: 0, vx: 0, vy: 0, pivotX: 0, pivotY: 0, mode: 'STATIC' };
    srcPlank._physFree = false; srcPlank._reclaimed = false;
  }
  movesUsed = Math.max(0, movesUsed - 1); undosUsed++; charges.undo--;
  sndUi();
  updateHUD();
}
function hasRoomFor(s) {
  const loc = locateScrew(s);
  if (!loc) return false;
  const { x, y } = loc.type === 'plank' ? getHoleWorldPosition(loc.plank, loc.index) : cellToXY(level.decoSlots[loc.index].row, level.decoSlots[loc.index].col);
  return !!findEmptySlotWorld(x, y, loc.type === 'plank' ? loc.plank : null, loc.type === 'plank' ? loc.index : -1);
}
function findBestHintTarget() {
  if (!level) return null;
  const candidates = level.screws.filter(s => s.state === 'LOCKED' && getTopScrewAt(level, s.row, s.col)?.id === s.id && hasRoomFor(s));
  if (!candidates.length) return null;
  candidates.sort((a, b) => {
    const pa = planksById[a.plankId], pb = planksById[b.plankId];
    const ra = pa.screwIds.filter(id => screwsById[id].state === 'LOCKED').length;
    const rb = pb.screwIds.filter(id => screwsById[id].state === 'LOCKED').length;
    return ra - rb;
  });
  return candidates[0];
}
function useScrewdriver() {
  if (!level || gameState !== 'playing') return;
  if (level.engine === 'v2') { toast('Power-up not available in this level'); return; }
  if (liftedScrew) { toast('Place that bolt in a hole first'); return; }
  if (charges.screwdriver <= 0) { toast('No charges left'); return; }
  const target = findBestHintTarget();
  if (!target) { toast('Nothing left to pull - the board is full'); return; }
  charges.screwdriver--; updateHUD();
  pressPulse(target);
  autoRemoveScrew(target);
}
function useQuickClear() {
  if (!level || gameState !== 'playing') return;
  if (level.engine === 'v2') { toast('Power-up not available in this level'); return; }
  if (liftedScrew) { toast('Place that bolt in a hole first'); return; }
  if (charges.quickclear <= 0) { toast('No charges left'); return; }
  const targets = level.screws.filter(s => s.state === 'LOCKED' && getTopScrewAt(level, s.row, s.col)?.id === s.id);
  if (!targets.length) { toast('Nothing to clear'); return; }
  charges.quickclear--; updateHUD();
  targets.forEach((t, i) => { setTimeout(() => { if (t.state === 'LOCKED' && hasRoomFor(t)) { pressPulse(t); autoRemoveScrew(t); } }, i * 60); });
}

function pointerToBoard(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  if (gameState !== 'playing') return;
  const pt = pointerToBoard(e);
  if (level && level.engine === 'v2') {
    const worldPt = screenToWorld(pt.x, pt.y);
    lastPointerPtWorldV2 = worldPt; // debug overlay only - see drawDebugPhysicsV2
    if (liftedScrewV2) {
      const hole = pickEmptyHoleV2(worldPt);
      if (hole) { placeScrewInHoleV2(hole); return; }

      const swapScrew = pickScrewV2(worldPt);
      if (swapScrew && swapScrew !== liftedScrewV2) {
        const srcLoc = liftedScrewV2._liftSrc;
        let srcHole = null;
        if (srcLoc) {
          if (srcLoc.type === 'plateStack' && srcLoc.hostPlates && srcLoc.hostPlates.length > 0) {
            srcHole = { type: 'undo', plateId: srcLoc.hostPlates[0].plateId, holeId: srcLoc.hostPlates[0].holeId };
          } else if (srcLoc.type === 'board') {
            srcHole = { type: 'board', hole: srcLoc.hole };
          }
        }
        if (srcHole) {
          placeScrewInHoleV2(srcHole);
          pressPulse(swapScrew);
          beginLiftV2(swapScrew);
          return;
        }
      }
      sndDenied();
      toast("Can't place it there! Must go into an empty board hole.");
      const tappedPlate = findPlateAtPointV2(worldPt);
      if (tappedPlate) {
        killAnimatorsByTag('denied_' + tappedPlate.id);
        addAnimator(0.3, Ease.outElastic,
          t => { tappedPlate.jiggle = Math.sin(t * Math.PI * 6) * 0.05 * (1 - t); },
          () => { tappedPlate.jiggle = 0; },
          'denied_' + tappedPlate.id
        );
      }
      return;
    }
    const hitScrew = pickScrewV2(worldPt);
    if (hitScrew) {
      pressPulse(hitScrew);
      beginLiftV2(hitScrew);
      return;
    }
    const plate = findPlateAtPointV2(worldPt);
    if (plate) deniedFeedbackPlateV2(plate);
    return;
  }
  lastPointerPt = pt; // debug overlay only - see drawDebugPhysics
  if (liftedScrew) {
    const hole = pickEmptyHole(pt);
    if (hole) { placeScrewInHole(hole); return; }

    const swapScrew = pickScrew(pt);
    if (swapScrew && swapScrew !== liftedScrew) {
      if (!hasRoomFor(swapScrew)) {
        const loc = locateScrew(swapScrew);
        const plank = loc && loc.type === 'plank' ? loc.plank : planksById[swapScrew.plankId];
        deniedFeedbackPlank(plank);
        toast('No open holes left - nowhere for it to go');
        return;
      }
      const srcLoc = liftedScrew._liftSrc;
      const srcHole = srcLoc.type === 'plank' ? { type: 'plank', plank: srcLoc.plank, index: srcLoc.index } : { type: 'deco', index: srcLoc.index };
      placeScrewInHole(srcHole);
      pressPulse(swapScrew);
      beginLift(swapScrew);
      return;
    }

    sndDenied();
    toast("Can't place it there! Must go into an empty board hole.");
    const hitPlank = findPlankAtPoint(pt);
    if (hitPlank) deniedFeedbackPlank(hitPlank);
    return;
  }
  const hitScrew = pickScrew(pt); // always the topmost/tappable one at the nearest cell
  if (hitScrew) {
    if (!hasRoomFor(hitScrew)) {
      const loc = locateScrew(hitScrew);
      const plank = loc && loc.type === 'plank' ? loc.plank : planksById[hitScrew.plankId];
      deniedFeedbackPlank(plank);
      toast('No open holes left - nowhere for it to go');
      return;
    }
    pressPulse(hitScrew); // instant feedback, before the removal tween starts
    beginLift(hitScrew);
    return;
  }
  const plank = findPlankAtPoint(pt);
  if (plank) deniedFeedbackPlank(plank); // tapped something, just not a live target
});
const SAVE_KEY = 'pindrop_save_v2';
const SAVE_SALT = 'pindrop_secret_salt_999';

function generateChecksum(str) {
  let hash = 0;
  const s = str + SAVE_SALT;
  for (let i = 0; i < s.length; i++) {
    hash = Math.imul(31, hash) + s.charCodeAt(i) | 0;
  }
  return hash.toString(16);
}

function loadSave() {
  try {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved) {
      const decoded = atob(saved);
      const parts = decoded.split('|');
      if (parts.length >= 2) {
        const hash = parts.shift();
        const json = parts.join('|');
        if (generateChecksum(json) === hash) {
          return JSON.parse(json);
        } else {
          console.warn("Save file tampered with!");
        }
      }
    }
  } catch (e) { }
  return { unlocked: 1, stars: {}, settings: { sound: true, motion: false } };
}

function writeSave(s) {
  try {
    const json = JSON.stringify(s);
    const hash = generateChecksum(json);
    const payload = btoa(hash + '|' + json);
    localStorage.setItem(SAVE_KEY, payload);
  } catch (e) { }
}
let save = loadSave();
soundOn = save.settings.sound !== false;
reduceMotion = !!save.settings.motion;

function saveProgress(stars) {
  save.unlocked = Math.max(save.unlocked, currentLevelIndex + 2);
  save.stars[currentLevelIndex] = Math.max(save.stars[currentLevelIndex] || 0, stars);
  writeSave(save);
}

function $(id) { return document.getElementById(id); }
function showScreen(name) {
  if (name === 'menu' || !name) {
    $('screen-menu').hidden = !name;
    $('screen-levels').hidden = true;
    $('screen-settings').hidden = true;
    $('screen-howtoplay').hidden = true;
  } else {
    $('screen-levels').hidden = (name !== 'levels');
    $('screen-settings').hidden = (name !== 'settings');
    $('screen-howtoplay').hidden = (name !== 'howtoplay');
  }
}
let toastTimer = null;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}
function updateHUD() {
  $('hud-lvl-num').textContent = currentLevelIndex + 1;
  refreshTimerHUD();
}
function backToMenu() {
  gameState = 'menu';
  $('hud').hidden = true; $('bottombar').hidden = true;
  $('modal-win').hidden = true;
  $('modal-lose').hidden = true;
  $('modal-confirm').hidden = true;
  $('continue-lvl').textContent = Math.min(save.unlocked, TOTAL_LEVELS);
  showScreen('menu');
}
function buildLevelGrid() {
  const grid = $('level-grid'); grid.innerHTML = '';
  const renderCount = Math.min(TOTAL_LEVELS, Math.max(15, save.unlocked + 14));

  for (let i = 0; i < renderCount; i++) {
    const locked = i >= save.unlocked;
    const btn = document.createElement('button');
    btn.className = 'level-tile' + (locked ? ' locked' : '');
    const stars = save.stars[i] || 0;
    btn.innerHTML = '<div>' + (i + 1) + '</div><div class="stars">' + (stars ? '★'.repeat(stars) : '') + '</div>';
    if (!locked) btn.addEventListener('click', () => {
      confirmQuit('Abandon Level?', () => loadLevel(i));
    });
    grid.appendChild(btn);
  }

  const soon = document.createElement('div');
  soon.style.gridColumn = '1 / -1';
  soon.style.textAlign = 'center';
  soon.style.padding = '30px 0 10px';
  soon.style.color = 'var(--text-faint)';
  soon.style.fontStyle = 'italic';
  soon.style.fontSize = '0.9rem';
  soon.innerHTML = 'More levels coming soon!';
  grid.appendChild(soon);
}
function showWinModal() {
  const stars = calculateWinStars();
  saveProgress(stars);
  sndWin();
  const starsEl = $('win-stars');
  starsEl.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const span = document.createElement('span');
    span.textContent = i < stars ? '★' : '☆';
    span.style.animationDelay = (i * 160) + 'ms';
    starsEl.appendChild(span);
    if (i < stars) setTimeout(() => playTone(660 + i * 160, .18, 'triangle', .2), i * 160 + 120);
  }
  const activeTime = Math.max(0, levelTimeLimit - levelTimeRemaining);
  $('win-time-stat').textContent = 'Active time: ' + formatClock(activeTime);
  $('modal-lose').hidden = true;
  $('modal-win').hidden = false;
  $('hud').hidden = true; $('bottombar').hidden = true;
}

$('btn-play').addEventListener('click', () => { ensureAudio(); loadLevel(Math.min(save.unlocked - 1, TOTAL_LEVELS - 1)); });
$('btn-levelselect').addEventListener('click', () => { buildLevelGrid(); showScreen('levels'); });
$('btn-levels-back').addEventListener('click', () => showScreen(gameState === 'menu' ? 'menu' : ''));
$('btn-settings').addEventListener('click', () => showScreen('settings'));
$('btn-settings-back').addEventListener('click', () => showScreen(gameState === 'menu' ? 'menu' : ''));
$('btn-howtoplay').addEventListener('click', () => showScreen('howtoplay'));
$('btn-howtoplay-back').addEventListener('click', () => showScreen(gameState === 'menu' ? 'menu' : ''));
$('btn-levels').addEventListener('click', () => { buildLevelGrid(); showScreen('levels'); });
$('btn-menu').addEventListener('click', () => confirmQuit('Quit to Menu?', backToMenu));

let pendingConfirmAction = null;
function confirmQuit(title, action) {
  if (gameState === 'playing' && history.length > 0) {
    $('confirm-title').textContent = title;
    pendingConfirmAction = action;
    $('modal-confirm').hidden = false;
  } else {
    action();
  }
}
$('btn-confirm-no').addEventListener('click', () => {
  $('modal-confirm').hidden = true;
  pendingConfirmAction = null;
});
$('btn-confirm-yes').addEventListener('click', () => {
  $('modal-confirm').hidden = true;
  if (pendingConfirmAction) pendingConfirmAction();
  pendingConfirmAction = null;
});

function syncSoundUI() {
  $('sw-sound').classList.toggle('on', soundOn);
  $('sound-icon').style.opacity = soundOn ? '1' : '.4';
}
function toggleSound() {
  soundOn = !soundOn; save.settings.sound = soundOn; writeSave(save);
  syncSoundUI(); sndUi();
}
$('btn-sound').addEventListener('click', toggleSound);
$('sw-sound').addEventListener('click', toggleSound);
$('btn-restart').addEventListener('click', () => confirmQuit('Restart Level?', () => { loadLevel(currentLevelIndex); }));
$('btn-win-menu').addEventListener('click', () => { $('modal-win').hidden = true; backToMenu(); });
$('btn-win-next').addEventListener('click', () => {
  $('modal-win').hidden = true;
  loadLevel(Math.min(currentLevelIndex + 1, TOTAL_LEVELS - 1));
});
$('btn-lose-retry').addEventListener('click', () => {
  $('modal-lose').hidden = true;
  loadLevel(currentLevelIndex);
});
$('btn-lose-menu').addEventListener('click', () => {
  $('modal-lose').hidden = true;
  backToMenu();
});
$('sw-motion').addEventListener('click', () => {
  reduceMotion = !reduceMotion; save.settings.motion = reduceMotion; writeSave(save);
  $('sw-motion').classList.toggle('on', reduceMotion);
});
$('btn-reset-progress').addEventListener('click', () => {
  save = { unlocked: 1, stars: {}, settings: { sound: soundOn, motion: reduceMotion } };
  writeSave(save); toast('Progress reset');
});
syncSoundUI();
$('sw-motion').classList.toggle('on', reduceMotion);

let lastT = performance.now();
function loop(now) {
  try {
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    if (!reduceMotion) idleT += dt;
    tickAnimators(now);
    updatePlankPhysics(dt);
    updateLevelTimer(dt);
    updateParticles(dt);
    render(level);
  } catch (err) {
    console.error('render frame error', err);
  } finally {
    requestAnimationFrame(loop);
  }
}
resize();
backToMenu();
requestAnimationFrame(loop);
