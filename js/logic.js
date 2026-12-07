/* ============================================================
   Часть 2: игровой поток, спавн, выстрелы, урон, босс
   ============================================================ */

/* ---------- Точка вылета фейерверков ---------- */
function nozzlePos() {
  return {
    x: baby.x,
    y: BABY_BASE + baby.recoil * 6 + NOZZLE_REL_Y
  };
}

/* ---------- Декоративные планеты меню ---------- */
function initMenuDecor() {
  menuDecor = [
    { img: 0, x: 170, y: 205, size: 235, phase: rand(0, TAU), bobSpeed: 0.6, rotSpeed: 0.05, drift: 0.35, alpha: 0.42 },
    { img: 9, x: 1445, y: 190, size: 205, phase: rand(0, TAU), bobSpeed: 0.5, rotSpeed: -0.04, drift: 0.28, alpha: 0.40 },
    { img: 5, x: 315, y: 675, size: 165, phase: rand(0, TAU), bobSpeed: 0.75, rotSpeed: 0.08, drift: 0.4, alpha: 0.30 },
    { img: 7, x: 1300, y: 660, size: 240, phase: rand(0, TAU), bobSpeed: 0.45, rotSpeed: -0.05, drift: 0.3, alpha: 0.34 },
    { img: 3, x: 820, y: 110, size: 135, phase: rand(0, TAU), bobSpeed: 0.9, rotSpeed: 0.1, drift: 0.5, alpha: 0.24 },
    { img: 2, x: 1080, y: 355, size: 105, phase: rand(0, TAU), bobSpeed: 1.1, rotSpeed: -0.12, drift: 0.55, alpha: 0.22 }
  ];
}

/* ---------- Кнопки меню/оверлеев ---------- */
function handleButton(id) {
  AudioFX.init();
  AudioFX.ui();
  switch (id) {
    case 'start':
    case 'playAgain':
      startGame();
      break;
    case 'next':
      nextLevel();
      break;
    case 'restart':
      restartFromCry();
      break;
    case 'menu':
      gotoMenu();
      break;
    case 'resume':
      resumeGame();
      break;
    case 'pause':
      if (state === 'playing') pauseGame();
      break;
    case 'mute':
      toggleMute();
      break;
    case 'touchLeft':
      touchMove.left = true;
      break;
    case 'touchRight':
      touchMove.right = true;
      break;
    case 'weapon_firework':
      buyOrEquip('firework');
      break;
    case 'weapon_laser':
      buyOrEquip('laser');
      break;
    case 'weapon_bazooka':
      buyOrEquip('bazooka');
      break;
    default:
      break;
  }
}

/* Покупка или выбор оружия в магазине */
function buyOrEquip(key) {
  const w = WEAPONS[key];
  if (!w) return;
  if (!ownedWeapons[key]) {
    if (coins < w.cost) {
      AudioFX.deny();
      shopFlash = 1;
      return;
    }
    coins -= w.cost;
    ownedWeapons[key] = true;
    AudioFX.buy();
  } else {
    AudioFX.coin();
  }
  weaponKey = key;
  saveProgress();
}

function activatePrimary() {
  if (state === 'menu' || state === 'won') startGame();
  else if (state === 'levelClear') nextLevel();
  else if (state === 'crying') {
    if (cryTimer > 0.4) restartFromCry();
  } else if (state === 'paused') resumeGame();
}

function toggleMute() {
  AudioFX.init();
  AudioFX.toggle();
}

function pauseGame() {
  if (state !== 'playing') return;
  state = 'paused';
  shooting = false;
  touchMove.left = false;
  touchMove.right = false;
}

function resumeGame() {
  if (state !== 'paused') return;
  state = 'playing';
  lastFrame = performance.now();
}

function gotoMenu() {
  saveBest();
  state = 'menu';
  shooting = false;
  planets = [];
  projectiles = [];
  enemies = [];
  ships = [];
  enemyBullets = [];
  particles = [];
  floaters = [];
  rings = [];
  debris = [];
  hitMarkers = [];
  boss = null;
  banner = null;
  hintTimer = 0;
  clearDelay = -1;
  combo = 0;
  baby.x = W / 2;
  baby.recoil = 0;
  baby.lean = 0;
  baby.hurtFlash = 0;
  invuln = 0;
  aim = { x: W / 2, y: 250 };
  initMenuDecor();
}

/* ---------- Запуск игры и уровней ---------- */
function startGame() {
  AudioFX.init();
  saveBest();
  score = 0;
  combo = 0;
  playerHP = PLAYER_MAX_HP;
  coinsEarned = 0;
  startLevel(1);
}

function startLevel(n) {
  level = n;
  state = 'playing';
  shooting = false;
  shootCooldown = 0;
  shake = 0;
  flash = 0;
  clearTimer = 0;
  clearDelay = -1;
  cryTimer = 0;
  winTimer = 0;
  missCd = 0;
  bossDeathTimer = 0;
  bossDeathAcc = 0;
  boss = null;
  banner = null;
  hintTimer = 0;
  planets = [];
  projectiles = [];
  enemies = [];
  ships = [];
  enemyBullets = [];
  particles = [];
  floaters = [];
  rings = [];
  debris = [];
  hitMarkers = [];
  combo = 0;
  playerHP = PLAYER_MAX_HP;
  invuln = 1.2;
  coinsEarned = 0;
  shipTimer = 2.6;
  shopFlash = 0;
  baby.x = W / 2;
  baby.recoil = 0;
  baby.lean = 0;
  baby.hurtFlash = 0;
  aim = { x: W / 2, y: 240 };

  if (n < 5) {
    const cfg = LEVELS[n - 1];
    const ids = LEVEL_PLANETS[n - 1];
    for (let i = 0; i < 5; i++) {
      const spriteIdx = ids[i];
      const size = cfg.size[i] * rand(0.94, 1.06);
      const r = size * 0.4;
      const slot = PLANET_SLOTS[i];
      const sx = clamp(
        FIELD.x1 + slot[0] * (FIELD.x2 - FIELD.x1) + rand(-26, 26),
        FIELD.x1 + r,
        FIELD.x2 - r
      );
      const sy = clamp(
        FIELD.y1 + slot[1] * (FIELD.y2 - FIELD.y1) + rand(-16, 16),
        FIELD.y1 + r,
        FIELD.y2 - r
      );
      const ang = rand(0, TAU);
      const sp = cfg.speed * rand(0.8, 1.2);
      planets.push({
        img: planetImgs[spriteIdx],
        imgIdx: spriteIdx,
        x: sx,
        y: sy,
        size,
        r,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        hp: cfg.hp[i],
        maxHp: cfg.hp[i],
        hpShown: cfg.hp[i],
        rot: rand(0, TAU),
        rotSpeed: rand(-0.35, 0.35),
        flash: 0,
        pulse: 0,
        palette: PALETTES[spriteIdx],
        isShield: false
      });
    }
    banner = { main: 'УРОВЕНЬ ' + n, sub: cfg.name, life: 2.8, max: 2.8 };
    if (n === 1) hintTimer = 8;
    spawnExplosion(W / 2, 280, '#8fc5cf', 0.6);
  } else {
    spawnBoss();
    banner = { main: 'ФИНАЛЬНЫЙ УРОВЕНЬ', sub: 'МАГМА-ПОЖИРАТЕЛЬ', life: 3.4, max: 3.4 };
  }
}

function spawnBoss() {
  boss = {
    x: W / 2,
    y: 300,
    img: planetImgs[8],
    size: 400,
    r: 143,
    hp: 70,
    maxHp: 70,
    hpShown: 70,
    rot: rand(0, TAU),
    rotSpeed: 0.08,
    flash: 0,
    pulse: 0,
    throwTimer: 2.4,
    gunTimer: 2.8,
    enraged: false,
    shieldTextCd: 0,
    orbitRx: 350,
    orbitRy: 168,
    shields: [],
    dead: false,
    palette: PALETTES[8]
  };
  const shieldSprites = [0, 3, 5, 7, 9];
  for (let i = 0; i < 5; i++) {
    const idx = shieldSprites[i];
    const angle = (i / 5) * TAU - Math.PI / 2;
    boss.shields.push({
      img: planetImgs[idx],
      imgIdx: idx,
      size: 96,
      r: 39,
      hp: 2,
      maxHp: 2,
      hpShown: 2,
      angle,
      orbSpeed: 0.42,
      x: boss.x + Math.cos(angle) * boss.orbitRx,
      y: boss.y + Math.sin(angle) * boss.orbitRy,
      rot: rand(0, TAU),
      rotSpeed: rand(-1.4, 1.4),
      flash: 0,
      pulse: 0,
      palette: PALETTES[idx],
      isShield: true
    });
  }
}

function onLevelClear() {
  if (state !== 'playing') return;
  state = 'levelClear';
  clearTimer = 0;
  shooting = false;
  ships = [];
  enemyBullets = [];
  score += 250;
  const coinBonus = 30 + level * 10;
  coins += coinBonus;
  coinsEarned += coinBonus;
  spawnExplosion(W / 2, 260, '#ffd166', 1.8);
  spawnExplosion(W / 2 - 220, 190, '#ff9f43', 1.2);
  spawnExplosion(W / 2 + 220, 190, '#7cf7c4', 1.2);
  addFloater('+250 БОНУС', W / 2 - 140, 330, {
    color: '#ffe066', size: 42, life: 1.8, vy: -50
  });
  addFloater('+' + coinBonus + ' МОНЕТ', W / 2 + 180, 330, {
    color: '#ffd166', size: 38, life: 1.8, vy: -50
  });
  AudioFX.levelClear();
  AudioFX.coin();
  saveBest();
}

function nextLevel() {
  if (state !== 'levelClear') return;
  if (level >= 5) finishWin();
  else startLevel(level + 1);
}

function triggerCry() {
  if (state !== 'playing') return;
  state = 'crying';
  cryTimer = 0;
  playerHP = 0;
  shooting = false;
  touchMove.left = false;
  touchMove.right = false;
  enemies = [];
  ships = [];
  enemyBullets = [];
  flash = 0.9;
  flashColor = '255,40,80';
  shake = 28;
  baby.hurtFlash = 1;
  combo = 0;
  addFloater('WAAAAH!', baby.x, H - 355, {
    color: '#ff7b9c', size: 82, life: 2.1, vy: -24
  });
  for (let i = 0; i < 34; i++) spawnTear();
  spawnExplosion(baby.x, H - 180, '#ff5c8a', 1.2);
  AudioFX.cry();
  saveBest();
}

function restartFromCry() {
  score = 0;
  combo = 0;
  startLevel(1);
  banner = { main: 'ПОПРОБУЕМ ЕЩЁ!', sub: 'СПОКОЙНАЯ ОРБИТА', life: 2.2, max: 2.2 };
}

function killBoss() {
  if (!boss || boss.dead) return;
  boss.dead = true;
  state = 'bossDying';
  bossDeathTimer = 0;
  bossDeathAcc = 0;
  shooting = false;
  flash = 1;
  flashColor = '255,180,80';
  shake = 36;
  score += 500;
  coins += COIN_BOSS;
  coinsEarned += COIN_BOSS;
  for (const e of enemies) spawnExplosion(e.x, e.y, e.palette, 0.8);
  enemies = [];
  projectiles = [];
  ships = [];
  enemyBullets = [];
  for (let i = 0; i < 6; i++) {
    spawnExplosion(boss.x + rand(-140, 140), boss.y + rand(-110, 110), '#A24834', rand(1.4, 2.2));
  }
  addFloater('МАГМА-ПОЖИРАТЕЛЬ ПОВЕРЖЕН!', W / 2, 280, {
    color: '#ffd166', size: 52, life: 2.4, vy: -26
  });
  AudioFX.explosion(true);
  AudioFX.win();
  saveBest();
}

function finishWin() {
  if (state === 'won') return;
  state = 'won';
  winTimer = 0;
  boss = null;
  planets = [];
  enemies = [];
  projectiles = [];
  ships = [];
  enemyBullets = [];
  shooting = false;
  score += 1000;
  coins += 300;
  coinsEarned += 300;
  saveBest();
  AudioFX.win();
  for (let i = 0; i < 8; i++) {
    spawnExplosion(rand(180, W - 180), rand(160, 560), choice(PRAISE_COLORS), rand(1, 1.8));
  }
}

/* ---------- Выстрел ---------- */
function tryShoot() {
  if (state !== 'playing' || shootCooldown > 0) return;
  const w = WEAPONS[weaponKey] || WEAPONS.firework;
  shootCooldown = w.rate;
  const n = nozzlePos();
  let dx = aim.x - n.x;
  let dy = aim.y - n.y;
  const len = Math.hypot(dx, dy) || 1;
  dx /= len;
  dy /= len;
  if (dy > -0.12) {
    dy = -0.12;
    const l = Math.hypot(dx, dy) || 1;
    dx /= l;
    dy /= l;
  }

  const sx = n.x + dx * 14;
  const sy = n.y + dy * 14;
  projectiles.push({
    x: sx,
    y: sy,
    px: sx,
    py: sy,
    vx: dx * w.speed,
    vy: dy * w.speed,
    life: w.key === 'bazooka' ? 3 : 2.2,
    r: w.size,
    kind: w.key,
    dmg: w.dmg,
    splash: w.splash,
    pierce: w.key === 'laser' ? 2 : 0,
    hits: [],
    color: w.color,
    trailT: 0
  });

  baby.recoil = w.key === 'bazooka' ? 1.25 : w.key === 'laser' ? 0.4 : 1;

  const sparkCount = w.key === 'laser' ? 4 : w.key === 'bazooka' ? 18 : 13;
  const sparkColors = w.key === 'laser'
    ? ['#7cf7ff', '#ffffff', '#b6fbff']
    : w.key === 'bazooka'
      ? ['#ff8a3d', '#ffd166', '#ffffff', '#ff5c8a']
      : ['#ffe066', '#ff9f43', '#ff6b9d', '#ffffff'];

  for (let i = 0; i < sparkCount; i++) {
    const a = rand(0, TAU);
    const sp = rand(50, 290) * (w.key === 'bazooka' ? 1.35 : 1);
    particles.push({
      kind: 'spark',
      x: n.x + rand(-7, 7),
      y: n.y + rand(-6, 6),
      vx: Math.cos(a) * sp + dx * 90,
      vy: Math.sin(a) * sp + dy * 140 - 60,
      life: rand(0.22, 0.62),
      maxLife: 0.62,
      size: rand(2, 4.5),
      color: choice(sparkColors),
      drag: 3.2,
      gravity: 60
    });
  }
  const smokeCount = w.key === 'bazooka' ? 4 : 2;
  for (let i = 0; i < smokeCount; i++) {
    particles.push({
      kind: 'smoke',
      x: n.x + rand(-10, 10),
      y: n.y + rand(-6, 6),
      vx: rand(-30, 30),
      vy: rand(-90, -30),
      life: rand(0.45, 0.8),
      maxLife: 0.8,
      size: rand(14, 24) * (w.key === 'bazooka' ? 1.4 : 1),
      color: w.key === 'laser' ? 'rgba(140,240,255,0.25)' : 'rgba(210,170,210,0.35)',
      drag: 1.2,
      gravity: 0
    });
  }

  if (w.key === 'laser') AudioFX.laser();
  else if (w.key === 'bazooka') AudioFX.bazooka();
  else AudioFX.shoot();
}

function findShotHit(x1, y1, x2, y2, skipList) {
  let best = null;
  const consider = (obj, type, radius) => {
    if (skipList && skipList.indexOf(obj) >= 0) return;
    const t = segCircle(x1, y1, x2, y2, obj.x, obj.y, radius);
    if (t !== null && (!best || t < best.t)) {
      best = {
        obj,
        type,
        t,
        x: x1 + (x2 - x1) * t,
        y: y1 + (y2 - y1) * t
      };
    }
  };

  for (const p of planets) consider(p, 'planet', p.r);
  for (const e of enemies) consider(e, 'enemy', e.r);
  for (const s of ships) consider(s, 'ship', s.r);
  if (boss && !boss.dead) {
    for (const s of boss.shields) consider(s, 'shield', s.r);
    consider(boss, 'boss', boss.r);
  }
  return best;
}

function handleShotHit(hit, pr) {
  const dmg = pr ? pr.dmg : 1;
  switch (hit.type) {
    case 'planet':
      damagePlanet(hit.obj, hit.x, hit.y, dmg);
      break;
    case 'enemy':
      killEnemy(hit.obj, hit.x, hit.y);
      break;
    case 'ship':
      damageShip(hit.obj, hit.x, hit.y, dmg);
      break;
    case 'shield':
      damageShield(hit.obj, hit.x, hit.y, dmg);
      break;
    case 'boss':
      damageBoss(hit.x, hit.y, dmg);
      break;
    default:
      break;
  }
  if (pr && pr.splash > 0) {
    splashDamage(hit.x, hit.y, pr.splash, Math.max(1, Math.ceil(pr.dmg * 0.6)), hit.obj);
  }
  hitMarkers.push({ x: hit.x, y: hit.y, life: 0.18, maxLife: 0.18, color: '#ffffff' });
}

/* ---------- Урон по планетам ---------- */
function damagePlanet(p, hx, hy, dmg) {
  if (!p || planets.indexOf(p) < 0) return;
  p.hp -= (dmg || 1);
  p.flash = 1;
  p.pulse = 1;
  p.vx += rand(-40, 40);
  p.vy += rand(-40, 40);
  spawnExplosion(hx, hy, p.palette, 0.95);
  AudioFX.hit();
  AudioFX.praise();
  combo++;
  score += 10 + Math.min(combo, 10) * 2;
  showPraise(hx, hy, false, p.palette);
  shake = Math.min(16, shake + 2.4);

  if (p.hp <= 0) destroyPlanet(p, hx, hy);
}

function destroyPlanet(p, hx, hy) {
  const idx = planets.indexOf(p);
  if (idx < 0) return;
  planets.splice(idx, 1);
  spawnExplosion(p.x, p.y, p.palette, 2.1);
  spawnShatter(p.x, p.y, p.palette, p.size);
  rings.push({
    x: p.x,
    y: p.y,
    r: 20,
    maxR: p.size * 1.05,
    life: 0.55,
    maxLife: 0.55,
    color: p.palette,
    width: 7
  });
  score += 100;
  combo++;
  coins += COIN_PLANET;
  coinsEarned += COIN_PLANET;
  showPraise(p.x, p.y, true, p.palette);
  addFloater('+100', p.x + rand(-30, 30), p.y + 72, {
    color: '#ffe066', size: 30, life: 1.2, vy: -40
  });
  addFloater('+' + COIN_PLANET + ' МОНЕТ', p.x + rand(-20, 20), p.y + 108, {
    color: '#ffd166', size: 20, life: 1.0, vy: -36
  });
  AudioFX.coin();
  shake = Math.min(28, shake + 9);
  AudioFX.explosion(true);

  /* Оставшиеся планеты ускоряются */
  for (const q of planets) {
    q.vx *= 1.07;
    q.vy *= 1.07;
  }
  if (planets.length === 0) clearDelay = 0.9;
}

/* ---------- Урон по щитам и боссу ---------- */
function damageShield(s, hx, hy, dmg) {
  if (!boss || boss.shields.indexOf(s) < 0) return;
  s.hp -= (dmg || 1);
  s.flash = 1;
  s.pulse = 1;
  spawnExplosion(hx, hy, s.palette, 0.7);
  AudioFX.hit();
  combo++;
  score += 20;
  showPraise(hx, hy, false, s.palette);
  shake = Math.min(14, shake + 2);

  if (s.hp <= 0) {
    const idx = boss ? boss.shields.indexOf(s) : -1;
    if (idx >= 0) boss.shields.splice(idx, 1);
    spawnExplosion(s.x, s.y, s.palette, 1.6);
    spawnShatter(s.x, s.y, s.palette, s.size);
    score += 150;
    showPraise(s.x, s.y, true, s.palette);
    addFloater('+150', s.x, s.y + 55, { color: '#ffe066', size: 28, life: 1.1, vy: -40 });
    AudioFX.explosion(true);
    shake = Math.min(24, shake + 7);
    if (boss && boss.shields.length === 0) enrageBoss();
  }
}

function damageBoss(hx, hy, dmg) {
  if (!boss || boss.dead) return;

  if (boss.shields.length > 0) {
    boss.flash = Math.max(boss.flash, 0.4);
    spawnExplosion(hx, hy, '#8fe3ff', 0.45);
    rings.push({
      x: boss.x, y: boss.y, r: 150, maxR: 190,
      life: 0.35, maxLife: 0.35, color: '#8fe3ff', width: 4
    });
    if (boss.shieldTextCd <= 0) {
      boss.shieldTextCd = 0.35;
      addFloater('ЩИТ!', hx, hy - 10, { color: '#8fe3ff', size: 34, life: 0.7, vy: -40 });
      AudioFX.shield();
    }
    return;
  }

  boss.hp -= (dmg || 1);
  boss.flash = 1;
  boss.pulse = 1;
  spawnExplosion(hx, hy, '#A24834', 0.8);
  AudioFX.hit();
  combo++;
  score += 15 + Math.min(combo, 12);
  showPraise(hx, hy, false, '#ff8a5c');
  shake = Math.min(16, shake + 2.4);

  if (boss.hp <= 0) killBoss();
}

function enrageBoss() {
  if (!boss) return;
  boss.enraged = true;
  boss.throwTimer = Math.min(boss.throwTimer, 0.8);
  addFloater('ЯРОСТЬ! БОСС УЯЗВИМ!', W / 2, boss.y - 175, {
    color: '#ff4d6d', size: 50, life: 1.8, vy: -30
  });
  spawnExplosion(boss.x, boss.y, '#A24834', 1.8);
  shake = Math.min(30, shake + 12);
  AudioFX.explosion(true);
}

function launchMinion() {
  if (!boss || boss.dead) return;
  if (enemies.length >= 7) return;
  const ids = [0, 1, 3, 5, 7, 9];
  const spriteIdx = choice(ids);
  const size = rand(50, 72);
  const sx = boss.x + rand(-45, 45);
  const sy = boss.y + 105;
  const tx = baby.x + rand(-26, 26);
  const ty = H - 168;
  const ang = Math.atan2(ty - sy, tx - sx);
  const sp = boss.enraged ? rand(380, 450) : rand(300, 365);
  enemies.push({
    x: sx,
    y: sy,
    vx: Math.cos(ang) * sp,
    vy: Math.sin(ang) * sp,
    size,
    r: size * 0.42,
    rot: rand(0, TAU),
    rotSpeed: rand(-3.2, 3.2),
    img: planetImgs[spriteIdx],
    palette: PALETTES[spriteIdx],
    flash: 0,
    trailT: 0
  });
  AudioFX.throwSound();
  boss.throwTimer = (boss.enraged ? 1.35 : 2.15) * rand(0.85, 1.15);
}

function killEnemy(e, hx, hy) {
  const idx = enemies.indexOf(e);
  if (idx >= 0) enemies.splice(idx, 1);
  spawnExplosion(e.x, e.y, e.palette, 1.15);
  spawnShatter(e.x, e.y, e.palette, e.size * 0.7);
  score += 50;
  combo++;
  showPraise(hx, hy, false, e.palette);
  addFloater('+50', hx, hy + 46, { color: '#ffe066', size: 26, life: 1.0, vy: -40 });
  AudioFX.explosion(false);
  shake = Math.max(shake, 6);
}

/* ---------- Урон по площади (базука) ---------- */
function splashDamage(x, y, radius, dmg, exclude) {
  const dist2 = (o) => {
    const dx = o.x - x;
    const dy = o.y - y;
    return dx * dx + dy * dy;
  };
  for (const p of planets.slice()) {
    if (p === exclude) continue;
    const rr = radius + p.r;
    if (dist2(p) <= rr * rr) damagePlanet(p, p.x, p.y, dmg);
  }
  for (const s of ships.slice()) {
    if (s === exclude) continue;
    const rr = radius + s.r;
    if (dist2(s) <= rr * rr) damageShip(s, s.x, s.y, dmg);
  }
  for (const e of enemies.slice()) {
    if (e === exclude) continue;
    const rr = radius + e.r;
    if (dist2(e) <= rr * rr) killEnemy(e, e.x, e.y);
  }
  if (boss && !boss.dead) {
    for (const s of boss.shields.slice()) {
      if (s === exclude) continue;
      const rr = radius + s.r;
      if (dist2(s) <= rr * rr) damageShield(s, s.x, s.y, dmg);
    }
    if (boss.shields.length === 0 && boss !== exclude) {
      const rr = radius + boss.r;
      if (dist2(boss) <= rr * rr) damageBoss(x, y, Math.max(1, dmg - 1));
    }
  }
  rings.push({ x, y, r: 24, maxR: radius, life: 0.35, maxLife: 0.35, color: '#ff8a3d', width: 4 });
  for (let i = 0; i < 10; i++) {
    const a = rand(0, TAU);
    const sp = rand(80, 300);
    particles.push({
      kind: 'spark',
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: rand(0.25, 0.6),
      maxLife: 0.6,
      size: rand(2, 5),
      color: choice(['#ff8a3d', '#ffd166', '#ffffff', '#ff5c8a']),
      drag: 2,
      gravity: 20
    });
  }
  AudioFX.explosion(false);
}

/* ---------- Корабли-враги ---------- */
function spawnShip() {
  const fromLeft = Math.random() < 0.5;
  const hp = 2 + (level >= 3 ? 1 : 0);
  ships.push({
    x: fromLeft ? -100 : W + 100,
    y: rand(225, 385),
    vx: (fromLeft ? 1 : -1) * rand(115, 165),
    y0: 0,
    baseY: 0,
    phase: rand(0, TAU),
    size: 92,
    r: 36,
    hp,
    maxHp: hp,
    hpShown: hp,
    fireTimer: rand(1.1, 2.0),
    flash: 0,
    pulse: 0,
    t: 0
  });
  const s = ships[ships.length - 1];
  s.y0 = s.y;
  s.baseY = s.y;
  addFloater('ВРАГ!', s.x < W / 2 ? 140 : W - 140, 200, {
    color: '#ff5f6d', size: 28, life: 1.1, vy: -30
  });
}

function damageShip(s, hx, hy, dmg) {
  if (!s || ships.indexOf(s) < 0) return;
  s.hp -= (dmg || 1);
  s.flash = 1;
  spawnExplosion(hx, hy, '#ff8a5c', 0.7);
  AudioFX.hit();
  score += 15;
  combo++;
  showPraise(hx, hy, false, '#ff8a5c');
  shake = Math.min(14, shake + 2);
  if (s.hp <= 0) destroyShip(s);
}

function destroyShip(s) {
  const idx = ships.indexOf(s);
  if (idx < 0) return;
  ships.splice(idx, 1);
  spawnExplosion(s.x, s.y, '#ff5c8a', 1.7);
  spawnShatter(s.x, s.y, '#ff8a5c', 70);
  rings.push({
    x: s.x, y: s.y, r: 16, maxR: 130,
    life: 0.45, maxLife: 0.45, color: '#ff8a5c', width: 5
  });
  score += 60;
  combo++;
  coins += COIN_SHIP;
  coinsEarned += COIN_SHIP;
  showPraise(s.x, s.y, true, '#ff8a5c');
  addFloater('+' + COIN_SHIP + ' МОНЕТ', s.x, s.y + 66, {
    color: '#ffd166', size: 24, life: 1.1, vy: -40
  });
  AudioFX.explosion(true);
  AudioFX.coin();
  shake = Math.min(24, shake + 7);
}

/* ---------- Снаряды врагов и урон игроку ---------- */
function spawnEnemyBullet(x, y, vx, vy, dmg, r, color) {
  enemyBullets.push({
    x, y, vx, vy,
    dmg,
    r,
    color: color || '#ff4d6d',
    life: 6,
    trailT: 0,
    spin: rand(0, TAU)
  });
}

function bossShoot() {
  if (!boss || boss.dead) return;
  const n = boss.enraged ? 5 : 3;
  const aimX = baby.x;
  const aimY = H - 190;
  const base = Math.atan2(aimY - boss.y, aimX - boss.x);
  const spread = 0.16;
  for (let i = 0; i < n; i++) {
    const a = base + (i - (n - 1) / 2) * spread + rand(-0.03, 0.03);
    const sp = boss.enraged ? 380 : 320;
    spawnEnemyBullet(
      boss.x + Math.cos(a) * boss.r * 0.55,
      boss.y + Math.sin(a) * boss.r * 0.55,
      Math.cos(a) * sp,
      Math.sin(a) * sp,
      16 + level * 2,
      10,
      '#ff7a3d'
    );
  }
  boss.gunTimer = (boss.enraged ? 1.35 : 2.5) * rand(0.88, 1.12);
  AudioFX.throwSound();
}

function hurtPlayer(dmg, sx, sy) {
  if (state !== 'playing' || invuln > 0) return;
  playerHP = Math.max(0, playerHP - dmg);
  invuln = 1.2;
  baby.hurtFlash = 1;
  shake = Math.min(30, shake + 9);
  flash = Math.max(flash, 0.32);
  flashColor = '255,40,80';
  combo = 0;
  addFloater('-' + dmg, baby.x + rand(-40, 40), H - 320, {
    color: '#ff5f6d', size: 42, life: 0.95, vy: -46
  });
  spawnExplosion(
    sx != null ? sx : baby.x,
    sy != null ? sy : H - 190,
    '#ff5c8a',
    0.7
  );
  AudioFX.hurt();
  if (playerHP <= 0) triggerCry();
}

/* ---------- Похвала и поражение ---------- */
function showPraise(x, y, big, tint) {
  const word = choice(PRAISE);
  const color = Math.random() < 0.25 && tint ? tint : choice(PRAISE_COLORS);
  addFloater(word, x + rand(-24, 24), y + rand(-16, 14), {
    color,
    size: big ? rand(60, 78) : rand(36, 50),
    life: big ? 1.5 : 1.05,
    vy: big ? -72 : -62,
    big: !!big
  });
}
