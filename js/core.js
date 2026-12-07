/* ============================================================
   ПУК-БАБАХ — 2D космический фейерверк-шутер
   Часть 1: ядро, состояние, звук, ввод, фон, загрузка ассетов
   ============================================================ */
'use strict';

/* ---------- Базовые константы ---------- */
const W = 1600;
const H = 900;
const TAU = Math.PI * 2;
const FONT = '"Arial Black", "Segoe UI", Arial, sans-serif';
const FONT_BODY = '"Comic Sans MS", "Trebuchet MS", "Segoe UI", sans-serif';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const BABY_BASE = H - 22;
const NOZZLE_REL_Y = -150;
const FIELD = { x1: 118, y1: 196, x2: W - 118, y2: 542 };

const PLAYER_MAX_HP = 100;   /* запас здоровья малыша */

/* Оружие. dmg — урон по HP цели, splash — радиус взрыва базуки */
const WEAPONS = {
  firework: { key: 'firework', name: 'ФЕЙЕРВЕРК', cost: 0, rate: 0.19, speed: 1350, dmg: 1, splash: 0, size: 11, color: '#ffe066', desc: 'Стартовое оружие. Быстрое и точное.' },
  laser: { key: 'laser', name: 'ЛАЗЕР', cost: 150, rate: 0.085, speed: 2300, dmg: 1, splash: 0, size: 7, color: '#7cf7ff', desc: 'Очередь лучей, пробивает 2 цели.' },
  bazooka: { key: 'bazooka', name: 'БАЗУКА', cost: 320, rate: 0.62, speed: 960, dmg: 4, splash: 100, size: 21, color: '#ff8a3d', desc: 'Медленно, зато бьёт по площади.' }
};
const WEAPON_ORDER = ['firework', 'laser', 'bazooka'];
const COIN_PLANET = 8;
const COIN_SHIP = 6;
const COIN_BOSS = 180;

const PALETTES = [
  '#8FC5CF', '#96A8C7', '#A9513E', '#7AA8AD', '#5E6371',
  '#A37B62', '#6D474E', '#5B8391', '#A24834', '#7952AF'
];

const PRAISE = ['GOODJOB!', 'WOW!', 'BRAVOSIMOS!', 'NICE!', 'BOOM!', 'KAPOW!', 'SUPER!'];
const PRAISE_COLORS = ['#ffe066', '#7cf7c4', '#7cc4ff', '#ff9fd6', '#ffb347', '#c9a7ff'];


const LEVELS = [
  { name: 'СПОКОЙНАЯ ОРБИТА', speed: 62, hp: [3, 3, 4, 4, 5], size: [152, 168, 146, 176, 160], shipEvery: 10.5, maxShips: 1 },
  { name: 'ПОЯС ХАОСА', speed: 96, hp: [4, 5, 5, 6, 6], size: [148, 162, 156, 172, 150], shipEvery: 8.2, maxShips: 1 },
  { name: 'ТУМАННОСТЬ БЕЗУМИЯ', speed: 132, hp: [6, 6, 7, 8, 8], size: [144, 158, 150, 168, 148], shipEvery: 6.4, maxShips: 2 },
  { name: 'КРАЙ ВСЕЛЕННОЙ', speed: 172, hp: [8, 9, 9, 10, 10], size: [140, 154, 146, 164, 144], shipEvery: 5.2, maxShips: 2 }
];
const LEVEL_PLANETS = [
  [0, 1, 3, 5, 7],
  [5, 7, 4, 6, 9],
  [2, 8, 6, 9, 4],
  [8, 2, 9, 1, 0]
];
const PLANET_SLOTS = [
  [0.14, 0.26], [0.50, 0.16], [0.86, 0.30], [0.30, 0.76], [0.70, 0.70]
];

/* ---------- Математика и мелкие утилиты ---------- */
const rand = (a, b) => a + Math.random() * (b - a);
const choice = (arr) => arr[(Math.random() * arr.length) | 0];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutBack = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function hexA(hex, a) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

function roundRectPath(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function fillRoundRect(c, x, y, w, h, r, fill) {
  roundRectPath(c, x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
}

/* Пересечение отрезка (полёта снаряда) с окружностью */
function segCircle(x1, y1, x2, y2, cx, cy, cr) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const fx = x1 - cx;
  const fy = y1 - cy;
  const a = dx * dx + dy * dy;
  if (a < 0.00001) return null;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - cr * cr;
  if (c <= 0) return 0;
  let disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  disc = Math.sqrt(disc);
  const t1 = (-b - disc) / (2 * a);
  const t2 = (-b + disc) / (2 * a);
  if (t1 >= 0 && t1 <= 1) return t1;
  if (t2 >= 0 && t2 <= 1) return t2;
  return null;
}

/* ---------- Состояние игры ---------- */
let state = 'loading';
let level = 1;
let score = 0;
let combo = 0;
let best = 0;
let gameTime = 0;

let planets = [];
let projectiles = [];
let enemies = [];
let ships = [];
let enemyBullets = [];
let particles = [];
let floaters = [];
let rings = [];
let debris = [];
let hitMarkers = [];
let boss = null;

let shake = 0;
let flash = 0;
let flashColor = '255,255,255';
let banner = null;
let hintTimer = 0;
let clearTimer = 0;
let clearDelay = -1;
let cryTimer = 0;
let winTimer = 0;
let bossDeathTimer = 0;
let bossDeathAcc = 0;
let missCd = 0;

/* Здоровье, монеты и оружие */
let playerHP = PLAYER_MAX_HP;
let invuln = 0;
let coins = 0;
let coinsEarned = 0;
const ownedWeapons = { firework: true, laser: false, bazooka: false };
let weaponKey = 'firework';
let shipTimer = 3;
let shopFlash = 0;

let shootCooldown = 0;
let shooting = false;
let touchCapable = (navigator.maxTouchPoints || 0) > 0;
const touchMove = { left: false, right: false };

let aim = { x: W / 2, y: 250 };
const pointer = { x: W / 2, y: 250, inside: false, type: 'mouse' };
const baby = { x: W / 2, recoil: 0, lean: 0, hurtFlash: 0 };

let uiButtons = [];
const keys = Object.create(null);
let menuDecor = [];
let twinkleStars = [];
let bgCanvas = null;
let vigCanvas = null;

let loadedCount = 0;
let loadStarted = false;
const PLANET_COUNT = 10;
const planetImgs = [];

let lastFrame = performance.now();

/* ---------- Рекорд и прогресс (монеты, оружие) ---------- */
function loadBest() {
  try {
    best = parseInt(localStorage.getItem('pukbabah_best') || '0', 10) || 0;
  } catch (e) {
    best = 0;
  }
}

function saveBest() {
  if (score > best) best = score;
  try {
    localStorage.setItem('pukbabah_best', String(best));
  } catch (e) { /* приватный режим — не страшно */ }
  saveProgress();
}

function loadProgress() {
  try {
    const raw = localStorage.getItem('pukbabah_save');
    if (raw) {
      const s = JSON.parse(raw);
      if (s) {
        coins = Math.max(0, (s.coins | 0) || 0);
        if (s.owned) {
          ownedWeapons.laser = !!s.owned.laser;
          ownedWeapons.bazooka = !!s.owned.bazooka;
        }
        if (s.weapon && WEAPONS[s.weapon] && ownedWeapons[s.weapon]) weaponKey = s.weapon;
      }
    }
  } catch (e) { /* ignore */ }
}

function saveProgress() {
  try {
    localStorage.setItem('pukbabah_save', JSON.stringify({
      coins: coins,
      owned: { laser: !!ownedWeapons.laser, bazooka: !!ownedWeapons.bazooka },
      weapon: weaponKey
    }));
  } catch (e) { /* ignore */ }
}

/* ---------- Звук (синтез через WebAudio) ---------- */
const AudioFX = (() => {
  let ac = null;
  let master = null;
  let noiseBuf = null;
  let muted = false;

  function init() {
    if (ac) {
      if (ac.state === 'suspended') ac.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      ac = new Ctx();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.55;
      master.connect(ac.destination);

      const len = Math.floor(ac.sampleRate * 1.0);
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    } catch (e) {
      ac = null;
    }
  }

  const on = () => !!ac && !muted;

  function tone(freq, dur, type, gain, slideTo, delay = 0) {
    if (!on()) return;
    const t = ac.currentTime + delay;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(20, freq), t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  function noise(dur, gain, freq, type = 'lowpass', delay = 0) {
    if (!on() || !noiseBuf) return;
    const t = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + dur + 0.03);
  }

  return {
    init,
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      if (master && ac) master.gain.setTargetAtTime(muted ? 0 : 0.55, ac.currentTime, 0.03);
      return muted;
    },
    ui() { tone(520, 0.07, 'square', 0.05, 760); },
    shoot() {
      noise(0.10, 0.10, 2600, 'highpass');
      tone(980, 0.13, 'sine', 0.045, 380);
    },
    hit() {
      tone(440, 0.08, 'triangle', 0.10, 180);
      noise(0.07, 0.06, 1400, 'bandpass');
    },
    shield() {
      tone(170, 0.11, 'square', 0.07, 110);
      noise(0.10, 0.08, 3200, 'highpass');
    },
    explosion(big) {
      const d = big ? 0.72 : 0.42;
      noise(d, big ? 0.5 : 0.32, big ? 520 : 760, 'lowpass');
      tone(120, d * 0.9, 'sine', big ? 0.42 : 0.28, 34);
      if (big) tone(70, 0.6, 'triangle', 0.22, 28, 0.05);
    },
    praise() {
      tone(880, 0.08, 'triangle', 0.055, 1180);
      tone(1320, 0.12, 'sine', 0.045, 1760, 0.07);
    },
    miss() {
      tone(240, 0.18, 'sawtooth', 0.055, 120);
      tone(160, 0.22, 'sawtooth', 0.04, 70, 0.10);
    },
    cry() {
      for (let i = 0; i < 3; i++) {
        const d = i * 0.34;
        tone(760, 0.30, 'sawtooth', 0.10, 410, d);
        tone(820, 0.30, 'square', 0.028, 450, d);
        noise(0.16, 0.035, 900, 'bandpass', d);
      }
    },
    levelClear() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((f, i) => tone(f, 0.18, 'triangle', 0.07, f * 1.01, i * 0.10));
    },
    win() {
      const notes = [523, 659, 784, 1046, 1318, 1568];
      notes.forEach((f, i) => tone(f, 0.28, 'triangle', 0.08, f * 1.01, i * 0.13));
      noise(0.5, 0.12, 2000, 'highpass', 0.2);
    },
    throwSound() {
      tone(150, 0.26, 'sawtooth', 0.07, 55);
      noise(0.24, 0.10, 620, 'lowpass');
    },
    laser() {
      tone(1800, 0.05, 'sawtooth', 0.025, 700);
      tone(2600, 0.04, 'square', 0.012, 1200);
    },
    bazooka() {
      tone(180, 0.32, 'sawtooth', 0.2, 55);
      noise(0.3, 0.2, 480, 'lowpass');
    },
    hurt() {
      tone(190, 0.26, 'sawtooth', 0.16, 75);
      noise(0.22, 0.14, 700, 'lowpass');
    },
    coin() {
      tone(1180, 0.07, 'triangle', 0.045, 1560);
    },
    buy() {
      [660, 880, 1180].forEach((f, i) => tone(f, 0.13, 'triangle', 0.06, f * 1.01, i * 0.07));
    },
    deny() {
      tone(220, 0.16, 'square', 0.05, 140);
      tone(165, 0.2, 'square', 0.04, 110, 0.09);
    }
  };
})();

/* ---------- Фон и звёзды ---------- */
function buildBackground() {
  bgCanvas = document.createElement('canvas');
  bgCanvas.width = W;
  bgCanvas.height = H;
  const g = bgCanvas.getContext('2d');

  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#070218');
  grad.addColorStop(0.42, '#0a0622');
  grad.addColorStop(1, '#04020e');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);

  const blobs = [
    [300, 250, 600, 'rgba(126,54,220,0.30)'],
    [1320, 230, 600, 'rgba(38,112,224,0.24)'],
    [820, 780, 680, 'rgba(222,40,150,0.14)'],
    [120, 760, 480, 'rgba(32,180,190,0.14)'],
    [1500, 760, 460, 'rgba(110,40,190,0.18)']
  ];
  for (const [x, y, r, c] of blobs) {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /* Дальние звёзды (статичные) */
  for (let i = 0; i < 430; i++) {
    const x = rand(0, W);
    const y = rand(0, H);
    const r = rand(0.5, 1.9);
    g.globalAlpha = rand(0.18, 0.85);
    g.fillStyle = choice(['#ffffff', '#cfe6ff', '#ffe9c9', '#d6c3ff']);
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
  g.globalAlpha = 1;

  /* Виньетка */
  vigCanvas = document.createElement('canvas');
  vigCanvas.width = W;
  vigCanvas.height = H;
  const vg = vigCanvas.getContext('2d');
  const rg = vg.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.86);
  rg.addColorStop(0, 'rgba(0,0,0,0)');
  rg.addColorStop(0.72, 'rgba(0,0,0,0.16)');
  rg.addColorStop(1, 'rgba(0,0,0,0.7)');
  vg.fillStyle = rg;
  vg.fillRect(0, 0, W, H);

  /* Мерцающие звёзды */
  twinkleStars = [];
  for (let i = 0; i < 95; i++) {
    twinkleStars.push({
      x: rand(0, W),
      y: rand(0, H),
      r: rand(0.8, 2.5),
      a: rand(0.35, 1),
      tw: rand(0.7, 3.0),
      ph: rand(0, TAU),
      big: Math.random() < 0.11,
      color: choice(['#ffffff', '#cfe6ff', '#ffe9c9', '#e4d4ff'])
    });
  }
}

/* ---------- Загрузка планет ---------- */
function loadAssets() {
  if (loadStarted) return;
  loadStarted = true;
  for (let i = 0; i < PLANET_COUNT; i++) {
    const img = new Image();
    const done = () => {
      loadedCount++;
      if (loadedCount >= PLANET_COUNT && state === 'loading') {
        state = 'menu';
        initMenuDecor();
      }
    };
    img.onload = done;
    img.onerror = done;
    img.src = `assets/planets/planet${String(i).padStart(2, '0')}.png`;
    planetImgs[i] = img;
  }
  /* Страховка: даже если что-то не загрузилось, игра стартует */
  setTimeout(() => {
    if (state === 'loading') {
      state = 'menu';
      initMenuDecor();
    }
  }, 7000);
}

/* ---------- Масштаб и ввод ---------- */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = Math.round(W * scale) + 'px';
  canvas.style.height = Math.round(H * scale) + 'px';
}

function pointerIn(x, y, w, h) {
  return pointer.x >= x && pointer.x <= x + w && pointer.y >= y && pointer.y <= y + h;
}

function isOverUIAtPointer() {
  for (const b of uiButtons) {
    if (pointerIn(b.x, b.y, b.w, b.h)) return true;
  }
  return false;
}

function toWorld(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / Math.max(1, r.width)) * W,
    y: ((e.clientY - r.top) / Math.max(1, r.height)) * H
  };
}

function updateAim() {
  aim.x = clamp(pointer.x, 36, W - 36);
  aim.y = clamp(pointer.y, 50, H - 350);
}

function onPointerMove(e) {
  const p = toWorld(e);
  pointer.x = p.x;
  pointer.y = p.y;
  pointer.inside = true;
  if (e.pointerType === 'touch') touchCapable = true;
  if (state === 'playing' && !isOverUIAtPointer()) updateAim();
}

function onPointerDown(e) {
  if (e.pointerType === 'mouse' && e.button > 0) return;
  e.preventDefault();
  AudioFX.init();
  const p = toWorld(e);
  pointer.x = p.x;
  pointer.y = p.y;
  pointer.inside = true;
  if (e.pointerType === 'touch') touchCapable = true;

  const btn = uiButtons.find((b) => pointerIn(b.x, b.y, b.w, b.h));
  if (btn) {
    handleButton(btn.id);
    return;
  }

  if (state === 'playing' && !isOverUIAtPointer()) {
    updateAim();
    shooting = true;
    tryShoot();
  }
}

function onPointerUp() {
  shooting = false;
  touchMove.left = false;
  touchMove.right = false;
}

function clearKeys() {
  for (const k in keys) delete keys[k];
}

function setupInput() {
  canvas.addEventListener('pointermove', onPointerMove, { passive: true });
  canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
    onPointerUp();
  });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) {
      e.preventDefault();
    }
    AudioFX.init();

    if (k === '1' || k === '2' || k === '3') {
      const w = WEAPON_ORDER[Number(k) - 1];
      if (ownedWeapons[w]) {
        weaponKey = w;
        AudioFX.ui();
        saveProgress();
      }
      return;
    }
    if (k === 'm') {
      toggleMute();
      return;
    }
    if (k === 'f') {
      toggleFullscreen();
      return;
    }
    if (k === 'p' || k === 'escape') {
      if (state === 'playing') pauseGame();
      else if (state === 'paused') resumeGame();
      return;
    }
    if (k === 'enter' && !e.repeat) {
      activatePrimary();
      return;
    }
    if (k === ' ' && !e.repeat) {
      if (state === 'menu' || state === 'levelClear' || state === 'crying' || state === 'won') {
        activatePrimary();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  window.addEventListener('blur', () => {
    clearKeys();
    onPointerUp();
    if (state === 'playing') pauseGame();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'playing') pauseGame();
  });

  window.addEventListener('beforeunload', saveBest);
  window.addEventListener('resize', fitCanvas);
}

function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      const el = document.documentElement;
      const p = el.requestFullscreen && el.requestFullscreen();
      if (p && p.catch) p.catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  } catch (e) { /* ignore */ }
}
