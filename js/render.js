// 晴風嶼 — 16-bit 像素風 Canvas 渲染引擎
window.ISLAND_RENDER = (() => {
  const D = window.ISLAND_DATA;
  const W = window.ISLAND_WORLD;
  const G = window.ISLAND_GAME;
  const SP = window.ISLAND_SPRITES;
  const TS = D.TILE_SIZE; // 48px = 16px × 3 像素縮放
  const PX = 3; // 每個邏輯像素 = 3 螢幕像素

  let canvas = null;
  let ctx = null;
  let camX = 0;
  let camY = 0;
  let viewW = 0;
  let viewH = 0;
  let initialized = false;

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    resize();
    window.addEventListener('resize', resize);
    initialized = true;
  }

  function resize() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${viewH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }

  function screenToTile(sx, sy) {
    const wx = sx + camX;
    const wy = sy + camY;
    return { x: Math.floor(wx / TS), y: Math.floor(wy / TS) };
  }

  function drawPixelBox(x, y, w, h, fill, border = '#2e221b') {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    ctx.fillStyle = border;
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }

  function drawTag(cx, y, text, color = '#fff', bg = 'rgba(38,28,22,0.86)') {
    ctx.font = 'bold 11px "DotGothic16", "Noto Sans TC", monospace';
    const w = Math.ceil(ctx.measureText(text).width) + 12;
    const h = 18;
    const x = Math.round(cx - w / 2);
    const ry = Math.round(y);
    ctx.fillStyle = '#1b1410';
    ctx.fillRect(x - 2, ry - 2, w + 4, h + 4);
    ctx.fillStyle = bg;
    ctx.fillRect(x, ry, w, h);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, Math.round(cx), ry + 13);
  }

  function drawTile(tx, ty, world, season, t) {
    const tile = world.tiles[ty][tx];
    const px = tx * TS;
    const py = ty * TS;
    const hash = Math.abs((tx * 73856093) ^ (ty * 19349663)) & 3;
    const animFrame = Math.floor(t * 2 + (tx + ty) * 0.3) % 2;

    let spr;
    if (tile === W.TILE.WATER) spr = SP.getTile('water', season.id, animFrame);
    else if (tile === W.TILE.SHALLOW) spr = SP.getTile('shallow', season.id, animFrame);
    else if (tile === W.TILE.POND) spr = SP.getTile('pond', season.id, animFrame);
    else if (tile === W.TILE.SAND) spr = SP.getTile('sand', season.id, hash);
    else if (tile === W.TILE.HIGHLAND) spr = SP.getTile('highland', season.id, hash);
    else if (tile === W.TILE.PATH) spr = SP.getTile('path', season.id, 0);
    else if (tile === W.TILE.PIER) spr = SP.getTile('pier', season.id, 0);
    else if (tile === W.TILE.DIRT) spr = SP.getTile('dirt', season.id, hash);
    else spr = SP.getTile('grass', season.id, hash);

    ctx.drawImage(spr, px, py, TS, TS);

    // 像素海浪白邊（淺水鄰接沙地/草地時自動加上）
    if (tile === W.TILE.SHALLOW || tile === W.TILE.POND) {
      const foamShift = Math.floor(Math.sin(t * 3 + tx + ty) * 1.2) * PX;
      const isLand = (nx, ny) => {
        if (nx < 0 || ny < 0 || nx >= D.MAP_W || ny >= D.MAP_H) return false;
        const nt = world.tiles[ny][nx];
        return nt !== W.TILE.WATER && nt !== W.TILE.SHALLOW && nt !== W.TILE.POND && nt !== W.TILE.PIER;
      };
      ctx.fillStyle = 'rgba(235,252,255,0.78)';
      if (isLand(tx, ty - 1)) ctx.fillRect(px, py + foamShift + PX, TS, PX);
      if (isLand(tx, ty + 1)) ctx.fillRect(px, py + TS - PX * 2 - foamShift, TS, PX);
      if (isLand(tx - 1, ty)) ctx.fillRect(px + PX, py, PX, TS);
      if (isLand(tx + 1, ty)) ctx.fillRect(px + TS - PX * 2, py, PX, TS);
    }

    // 像素高地懸崖陰影邊緣
    if (tile === W.TILE.HIGHLAND && ty + 1 < D.MAP_H && world.tiles[ty + 1][tx] !== W.TILE.HIGHLAND) {
      ctx.fillStyle = '#524b45';
      ctx.fillRect(px, py + TS - PX * 2, TS, PX * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(px, py + TS, TS, PX);
    }

    // 池塘荷葉點綴
    if (tile === W.TILE.POND && hash === 0 && (tx * 3 + ty) % 5 === 0) {
      const bob = Math.round(Math.sin(t * 2 + tx)) * PX;
      ctx.fillStyle = '#2e7d32';
      ctx.fillRect(px + 12, py + 15 + bob, 21, 15);
      ctx.fillStyle = '#5cb85c';
      ctx.fillRect(px + 15, py + 12 + bob, 15, 15);
      if ((tx + ty) % 2 === 0) {
        ctx.fillStyle = '#f8bbd0';
        ctx.fillRect(px + 18, py + 15 + bob, 6, 6);
      }
    }

    // 翻土農地
    const tilled = world.tilled[`${tx},${ty}`];
    if (tilled) {
      ctx.drawImage(SP.getTile(tilled.watered ? 'tilled_wet' : 'tilled_dry', season.id, 0), px, py, TS, TS);
    }
  }

  function drawBuilding(b, t) {
    const px = b.x * TS;
    const py = b.y * TS;
    const bw = b.w * TS;
    const bh = b.h * TS;

    if (b.type === 'home' || b.type === 'shop') {
      // 像素陰影
      ctx.fillStyle = 'rgba(20,14,10,0.24)';
      ctx.fillRect(px + 9, py + bh - 6, bw - 18, 12);
      const spr = SP.getBuilding(b.type, G.isNight());
      ctx.drawImage(spr, px, py - 12, bw, bh + 12);

      if (b.type === 'home') {
        // 像素炊煙
        for (let i = 0; i < 2; i++) {
          const lift = Math.floor(((t * 14 + i * 16) % 30) / PX) * PX;
          ctx.fillStyle = `rgba(255,255,255,${0.7 - lift / 48})`;
          ctx.fillRect(px + bw - 54 + (i * 3), py - 24 - lift, 9 + (lift > 12 ? 3 : 0), 9);
        }
        drawTag(px + bw / 2, py - 30, '🏠 我的小屋', '#ffe082');
      } else {
        drawTag(px + bw / 2, py - 26, '🏪 晴風雜貨鋪', '#80f0e6');
      }
    } else if (b.type === 'workbench') {
      drawPixelBox(px + 6, py + 12, bw - 12, bh - 15, '#b88454', '#3e2723');
      ctx.fillStyle = '#d49d6a'; ctx.fillRect(px + 9, py + 15, bw - 18, 6);
      ctx.fillStyle = '#78909c'; ctx.fillRect(px + 18, py + 18, 15, 9);
      ctx.fillStyle = '#5d4037'; ctx.fillRect(px + 24, py + 24, 3, 12);
      ctx.fillStyle = '#8d5b3e'; ctx.fillRect(px + 48, py + 18, 24, 9);
      drawTag(px + bw / 2, py - 18, '🔨 工作台');
    } else if (b.type === 'stove') {
      const f = Math.floor(t * 5) % 2;
      drawPixelBox(px + 15, py + 12, bw - 30, bh - 15, '#455a64', '#263238');
      ctx.fillStyle = f ? '#ff9800' : '#ffeb3b';
      ctx.fillRect(px + bw / 2 - 9, py + bh - 12, 18, 9);
      ctx.fillStyle = '#263238'; ctx.fillRect(px + bw / 2 - 15, py + 9, 30, 18);
      ctx.fillStyle = '#ffca28'; ctx.fillRect(px + bw / 2 - 12, py + 12, 24, 6);
      // 像素蒸氣
      const lift = Math.floor((t * 10) % 15 / PX) * PX;
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(px + bw / 2 - 6, py - lift, 6, 6);
      ctx.fillRect(px + bw / 2 + 6, py - 3 - lift, 6, 6);
      drawTag(px + bw / 2, py - 24, '🍲 料理鍋');
    } else if (b.type === 'board') {
      ctx.fillStyle = '#4e342e';
      ctx.fillRect(px + 12, py + 9, 9, 36);
      ctx.fillRect(px + bw - 21, py + 9, 9, 36);
      drawPixelBox(px + 6, py - 6, bw - 12, 33, '#d7b48a', '#3e2723');
      ctx.fillStyle = '#fff8e1'; ctx.fillRect(px + 15, py + 3, 21, 15);
      ctx.fillStyle = '#ffccbc'; ctx.fillRect(px + 42, py + 6, 24, 15);
      ctx.fillStyle = '#e53935'; ctx.fillRect(px + 24, py, 6, 6);
      drawTag(px + bw / 2, py - 28, '📋 建設/公告');
    }
  }

  function drawProject(p, built, t) {
    const px = Math.round(p.tileX * TS + TS / 2);
    const py = Math.round(p.tileY * TS + TS / 2);

    if (!built) {
      // 像素虛線施工區
      ctx.strokeStyle = (Math.floor(t * 2) % 2 === 0) ? '#ffe082' : '#f5b942';
      ctx.lineWidth = PX;
      ctx.strokeRect(px - 24, py - 24, 48, 48);
      ctx.fillStyle = 'rgba(255,224,130,0.16)';
      ctx.fillRect(px - 24, py - 24, 48, 48);
      drawPixelBox(px - 12, py - 9, 24, 18, '#b88454', '#3e2723');
      ctx.fillStyle = '#ffe082'; ctx.fillRect(px - 6, py - 3, 12, 6);
      drawTag(px, py - 46, `🚧 ${p.name}`, '#ffe082');
      return;
    }

    if (p.id === 'lighthouse') {
      // 燈塔陰影
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(px - 27, py + 12, 54, 12);
      // 紅白像素條紋塔身
      const bands = [
        [-21, 0, 42, 18, '#eceff1'],
        [-18, -18, 36, 18, '#e53935'],
        [-15, -36, 30, 18, '#eceff1'],
        [-15, -54, 30, 18, '#e53935'],
        [-12, -72, 24, 18, '#fff59d'],
      ];
      bands.forEach(([ox, oy, w, h, col]) => {
        drawPixelBox(px + ox, py + oy, w, h, col, '#263238');
      });
      // 塔頂
      drawPixelBox(px - 15, py - 84, 30, 12, '#c62828', '#263238');
      drawPixelBox(px - 9, py - 93, 18, 9, '#c62828', '#263238');
      // 旋轉光束
      if (G.isNight()) {
        ctx.save();
        ctx.translate(px, py - 63);
        ctx.rotate(t * 0.75);
        const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, 220);
        grad.addColorStop(0, 'rgba(255,245,157,0.5)');
        grad.addColorStop(1, 'rgba(255,245,157,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 220, -0.22, 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      drawTag(px, py - 116, '🗼 海角燈塔', '#ffe082');
    } else if (p.id === 'windmill') {
      drawPixelBox(px - 21, py - 15, 42, 33, '#a1887f', '#3e2723');
      drawPixelBox(px - 15, py - 48, 30, 33, '#b89f96', '#3e2723');
      drawPixelBox(px - 15, py - 57, 30, 12, '#5d4037', '#2e221b');
      // 旋轉像素風車扇葉
      ctx.save();
      ctx.translate(px, py - 42);
      ctx.rotate(Math.round(t * 6) / 6);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#3e2723'; ctx.fillRect(-3, 0, 6, 48);
        ctx.fillStyle = '#fff8e1'; ctx.fillRect(3, 12, 15, 33);
        ctx.fillStyle = '#e8cfa9'; ctx.fillRect(3, 21, 15, 3); ctx.fillRect(3, 33, 15, 3);
      }
      ctx.fillStyle = '#ffd54f'; ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();
      drawTag(px, py - 86, '🌬️ 風車廣場', '#ffe082');
    } else if (p.id === 'hotspring') {
      drawPixelBox(px - 42, py - 24, 84, 48, '#78909c', '#263238');
      drawPixelBox(px - 36, py - 18, 72, 36, '#4dd0e1', '#00695c');
      ctx.fillStyle = '#b2ebf2';
      ctx.fillRect(px - 27, py - 9, 18, 6);
      ctx.fillRect(px + 9, py + 6, 18, 6);
      for (let i = 0; i < 3; i++) {
        const lift = Math.floor(((t * 14 + i * 11) % 27) / PX) * PX;
        ctx.fillStyle = `rgba(255,255,255,${0.7 - lift / 42})`;
        ctx.fillRect(px - 24 + i * 21, py - 12 - lift, 9, 9);
      }
      drawTag(px, py - 46, '♨️ 山間溫泉', '#80f0ff');
    } else if (p.id === 'market') {
      [[-36, '#ffca28'], [0, '#e53935'], [36, '#42a5f5']].forEach(([ox, col]) => {
        drawPixelBox(px + ox - 15, py - 18, 30, 15, col, '#2e221b');
        drawPixelBox(px + ox - 12, py - 3, 24, 15, '#b88454', '#3e2723');
      });
      drawTag(px, py - 42, '🎪 海島市集', '#ffe082');
    }
  }

  function drawWorldObject(tx, ty, obj, season, t) {
    const px = tx * TS;
    const py = ty * TS;

    if (obj.kind === 'tree') {
      const sway = Math.round(Math.sin(t * 1.4 + tx * 0.7)) * (obj.type === 'palm' ? 2 : 1);
      // 像素陰影
      ctx.fillStyle = 'rgba(20,14,10,0.22)';
      ctx.fillRect(px + 3, py + TS - 12, TS - 6, 12);
      const spr = SP.getTree(obj.type, season.id, obj.hasFruit);
      const sw = spr.width * PX;
      const sh = spr.height * PX;
      ctx.drawImage(spr, Math.round(px + TS / 2 - sw / 2 + sway), Math.round(py + TS - sh + 3), sw, sh);
      return;
    }

    if (obj.kind === 'bush') {
      ctx.fillStyle = 'rgba(20,14,10,0.18)';
      ctx.fillRect(px + 6, py + TS - 12, TS - 12, 9);
      const spr = SP.getBush(season.id, obj.hasFruit);
      ctx.drawImage(spr, px, py + 6, spr.width * PX, spr.height * PX);
      return;
    }

    if (obj.kind === 'rock') {
      ctx.fillStyle = 'rgba(20,14,10,0.22)';
      ctx.fillRect(px + 6, py + TS - 12, TS - 12, 9);
      const spr = SP.getRock(obj.type);
      ctx.drawImage(spr, px, py + 9, spr.width * PX, spr.height * PX);
      return;
    }

    if (obj.kind === 'treasure') {
      const show = Math.floor(t * 4) % 2 === 0;
      const spr = SP.getPickup('treasure');
      ctx.globalAlpha = show ? 1 : 0.45;
      ctx.drawImage(spr, px + 9, py + 12, spr.width * PX, spr.height * PX);
      ctx.globalAlpha = 1;
      if (show) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(px + 21, py + 3, 6, 6);
      }
      return;
    }

    if (obj.kind === 'pickup') {
      const bob = Math.round(Math.sin(t * 3 + tx + ty)) * PX;
      const spr = SP.getPickup(obj.item);
      ctx.fillStyle = 'rgba(20,14,10,0.16)';
      ctx.fillRect(px + 12, py + TS - 12, 24, 6);
      ctx.drawImage(spr, px + 9, py + 15 + bob, spr.width * PX, spr.height * PX);
    }
  }

  function drawCrop(tx, ty, crop, t) {
    const px = tx * TS;
    const py = ty * TS;
    const def = D.CROPS[crop.cropId];
    const ratio = Math.min(1, crop.stageDays / def.days);
    const stage = ratio < 0.34 ? 0 : ratio < 1 ? 1 : 2;
    const spr = SP.getCrop(crop.cropId, stage);
    const bob = stage === 2 && Math.floor(t * 3) % 2 === 0 ? -PX : 0;

    if (stage === 2) {
      ctx.fillStyle = 'rgba(255,245,120,0.35)';
      ctx.fillRect(px + 6, py + 6, TS - 12, TS - 12);
    }
    ctx.drawImage(spr, px, py + 12 + bob, spr.width * PX, spr.height * PX);
  }

  function drawDecor(tx, ty, decor, t) {
    const px = tx * TS;
    const py = ty * TS;
    const frame = Math.floor(t * 4 + tx) % 2;
    const spr = SP.getDecor(decor.id, frame);
    ctx.fillStyle = 'rgba(20,14,10,0.18)';
    ctx.fillRect(px + 6, py + TS - 12, TS - 12, 9);
    const sh = spr.height * PX;
    ctx.drawImage(spr, px, py + TS - sh, spr.width * PX, sh);
  }

  function drawChar(id, x, y, opts) {
    const px = Math.round(x * TS);
    const py = Math.round(y * TS);
    const frameIdx = opts.moving ? Math.floor(opts.walkFrame * 0.6) % 2 : 0;
    const spr = SP.getCharFrame(id, opts.dir, frameIdx);
    const sw = spr.width * PX;
    const sh = spr.height * PX;
    const bob = opts.moving && frameIdx === 1 ? -PX : 0;

    // 像素腳影
    ctx.fillStyle = 'rgba(20,14,10,0.28)';
    ctx.fillRect(px - 15, py + 3, 30, 9);

    ctx.drawImage(spr, Math.round(px - sw / 2), Math.round(py - sh + 12 + bob), sw, sh);

    if (opts.label) {
      drawTag(px, py - sh - 8 + bob, opts.label, '#fff');
    }
    if (opts.questIcon) {
      const qBob = Math.round(Math.sin(opts.t * 6)) * PX;
      const isReady = opts.questIcon === '❓';
      drawPixelBox(px - 9, py - sh - 32 + qBob, 18, 18, isReady ? '#ffca28' : '#ff5252', '#2e221b');
      ctx.fillStyle = '#2e221b';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(isReady ? '?' : '!', px, py - sh - 18 + qBob);
    }
  }

  function render() {
    if (!initialized) return;
    const state = G.getState();
    if (!state) return;

    ctx.imageSmoothingEnabled = false;

    const world = state.world;
    const player = state.player;
    const season = G.getCurrentSeason();
    const t = G.getGameTime();
    const shake = G.getScreenShake();

    // 平滑攝影機並對齊整數像素
    const targetCamX = player.x * TS - viewW / 2;
    const targetCamY = player.y * TS - viewH / 2;
    const maxCamX = D.MAP_W * TS - viewW;
    const maxCamY = D.MAP_H * TS - viewH;
    camX += (Math.max(0, Math.min(maxCamX, targetCamX)) - camX) * 0.16;
    camY += (Math.max(0, Math.min(maxCamY, targetCamY)) - camY) * 0.16;
    if (D.MAP_W * TS < viewW) camX = (D.MAP_W * TS - viewW) / 2;
    if (D.MAP_H * TS < viewH) camY = (D.MAP_H * TS - viewH) / 2;

    const sx = shake > 0 ? Math.round((Math.random() - 0.5) * 3) * PX : 0;
    const sy = shake > 0 ? Math.round((Math.random() - 0.5) * 3) * PX : 0;

    ctx.fillStyle = '#1b78a8';
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.save();
    ctx.translate(-Math.round(camX) + sx, -Math.round(camY) + sy);

    const startX = Math.max(0, Math.floor(camX / TS) - 1);
    const endX = Math.min(D.MAP_W - 1, Math.ceil((camX + viewW) / TS) + 1);
    const startY = Math.max(0, Math.floor(camY / TS) - 1);
    const endY = Math.min(D.MAP_H - 1, Math.ceil((camY + viewH) / TS) + 1);

    // 1. 地面
    for (let y = startY; y <= endY; y++) {
      for (let x = startX; x <= endX; x++) {
        drawTile(x, y, world, season, t);
      }
    }

    // 2. 像素目標格框（四角括號）
    const targetTile = G.getHoverTile() || G.getFacingTile();
    if (targetTile && targetTile.x >= 0 && targetTile.y >= 0 && targetTile.x < D.MAP_W && targetTile.y < D.MAP_H) {
      const gx = targetTile.x * TS;
      const gy = targetTile.y * TS;
      if (player.mode === 'decor') {
        const ok = W.canPlaceDecor(world, targetTile.x, targetTile.y);
        ctx.fillStyle = ok ? 'rgba(102,187,106,0.35)' : 'rgba(239,83,80,0.4)';
        ctx.fillRect(gx, gy, TS, TS);
        ctx.strokeStyle = ok ? '#2e7d32' : '#c62828';
        ctx.lineWidth = PX;
        ctx.strokeRect(gx + 2, gy + 2, TS - 4, TS - 4);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        const L = 9;
        // 左上 / 右上 / 左下 / 右下像素括號
        ctx.fillRect(gx, gy, L, PX); ctx.fillRect(gx, gy, PX, L);
        ctx.fillRect(gx + TS - L, gy, L, PX); ctx.fillRect(gx + TS - PX, gy, PX, L);
        ctx.fillRect(gx, gy + TS - PX, L, PX); ctx.fillRect(gx, gy + TS - L, PX, L);
        ctx.fillRect(gx + TS - L, gy + TS - PX, L, PX); ctx.fillRect(gx + TS - PX, gy + TS - L, PX, L);
      }
    }

    // 3. Y 排序繪製物
    const drawables = [];
    for (const b of W.BUILDINGS) {
      drawables.push({ sortY: b.y + b.h, draw: () => drawBuilding(b, t) });
    }
    for (const p of D.PROJECTS) {
      drawables.push({ sortY: p.tileY + 0.8, draw: () => drawProject(p, !!world.projects[p.id], t) });
    }
    for (const [key, obj] of Object.entries(world.objects)) {
      const [ox, oy] = key.split(',').map(Number);
      if (ox < startX - 1 || ox > endX + 1 || oy < startY - 1 || oy > endY + 1) continue;
      drawables.push({ sortY: oy + 0.85, draw: () => drawWorldObject(ox, oy, obj, season, t) });
    }
    for (const [key, crop] of Object.entries(world.crops)) {
      const [cx, cy] = key.split(',').map(Number);
      drawables.push({ sortY: cy + 0.7, draw: () => drawCrop(cx, cy, crop, t) });
    }
    for (const [key, dec] of Object.entries(world.decor)) {
      const [dx, dy] = key.split(',').map(Number);
      drawables.push({ sortY: dy + 0.8, draw: () => drawDecor(dx, dy, dec, t) });
    }
    for (const npc of world.npcs) {
      const def = D.NPCS.find(n => n.id === npc.id);
      const qIcon = npc.quest ? (G.hasItem(npc.quest.item, npc.quest.qty) ? '❓' : '❗') : null;
      drawables.push({
        sortY: npc.y + 0.25,
        draw: () => drawChar(npc.id, npc.x, npc.y, {
          dir: npc.dir, moving: false, walkFrame: 0, t, label: def.name, questIcon: qIcon,
        }),
      });
    }
    drawables.push({
      sortY: player.y + 0.25,
      draw: () => drawChar('player', player.x, player.y, {
        dir: player.dir, moving: player.moving, walkFrame: player.walkFrame, t,
      }),
    });

    drawables.sort((a, b) => a.sortY - b.sortY);
    for (const d of drawables) d.draw();

    // 4. 揮動工具圖示
    const swing = G.getActionSwing();
    if (swing > 0 && player.mode === 'tool') {
      const toolDef = D.TOOLS[player.selectedSlot];
      if (toolDef) {
        const f = G.getFacingTile();
        ctx.save();
        ctx.translate((f.x + 0.5) * TS, (f.y + 0.4) * TS);
        ctx.rotate((swing - 0.11) * 8);
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(toolDef.icon, 0, 8);
        ctx.restore();
      }
    }

    // 5. 昆蟲（像素翅膀閃動）
    for (const b of world.bugs) {
      const def = D.ITEMS[b.id];
      const bx = Math.round(b.x * TS);
      const by = Math.round(b.y * TS + Math.sin(b.phase) * 3);
      if (b.id === 'firefly') {
        const glow = Math.floor(t * 4 + b.phase) % 2 === 0;
        ctx.fillStyle = glow ? 'rgba(255,245,100,0.45)' : 'rgba(255,245,100,0.2)';
        ctx.fillRect(bx - 12, by - 15, 24, 24);
        ctx.fillStyle = '#fff59d';
        ctx.fillRect(bx - 3, by - 6, 6, 6);
      } else {
        ctx.font = '16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(def.icon, bx, by);
      }
    }

    // 6. 釣魚線與像素浮標
    const fishing = G.getFishing();
    if (fishing.active) {
      const bx = Math.round(fishing.bobberX * TS);
      const by = Math.round(fishing.bobberY * TS + (fishing.phase === 'bite' ? Math.sin(t * 25) * 4 : Math.sin(t * 3) * 2));
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(Math.round(player.x * TS), Math.round(player.y * TS - 24));
      ctx.lineTo(bx, by);
      ctx.stroke();
      const ring = Math.floor(((t * 16) % 18) / PX) * PX;
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.strokeRect(bx - 6 - ring / 2, by - 6 - ring / 2, 12 + ring, 12 + ring);
      drawPixelBox(bx - 4, by - 4, 8, 8, fishing.phase === 'bite' ? '#ff1744' : '#ef5350', '#263238');
      ctx.fillStyle = '#fff'; ctx.fillRect(bx - 4, by - 4, 8, 3);
    }

    // 7. 方形像素粒子與煙火
    for (const pt of G.getParticles()) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      const ps = Math.max(3, Math.round(pt.size / PX) * PX);
      ctx.fillRect(Math.round(pt.x * TS), Math.round(pt.y * TS), ps, ps);
    }
    for (const f of G.getFireworks()) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.fillRect(Math.round(f.x * TS), Math.round(f.y * TS), 6, 6);
    }
    ctx.globalAlpha = 1;

    // 8. 浮動文字
    for (const ft of G.getFloatTexts()) {
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / 0.4));
      ctx.font = 'bold 13px "DotGothic16", "Noto Sans TC", monospace';
      ctx.textAlign = 'center';
      const fx = Math.round(ft.x * TS);
      const fy = Math.round(ft.y * TS);
      ctx.fillStyle = '#1b1410';
      ctx.fillText(ft.text, fx + 2, fy + 2);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, fx, fy);
    }
    ctx.globalAlpha = 1;

    // 9. 互動提示
    const nearby = G.findNearbyInteractable();
    if (nearby && !fishing.active && !G.isPaused()) {
      drawTag(player.x * TS, player.y * TS - 76, `[E] ${nearby.prompt}`, '#ffe082');
    }

    ctx.restore();

    // 10. 晝夜光影與暖色點燈
    const mins = world.timeMinutes;
    let darkness = 0;
    let tint = 'rgba(18, 28, 56,';
    if (mins >= 17 * 60 && mins < 19.5 * 60) {
      const p = (mins - 17 * 60) / (2.5 * 60);
      darkness = p * 0.34;
      tint = 'rgba(110, 52, 58,';
    } else if (mins >= 19.5 * 60) {
      darkness = Math.min(0.48, 0.34 + ((mins - 19.5 * 60) / 120) * 0.14);
    } else if (mins < 6.5 * 60) {
      darkness = 0.42 * (1 - mins / (6.5 * 60));
    }

    if (darkness > 0.02) {
      ctx.fillStyle = `${tint}${darkness.toFixed(3)})`;
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const [key, dec] of Object.entries(world.decor)) {
        if (D.ITEMS[dec.id]?.light) {
          const [dx, dy] = key.split(',').map(Number);
          const lx = Math.round((dx + 0.5) * TS - camX);
          const ly = Math.round((dy + 0.5) * TS - camY);
          // 階梯狀像素光暈
          ctx.fillStyle = 'rgba(255,190,80,0.09)';
          ctx.fillRect(lx - 72, ly - 72, 144, 144);
          ctx.fillStyle = 'rgba(255,214,110,0.14)';
          ctx.fillRect(lx - 45, ly - 45, 90, 90);
          ctx.fillStyle = 'rgba(255,235,150,0.2)';
          ctx.fillRect(lx - 21, ly - 21, 42, 42);
        }
      }
      ctx.restore();
    } else if (season.skyTint) {
      ctx.fillStyle = season.skyTint;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    // 11. 像素彩虹
    if (world.weather === 'rainbow') {
      ctx.save();
      ctx.globalAlpha = 0.24;
      const colors = ['#ff5252', '#ffab40', '#ffee58', '#69f0ae', '#40c4ff', '#7c4dff'];
      colors.forEach((col, i) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(viewW * 0.5, viewH * 0.72, 290 - i * 6, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      });
      ctx.restore();
    }

    // 12. 像素流星
    const star = G.getShootingStar();
    if (star) {
      const sx2 = Math.round(star.x * viewW);
      const sy2 = Math.round(star.y * viewH);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = `rgba(255,245,157,${1 - i * 0.12})`;
        ctx.fillRect(sx2 - i * 9, sy2 - i * 4, 9 - i * 0.5, 6);
      }
      ctx.fillStyle = '#fff';
      ctx.fillRect(sx2, sy2, 9, 9);
    }

    // 13. 像素環境粒子（花瓣 / 落葉 / 雨 / 雪）
    for (const ap of G.getAmbient()) {
      const ax = Math.round(ap.x * viewW);
      const ay = Math.round(ap.y * viewH);
      if (world.weather === 'rain') {
        ctx.fillStyle = 'rgba(180,225,255,0.65)';
        ctx.fillRect(ax, ay, 3, 12);
        ctx.fillRect(ax - 3, ay + 9, 3, 6);
      } else if (season.particle === 'petal') {
        ctx.fillStyle = '#f8bbd0';
        ctx.fillRect(ax, ay, 6, 3);
        ctx.fillStyle = '#fce4ec';
        ctx.fillRect(ax, ay, 3, 3);
      } else if (season.particle === 'leaf') {
        ctx.fillStyle = ap.size > 5 ? '#e67332' : '#d9534f';
        ctx.fillRect(ax, ay, 6, 6);
      } else if (season.particle === 'snow') {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillRect(ax, ay, ap.size > 5 ? 6 : 3, ap.size > 5 ? 6 : 3);
      } else {
        ctx.fillStyle = `rgba(255,248,196,${0.4 + Math.sin(ap.phase) * 0.3})`;
        ctx.fillRect(ax, ay, 3, 3);
      }
    }

    // 14. 換日橫幅（像素牌匾）
    const banner = G.getDayBanner();
    if (banner) {
      const alpha = Math.min(1, banner.timer * 1.4, (3.2 - banner.timer) * 2.5);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      drawPixelBox(viewW / 2 - 190, viewH * 0.16, 380, 76, '#fff6e0', '#2e221b');
      ctx.fillStyle = '#1d8a8a';
      ctx.fillRect(viewW / 2 - 186, viewH * 0.16 + 4, 372, 4);
      ctx.fillRect(viewW / 2 - 186, viewH * 0.16 + 68, 372, 4);
      ctx.font = 'bold 20px "DotGothic16", "Noto Sans TC", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1d8a8a';
      ctx.fillText(banner.title, viewW / 2, viewH * 0.16 + 35);
      ctx.font = '14px "DotGothic16", "Noto Sans TC", monospace';
      ctx.fillStyle = '#4a3126';
      ctx.fillText(banner.sub, viewW / 2, viewH * 0.16 + 57);
      ctx.restore();
    }
  }

  return { init, resize, render, screenToTile };
})();
