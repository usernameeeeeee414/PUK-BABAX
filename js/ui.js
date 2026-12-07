/* ============================================================
   Часть 5: HUD, меню, оверлеи, кнопки и главный цикл
   ============================================================ */

/* ---------- Кнопки ---------- */
function drawButton(id, x, y, w, h, label, opts = {}) {
  uiButtons.push({ id, x, y, w, h });
  const hover = pointerIn(x, y, w, h);
  const lift = hover ? -4 : 0;
  const r = Math.min(h / 2, 28);

  ctx.save();
  ctx.translate(0, lift);

  ctx.shadowColor = opts.glow || 'rgba(255,120,70,0.65)';
  ctx.shadowBlur = (hover ? 40 : 22) + (opts.pulse ? Math.sin(gameTime * 4) * 8 : 0);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, opts.top || '#ffe27a');
  g.addColorStop(0.5, opts.mid || '#ffb03a');
  g.addColorStop(1, opts.bottom || '#ff6b35');
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(70,20,10,0.75)';
  ctx.stroke();

  ctx.save();
  roundRectPath(ctx, x + 10, y + 7, w - 20, h * 0.34, Math.min(r, 16));
  ctx.fillStyle = 'rgba(255,255,255,0.26)';
  ctx.fill();
  ctx.restore();

  drawText(label, x + w / 2, y + h / 2 + 2, {
    size: opts.size || 34,
    color: opts.textColor || '#3a1408',
    font: FONT_BODY,
    weight: 700,
    strokeW: 0
  });
  ctx.restore();
}

function drawGhostButton(id, x, y, w, h, label) {
  uiButtons.push({ id, x, y, w, h });
  const hover = pointerIn(x, y, w, h);
  const r = h / 2;
  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = hover ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = hover ? 'rgba(160,240,255,0.8)' : 'rgba(255,255,255,0.28)';
  ctx.stroke();
  drawText(label, x + w / 2, y + h / 2, {
    size: 21,
    color: hover ? '#bff5ff' : '#d8d2ee',
    font: FONT_BODY,
    weight: 700
  });
  ctx.restore();
}

function drawIconButton(id, x, y, size, kind) {
  uiButtons.push({ id, x, y, w: size, h: size });
  const hover = pointerIn(x, y, size, size);
  const r = 15;
  ctx.save();
  roundRectPath(ctx, x, y, size, size, r);
  ctx.fillStyle = hover ? 'rgba(255,255,255,0.16)' : 'rgba(8,6,20,0.58)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = hover ? 'rgba(160,240,255,0.75)' : 'rgba(255,255,255,0.2)';
  ctx.stroke();

  ctx.translate(x + size / 2, y + size / 2);
  if (kind === 'pause') {
    ctx.fillStyle = '#fff';
    fillRoundRect(ctx, -11, -13, 8, 26, 3, '#fff');
    fillRoundRect(ctx, 3, -13, 8, 26, 3, '#fff');
  } else {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(-17, -7);
    ctx.lineTo(-9, -7);
    ctx.lineTo(1, -16);
    ctx.lineTo(1, 16);
    ctx.lineTo(-9, 7);
    ctx.lineTo(-17, 7);
    ctx.closePath();
    ctx.fill();
    if (!AudioFX.muted) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(2, 0, 12, -0.8, 0.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(2, 0, 19, -0.75, 0.75);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#ff5f6d';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-12, -12);
      ctx.lineTo(16, 14);
      ctx.moveTo(16, -12);
      ctx.lineTo(-12, 14);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/* ---------- HUD ---------- */
function drawProgress() {
  if (boss) return;
  const destroyed = 5 - planets.length;
  drawText(`ПЛАНЕТЫ ${destroyed}/5`, W - 42, 106, {
    align: 'right',
    size: 17,
    color: '#cfc6ff',
    font: FONT_BODY,
    weight: 700
  });
  for (let i = 0; i < 5; i++) {
    const cx = W - 50 - i * 24;
    const cy = 130;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, TAU);
    if (i < destroyed) {
      const g = ctx.createRadialGradient(cx - 2, cy - 3, 1, cx, cy, 9);
      g.addColorStop(0, '#fff6c2');
      g.addColorStop(1, '#ff9f43');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,240,180,0.85)';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(8,6,20,0.7)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.24)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

function drawBossHUD() {
  if (!boss) return;
  const bx = W / 2 - 300;
  const by = 44;
  const bw = 600;
  const bh = 22;
  const frac = clamp(boss.hpShown / boss.maxHp, 0, 1);

  drawText('МАГМА-ПОЖИРАТЕЛЬ', W / 2, 25, {
    size: 23,
    color: '#ffb3a7',
    stroke: 'rgba(30,4,10,0.85)',
    strokeW: 5,
    spacing: 2,
    shadow: 'rgba(255,60,70,0.55)',
    shadowBlur: 16
  });

  fillRoundRect(ctx, bx - 4, by - 4, bw + 8, bh + 8, (bh + 8) / 2, 'rgba(4,4,16,0.78)');
  if (frac > 0.001) {
    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    g.addColorStop(0, '#ff3d6e');
    g.addColorStop(0.55, '#ff7a3d');
    g.addColorStop(1, '#ffd166');
    fillRoundRect(ctx, bx, by, bw * frac, bh, bh / 2, g);
    if (frac > 0.05) {
      fillRoundRect(ctx, bx + 3, by + 2, Math.max(3, bw * frac - 6), bh * 0.33, bh * 0.17, 'rgba(255,255,255,0.35)');
    }
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.15 * Math.sin(gameTime * 4);
    fillRoundRect(ctx, bx, by, bw * frac, bh, bh / 2, '#ffffff');
    ctx.restore();
  }
  roundRectPath(ctx, bx, by, bw, bh, bh / 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.stroke();
  drawText(`${Math.max(0, Math.ceil(boss.hpShown))} / ${boss.maxHp}`, bx + bw - 58, by + bh / 2 + 1, {
    size: 13,
    color: 'rgba(255,255,255,0.9)',
    font: FONT_BODY,
    weight: 700
  });

  const shields = boss.shields.length;
  const py = 86;
  for (let i = 0; i < 5; i++) {
    const cx = W / 2 - 118 + i * 26;
    ctx.beginPath();
    ctx.arc(cx, py, 8, 0, TAU);
    if (i < shields) {
      ctx.fillStyle = '#8fe3ff';
      ctx.fill();
      ctx.strokeStyle = 'rgba(220,250,255,0.85)';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(8,6,20,0.7)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  drawText(`ЩИТЫ ${shields}/5`, W / 2 + 62, py + 1, {
    align: 'left',
    size: 15,
    color: shields > 0 ? '#8fe3ff' : '#ff8a9d',
    font: FONT_BODY,
    weight: 700
  });

  if (boss.enraged) {
    ctx.save();
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(gameTime * 8);
    drawText('ЯРОСТЬ! БОСС УЯЗВИМ!', W / 2, 112, {
      size: 15,
      color: '#ff5f6d',
      font: FONT_BODY,
      weight: 700
    });
    ctx.restore();
  } else {
    drawText('СНАЧАЛА СОБЕЙ ПЛАНЕТЫ-ЩИТЫ', W / 2, 112, {
      size: 13,
      color: 'rgba(220,210,255,0.7)',
      font: FONT_BODY,
      weight: 700
    });
  }
}

function drawHUD() {
  const g = ctx.createLinearGradient(0, 0, 0, 172);
  g.addColorStop(0, 'rgba(4,2,12,0.8)');
  g.addColorStop(1, 'rgba(4,2,12,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 172);

  drawText(`УРОВЕНЬ ${level}/5`, 44, 38, {
    align: 'left',
    size: 26,
    color: '#ffffff',
    stroke: 'rgba(0,0,0,0.55)',
    strokeW: 4
  });
  drawText(level < 5 ? LEVELS[level - 1].name : 'ЛОГОВО БОССА', 44, 68, {
    align: 'left',
    size: 15,
    color: '#bfb5ef',
    font: FONT_BODY,
    weight: 700,
    spacing: 2
  });

  drawText('СЧЁТ', 44, 100, {
    align: 'left',
    size: 13,
    color: 'rgba(220,210,255,0.7)',
    font: FONT_BODY,
    weight: 700
  });
  drawText(String(score).padStart(6, '0'), 44, 128, {
    align: 'left',
    size: 32,
    color: '#ffe066',
    font: FONT,
    weight: 900,
    shadow: 'rgba(255,180,60,0.45)',
    shadowBlur: 12
  });

  if (combo > 1) {
    const s = 1 + Math.sin(gameTime * 8) * 0.05;
    ctx.save();
    ctx.translate(214, 128);
    ctx.scale(s, s);
    drawText(`КОМБО ×${combo}`, 0, 0, {
      align: 'left',
      size: 20,
      color: '#ff9f43',
      stroke: 'rgba(0,0,0,0.45)',
      strokeW: 4
    });
    ctx.restore();
  }

  /* Полоса здоровья */
  const hpFrac = clamp(playerHP / PLAYER_MAX_HP, 0, 1);
  drawText('ЗДОРОВЬЕ', 44, 147, {
    align: 'left',
    size: 13,
    color: 'rgba(220,210,255,0.72)',
    font: FONT_BODY,
    weight: 700
  });
  fillRoundRect(ctx, 44, 155, 300, 24, 12, 'rgba(4,4,16,0.74)');
  if (hpFrac > 0.001) {
    const hg = ctx.createLinearGradient(44, 0, 344, 0);
    hg.addColorStop(0, `hsl(${hpFrac * 115}, 88%, 52%)`);
    hg.addColorStop(1, `hsl(${hpFrac * 100 + 8}, 95%, 62%)`);
    fillRoundRect(ctx, 46, 157, Math.max(3, 296 * hpFrac), 20, 10, hg);
    ctx.save();
    ctx.globalAlpha = 0.35;
    fillRoundRect(ctx, 48, 158.5, Math.max(2, 292 * hpFrac), 6, 3, '#ffffff');
    ctx.restore();
  }
  roundRectPath(ctx, 44, 155, 300, 24, 12);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.26)';
  ctx.stroke();
  drawText(`${Math.max(0, Math.ceil(playerHP))} / ${PLAYER_MAX_HP}`, 194, 168, {
    size: 13,
    color: 'rgba(255,255,255,0.92)',
    font: FONT_BODY,
    weight: 700
  });

  /* Монеты */
  const coinX = W - 320;
  const coinY = 144;
  fillRoundRect(ctx, coinX, coinY, 276, 36, 18, 'rgba(8,6,20,0.6)');
  roundRectPath(ctx, coinX, coinY, 276, 36, 18);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,209,102,0.35)';
  ctx.stroke();
  const cg = ctx.createRadialGradient(coinX + 20, coinY + 14, 1, coinX + 24, coinY + 18, 13);
  cg.addColorStop(0, '#fff6c2');
  cg.addColorStop(0.6, '#ffd166');
  cg.addColorStop(1, '#e08a1e');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(coinX + 24, coinY + 18, 12, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,8,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawText(String(coins), coinX + 46, coinY + 19, {
    align: 'left',
    size: 23,
    color: '#ffe066',
    font: FONT,
    weight: 900,
    shadow: 'rgba(255,180,60,0.4)',
    shadowBlur: 10
  });
  if (coinsEarned > 0) {
    drawText(`+${coinsEarned}`, coinX + 256, coinY + 19, {
      align: 'right',
      size: 15,
      color: '#7cf7c4',
      font: FONT_BODY,
      weight: 700
    });
  }

  /* Текущее оружие */
  const w = WEAPONS[weaponKey] || WEAPONS.firework;
  const wpY = coinY + 44;
  fillRoundRect(ctx, coinX, wpY, 276, 36, 18, 'rgba(8,6,20,0.52)');
  roundRectPath(ctx, coinX, wpY, 276, 36, 18);
  ctx.lineWidth = 2;
  ctx.strokeStyle = hexA(w.color, 0.5);
  ctx.stroke();
  drawText('ОРУЖИЕ', coinX + 18, wpY + 19, {
    align: 'left',
    size: 11,
    color: 'rgba(220,210,255,0.6)',
    font: FONT_BODY,
    weight: 700
  });
  drawText(w.name, coinX + 82, wpY + 19, {
    align: 'left',
    size: 16,
    color: w.color,
    font: FONT_BODY,
    weight: 700,
    spacing: 1
  });
  drawText(`[${WEAPON_ORDER.indexOf(weaponKey) + 1}]`, coinX + 258, wpY + 19, {
    align: 'right',
    size: 13,
    color: 'rgba(220,210,255,0.55)',
    font: FONT_BODY,
    weight: 700
  });

  drawIconButton('pause', W - 78, 28, 52, 'pause');
  drawIconButton('mute', W - 144, 28, 52, 'mute');
  drawProgress();
  drawBossHUD();

  drawText('A / D / ← → — ДВИЖЕНИЕ   •   ЛКМ — ОГОНЬ   •   1/2/3 — ОРУЖИЕ   •   P — ПАУЗА   •   M — ЗВУК', 30, H - 16, {
    align: 'left',
    size: 14,
    color: 'rgba(255,255,255,0.42)',
    font: FONT_BODY,
    weight: 700
  });
}

/* ---------- Баннер и подсказка ---------- */
function drawBanner() {
  if (!banner || state !== 'playing') return;
  const age = banner.max - banner.life;
  const a = clamp(Math.min(age / 0.25, banner.life / 0.55), 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  drawTitle(banner.main, W / 2, 218, 62, '#fffbe0', '#ffd166', '#ff8a3d');
  drawText(banner.sub, W / 2, 270, {
    size: 20,
    color: '#d9cfff',
    font: FONT_BODY,
    weight: 700,
    spacing: 5
  });
  ctx.strokeStyle = 'rgba(255,220,150,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 260, 246);
  ctx.lineTo(W / 2 - 90, 246);
  ctx.moveTo(W / 2 + 90, 246);
  ctx.lineTo(W / 2 + 260, 246);
  ctx.stroke();
  ctx.restore();
}

function drawHint() {
  if (state !== 'playing' || hintTimer <= 0 || level !== 1) return;
  const a = clamp(Math.min(hintTimer / 0.8, 1), 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  fillRoundRect(ctx, W / 2 - 470, 548, 940, 44, 22, 'rgba(6,4,18,0.6)');
  roundRectPath(ctx, W / 2 - 470, 548, 940, 44, 22);
  ctx.strokeStyle = 'rgba(160,240,255,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawText('НАВЕДИ ПРИЦЕЛ НА ПЛАНЕТУ И ЖМИ ЛКМ — ФЕЙЕРВЕРК ПОЛЕТИТ ИЗО РТА. СТРЕЛКИ ← → — УКЛОНЯЙСЯ!', W / 2, 571, {
    size: 16,
    color: '#ffe9a8',
    font: FONT_BODY,
    weight: 700
  });
  ctx.restore();
}

/* ---------- Сенсорное управление ---------- */
function drawTouchControls() {
  if (!touchCapable || state !== 'playing') return;
  const drawOne = (id, x, y, dir) => {
    const r = 54;
    uiButtons.push({ id, x: x - r, y: y - r, w: r * 2, h: r * 2 });
    const active = id === 'touchLeft' ? touchMove.left : touchMove.right;
    ctx.save();
    ctx.globalAlpha = active ? 0.5 : 0.26;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#e9e0ff';
    ctx.stroke();
    ctx.globalAlpha = active ? 1 : 0.7;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x + dir * 16, y - 20);
    ctx.lineTo(x + dir * 16, y + 20);
    ctx.lineTo(x - dir * 12, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawOne('touchLeft', 106, H - 104, -1);
  drawOne('touchRight', W - 106, H - 104, 1);
}

/* ---------- Меню ---------- */
function drawMenu() {
  const spot = ctx.createRadialGradient(W / 2, 230, 20, W / 2, 230, 560);
  spot.addColorStop(0, 'rgba(110,40,190,0.26)');
  spot.addColorStop(1, 'rgba(110,40,190,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, W, H);

  for (const d of menuDecor) {
    const img = planetImgs[d.img];
    if (!img || !img.complete || !img.naturalWidth) continue;
    ctx.save();
    ctx.globalAlpha = d.alpha;
    ctx.translate(
      d.x + Math.sin(gameTime * d.drift + d.phase) * 24,
      d.y + Math.sin(gameTime * d.bobSpeed + d.phase) * 12
    );
    ctx.rotate(gameTime * d.rotSpeed + d.phase);
    ctx.drawImage(img, -d.size / 2, -d.size / 2, d.size, d.size);
    ctx.restore();
  }

  drawParticles();
  drawFloaters();
  drawBaby();

  const wob = Math.sin(gameTime * 1.35) * 4;
  ctx.save();
  ctx.translate(0, wob);
  drawTitle('ПУК-БАБАХ!', W / 2, 180, 130, '#fff7b0', '#ffd166', '#ff4f9a');
  ctx.restore();

  drawText('КОСМИЧЕСКИЙ ФЕЙЕРВЕРК ИЗО РТА МЛАДЕНЦА', W / 2, 265, {
    size: 22,
    color: '#ffd9e8',
    font: FONT_BODY,
    weight: 700,
    spacing: 4
  });
  drawText('Младенец. Космос. Взрывающиеся планеты. Всё серьёзно.', W / 2, 305, {
    size: 18,
    color: '#9fdcff',
    font: FONT_BODY,
    weight: 700
  });

  /* Наклейка цензуры */
  ctx.save();
  ctx.translate(W - 158, 104);
  ctx.rotate(0.11);
  fillRoundRect(ctx, -82, -23, 164, 46, 9, '#0b0a12');
  roundRectPath(ctx, -82, -23, 164, 46, 9);
  ctx.strokeStyle = '#ffdf7a';
  ctx.lineWidth = 3;
  ctx.stroke();
  drawText('CENSORED', 0, 1, {
    size: 18,
    color: '#ffdf7a',
    font: '"Courier New", monospace',
    weight: 700,
    spacing: 2
  });
  ctx.restore();

  fillRoundRect(ctx, 30, 26, 212, 40, 20, 'rgba(4,2,12,0.45)');
  drawText(`РЕКОРД: ${best}`, 136, 46, {
    size: 17,
    color: '#ffe066',
    font: FONT_BODY,
    weight: 700
  });

  fillRoundRect(ctx, 252, 26, 190, 40, 20, 'rgba(4,2,12,0.45)');
  const mCoin = ctx.createRadialGradient(269, 40, 1, 273, 46, 12);
  mCoin.addColorStop(0, '#fff6c2');
  mCoin.addColorStop(0.65, '#ffd166');
  mCoin.addColorStop(1, '#e08a1e');
  ctx.fillStyle = mCoin;
  ctx.beginPath();
  ctx.arc(273, 46, 11, 0, TAU);
  ctx.fill();
  drawText(`${coins}`, 292, 46, {
    align: 'left',
    size: 19,
    color: '#ffe066',
    font: FONT_BODY,
    weight: 700
  });

  drawButton('start', W / 2 - 190, 360, 380, 94, 'ИГРАТЬ', { size: 40, pulse: true });

  fillRoundRect(ctx, W / 2 - 470, 474, 940, 48, 24, 'rgba(4,2,12,0.5)');
  drawText('МЫШЬ — ПРИЦЕЛ   •   ЛКМ / ПРОБЕЛ — ЗАПУСК   •   A / D / ← → — ДВИЖЕНИЕ   •   1 / 2 / 3 — ОРУЖИЕ', W / 2, 499, {
    size: 17,
    color: '#cfc6ff',
    font: FONT_BODY,
    weight: 700
  });
  drawText('5 УРОВНЕЙ   •   25 ПЛАНЕТ   •   ВРАЖЕСКИЕ КОРАБЛИ   •   1 ОЧЕНЬ ЗЛОЙ БОСС', W / 2, 550, {
    size: 17,
    color: '#ffb3c8',
    font: FONT_BODY,
    weight: 700,
    spacing: 2
  });
  drawText('Монеты копятся между попытками — покупай лазер и базуку в магазине!', W / 2, 594, {
    size: 16,
    color: '#9fdcff',
    font: FONT_BODY,
    weight: 700
  });

  drawText('Планеты: Kenney.nl (CC0)', W - 24, H - 16, {
    align: 'right',
    size: 13,
    color: 'rgba(255,255,255,0.35)',
    font: FONT_BODY,
    weight: 400
  });
  drawText('F — на весь экран   •   M — звук', 28, H - 16, {
    align: 'left',
    size: 13,
    color: 'rgba(255,255,255,0.35)',
    font: FONT_BODY,
    weight: 400
  });
}

/* ---------- Загрузка ---------- */
function drawLoading() {
  drawTitle('ПУК-БАБАХ!', W / 2, 330, 100, '#fff7b0', '#ffd166', '#ff4f9a');
  const frac = loadedCount / PLANET_COUNT;
  fillRoundRect(ctx, W / 2 - 230, 450, 460, 28, 14, 'rgba(8,6,20,0.8)');
  if (frac > 0) {
    const g = ctx.createLinearGradient(W / 2 - 230, 0, W / 2 + 230, 0);
    g.addColorStop(0, '#ff8a3d');
    g.addColorStop(1, '#ffe066');
    fillRoundRect(ctx, W / 2 - 230, 450, Math.max(10, 460 * frac), 28, 14, g);
  }
  drawText('ЗАГРУЖАЕМ ФЕЙЕРВЕРКИ И ПЛАНЕТЫ...', W / 2, 512, {
    size: 18,
    color: '#cfc6ff',
    font: FONT_BODY,
    weight: 700,
    spacing: 2
  });
}

/* ---------- Панели оверлеев ---------- */
function drawPanel(x, y, w, h, accent = '#ff9f43') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  roundRectPath(ctx, x, y, w, h, 34);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(22,12,44,0.94)');
  g.addColorStop(1, 'rgba(8,5,22,0.94)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.stroke();

  const ag = ctx.createLinearGradient(x, 0, x + w, 0);
  ag.addColorStop(0, 'rgba(255,255,255,0)');
  ag.addColorStop(0.5, accent);
  ag.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = ag;
  ctx.fillRect(x + 30, y + 1, w - 60, 3);
  ctx.restore();
}

/* ---------- Магазин оружия ---------- */
function drawWrappedText(str, cx, y, maxW, opts = {}) {
  const size = opts.size || 14;
  const lineH = opts.lineH || size + 4;
  ctx.save();
  ctx.font = `${opts.weight || 700} ${size}px ${opts.font || FONT_BODY}`;
  const words = String(str).split(' ');
  const lines = [];
  let cur = '';
  for (const word of words) {
    const test = cur ? cur + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = word;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  ctx.restore();
  lines.forEach((line, i) => {
    drawText(line, cx, y + i * lineH, opts);
  });
  return lines.length;
}

function drawWeaponIcon(key, cx, cy) {
  const w = WEAPONS[key];
  if (!w) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalCompositeOperation = 'lighter';
  if (key === 'firework') {
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 30);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, w.color);
    g.addColorStop(1, 'rgba(255,120,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
      ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
      ctx.stroke();
    }
  } else if (key === 'laser') {
    ctx.strokeStyle = hexA(w.color, 0.35);
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-30, 22);
    ctx.lineTo(26, -22);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-30, 22);
    ctx.lineTo(26, -22);
    ctx.stroke();
    ctx.fillStyle = w.color;
    ctx.beginPath();
    ctx.arc(26, -22, 7, 0, TAU);
    ctx.fill();
  } else {
    const ang = -Math.PI / 4;
    ctx.rotate(ang);
    ctx.fillStyle = w.color;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(6, -13);
    ctx.lineTo(-20, -13);
    ctx.lineTo(-28, 0);
    ctx.lineTo(-20, 13);
    ctx.lineTo(6, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff6d0';
    ctx.beginPath();
    ctx.arc(16, 0, 5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ff5c8a';
    ctx.beginPath();
    ctx.moveTo(-28, -8);
    ctx.lineTo(-40, 0);
    ctx.lineTo(-28, 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/* ---------- Экран «уровень пройден» + магазин ---------- */
function drawLevelClearOverlay() {
  const a = clamp((clearTimer - 0.22) / 0.45, 0, 1);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(4,2,12,0.66)';
  ctx.fillRect(0, 0, W, H);
  drawPanel(W / 2 - 470, 138, 940, 632, '#ffd166');

  drawTitle(`УРОВЕНЬ ${level} ЗАЧИЩЕН!`, W / 2, 194, 46, '#fffbe0', '#ffd166', '#ff8a3d');
  drawText('Планеты разлетелись в космический фейерверк. Загляни в магазин!', W / 2, 238, {
    size: 18,
    color: '#e6dcff',
    font: FONT_BODY,
    weight: 700
  });

  drawText(`СЧЁТ: ${score}`, W / 2 - 190, 278, {
    size: 24,
    color: '#ffe066',
    font: FONT,
    weight: 900
  });
  drawText(`МОНЕТЫ: ${coins}`, W / 2 + 190, 278, {
    size: 24,
    color: '#ffd166',
    font: FONT,
    weight: 900
  });

  /* Карточки оружия */
  const cardW = 280;
  const cardH = 250;
  const gap = 20;
  const startX = W / 2 - (cardW * 3 + gap * 2) / 2;
  const cardY = 300;

  WEAPON_ORDER.forEach((key, i) => {
    const w = WEAPONS[key];
    const cx = startX + i * (cardW + gap);
    const owned = !!ownedWeapons[key];
    const selected = weaponKey === key;
    const affordable = coins >= w.cost;

    /* Фон карточки */
    fillRoundRect(ctx, cx, cardY, cardW, cardH, 20, selected ? 'rgba(40,28,70,0.95)' : 'rgba(20,14,40,0.9)');
    roundRectPath(ctx, cx, cardY, cardW, cardH, 20);
    ctx.lineWidth = selected ? 3.5 : 2;
    ctx.strokeStyle = selected ? w.color : hexA(w.color, 0.4);
    ctx.stroke();

    /* Цветная полоска сверху */
    ctx.save();
    ctx.globalAlpha = selected ? 0.9 : 0.5;
    fillRoundRect(ctx, cx + 26, cardY + 8, cardW - 52, 4, 2, w.color);
    ctx.restore();

    drawWeaponIcon(key, cx + cardW / 2, cardY + 52);

    drawText(w.name, cx + cardW / 2, cardY + 98, {
      size: 21,
      color: selected ? w.color : '#fff6e8',
      font: FONT,
      weight: 900,
      shadow: selected ? hexA(w.color, 0.5) : null,
      shadowBlur: 12
    });

    drawWrappedText(w.desc, cx + cardW / 2, cardY + 124, cardW - 44, {
      size: 13,
      lineH: 17,
      color: 'rgba(220,212,246,0.88)',
      font: FONT_BODY,
      weight: 700
    });

    drawText(`УРОН: ${w.dmg}`, cx + cardW / 2, cardY + 176, {
      size: 14,
      color: '#ffb3c1',
      font: FONT_BODY,
      weight: 700
    });

    /* Кнопка покупки/выбора */
    const bx = cx + 30;
    const by = cardY + 194;
    const bw = cardW - 60;
    const bh = 42;
    uiButtons.push({ id: `weapon_${key}`, x: bx, y: by, w: bw, h: bh });
    const hover = pointerIn(bx, by, bw, bh);
    let fill = '#ffb03a';
    let label = 'КУПИТЬ ' + w.cost;
    let txtCol = '#3a1408';
    if (owned && selected) {
      fill = '#2f7d5c';
      label = 'В РУКАХ';
      txtCol = '#d8ffe9';
    } else if (owned) {
      fill = hover ? '#4b7dff' : '#3458b8';
      label = 'ВЫБРАТЬ';
      txtCol = '#eaf1ff';
    } else if (!affordable) {
      fill = '#3c2b3d';
      label = `НУЖНО ${w.cost}`;
      txtCol = '#ff9fb0';
    } else if (hover) {
      fill = '#ffe066';
    }
    fillRoundRect(ctx, bx, by, bw, bh, bh / 2, fill);
    roundRectPath(ctx, bx, by, bw, bh, bh / 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.stroke();
    drawText(label, bx + bw / 2, by + bh / 2 + 1, {
      size: 17,
      color: txtCol,
      font: FONT_BODY,
      weight: 700
    });
  });

  drawButton('next', W / 2 - 180, 570, 360, 70, level >= 5 ? 'ФИНАЛ' : 'ДАЛЬШЕ', { size: 28, pulse: true });

  if (shopFlash > 0.2) {
    drawText('НЕ ХВАТАЕТ МОНЕТ — БЕЙ ПЛАНЕТЫ И КОРАБЛИ!', W / 2, 664, {
      size: 17,
      color: '#ff6b8a',
      font: FONT_BODY,
      weight: 700
    });
  } else {
    drawText('Монеты и покупки сохраняются даже после поражения.', W / 2, 664, {
      size: 15,
      color: 'rgba(220,210,255,0.65)',
      font: FONT_BODY,
      weight: 700
    });
  }

  drawText('Клавиши 1 / 2 / 3 — быстрое переключение оружия в бою', W / 2, 712, {
    size: 14,
    color: 'rgba(160,240,255,0.62)',
    font: FONT_BODY,
    weight: 700
  });
  ctx.restore();
}

/* ---------- Экран «малыш плачет» ---------- */
function drawCryingOverlay() {
  const a = clamp((cryTimer - 0.75) / 0.4, 0, 1);
  if (a <= 0) return;

  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(28,0,12,0.6)';
  ctx.fillRect(0, 0, W, H);

  const rg = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.82);
  rg.addColorStop(0, 'rgba(255,20,60,0)');
  rg.addColorStop(1, 'rgba(160,0,40,0.45)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);

  drawPanel(W / 2 - 430, 118, 860, 448, '#ff5f8d');
  drawTitle('МАЛЫШ ПЛАЧЕТ!', W / 2, 202, 60, '#ffd6e0', '#ff7b9c', '#ff3d6e');
  drawText('Враги пробили защиту малыша!', W / 2, 266, {
    size: 24,
    color: '#ffb3c1',
    font: FONT_BODY,
    weight: 700
  });
  drawText('Игра начнётся заново с 1 уровня.', W / 2, 302, {
    size: 19,
    color: '#e6dcff',
    font: FONT_BODY,
    weight: 700
  });

  const left = Math.max(0, Math.ceil(6.6 - cryTimer));
  drawText(`АВТО-РЕСТАРТ ЧЕРЕЗ ${left}...`, W / 2, 348, {
    size: 18,
    color: '#ffe066',
    font: FONT_BODY,
    weight: 700,
    spacing: 2
  });

  drawButton('restart', W / 2 - 180, 380, 360, 78, 'ЗАНОВО', { size: 30, pulse: true });
  drawGhostButton('menu', W / 2 - 110, 478, 220, 48, 'В МЕНЮ');

  drawText('Счёт сброшен, рекорд и монеты сохранены. Малыш верит в тебя!', W / 2, 545, {
    size: 14,
    color: 'rgba(220,210,255,0.6)',
    font: FONT_BODY,
    weight: 700
  });
  ctx.restore();
}

/* ---------- Пауза ---------- */
function drawPauseOverlay() {
  ctx.save();
  ctx.fillStyle = 'rgba(4,2,12,0.58)';
  ctx.fillRect(0, 0, W, H);
  drawPanel(W / 2 - 340, 245, 680, 390, '#8fe3ff');
  drawTitle('ПАУЗА', W / 2, 330, 64, '#d8faff', '#8fe3ff', '#5c9dff');
  drawText('Малыш ненадолго затаил дыхание.', W / 2, 390, {
    size: 19,
    color: '#cfc6ff',
    font: FONT_BODY,
    weight: 700
  });
  drawButton('resume', W / 2 - 165, 425, 330, 76, 'ПРОДОЛЖИТЬ', { size: 27, pulse: true });
  drawGhostButton('menu', W / 2 - 120, 525, 240, 50, 'В МЕНЮ');
  drawText('P / ESC — продолжить   •   M — звук', W / 2, 602, {
    size: 14,
    color: 'rgba(220,210,255,0.55)',
    font: FONT_BODY,
    weight: 700
  });
  ctx.restore();
}

/* ---------- Победа ---------- */
function drawWinOverlay() {
  ctx.save();
  ctx.fillStyle = 'rgba(4,2,12,0.5)';
  ctx.fillRect(0, 0, W, H);
  drawPanel(W / 2 - 430, 180, 860, 500, '#7cf7c4');
  drawTitle('ГАЛАКТИКА СПАСЕНА!', W / 2, 272, 62, '#eaffd0', '#7cf7c4', '#3d9bff');
  drawText('МАГМА-ПОЖИРАТЕЛЬ ПОВЕРЖЕН', W / 2, 330, {
    size: 20,
    color: '#ffb3c1',
    font: FONT_BODY,
    weight: 700,
    spacing: 3
  });

  drawText('ИТОГОВЫЙ СЧЁТ', W / 2, 382, {
    size: 15,
    color: 'rgba(220,210,255,0.7)',
    font: FONT_BODY,
    weight: 700,
    spacing: 3
  });
  drawText(String(score), W / 2, 422, {
    size: 46,
    color: '#ffe066',
    font: FONT,
    weight: 900,
    shadow: 'rgba(255,180,60,0.6)',
    shadowBlur: 22
  });
  drawText(`РЕКОРД: ${best}`, W / 2, 466, {
    size: 18,
    color: '#9fdcff',
    font: FONT_BODY,
    weight: 700
  });
  drawText(`МОНЕТ В КОПИЛКЕ: ${coins}`, W / 2, 496, {
    size: 18,
    color: '#ffd166',
    font: FONT_BODY,
    weight: 700
  });

  drawButton('playAgain', W / 2 - 200, 522, 400, 78, 'ИГРАТЬ СНОВА', { size: 30, pulse: true });
  drawText('25 планет уничтожено. 1 очень злой босс наказан. Малыш — герой.', W / 2, 638, {
    size: 15,
    color: 'rgba(220,210,255,0.65)',
    font: FONT_BODY,
    weight: 700
  });
  ctx.restore();
}

/* ---------- Главный рендер ---------- */
function render() {
  uiButtons = [];
  ctx.clearRect(0, 0, W, H);
  drawBackground();

  if (state === 'loading') {
    drawLoading();
    canvas.style.cursor = 'default';
    return;
  }

  if (state === 'menu') {
    drawMenu();
    canvas.style.cursor = 'pointer';
    return;
  }

  ctx.save();
  if (shake > 0) {
    ctx.translate(rand(-shake, shake) * 0.55, rand(-shake, shake) * 0.55);
  }

  drawDebris();
  for (const p of planets) drawPlanet(p);
  if (boss) {
    drawBoss();
    for (const s of boss.shields) drawPlanet(s);
  }
  for (const e of enemies) drawEnemy(e);
  for (const s of ships) drawShip(s);
  drawRings();
  drawProjectiles();
  drawBaby();
  for (const b of enemyBullets) drawEnemyBullet(b);
  drawParticles();
  drawFloaters();
  drawHitMarkers();
  drawCrosshair();
  ctx.restore();

  drawVignette();

  if (flash > 0) {
    ctx.fillStyle = `rgba(${flashColor},${Math.min(0.55, flash * 0.6)})`;
    ctx.fillRect(0, 0, W, H);
  }

  drawHUD();
  drawBanner();
  drawTouchControls();

  if (state === 'levelClear') drawLevelClearOverlay();
  else if (state === 'crying') drawCryingOverlay();
  else if (state === 'won') drawWinOverlay();
  else if (state === 'paused') drawPauseOverlay();

  drawHint();

  if (state === 'playing') {
    canvas.style.cursor = isOverUIAtPointer() ? 'pointer' : 'none';
  } else {
    canvas.style.cursor = 'default';
  }
}

/* ---------- Цикл ---------- */
function frame(now) {
  let dt = (now - lastFrame) / 1000;
  lastFrame = now;
  if (!isFinite(dt) || dt < 0) dt = 0;
  dt = Math.min(dt, 0.05);
  update(dt);
  render();
  requestAnimationFrame(frame);
}

function init() {
  loadBest();
  loadProgress();
  buildBackground();
  setupInput();
  fitCanvas();
  loadAssets();
  requestAnimationFrame(frame);
}

init();
