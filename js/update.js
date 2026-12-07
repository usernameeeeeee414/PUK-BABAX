/* ============================================================
   Часть 3: обновление мира, частицы, всплывающий текст
   ============================================================ */

/* ---------- Всплывающий текст ---------- */
function addFloater(text, x, y, opts = {}) {
  const life = opts.life != null ? opts.life : 1.1;
  floaters.push({
    text,
    x,
    y,
    vx: opts.vx != null ? opts.vx : rand(-12, 12),
    vy: opts.vy != null ? opts.vy : -60,
    life,
    maxLife: life,
    color: opts.color || '#ffffff',
    size: opts.size || 42,
    rot: rand(-0.12, 0.12),
    big: !!opts.big
  });
  if (floaters.length > 28) floaters.shift();
}

/* ---------- Частицы ---------- */
function spawnExplosion(x, y, palette, power = 1) {
  const colors = [palette, '#ffffff', '#ffe066', '#ff9f43', '#ff5c8a', '#7cf7ff'];
  const count = Math.round(20 * power + 8);
  for (let i = 0; i < count; i++) {
    const a = rand(0, TAU);
    const sp = rand(60, 520) * Math.sqrt(power);
    const life = rand(0.35, 0.95) * Math.min(1.8, 0.7 + power * 0.25);
    particles.push({
      kind: 'spark',
      x,
      y,
      vx: Math.cos(a) * sp + rand(-40, 40),
      vy: Math.sin(a) * sp + rand(-40, 40),
      life,
      maxLife: life,
      size: rand(2, 5.5) * Math.min(1.6, 0.8 + power * 0.3),
      color: choice(colors),
      drag: 2.2,
      gravity: 30
    });
  }
  const smokeCount = Math.round(5 * power);
  for (let i = 0; i < smokeCount; i++) {
    const life = rand(0.5, 1.1);
    particles.push({
      kind: 'smoke',
      x: x + rand(-18, 18),
      y: y + rand(-18, 18),
      vx: rand(-55, 55),
      vy: rand(-55, 20),
      life,
      maxLife: life,
      size: rand(16, 38) * Math.sqrt(power),
      color: 'rgba(160,120,190,0.28)',
      drag: 1.4,
      gravity: -10
    });
  }
  rings.push({
    x,
    y,
    r: 12,
    r0: 12,
    maxR: (65 + 55 * power) * rand(0.85, 1.2),
    life: 0.42,
    maxLife: 0.42,
    color: palette,
    width: 3 + power * 2
  });
}

function spawnShatter(x, y, palette, size) {
  const count = clamp(Math.round(size / 12), 6, 16);
  for (let i = 0; i < count; i++) {
    const life = rand(0.7, 1.4);
    const a = rand(0, TAU);
    const sp = rand(60, 330);
    debris.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      size: rand(7, 20),
      color: palette,
      dark: Math.random() < 0.45,
      rot: rand(0, TAU),
      rotSpeed: rand(-6, 6),
      life,
      maxLife: life,
      gravity: 25
    });
  }
}

function spawnTear() {
  const life = rand(0.65, 1.15);
  particles.push({
    kind: 'tear',
    x: baby.x + rand(-48, 48),
    y: BABY_BASE - rand(0, 95),
    vx: rand(-170, 170),
    vy: rand(-330, -90),
    life,
    maxLife: life,
    size: rand(5, 9),
    color: '#8fe8ff',
    drag: 0.5,
    gravity: 850
  });
}

/* ---------- Обновление эффектов ---------- */
function updateFx(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.vy += (p.gravity || 0) * dt;
    const f = Math.max(0, 1 - (p.drag || 0) * dt);
    p.vx *= f;
    p.vy *= f;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  if (particles.length > 950) particles.splice(0, particles.length - 950);

  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.life -= dt;
    if (f.life <= 0) {
      floaters.splice(i, 1);
      continue;
    }
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.vy += 26 * dt;
  }

  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.life -= dt;
    if (r.life <= 0) {
      rings.splice(i, 1);
      continue;
    }
    r.r += (r.maxR - r.r) * Math.min(1, dt * 9);
  }

  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i];
    d.life -= dt;
    if (d.life <= 0) {
      debris.splice(i, 1);
      continue;
    }
    d.vy += d.gravity * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vx *= Math.max(0, 1 - 0.5 * dt);
    d.rot += d.rotSpeed * dt;
  }

  for (let i = hitMarkers.length - 1; i >= 0; i--) {
    hitMarkers[i].life -= dt;
    if (hitMarkers[i].life <= 0) hitMarkers.splice(i, 1);
  }

  shake = Math.max(0, shake - 40 * dt);
  flash = Math.max(0, flash - 2.6 * dt);
}

/* ---------- Планеты ---------- */
function updatePlanets(dt) {
  for (const p of planets) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.rotSpeed * dt;

    if (p.x - p.r < FIELD.x1) {
      p.x = FIELD.x1 + p.r;
      p.vx = Math.abs(p.vx);
    } else if (p.x + p.r > FIELD.x2) {
      p.x = FIELD.x2 - p.r;
      p.vx = -Math.abs(p.vx);
    }
    if (p.y - p.r < FIELD.y1) {
      p.y = FIELD.y1 + p.r;
      p.vy = Math.abs(p.vy);
    } else if (p.y + p.r > FIELD.y2) {
      p.y = FIELD.y2 - p.r;
      p.vy = -Math.abs(p.vy);
    }

    p.flash = Math.max(0, p.flash - dt * 4);
    p.pulse = Math.max(0, p.pulse - dt * 3);
    p.hpShown = lerp(p.hpShown, p.hp, Math.min(1, dt * 10));
  }
}

/* ---------- Босс ---------- */
function updateBoss(dt) {
  if (!boss) return;
  boss.flash = Math.max(0, boss.flash - dt * 3);
  boss.pulse = Math.max(0, boss.pulse - dt * 3);
  boss.hpShown = lerp(boss.hpShown, boss.hp, Math.min(1, dt * 8));
  boss.shieldTextCd = Math.max(0, boss.shieldTextCd - dt);

  if (boss.dead) return;

  boss.rot += boss.rotSpeed * dt;
  boss.x = W / 2 + Math.sin(gameTime * 0.38) * 250;
  boss.y = 300 + Math.sin(gameTime * 0.85) * 20;

  for (const s of boss.shields) {
    s.angle += s.orbSpeed * dt;
    s.x = boss.x + Math.cos(s.angle) * boss.orbitRx;
    s.y = boss.y + Math.sin(s.angle) * boss.orbitRy;
    s.rot += s.rotSpeed * dt;
    s.flash = Math.max(0, s.flash - dt * 4);
    s.pulse = Math.max(0, s.pulse - dt * 3);
    s.hpShown = lerp(s.hpShown, s.hp, Math.min(1, dt * 10));
  }

  boss.throwTimer -= dt;
  if (boss.throwTimer <= 0) launchMinion();

  boss.gunTimer -= dt;
  if (boss.gunTimer <= 0) bossShoot();
}

/* ---------- Снаряды босса ---------- */
function updateEnemies(dt) {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.rot += e.rotSpeed * dt;
    e.flash = Math.max(0, e.flash - dt * 5);
    e.trailT -= dt;
    if (e.trailT <= 0) {
      e.trailT = 0.035;
      const life = rand(0.25, 0.5);
      particles.push({
        kind: 'spark',
        x: e.x + rand(-7, 7),
        y: e.y + rand(-7, 7),
        vx: -e.vx * 0.08 + rand(-30, 30),
        vy: -e.vy * 0.08 + rand(-30, 30),
        life,
        maxLife: life,
        size: rand(1.5, 3.5),
        color: choice([e.palette, '#ff9f43', '#ff5c8a']),
        drag: 1.6,
        gravity: 0
      });
    }

    if (e.y > H + 90 || e.x < -120 || e.x > W + 120) {
      enemies.splice(i, 1);
      continue;
    }

    const dx = e.x - baby.x;
    const dy = e.y - (H - 170);
    const rr = e.r + 118;
    if (dx * dx + dy * dy < rr * rr) {
      enemies.splice(i, 1);
      hurtPlayer(26, e.x, e.y);
      return;
    }
  }
}

/* ---------- Корабли-враги ---------- */
function updateShips(dt) {
  for (let i = ships.length - 1; i >= 0; i--) {
    const s = ships[i];
    s.t += dt;
    s.x += s.vx * dt;
    s.y = s.baseY + Math.sin(s.t * 2.2 + s.phase) * 26;
    s.flash = Math.max(0, s.flash - dt * 4);
    s.pulse = Math.max(0, s.pulse - dt * 3);
    s.hpShown = lerp(s.hpShown, s.hp, Math.min(1, dt * 10));

    if (s.x < -160 || s.x > W + 160) {
      ships.splice(i, 1);
      continue;
    }

    s.fireTimer -= dt;
    if (s.fireTimer <= 0 && s.x > 90 && s.x < W - 90) {
      const tx = baby.x + rand(-46, 46);
      const ty = H - 178 + rand(-12, 12);
      const a = Math.atan2(ty - s.y, tx - s.x);
      const sp = 285 + level * 14;
      spawnEnemyBullet(
        s.x + Math.cos(a) * 40,
        s.y + Math.sin(a) * 34,
        Math.cos(a) * sp,
        Math.sin(a) * sp,
        6 + level * 2,
        9,
        '#ff4d6d'
      );
      s.fireTimer = Math.max(1.05, 2.5 - level * 0.24) * rand(0.85, 1.2);
      AudioFX.throwSound();
    }
  }
}

/* ---------- Вражеские снаряды ---------- */
function updateEnemyBullets(dt) {
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const b = enemyBullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    b.spin += dt * 7;

    b.trailT -= dt;
    if (b.trailT <= 0) {
      b.trailT = 0.03;
      const life = rand(0.15, 0.35);
      particles.push({
        kind: 'spark',
        x: b.x + rand(-4, 4),
        y: b.y + rand(-4, 4),
        vx: -b.vx * 0.06 + rand(-25, 25),
        vy: -b.vy * 0.06 + rand(-25, 25),
        life,
        maxLife: life,
        size: rand(1.5, 3.5),
        color: choice([b.color, '#ff9f43', '#ffe066']),
        drag: 2,
        gravity: 0
      });
    }

    if (b.life <= 0 || b.x < -60 || b.x > W + 60 || b.y < -60 || b.y > H + 60) {
      enemyBullets.splice(i, 1);
      continue;
    }

    /* Попадание по малышу (эллипс) */
    const hx = (b.x - baby.x) / 92;
    const hy = (b.y - (H - 168)) / 108;
    if (invuln <= 0 && hx * hx + hy * hy <= 1) {
      enemyBullets.splice(i, 1);
      hurtPlayer(b.dmg, b.x, b.y);
      if (state !== 'playing') return;
    }
  }
}

/* ---------- Игровые снаряды ---------- */
function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    const nx = pr.x + pr.vx * dt;
    const ny = pr.y + pr.vy * dt;
    const hit = findShotHit(pr.x, pr.y, nx, ny, pr.hits);

    if (hit) {
      handleShotHit(hit, pr);
      if (pr.pierce > 0 && projectiles.indexOf(pr) >= 0) {
        pr.pierce--;
        pr.hits.push(hit.obj);
      } else {
        const k = projectiles.indexOf(pr);
        if (k >= 0) projectiles.splice(k, 1);
        continue;
      }
    }

    pr.px = pr.x;
    pr.py = pr.y;
    pr.x = nx;
    pr.y = ny;
    pr.life -= dt;

    pr.trailT -= dt;
    if (pr.trailT <= 0) {
      pr.trailT = pr.kind === 'laser' ? 0.012 : pr.kind === 'bazooka' ? 0.03 : 0.018;
      const life = rand(0.15, 0.35);
      const colors = pr.kind === 'laser'
        ? ['#7cf7ff', '#b6fbff', '#ffffff']
        : pr.kind === 'bazooka'
          ? ['#ff8a3d', '#ffd166', '#ff5c8a']
          : ['#ffe066', '#ffb347', '#fff6d0'];
      particles.push({
        kind: 'spark',
        x: pr.x + rand(-3, 3),
        y: pr.y + rand(-3, 3),
        vx: -pr.vx * 0.04 + rand(-25, 25),
        vy: -pr.vy * 0.04 + rand(-25, 25),
        life,
        maxLife: life,
        size: rand(1.5, 3) * (pr.kind === 'bazooka' ? 1.8 : 1),
        color: choice(colors),
        drag: 2,
        gravity: 0
      });
    }

    if (pr.life <= 0 || nx < -40 || nx > W + 40 || ny < -40) {
      projectiles.splice(i, 1);
      combo = 0;
      if (pr.kind !== 'laser' && missCd <= 0) {
        missCd = 0.42;
        addFloater('LOSHARA', clamp(aim.x, 130, W - 130), clamp(aim.y, 140, H - 380), {
          color: '#ff5f6d',
          size: 44,
          life: 1.0,
          vy: -46,
          big: false
        });
        AudioFX.miss();
      }
      const life = 0.4;
      particles.push({
        kind: 'spark',
        x: clamp(pr.x, 30, W - 30),
        y: clamp(pr.y, 60, H - 40),
        vx: 0,
        vy: 0,
        life,
        maxLife: life,
        size: pr.kind === 'bazooka' ? 34 : 22,
        color: pr.kind === 'laser' ? 'rgba(140,240,255,0.45)' : 'rgba(255,120,120,0.5)',
        drag: 0,
        gravity: 0
      });
      if (pr.kind === 'bazooka') splashDamage(pr.x, pr.y, pr.splash, 2, null);
    }
  }
}

/* ---------- Основной игровой апдейт ---------- */
function updatePlaying(dt) {
  shootCooldown = Math.max(0, shootCooldown - dt);
  missCd = Math.max(0, missCd - dt);
  invuln = Math.max(0, invuln - dt);

  let mv = 0;
  if (keys['a'] || keys['arrowleft'] || touchMove.left) mv -= 1;
  if (keys['d'] || keys['arrowright'] || touchMove.right) mv += 1;
  baby.x = clamp(baby.x + mv * 600 * dt, 168, W - 168);
  baby.lean = lerp(baby.lean, mv, Math.min(1, dt * 8));
  baby.recoil = Math.max(0, baby.recoil - dt * 6);
  baby.hurtFlash = Math.max(0, baby.hurtFlash - dt * 2);

  if (shooting || keys[' ']) tryShoot();

  /* Корабли-враги прилетают на уровнях 1–4 */
  if (level < 5) {
    const cfg = LEVELS[level - 1];
    shipTimer -= dt;
    if (shipTimer <= 0) {
      if (ships.length < cfg.maxShips) {
        spawnShip();
        shipTimer = cfg.shipEvery * rand(0.85, 1.15);
      } else {
        shipTimer = 1.4;
      }
    }
  }

  updatePlanets(dt);
  updateBoss(dt);
  updateEnemies(dt);
  if (state !== 'playing') return;
  updateShips(dt);
  updateEnemyBullets(dt);
  if (state !== 'playing') return;

  updateProjectiles(dt);
  updateFx(dt);

  if (banner) {
    banner.life -= dt;
    if (banner.life <= 0) banner = null;
  }
  if (hintTimer > 0) hintTimer = Math.max(0, hintTimer - dt);

  if (clearDelay >= 0) {
    clearDelay -= dt;
    if (clearDelay <= 0) {
      clearDelay = -1;
      onLevelClear();
    }
  }
}

function updateCrying(dt) {
  if (Math.random() < dt * 16) spawnTear();
  baby.recoil = Math.max(0, baby.recoil - dt * 6);
}

function updateBossDying(dt) {
  if (!boss) return;
  boss.rot += dt * 1.7;
  boss.flash = Math.max(0, boss.flash - dt * 2);
  bossDeathAcc += dt;
  if (bossDeathAcc > 0.14) {
    bossDeathAcc = 0;
    spawnExplosion(
      boss.x + rand(-150, 150),
      boss.y + rand(-120, 120),
      choice(['#A24834', '#ffd166', '#ff5c8a', '#ff9f43']),
      rand(0.9, 1.9)
    );
    shake = Math.max(shake, 10);
  }
}

function updateWon(dt) {
  if (winTimer > 0.6) {
    const every = 0.55;
    if (Math.floor((winTimer - 0.6) / every) > Math.floor((winTimer - 0.6 - dt) / every)) {
      spawnExplosion(
        rand(180, W - 180),
        rand(150, 560),
        choice(PRAISE_COLORS),
        rand(0.8, 1.6)
      );
      if (Math.random() < 0.55) {
        addFloater(choice(PRAISE), rand(300, W - 300), rand(220, 520), {
          color: choice(PRAISE_COLORS),
          size: rand(28, 46),
          life: 1.2,
          vy: -45
        });
      }
    }
  }
  baby.recoil = Math.max(0, baby.recoil - dt * 6);
}

function updateMenu(dt) {
  baby.x = W / 2 + Math.sin(gameTime * 0.6) * 10;
  baby.recoil = Math.max(0, baby.recoil - dt * 6);
  if (Math.random() < dt * 0.85) {
    spawnExplosion(
      rand(170, W - 170),
      rand(120, 540),
      choice(PRAISE_COLORS),
      rand(0.35, 0.8)
    );
  }
}

/* ---------- Диспетчер состояний ---------- */
function update(dt) {
  gameTime += dt;

  if (state === 'loading') return;
  if (state === 'menu') {
    updateMenu(dt);
    updateFx(dt);
    return;
  }
  if (state === 'paused') return;
  if (state === 'playing') {
    updatePlaying(dt);
    return;
  }
  if (state === 'levelClear') {
    clearTimer += dt;
    shopFlash = Math.max(0, shopFlash - dt * 0.8);
    updateFx(dt);
    return;
  }
  if (state === 'crying') {
    cryTimer += dt;
    updateCrying(dt);
    updateFx(dt);
    if (cryTimer > 6.6) restartFromCry();
    return;
  }
  if (state === 'bossDying') {
    bossDeathTimer += dt;
    updateBossDying(dt);
    updateFx(dt);
    if (bossDeathTimer > 2.6) finishWin();
    return;
  }
  if (state === 'won') {
    winTimer += dt;
    updateWon(dt);
    updateFx(dt);
  }
}

/* ---------- Отладочный API для проверки игры ---------- */
window.PUK = {
  get state() { return state; },
  get level() { return level; },
  get score() { return score; },
  get combo() { return combo; },
  get hp() { return playerHP; },
  get maxHp() { return PLAYER_MAX_HP; },
  get invuln() { return invuln; },
  get coins() { return coins; },
  get weapon() { return weaponKey; },
  get owned() { return { firework: true, laser: ownedWeapons.laser, bazooka: ownedWeapons.bazooka }; },
  get planetCount() { return planets.length; },
  get enemyCount() { return enemies.length; },
  get shipCount() { return ships.length; },
  get bulletCount() { return enemyBullets.length; },
  get boss() {
    return boss
      ? {
          hp: boss.hp,
          maxHp: boss.maxHp,
          shields: boss.shields.length,
          enraged: boss.enraged,
          x: boss.x,
          y: boss.y
        }
      : null;
  },
  startGame() { startGame(); },
  setLevel(n) { score = 0; combo = 0; playerHP = PLAYER_MAX_HP; coinsEarned = 0; startLevel(n); },
  giveCoins(n) { coins += Math.max(0, n | 0); saveProgress(); },
  buy(key) { buyOrEquip(key); },
  hurtPlayer(n) { hurtPlayer(n, baby.x, H - 190); },
  spawnShip() { spawnShip(); },
  shootAt(x, y) {
    aim = { x, y };
    shootCooldown = 0;
    tryShoot();
  },
  hitAllPlanets() {
    const copy = planets.slice();
    for (const p of copy) {
      if (planets.includes(p)) destroyPlanet(p, p.x, p.y);
    }
  },
  breakBossShields() {
    if (!boss) return;
    const shields = boss.shields.slice();
    for (const s of shields) {
      while (boss && boss.shields.includes(s)) {
        damageShield(s, s.x, s.y);
      }
    }
  },
  hurtBoss(n) {
    if (!boss) return;
    for (let i = 0; i < n && boss && boss.hp > 0; i++) damageBoss(boss.x, boss.y);
  },
  cry() { triggerCry(); },
  nextLevel() { nextLevel(); }
};
