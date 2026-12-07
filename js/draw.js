/* ============================================================
   Часть 4: отрисовка мира (2D): фон, малыш, планеты, босс,
   снаряды, частицы, прицел
   ============================================================ */

/* ---------- Текст ---------- */
function drawText(str, x, y, opts = {}) {
  const size = opts.size || 24;
  ctx.save();
  ctx.globalAlpha = opts.alpha != null ? opts.alpha : 1;
  ctx.textAlign = opts.align || 'center';
  ctx.textBaseline = opts.baseline || 'middle';
  ctx.font = `${opts.weight || 900} ${size}px ${opts.font || FONT}`;
  if (opts.spacing) ctx.letterSpacing = opts.spacing + 'px';
  if (opts.shadow) {
    ctx.shadowColor = opts.shadow;
    ctx.shadowBlur = opts.shadowBlur || 14;
  }
  if (opts.stroke && (opts.strokeW || 0) > 0) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = opts.strokeW;
    ctx.strokeStyle = opts.stroke;
    ctx.strokeText(str, x, y);
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = opts.color || '#ffffff';
  ctx.fillText(str, x, y);
  ctx.letterSpacing = '0px';
  ctx.restore();
}

function drawTitle(str, x, y, size, c1, c2, c3) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${size}px ${FONT}`;
  const w = ctx.measureText(str).width;
  const g = ctx.createLinearGradient(x - w / 2, y - size * 0.55, x + w / 2, y + size * 0.5);
  g.addColorStop(0, c1);
  g.addColorStop(0.5, c2);
  g.addColorStop(1, c3);
  ctx.lineJoin = 'round';

  ctx.fillStyle = 'rgba(14,4,26,0.6)';
  ctx.fillText(str, x + 5, y + 10);

  ctx.lineWidth = size * 0.13;
  ctx.strokeStyle = 'rgba(22,6,32,0.92)';
  ctx.strokeText(str, x, y);
  ctx.lineWidth = size * 0.035;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.strokeText(str, x, y);

  ctx.shadowColor = 'rgba(255,110,170,0.5)';
  ctx.shadowBlur = size * 0.3;
  ctx.fillStyle = g;
  ctx.fillText(str, x, y);
  ctx.restore();
}

/* ---------- Фон ---------- */
function drawBackground() {
  if (!bgCanvas) return;
  ctx.drawImage(bgCanvas, 0, 0);
  for (const s of twinkleStars) {
    const a = s.a * (0.45 + 0.55 * Math.sin(gameTime * s.tw + s.ph));
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, TAU);
    ctx.fill();
    if (s.big) {
      ctx.globalAlpha = Math.max(0, a * 0.35);
      ctx.fillRect(s.x - s.r * 5, s.y - 0.7, s.r * 10, 1.4);
      ctx.fillRect(s.x - 0.7, s.y - s.r * 5, 1.4, s.r * 10);
    }
  }
  ctx.globalAlpha = 1;
}

function drawVignette() {
  if (vigCanvas) ctx.drawImage(vigCanvas, 0, 0);
}

/* ---------- Планеты ---------- */
function drawHealthBar(p) {
  const w = p.isShield ? 62 : clamp(p.size * 0.74, 88, 168);
  const h = p.isShield ? 8 : 13;
  const x = p.x - w / 2;
  const y = p.y - p.size * 0.55 - h - 11;
  const frac = clamp(p.hpShown / p.maxHp, 0, 1);

  fillRoundRect(ctx, x - 3, y - 3, w + 6, h + 6, h + 3, 'rgba(4,4,16,0.72)');
  if (frac > 0.001) {
    fillRoundRect(ctx, x, y, w * frac, h, h / 2, `hsl(${frac * 115}, 90%, 58%)`);
    if (frac > 0.05) {
      fillRoundRect(ctx, x + 2, y + 1.5, Math.max(2, w * frac - 4), h * 0.34, h * 0.17, 'rgba(255,255,255,0.4)');
    }
  }
  roundRectPath(ctx, x, y, w, h, h / 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.stroke();
}

function drawPlanetSprite(p, scaleMul = 1) {
  const img = p.img;
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, -p.size * scaleMul / 2, -p.size * scaleMul / 2, p.size * scaleMul, p.size * scaleMul);
  } else {
    const g = ctx.createRadialGradient(-p.size * 0.18, -p.size * 0.18, p.size * 0.08, 0, 0, p.size * 0.5);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, p.palette);
    g.addColorStop(1, '#181226');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, p.size * 0.44, 0, TAU);
    ctx.fill();
  }
}

function drawPlanet(p) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(p.x, p.y, p.size * 0.18, p.x, p.y, p.size * 0.66);
  glow.addColorStop(0, hexA(p.palette, 0.16));
  glow.addColorStop(1, hexA(p.palette, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.size * 0.66, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  drawPlanetSprite(p, 1 + p.pulse * 0.07);
  ctx.restore();

  if (p.flash > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(0.9, p.flash);
    const fl = ctx.createRadialGradient(p.x, p.y, p.size * 0.05, p.x, p.y, p.size * 0.5);
    fl.addColorStop(0, 'rgba(255,255,255,0.9)');
    fl.addColorStop(0.5, 'rgba(255,230,180,0.45)');
    fl.addColorStop(1, 'rgba(255,180,120,0)');
    ctx.fillStyle = fl;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 0.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawHealthBar(p);
}

/* ---------- Босс ---------- */
function drawBossEyes() {
  const eyeX = 78;
  const eyeY = -46;
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(dir * eyeX, eyeY);

    if (boss.dead) {
      ctx.strokeStyle = '#ffdf7a';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-16, -16);
      ctx.lineTo(16, 16);
      ctx.moveTo(16, -16);
      ctx.lineTo(-16, 16);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#fffaf2';
      ctx.strokeStyle = 'rgba(40,8,12,0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 31, 24, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      const dx = baby.x - boss.x;
      const dy = (H - 170) - boss.y;
      const l = Math.hypot(dx, dy) || 1;
      const px = clamp((dx / l) * 11, -12, 12);
      const py = clamp((dy / l) * 8, -8, 8);
      ctx.fillStyle = '#25121c';
      ctx.beginPath();
      ctx.arc(px, py, 11.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(px - 4, py - 4, 3.2, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = '#2b0b12';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(30 * dir, -31);
      ctx.lineTo(-24 * dir, -16);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawBoss() {
  if (!boss) return;
  const dying = boss.dead;
  const t = dying ? Math.min(1, bossDeathTimer / 2.6) : 0;
  const jitter = dying ? 13 * t : 0;
  const bx = boss.x + rand(-jitter, jitter);
  const by = boss.y + rand(-jitter, jitter);

  /* Аура */
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const auraR = boss.size * (0.7 + Math.sin(gameTime * 2.2) * 0.03);
  const aura = ctx.createRadialGradient(bx, by, boss.size * 0.18, bx, by, auraR);
  aura.addColorStop(0, 'rgba(255,80,80,0.16)');
  aura.addColorStop(0.55, 'rgba(190,40,60,0.10)');
  aura.addColorStop(1, 'rgba(255,80,80,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(bx, by, auraR, 0, TAU);
  ctx.fill();
  ctx.restore();

  /* Орбита щитов */
  if (boss.shields.length > 0 && !dying) {
    ctx.save();
    ctx.strokeStyle = 'rgba(120,220,255,0.10)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 18]);
    ctx.beginPath();
    ctx.ellipse(boss.x, boss.y, boss.orbitRx, boss.orbitRy, 0, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  /* Пузырь щита */
  if (boss.shields.length > 0 && !dying) {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(gameTime * 0.25);
    ctx.setLineDash([16, 20]);
    ctx.lineWidth = 4;
    const a = 0.22 + 0.14 * Math.sin(gameTime * 3);
    ctx.strokeStyle = `rgba(120,220,255,${a})`;
    ctx.beginPath();
    ctx.arc(0, 0, 158, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  /* Сама планета */
  const scale = (1 - t * 0.22) * (1 + Math.sin(gameTime * 2.1) * 0.008);
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(boss.rot);
  drawPlanetSprite({ img: boss.img, size: boss.size, palette: boss.palette }, scale);
  ctx.restore();

  /* Вспышка */
  if (boss.flash > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(0.75, boss.flash);
    const fl = ctx.createRadialGradient(bx, by, 10, bx, by, boss.size * 0.55);
    fl.addColorStop(0, 'rgba(255,255,255,0.8)');
    fl.addColorStop(0.6, 'rgba(255,160,100,0.35)');
    fl.addColorStop(1, 'rgba(255,80,60,0)');
    ctx.fillStyle = fl;
    ctx.beginPath();
    ctx.arc(bx, by, boss.size * 0.55, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  /* Глаза и брови */
  if (!dying || t < 0.8) {
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(1 - t * 0.2, 1 - t * 0.2);
    drawBossEyes();
    ctx.restore();
  }

  /* Заряд мини-планеты */
  if (!dying && boss.throwTimer < 0.6) {
    const charge = 1 - clamp(boss.throwTimer / 0.6, 0, 1);
    const cx = boss.x + rand(-6, 6);
    const cy = boss.y + boss.size * 0.33;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 42 * charge + 12);
    cg.addColorStop(0, 'rgba(255,240,180,0.9)');
    cg.addColorStop(0.45, 'rgba(255,120,80,0.55)');
    cg.addColorStop(1, 'rgba(255,60,120,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, cy, 42 * charge + 12, 0, TAU);
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < 2; i++) {
      const life = rand(0.18, 0.4);
      particles.push({
        kind: 'spark',
        x: cx + rand(-24, 24),
        y: cy + rand(-24, 24),
        vx: rand(-90, 90),
        vy: rand(-140, -20),
        life,
        maxLife: life,
        size: rand(2, 4),
        color: '#ffd166',
        drag: 2,
        gravity: 0
      });
    }
  }
}

/* ---------- Снаряды босса ---------- */
function drawEnemy(e) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(e.x, e.y, e.size * 0.1, e.x, e.y, e.size * 0.75);
  g.addColorStop(0, 'rgba(255,90,90,0.28)');
  g.addColorStop(1, 'rgba(255,60,60,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.size * 0.75, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.rot);
  if (e.img && e.img.complete && e.img.naturalWidth > 0) {
    ctx.drawImage(e.img, -e.size / 2, -e.size / 2, e.size, e.size);
  } else {
    ctx.fillStyle = e.palette;
    ctx.beginPath();
    ctx.arc(0, 0, e.size * 0.44, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  if (e.flash > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = e.flash;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size * 0.34, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  if (e.y > H - 420) {
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(gameTime * 12);
    ctx.strokeStyle = '#ff4d6d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size * 0.64, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}

/* ---------- Корабли-враги ---------- */
function drawShip(s) {
  const dir = s.vx < 0 ? -1 : 1;

  /* Красный ореол */
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(s.x, s.y, 8, s.x, s.y, 90);
  glow.addColorStop(0, 'rgba(255,70,80,0.30)');
  glow.addColorStop(1, 'rgba(255,60,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 90, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(dir * 0.05 + Math.sin(s.t * 2.4 + s.phase) * 0.05);

  /* Двигатели */
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const flick = 0.7 + Math.random() * 0.5;
  const eg = ctx.createLinearGradient(-dir * 34, 0, -dir * 88, 0);
  eg.addColorStop(0, 'rgba(255,240,180,0.95)');
  eg.addColorStop(0.45, 'rgba(255,140,70,0.7)');
  eg.addColorStop(1, 'rgba(255,60,120,0)');
  ctx.fillStyle = eg;
  ctx.beginPath();
  ctx.moveTo(-dir * 30, -9);
  ctx.lineTo(-dir * (78 + flick * 18), 0);
  ctx.lineTo(-dir * 30, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  /* Корпус-тарелка */
  const hull = ctx.createLinearGradient(0, -26, 0, 30);
  hull.addColorStop(0, '#d8d3e8');
  hull.addColorStop(0.45, '#8b86a8');
  hull.addColorStop(1, '#3d3556');
  ctx.fillStyle = hull;
  ctx.strokeStyle = '#241d38';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 6, 56, 24, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();

  /* Нижние пушки */
  ctx.fillStyle = '#4c4468';
  ctx.strokeStyle = '#241d38';
  ctx.lineWidth = 3;
  for (const gx of [-26, 26]) {
    fillRoundRect(ctx, gx - 6, 16, 12, 20, 4, '#4c4468');
    roundRectPath(ctx, gx - 6, 16, 12, 20, 4);
    ctx.stroke();
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.arc(gx, 35, 4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#4c4468';
  }

  /* Купол кабины */
  const dome = ctx.createRadialGradient(-8, -24, 2, 0, -14, 34);
  dome.addColorStop(0, '#ffe1e8');
  dome.addColorStop(0.35, '#ff6b8a');
  dome.addColorStop(1, '#8c1030');
  ctx.fillStyle = dome;
  ctx.strokeStyle = '#3b0a18';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, -14, 30, 22, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();

  /* Злой глаз-пилот */
  ctx.fillStyle = '#24040c';
  ctx.beginPath();
  ctx.ellipse(0, -14, 15, 11, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffdf7a';
  ctx.beginPath();
  ctx.arc(0, -14, 5.5, 0, TAU);
  ctx.fill();

  /* Мигающие огни */
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.55 + 0.45 * Math.sin(gameTime * 7 + s.phase);
  ctx.fillStyle = '#ff4d6d';
  for (const lx of [-44, 44]) {
    ctx.beginPath();
    ctx.arc(lx, 4, 4.5, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();

  /* Вспышка от попадания */
  if (s.flash > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = s.flash;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 42, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawHealthBar({
    x: s.x,
    y: s.y,
    size: 96,
    hpShown: s.hpShown,
    maxHp: s.maxHp,
    isShield: false
  });
}

/* ---------- Вражеские снаряды ---------- */
function drawEnemyBullet(b) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const glow = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 3.2);
  glow.addColorStop(0, 'rgba(255,255,255,0.95)');
  glow.addColorStop(0.25, hexA(b.color, 0.85));
  glow.addColorStop(1, hexA(b.color, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r * 3.2, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = hexA(b.color, 0.85);
  ctx.lineWidth = b.r * 0.7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(b.x - b.vx * 0.018, b.y - b.vy * 0.018);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();

  ctx.translate(b.x, b.y);
  ctx.rotate(b.spin);
  ctx.fillStyle = b.color;
  ctx.strokeStyle = '#fff0f3';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const rr = i % 2 === 0 ? b.r : b.r * 0.55;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/* ---------- Снаряды игрока ---------- */
function drawProjectiles() {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const pr of projectiles) {
    if (pr.kind === 'laser') {
      /* Лазерный луч: яркая полоса с голубым ореолом */
      const g = ctx.createRadialGradient(pr.x, pr.y, 0, pr.x, pr.y, 26);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.3, 'rgba(140,247,255,0.9)');
      g.addColorStop(1, 'rgba(60,180,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 26, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = 'rgba(180,251,255,0.95)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pr.px - pr.vx * 0.012, pr.py - pr.vy * 0.012);
      ctx.lineTo(pr.x, pr.y);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(pr.px - pr.vx * 0.008, pr.py - pr.vy * 0.008);
      ctx.lineTo(pr.x, pr.y);
      ctx.stroke();
    } else if (pr.kind === 'bazooka') {
      /* Базука: крупная ракета с дымным хвостом */
      const g = ctx.createRadialGradient(pr.x, pr.y, 0, pr.x, pr.y, 56);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.22, 'rgba(255,210,120,0.95)');
      g.addColorStop(0.55, 'rgba(255,110,50,0.5)');
      g.addColorStop(1, 'rgba(255,60,120,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 56, 0, TAU);
      ctx.fill();

      const ang = Math.atan2(pr.vy, pr.vx);
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = '#ff6b35';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(-4, -11);
      ctx.lineTo(-12, 0);
      ctx.lineTo(-4, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff6d0';
      ctx.beginPath();
      ctx.arc(4, 0, 4.5, 0, TAU);
      ctx.fill();
      ctx.restore();
    } else {
      /* Фейерверк */
      const g = ctx.createRadialGradient(pr.x, pr.y, 0, pr.x, pr.y, 30);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.22, 'rgba(255,240,160,0.95)');
      g.addColorStop(0.55, 'rgba(255,150,70,0.45)');
      g.addColorStop(1, 'rgba(255,90,160,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 30, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,230,140,0.95)';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pr.px, pr.py);
      ctx.lineTo(pr.x, pr.y);
      ctx.stroke();

      ctx.fillStyle = '#fffbe8';
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 4.5, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

/* ---------- Частицы ---------- */
function drawParticles() {
  /* Дым, слёзы */
  for (const p of particles) {
    if (p.kind === 'spark') continue;
    const a = clamp(p.life / p.maxLife, 0, 1);
    if (p.kind === 'tear') {
      ctx.save();
      ctx.globalAlpha = Math.min(1, a * 1.4);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 0.7, p.size, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(p.x - p.size * 0.22, p.y - p.size * 0.25, p.size * 0.22, 0, TAU);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = a * 0.5;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  /* Искры */
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const p of particles) {
    if (p.kind !== 'spark') continue;
    const a = clamp(p.life / p.maxLife, 0, 1);
    ctx.globalAlpha = a;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = Math.max(0.8, p.size * a);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - p.vx * 0.022, p.y - p.vy * 0.022);
    ctx.stroke();
    if (p.size > 3) {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.42, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawDebris() {
  for (const d of debris) {
    const a = clamp(d.life / d.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot);
    ctx.fillStyle = d.dark ? 'rgba(22,12,30,0.95)' : d.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-d.size * 0.55, -d.size * 0.4);
    ctx.lineTo(d.size * 0.4, -d.size * 0.6);
    ctx.lineTo(d.size * 0.6, d.size * 0.25);
    ctx.lineTo(d.size * 0.05, d.size * 0.6);
    ctx.lineTo(-d.size * 0.5, d.size * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawRings() {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const r of rings) {
    const a = clamp(r.life / r.maxLife, 0, 1);
    ctx.globalAlpha = a * 0.8;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = r.width * a;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFloaters() {
  for (const f of floaters) {
    const age = 1 - f.life / f.maxLife;
    const popT = Math.min(1, age / 0.16);
    const pop = popT >= 1 ? 1 : easeOutBack(popT);
    const alpha = f.life < 0.28 ? f.life / 0.28 : Math.min(1, age / 0.08 + 0.2);
    const wobble = f.big ? Math.sin(age * 18) * 0.06 : 0;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot + wobble);
    ctx.scale(pop, pop);
    drawText(f.text, 0, 0, {
      size: f.size,
      color: f.color,
      stroke: 'rgba(18,4,24,0.85)',
      strokeW: Math.max(4, f.size * 0.13),
      shadow: hexA(f.color, 0.55),
      shadowBlur: f.size * 0.55
    });
    ctx.restore();
  }
}

function drawHitMarkers() {
  for (const h of hitMarkers) {
    const a = clamp(h.life / h.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = h.color;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const s = 14;
    ctx.beginPath();
    ctx.moveTo(h.x - s, h.y - s);
    ctx.lineTo(h.x - s * 0.35, h.y - s * 0.35);
    ctx.moveTo(h.x + s, h.y - s);
    ctx.lineTo(h.x + s * 0.35, h.y - s * 0.35);
    ctx.moveTo(h.x - s, h.y + s);
    ctx.lineTo(h.x - s * 0.35, h.y + s * 0.35);
    ctx.moveTo(h.x + s, h.y + s);
    ctx.lineTo(h.x + s * 0.35, h.y + s * 0.35);
    ctx.stroke();
    ctx.restore();
  }
}

/* ---------- Прицел ---------- */
function aimOnTarget() {
  for (const p of planets) {
    const dx = aim.x - p.x;
    const dy = aim.y - p.y;
    if (dx * dx + dy * dy < (p.r + 26) * (p.r + 26)) return true;
  }
  for (const e of enemies) {
    const dx = aim.x - e.x;
    const dy = aim.y - e.y;
    if (dx * dx + dy * dy < (e.r + 26) * (e.r + 26)) return true;
  }
  for (const s of ships) {
    const dx = aim.x - s.x;
    const dy = aim.y - s.y;
    if (dx * dx + dy * dy < (s.r + 28) * (s.r + 28)) return true;
  }
  if (boss && !boss.dead) {
    for (const s of boss.shields) {
      const dx = aim.x - s.x;
      const dy = aim.y - s.y;
      if (dx * dx + dy * dy < (s.r + 26) * (s.r + 26)) return true;
    }
    const dx = aim.x - boss.x;
    const dy = aim.y - boss.y;
    if (dx * dx + dy * dy < (boss.r + 22) * (boss.r + 22)) return true;
  }
  return false;
}

function drawCrosshair() {
  if (state !== 'playing') return;
  const w = WEAPONS[weaponKey] || WEAPONS.firework;
  const onTarget = aimOnTarget();
  const col = onTarget ? '#ff6b8a' : w.color;
  const n = nozzlePos();

  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 16]);
  ctx.lineDashOffset = -gameTime * 100;
  ctx.beginPath();
  ctx.moveTo(n.x, n.y);
  ctx.lineTo(aim.x, aim.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.save();
  ctx.translate(aim.x, aim.y);
  ctx.rotate(gameTime * 1.4);
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(TAU / 4);
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(25, 0);
    ctx.stroke();
  }
  ctx.rotate(-gameTime * 1.4);

  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = 0.38;
  ctx.beginPath();
  ctx.arc(0, 0, 27, 0, TAU);
  ctx.stroke();

  ctx.globalAlpha = 1;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(0, 0, 2.6, 0, TAU);
  ctx.fill();

  if (shootCooldown > 0) {
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = '#ffdf7a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 32, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(shootCooldown / w.rate, 0, 1));
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------- Малыш ---------- */
function drawBabyLeg(dir) {
  ctx.save();
  ctx.lineCap = 'round';

  ctx.strokeStyle = '#c87d66';
  ctx.lineWidth = 48;
  ctx.beginPath();
  ctx.moveTo(dir * 34, -78);
  ctx.quadraticCurveTo(dir * 50, -46, dir * 54, -20);
  ctx.stroke();

  const g = ctx.createLinearGradient(dir * 30, -80, dir * 58, -10);
  g.addColorStop(0, '#ffd2bf');
  g.addColorStop(1, '#efa087');
  ctx.strokeStyle = g;
  ctx.lineWidth = 40;
  ctx.beginPath();
  ctx.moveTo(dir * 34, -78);
  ctx.quadraticCurveTo(dir * 50, -46, dir * 54, -20);
  ctx.stroke();

  ctx.fillStyle = '#ffd8c8';
  ctx.strokeStyle = '#b96f5a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(dir * 56, -12, 27, 15, dir * 0.08, 0, TAU);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffc0ab';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.arc(dir * 56 + i * 9, -15, 5, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawBabyArm(dir) {
  const swing = Math.sin(gameTime * 1.8 + dir) * 0.08;
  ctx.save();
  ctx.translate(dir * 58, -140);
  ctx.rotate(dir * (0.5 + swing));
  ctx.lineCap = 'round';

  ctx.strokeStyle = '#c87d66';
  ctx.lineWidth = 30;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(dir * 18, 28, dir * 26, 54);
  ctx.stroke();

  const g = ctx.createLinearGradient(0, 0, dir * 28, 56);
  g.addColorStop(0, '#ffd2bf');
  g.addColorStop(1, '#efa087');
  ctx.strokeStyle = g;
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(dir * 18, 28, dir * 26, 54);
  ctx.stroke();

  ctx.fillStyle = '#ffd8c8';
  ctx.strokeStyle = '#b96f5a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(dir * 27, 57, 14, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCensor() {
  ctx.save();
  ctx.translate(0, -62);
  ctx.rotate(-0.04);
  fillRoundRect(ctx, -46, -12, 92, 24, 6, '#0b0a12');
  roundRectPath(ctx, -46, -12, 92, 24, 6);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.stroke();
  drawText('CENSORED', 0, 1, {
    size: 10,
    color: '#ffdf7a',
    font: '"Courier New", monospace',
    weight: 700,
    spacing: 0.5
  });
  ctx.restore();
}

function drawBaby() {
  const crying = state === 'crying';
  const bob = Math.sin(gameTime * 2.0) * (crying ? 1.2 : 2.6);
  const shakeX = crying ? Math.sin(gameTime * 42) * 5 : 0;
  const recoil = baby.recoil;
  const w = WEAPONS[weaponKey] || WEAPONS.firework;

  ctx.save();
  ctx.translate(baby.x + shakeX, BABY_BASE + bob + recoil * 4);
  ctx.rotate(Math.sin(gameTime * 1.15) * 0.012 + baby.lean * 0.035);

  /* Сияние */
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(0, -170, 20, 0, -170, 265);
  glow.addColorStop(0, 'rgba(255,120,190,0.16)');
  glow.addColorStop(1, 'rgba(255,120,190,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(0, -155, 265, 220, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  drawBabyLeg(-1);
  drawBabyLeg(1);
  drawBabyArm(-1);
  drawBabyArm(1);

  /* Туловище */
  const bg = ctx.createLinearGradient(0, -160, 0, -40);
  bg.addColorStop(0, '#ffd8c6');
  bg.addColorStop(0.55, '#ffc0a8');
  bg.addColorStop(1, '#f0a189');
  ctx.fillStyle = bg;
  ctx.strokeStyle = '#c87d66';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, -106, 62, 58, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();

  /* Подгузник */
  const dg = ctx.createLinearGradient(0, -96, 0, -34);
  dg.addColorStop(0, '#ffffff');
  dg.addColorStop(1, '#d7e8ff');
  ctx.fillStyle = dg;
  ctx.strokeStyle = '#a9bddb';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-58, -92);
  ctx.quadraticCurveTo(0, -78, 58, -92);
  ctx.quadraticCurveTo(66, -48, 40, -34);
  ctx.quadraticCurveTo(0, -24, -40, -34);
  ctx.quadraticCurveTo(-66, -48, -58, -92);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(150,175,210,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-56, -86);
  ctx.quadraticCurveTo(0, -72, 56, -86);
  ctx.stroke();

  drawCensor();

  /* Голова */
  const hg = ctx.createRadialGradient(-26, -236, 10, 0, -198, 98);
  hg.addColorStop(0, '#ffe4d6');
  hg.addColorStop(0.55, '#ffc9b3');
  hg.addColorStop(1, '#e9997f');
  ctx.fillStyle = hg;
  ctx.strokeStyle = '#c87d66';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, -198, 86, 0, TAU);
  ctx.fill();
  ctx.stroke();

  /* Ушки */
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#ffc3ab';
    ctx.strokeStyle = '#b96f5a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(dir * 85, -196, 19, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef9f86';
    ctx.beginPath();
    ctx.arc(dir * 85, -196, 9, 0, TAU);
    ctx.fill();
  }

  /* Волосики */
  ctx.fillStyle = '#6b432e';
  ctx.strokeStyle = '#4a2a1e';
  ctx.lineWidth = 3;
  for (const [hx, hy, hr] of [[-30, -278, 15], [-8, -286, 16], [16, -279, 14], [32, -268, 11]]) {
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  /* Глаза */
  const lookX = clamp((aim.x - baby.x) / 220, -1, 1);
  const lookY = clamp((aim.y - (BABY_BASE - 214)) / 220, -1, 1);
  for (const dir of [-1, 1]) {
    const ex = dir * 33;
    const ey = -214;
    if (crying) {
      ctx.strokeStyle = '#6b3a2c';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey + 4, 15, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#fffdf9';
      ctx.strokeStyle = '#c87d66';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 19, 23, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      const px = ex + lookX * 6;
      const py = ey + lookY * 7;
      ctx.fillStyle = '#4a2a1e';
      ctx.beginPath();
      ctx.arc(px, py, 10.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#1d0f0a';
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      ctx.arc(px - 3.5, py - 4, 3.4, 0, TAU);
      ctx.fill();
    }

    /* Брови */
    ctx.strokeStyle = '#5a3425';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (crying) {
      ctx.moveTo(ex - 16, ey - 30);
      ctx.quadraticCurveTo(ex, ey - 24, ex + 16, ey - 30);
    } else {
      ctx.moveTo(ex - dir * 18, ey - 36);
      ctx.quadraticCurveTo(ex, ey - 28, ex + dir * 18, ey - 34);
    }
    ctx.stroke();
  }

  /* Носик */
  ctx.fillStyle = '#f3a68c';
  ctx.strokeStyle = '#c87d66';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, -192, 9, 7, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.arc(-2, -194, 2.4, 0, TAU);
  ctx.fill();

  /* Румянец */
  for (const dir of [-1, 1]) {
    const cg = ctx.createRadialGradient(dir * 58, -178, 2, dir * 58, -178, 24);
    cg.addColorStop(0, 'rgba(255,126,150,0.55)');
    cg.addColorStop(1, 'rgba(255,126,150,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(dir * 58, -178, 24, 15, 0, 0, TAU);
    ctx.fill();
  }

  /* Открытый рот — оттуда и вылетает фейерверк */
  const mouthRy = crying ? 36 : 25 + recoil * 4;
  ctx.save();
  ctx.translate(0, -156);
  ctx.fillStyle = '#3a0d18';
  ctx.strokeStyle = '#8e3f38';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 30, mouthRy, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();

  /* Язычок */
  ctx.fillStyle = '#ff7b8f';
  ctx.beginPath();
  ctx.ellipse(0, mouthRy * 0.45, 18, mouthRy * 0.4, 0, 0, TAU);
  ctx.fill();

  /* Зубки */
  ctx.fillStyle = '#fffdf6';
  for (const tx of [-11, 11]) {
    ctx.beginPath();
    ctx.ellipse(tx, -mouthRy * 0.62, 7, 6, 0, 0, TAU);
    ctx.fill();
  }

  /* Свечение выстрела в глубине рта */
  if (state === 'playing' || state === 'paused' || state === 'bossDying') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const power = 0.55 + recoil * 0.9;
    const mg = ctx.createRadialGradient(0, 2, 1, 0, 2, 34 + recoil * 20);
    mg.addColorStop(0, hexA(w.color, 0.95 * power));
    mg.addColorStop(0.4, hexA(w.color, 0.45 * power));
    mg.addColorStop(1, hexA(w.color, 0));
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(0, 2, 34 + recoil * 20, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  /* Лучи от выстрела изо рта */
  if (recoil > 0.15 && !crying) {
    ctx.save();
    ctx.translate(0, NOZZLE_REL_Y);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = hexA(w.color, 0.9);
    ctx.lineWidth = 3;
    const len = 26 + recoil * 26;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.42;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* Вспышка урона */
  if (baby.hurtFlash > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(0.6, baby.hurtFlash);
    ctx.fillStyle = '#ff3d6e';
    ctx.beginPath();
    ctx.arc(0, -186, 108, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  /* Щит после попадания */
  if (invuln > 0 && state === 'playing') {
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(gameTime * 18);
    ctx.strokeStyle = '#9ef7ff';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 12]);
    ctx.beginPath();
    ctx.arc(0, -180, 118, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}
