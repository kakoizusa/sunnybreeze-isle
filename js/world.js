// 晴風嶼 — 地圖生成與世界狀態管理
window.ISLAND_WORLD = (() => {
  const D = window.ISLAND_DATA;
  const W = D.MAP_W;
  const H = D.MAP_H;

  // 地形類型
  // 0 water, 1 shallow, 2 sand, 3 grass, 4 dirt/farmable, 5 stone_path, 6 pier, 7 pond, 8 highland
  const TILE = {
    WATER: 0,
    SHALLOW: 1,
    SAND: 2,
    GRASS: 3,
    DIRT: 4,
    PATH: 5,
    PIER: 6,
    POND: 7,
    HIGHLAND: 8,
  };

  // 固定建築與互動點（座標為左上角 tile）
  const BUILDINGS = [
    { id: 'home', name: '我的小屋', x: 20, y: 12, w: 4, h: 3, type: 'home', interact: 'sleep', prompt: '休息 / 進入新的一天' },
    { id: 'shop', name: '晴風雜貨鋪', x: 26, y: 12, w: 3, h: 3, type: 'shop', interact: 'shop', prompt: '商店（買賣物品）' },
    { id: 'bench_craft', name: '木工工作台', x: 18, y: 15, w: 2, h: 1, type: 'workbench', interact: 'craft', prompt: '製作家具與升級工具' },
    { id: 'stove_cook', name: '露營料理鍋', x: 24, y: 15, w: 2, h: 1, type: 'stove', interact: 'cook', prompt: '烹飪料理' },
    { id: 'board', name: '小島布告欄', x: 21, y: 17, w: 2, h: 1, type: 'board', interact: 'projects', prompt: '公共建設與任務' },
  ];

  // 簡單雜湊噪聲（確定性）
  function hash(x, y) {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function createEmptyTiles() {
    const tiles = Array.from({ length: H }, () => Array(W).fill(TILE.WATER));
    const cx = W / 2;
    const cy = H / 2;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const dx = (x - cx) / 17.5;
        const dy = (y - cy) / 12.2;
        const wobble = Math.sin(x * 0.35) * 0.08 + Math.cos(y * 0.42) * 0.08 + (hash(x, y) - 0.5) * 0.06;
        const dist = Math.sqrt(dx * dx + dy * dy) + wobble;

        if (dist < 0.78) tiles[y][x] = TILE.GRASS;
        else if (dist < 0.91) tiles[y][x] = TILE.SAND;
        else if (dist < 1.04) tiles[y][x] = TILE.SHALLOW;
        else tiles[y][x] = TILE.WATER;
      }
    }

    // 西北礦場高地
    for (let y = 6; y <= 13; y++) {
      for (let x = 6; x <= 14; x++) {
        const d = Math.hypot((x - 10) / 4.2, (y - 9.5) / 3.4);
        if (d < 1 && tiles[y][x] === TILE.GRASS) {
          tiles[y][x] = TILE.HIGHLAND;
        }
      }
    }

    // 淡水小池塘（東側偏下）
    for (let y = 19; y <= 24; y++) {
      for (let x = 29; x <= 35; x++) {
        const d = Math.hypot((x - 32) / 3.1, (y - 21.5) / 2.4);
        if (d < 1) {
          tiles[y][x] = TILE.POND;
        }
      }
    }

    // 東北角燈塔小半島
    for (let y = 7; y <= 12; y++) {
      for (let x = 33; x <= 38; x++) {
        const d = Math.hypot((x - 35.5) / 3.0, (y - 9.5) / 2.8);
        if (d < 0.95) tiles[y][x] = TILE.GRASS;
        else if (d < 1.15 && tiles[y][x] === TILE.WATER) tiles[y][x] = TILE.SHALLOW;
      }
    }

    // 中央廣場與小徑
    for (let y = 15; y <= 18; y++) {
      for (let x = 19; x <= 26; x++) {
        tiles[y][x] = TILE.PATH;
      }
    }
    // 通往碼頭的路
    for (let y = 18; y <= 26; y++) {
      tiles[y][21] = TILE.PATH;
      tiles[y][22] = TILE.PATH;
    }
    // 通往農田的路
    for (let x = 12; x <= 19; x++) tiles[17][x] = TILE.PATH;
    // 通往礦場的路
    for (let y = 12; y <= 17; y++) tiles[y][14] = TILE.PATH;
    // 通往池塘的路
    for (let x = 26; x <= 29; x++) tiles[20][x] = TILE.PATH;
    // 通往燈塔的路
    for (let x = 26; x <= 34; x++) {
      if (tiles[13][x] !== TILE.WATER) tiles[13][x] = TILE.PATH;
    }
    tiles[12][34] = TILE.PATH;
    tiles[11][34] = TILE.PATH;

    // 農田開墾區（預設軟土）
    for (let y = 19; y <= 23; y++) {
      for (let x = 11; x <= 18; x++) {
        if (tiles[y][x] === TILE.GRASS) tiles[y][x] = TILE.DIRT;
      }
    }

    // 南方木頭釣魚碼頭
    for (let y = 26; y <= 31; y++) {
      tiles[y][21] = TILE.PIER;
      tiles[y][22] = TILE.PIER;
    }
    tiles[30][20] = TILE.PIER;
    tiles[30][23] = TILE.PIER;
    tiles[31][20] = TILE.PIER;
    tiles[31][23] = TILE.PIER;

    return tiles;
  }

  function isBuildingTile(x, y) {
    for (const b of BUILDINGS) {
      if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return b;
    }
    return null;
  }

  function isProjectReserve(x, y, completedProjects = {}) {
    for (const p of D.PROJECTS) {
      if (x >= p.tileX - 1 && x <= p.tileX + 1 && y >= p.tileY - 1 && y <= p.tileY + 1) {
        return { project: p, built: !!completedProjects[p.id] };
      }
    }
    return null;
  }

  function isWalkable(world, x, y) {
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) return false;
    const t = world.tiles[ty][tx];
    if (t === TILE.WATER || t === TILE.SHALLOW || t === TILE.POND) return false;
    if (isBuildingTile(tx, ty)) return false;

    const key = `${tx},${ty}`;
    if (world.objects[key] && world.objects[key].solid) return false;
    if (world.decor[key]) {
      const def = D.ITEMS[world.decor[key].id];
      if (def && def.solid) return false;
    }
    // 已完成的公共建築中心碰撞
    for (const p of D.PROJECTS) {
      if (world.projects[p.id]) {
        if (Math.abs(tx - p.tileX) <= 0 && Math.abs(ty - p.tileY) <= 0) return false;
      }
    }
    return true;
  }

  function canPlaceDecor(world, tx, ty) {
    if (tx < 1 || ty < 1 || tx >= W - 1 || ty >= H - 1) return false;
    const t = world.tiles[ty][tx];
    if (t === TILE.WATER || t === TILE.SHALLOW || t === TILE.POND || t === TILE.PIER) return false;
    if (isBuildingTile(tx, ty)) return false;
    if (isProjectReserve(tx, ty, world.projects)) return false;
    const key = `${tx},${ty}`;
    if (world.objects[key] || world.decor[key] || world.crops[key]) return false;
    return true;
  }

  // 生成新資源（開局或每天刷新）
  function populateDailyResources(world, isInitial = false) {
    const objs = world.objects;

    for (let y = 3; y < H - 3; y++) {
      for (let x = 3; x < W - 3; x++) {
        const key = `${x},${y}`;
        if (objs[key] || world.decor[key] || world.crops[key]) continue;
        if (isBuildingTile(x, y)) continue;
        if (isProjectReserve(x, y, world.projects)) continue;
        // 避免堵住小屋門口和主幹道
        const t = world.tiles[y][x];
        if (t === TILE.PATH || t === TILE.PIER || t === TILE.DIRT) continue;
        if (Math.abs(x - 22) <= 2 && Math.abs(y - 16) <= 2) continue;

        const r = Math.random();

        // 森林與果樹
        if (t === TILE.GRASS) {
          const treeChance = isInitial ? 0.095 : 0.012;
          if (r < treeChance) {
            const types = ['oak', 'apple', 'orange', 'hardwood'];
            const type = types[Math.floor(Math.random() * types.length)];
            objs[key] = { kind: 'tree', type, hp: type === 'hardwood' ? 4 : 3, hasFruit: type === 'apple' || type === 'orange', solid: true };
            continue;
          }
          // 漿果灌木
          if (r < treeChance + (isInitial ? 0.025 : 0.008)) {
            objs[key] = { kind: 'bush', hasFruit: true, hp: 1, solid: false };
            continue;
          }
          // 野花 / 蘑菇 / 雜草
          if (r < treeChance + (isInitial ? 0.085 : 0.025)) {
            const roll = Math.random();
            if (roll < 0.45) objs[key] = { kind: 'pickup', item: 'flower', qty: 1, solid: false };
            else if (roll < 0.68 && (world.weather === 'rain' || isInitial)) objs[key] = { kind: 'pickup', item: 'mushroom', qty: 1, solid: false };
            else if (roll < 0.85) objs[key] = { kind: 'pickup', item: 'fiber', qty: 1, solid: false };
            else objs[key] = { kind: 'pickup', item: 'honey', qty: 1, solid: false };
            continue;
          }
          // 零星小石頭
          if (isInitial && r < 0.21) {
            objs[key] = { kind: 'rock', type: 'stone', hp: 2, solid: true };
          }
        }

        // 高地礦場
        if (t === TILE.HIGHLAND) {
          const rockChance = isInitial ? 0.34 : 0.14;
          if (r < rockChance) {
            const roll = Math.random();
            let type = 'stone';
            let hp = 2;
            if (roll > 0.90) { type = 'crystal'; hp = 4; }
            else if (roll > 0.72) { type = 'gold_ore'; hp = 4; }
            else if (roll > 0.42) { type = 'iron'; hp = 3; }
            objs[key] = { kind: 'rock', type, hp, solid: true };
          }
        }

        // 沙灘貝殼、珊瑚、珍珠、椰子樹
        if (t === TILE.SAND) {
          if (isInitial && r < 0.045) {
            objs[key] = { kind: 'tree', type: 'palm', hp: 3, hasFruit: true, solid: true };
          } else if (r < (isInitial ? 0.11 : 0.055)) {
            const roll = Math.random();
            const item = roll > 0.93 ? 'pearl' : roll > 0.72 ? 'coral' : 'shell';
            objs[key] = { kind: 'pickup', item, qty: 1, solid: false };
          }
        }
      }
    }

    // 確保每天有 2–3 個閃閃發光的藏寶挖掘點
    const existingSpots = Object.values(world.objects).filter(o => o.kind === 'treasure').length;
    let toAdd = Math.max(0, 3 - existingSpots);
    let tries = 0;
    while (toAdd > 0 && tries < 200) {
      tries++;
      const x = 4 + Math.floor(Math.random() * (W - 8));
      const y = 4 + Math.floor(Math.random() * (H - 8));
      const key = `${x},${y}`;
      const t = world.tiles[y][x];
      if ((t === TILE.SAND || t === TILE.GRASS) && !objs[key] && !world.decor[key] && !isBuildingTile(x, y)) {
        objs[key] = { kind: 'treasure', solid: false };
        toAdd--;
      }
    }
  }

  function spawnBugs(world, isNight) {
    world.bugs = [];
    const season = D.SEASONS[world.seasonIndex].id;
    const pool = Object.entries(D.ITEMS).filter(([, v]) => {
      if (v.cat !== 'bug') return false;
      if (!v.seasons.includes(season)) return false;
      if (v.nightOnly && !isNight) return false;
      if (!v.nightOnly && isNight && v.rarity === 'common') return Math.random() < 0.25;
      return true;
    });
    if (pool.length === 0) return;

    const count = 10;
    for (let i = 0; i < count; i++) {
      let tries = 0;
      while (tries++ < 50) {
        const tx = 5 + Math.floor(Math.random() * (W - 10));
        const ty = 5 + Math.floor(Math.random() * (H - 10));
        const t = world.tiles[ty][tx];
        if (t === TILE.GRASS || t === TILE.HIGHLAND || t === TILE.PATH) {
          // 稀有權重
          let chosen = pool[Math.floor(Math.random() * pool.length)];
          if (chosen[1].rarity === 'legend' && Math.random() < 0.65) {
            chosen = pool.find(([, v]) => v.rarity === 'common') || chosen;
          }
          world.bugs.push({
            id: chosen[0],
            x: tx + 0.5,
            y: ty + 0.5,
            homeX: tx + 0.5,
            homeY: ty + 0.5,
            vx: 0,
            vy: 0,
            timer: Math.random() * 2,
            phase: Math.random() * Math.PI * 2,
          });
          break;
        }
      }
    }
  }

  function createNewWorld() {
    const tiles = createEmptyTiles();
    const world = {
      tiles,
      day: 1,
      seasonIndex: 0,
      year: 1,
      timeMinutes: 8 * 60, // 08:00
      weather: 'sunny',
      objects: {},
      tilled: {},   // "x,y": { watered: bool }
      crops: {},    // "x,y": { cropId, stageDays }
      decor: {},    // "x,y": { id }
      projects: {}, // projectId: true
      bugs: [],
      npcs: D.NPCS.map(n => ({
        id: n.id,
        x: n.home.x + 0.5,
        y: n.home.y + 0.5,
        targetX: n.home.x + 0.5,
        targetY: n.home.y + 0.5,
        waitTimer: 1 + Math.random() * 3,
        dir: 'down',
        friendship: 0,
        talkedToday: false,
        giftedToday: false,
        quest: null,
        questDoneToday: false,
      })),
    };

    // 預設幾個小島溫馨開局擺設
    world.decor['19,16'] = { id: 'decor_lamp' };
    world.decor['25,16'] = { id: 'decor_lamp' };
    world.decor['20,19'] = { id: 'decor_flowerbed' };
    world.decor['23,19'] = { id: 'decor_flowerbed' };
    world.decor['20,25'] = { id: 'decor_bench' };
    world.decor['23,25'] = { id: 'decor_campfire' };
    world.decor['15,19'] = { id: 'decor_scarecrow' };

    // 預設兩株快熟的白蘿蔔讓新手馬上有成就感
    world.tilled['13,20'] = { watered: true };
    world.crops['13,20'] = { cropId: 'turnip', stageDays: 1 };
    world.tilled['14,20'] = { watered: true };
    world.crops['14,20'] = { cropId: 'turnip', stageDays: 2 };

    populateDailyResources(world, true);
    spawnBugs(world, false);
    assignDailyQuests(world);
    return world;
  }

  function assignDailyQuests(world) {
    world.npcs.forEach(npc => {
      npc.talkedToday = false;
      npc.giftedToday = false;
      npc.questDoneToday = false;
      if (!npc.quest && Math.random() < 0.72) {
        const def = D.NPCS.find(x => x.id === npc.id);
        const q = def.questPool[Math.floor(Math.random() * def.questPool.length)];
        npc.quest = { ...q };
      }
    });
  }

  function isWaterTile(world, tx, ty) {
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) return null;
    const t = world.tiles[ty][tx];
    if (t === TILE.WATER || t === TILE.SHALLOW) return 'sea';
    if (t === TILE.POND) return 'pond';
    return null;
  }

  return {
    TILE, BUILDINGS,
    createNewWorld, populateDailyResources, spawnBugs, assignDailyQuests,
    isWalkable, isBuildingTile, isProjectReserve, canPlaceDecor, isWaterTile,
  };
})();
