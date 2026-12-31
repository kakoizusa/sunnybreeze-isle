// 晴風嶼 — 核心遊戲引擎
window.ISLAND_GAME = (() => {
  const D = window.ISLAND_DATA;
  const W = window.ISLAND_WORLD;
  const A = window.ISLAND_AUDIO;
  const SAVE_KEY = 'sunnybreeze_isle_save_v1';

  let state = null;
  let keys = {};
  let touchMove = { x: 0, y: 0 };
  let paused = false;
  let started = false;
  let rafId = null;
  let lastTs = 0;

  // 視覺效果
  const particles = [];
  const floatTexts = [];
  const ambientParticles = [];
  const fireworks = [];
  let shootingStar = null;
  let starWishCooldown = 0;
  let actionSwing = 0;
  let stepTimer = 0;
  let screenShake = 0;
  let dayBanner = null;
  let gameTimeSec = 0;
  let hoverTile = null;

  // 釣魚狀態機
  const fishing = {
    active: false,
    phase: 'idle', // casting | waiting | bite | reeling
    timer: 0,
    bobberX: 0,
    bobberY: 0,
    waterType: 'sea',
    fishId: null,
    progress: 35,
    zonePos: 30,
    zoneSize: 28,
    fishPos: 50,
    fishVel: 0,
    holding: false,
    usedBait: false,
  };

  function createInitialState() {
    return {
      world: W.createNewWorld(),
      player: {
        x: 22,
        y: 16.5,
        dir: 'down',
        speed: 4.9,
        stamina: 100,
        maxStamina: 100,
        coins: 160,
        totalEarned: 160,
        moving: false,
        walkFrame: 0,
        selectedSlot: 0, // 0..6 tools, 7 active seed, 8 active decor
        activeSeed: 'seed_turnip',
        activeDecor: 'decor_flowerbed',
        activeFood: 'apple',
        mode: 'tool', // tool | seed | decor
        toolLevels: { axe: 1, pickaxe: 1, hoe: 1, watering: 1, rod: 1, net: 1 },
        inventory: {
          seed_turnip: 6,
          seed_strawberry: 2,
          apple: 3,
          wood: 6,
          stone: 4,
          fiber: 4,
          bait: 2,
          decor_flowerbed: 1,
        },
      },
      codex: {
        fish: {},
        bug: {},
        crop: {},
        dish: {},
        material: {},
      },
      stats: {
        harvested: 0,
        fished: 0,
        legendFished: 0,
        bugsCaught: 0,
        cooked: 0,
        decorPlaced: 0,
        questsDone: 0,
        wishesMade: 0,
      },
      achievements: {},
      dailySpecial: { item: 'seed_strawberry', discount: 0.75 },
      festivalNotifiedDay: 0,
    };
  }

  function addItem(id, qty = 1, showToast = true) {
    if (!id || qty <= 0) return;
    const def = D.ITEMS[id];
    if (!def) return;
    state.player.inventory[id] = (state.player.inventory[id] || 0) + qty;
    // 更新圖鑑
    if (def.cat === 'fish') state.codex.fish[id] = true;
    if (def.cat === 'bug') state.codex.bug[id] = true;
    if (def.cat === 'crop') state.codex.crop[id] = true;
    if (def.cat === 'dish') state.codex.dish[id] = true;
    if (def.cat === 'material' || def.cat === 'beach' || def.cat === 'special') state.codex.material[id] = true;

    if (showToast) {
      addFloatText(state.player.x, state.player.y - 0.9, `${def.icon} +${qty} ${def.name}`, '#fff59d');
    }
  }

  function removeItem(id, qty = 1) {
    const have = state.player.inventory[id] || 0;
    if (have < qty) return false;
    state.player.inventory[id] = have - qty;
    if (state.player.inventory[id] <= 0) delete state.player.inventory[id];
    return true;
  }

  function hasItem(id, qty = 1) {
    return (state.player.inventory[id] || 0) >= qty;
  }

  function addCoins(amount, showFloat = true) {
    state.player.coins += amount;
    if (amount > 0) state.player.totalEarned += amount;
    if (showFloat) addFloatText(state.player.x, state.player.y - 1.2, `🪙 ${amount > 0 ? '+' : ''}${amount}`, amount > 0 ? '#ffd54f' : '#ff8a80');
    checkAchievements();
  }

  function spendStamina(cost) {
    if (state.player.stamina < cost) {
      window.ISLAND_UI.toast('體力不足！吃點食物、泡溫泉或回小屋睡一覺吧 💤', 'warn');
      A.sfx.fail();
      return false;
    }
    state.player.stamina = Math.max(0, state.player.stamina - cost);
    return true;
  }

  function restoreStamina(amount) {
    state.player.stamina = Math.min(state.player.maxStamina, state.player.stamina + amount);
  }

  function addFloatText(tx, ty, text, color = '#ffffff') {
    floatTexts.push({ x: tx, y: ty, text, color, life: 1.35, maxLife: 1.35 });
  }

  function spawnBurst(tx, ty, color = '#ffe082', count = 10, speed = 2.2) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = (0.35 + Math.random() * 0.9) * speed;
      particles.push({
        x: tx, y: ty,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 1.1,
        color,
        size: 3 + Math.random() * 4,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        gravity: 5.5,
      });
    }
  }

  function getFacingTile() {
    const p = state.player;
    const dx = p.dir === 'right' ? 1 : p.dir === 'left' ? -1 : 0;
    const dy = p.dir === 'down' ? 1 : p.dir === 'up' ? -1 : 0;
    return { x: Math.floor(p.x + dx * 0.85), y: Math.floor(p.y + dy * 0.85) };
  }

  function getCurrentSeason() {
    return D.SEASONS[state.world.seasonIndex];
  }

  function getFestivalToday() {
    const s = getCurrentSeason();
    const f = D.FESTIVALS[s.id];
    const dayInSeason = ((state.world.day - 1) % D.DAYS_PER_SEASON) + 1;
    if (f && f.day === dayInSeason) return f;
    return null;
  }

  function isNight() {
    const m = state.world.timeMinutes;
    return m >= 19 * 60 || m < 5 * 60 + 30;
  }

  function getToolCost(toolId) {
    const lv = state.player.toolLevels[toolId] || 1;
    return D.TOOL_TIERS[lv - 1].staminaCost;
  }

  function getToolPower(toolId) {
    const lv = state.player.toolLevels[toolId] || 1;
    return D.TOOL_TIERS[lv - 1].power;
  }

  function checkAchievements() {
    const s = state.stats;
    const p = state.player;
    const conds = {
      first_harvest: s.harvested >= 1,
      harvest_20: s.harvested >= 20,
      first_fish: s.fished >= 1,
      fish_15: s.fished >= 15,
      legend_fish: s.legendFished >= 1,
      bug_5: s.bugsCaught >= 5,
      cook_5: s.cooked >= 5,
      decor_5: s.decorPlaced >= 5,
      quest_3: s.questsDone >= 3,
      friend_3: state.world.npcs.some(n => n.friendship >= 3),
      project_1: Object.keys(state.world.projects).length >= 1,
      project_all: Object.keys(state.world.projects).length >= D.PROJECTS.length,
      rich_1000: p.totalEarned >= 1000,
      season_change: state.world.day > D.DAYS_PER_SEASON,
      wish_star: s.wishesMade >= 1,
    };

    for (const ach of D.ACHIEVEMENTS) {
      if (!state.achievements[ach.id] && conds[ach.id]) {
        state.achievements[ach.id] = true;
        p.coins += ach.reward;
        p.totalEarned += ach.reward;
        A.sfx.achievement();
        window.ISLAND_UI.toast(`🏆 達成成就「${ach.name}」！獎勵 🪙${ach.reward}`, 'ach');
      }
    }
  }

  // 尋找最近的互動物件（建築 / NPC / 溫泉 / 流星）
  function findNearbyInteractable() {
    const p = state.player;

    // 1. 流星許願
    if (shootingStar && starWishCooldown <= 0) {
      return { type: 'star', prompt: '✨ 向流星許願！' };
    }

    // 2. NPC
    for (const npc of state.world.npcs) {
      if (Math.hypot(npc.x - p.x, npc.y - p.y) < 1.65) {
        const def = D.NPCS.find(x => x.id === npc.id);
        return { type: 'npc', npc, def, prompt: `與 ${def.name} 對話` };
      }
    }

    // 3. 固定建築
    for (const b of W.BUILDINGS) {
      const bx = b.x + b.w / 2;
      const by = b.y + b.h / 2;
      if (p.x >= b.x - 0.8 && p.x <= b.x + b.w + 0.8 && p.y >= b.y - 0.6 && p.y <= b.y + b.h + 1.15) {
        return { type: 'building', building: b, prompt: b.prompt };
      }
      void bx; void by;
    }

    // 4. 溫泉互動
    if (state.world.projects.hotspring) {
      const hs = D.PROJECTS.find(x => x.id === 'hotspring');
      if (Math.hypot(p.x - (hs.tileX + 0.5), p.y - (hs.tileY + 0.5)) < 2.2) {
        return { type: 'hotspring', prompt: '♨️ 泡溫泉恢復體力' };
      }
    }

    return null;
  }

  function performAction(targetTile = null) {
    if (!started || paused) return;
    A.unlock();

    // 釣魚操作
    if (fishing.active) {
      handleFishingInput();
      return;
    }

    // 優先互動流星 / NPC / 溫泉 / 建築（當使用萬能手，或按下 E）
    const activeTool = D.TOOLS[state.player.selectedSlot]?.id;
    const nearby = findNearbyInteractable();

    if (nearby && nearby.type === 'star') {
      wishOnStar();
      return;
    }

    if (state.player.mode === 'tool' && activeTool === 'hand' && nearby) {
      executeNearby(nearby);
      return;
    }

    const tile = targetTile || getFacingTile();
    if (tile.x < 0 || tile.y < 0 || tile.x >= D.MAP_W || tile.y >= D.MAP_H) return;
    const key = `${tile.x},${tile.y}`;

    actionSwing = 0.22;

    // 擺放家具模式
    if (state.player.mode === 'decor') {
      const id = state.player.activeDecor;
      if (!id || !hasItem(id, 1)) {
        window.ISLAND_UI.toast('沒有可擺放的家具，去工作台製作吧！', 'warn');
        return;
      }
      if (!W.canPlaceDecor(state.world, tile.x, tile.y)) {
        window.ISLAND_UI.toast('這裡不能擺放家具喔！', 'warn');
        A.sfx.fail();
        return;
      }
      removeItem(id, 1);
      state.world.decor[key] = { id };
      state.stats.decorPlaced++;
      A.sfx.place();
      spawnBurst(tile.x + 0.5, tile.y + 0.5, '#ffe082', 12, 2);
      addFloatText(tile.x + 0.5, tile.y, `擺放了 ${D.ITEMS[id].name}`, '#c5e1a5');
      checkAchievements();
      window.ISLAND_UI.refreshHotbar();
      return;
    }

    // 播種模式
    if (state.player.mode === 'seed') {
      const seedId = state.player.activeSeed;
      const seedDef = D.ITEMS[seedId];
      if (!seedDef || !hasItem(seedId, 1)) {
        window.ISLAND_UI.toast('這個種子用完囉！去雜貨鋪補貨吧。', 'warn');
        return;
      }
      const cropId = seedDef.crop;
      const cropDef = D.CROPS[cropId];
      const season = getCurrentSeason().id;
      if (!cropDef.seasons.includes(season)) {
        window.ISLAND_UI.toast(`${cropDef.name} 不適合在${getCurrentSeason().name}季種植！`, 'warn');
        return;
      }
      if (!state.world.tilled[key] && state.world.tiles[tile.y][tile.x] !== W.TILE.DIRT) {
        window.ISLAND_UI.toast('先用「鋤頭」翻土才能播種喔！', 'warn');
        return;
      }
      if (state.world.crops[key] || state.world.objects[key] || state.world.decor[key]) {
        window.ISLAND_UI.toast('這格已經有東西了！', 'warn');
        return;
      }
      if (!state.world.tilled[key]) state.world.tilled[key] = { watered: state.world.weather === 'rain' };
      removeItem(seedId, 1);
      state.world.crops[key] = { cropId, stageDays: 0 };
      A.sfx.plant();
      spawnBurst(tile.x + 0.5, tile.y + 0.5, '#a5d6a7', 7, 1.4);
      window.ISLAND_UI.refreshHotbar();
      return;
    }

    // 檢查成熟農作物（任何工具都可以順手採收）
    const crop = state.world.crops[key];
    if (crop) {
      const cDef = D.CROPS[crop.cropId];
      if (crop.stageDays >= cDef.days) {
        const qty = Math.random() < 0.2 ? 2 : 1;
        addItem(crop.cropId, qty);
        delete state.world.crops[key];
        state.stats.harvested++;
        A.sfx.harvest();
        spawnBurst(tile.x + 0.5, tile.y + 0.5, cDef.color, 14, 2.5);
        checkAchievements();
        return;
      }
    }

    // 依據工具執行
    switch (activeTool) {
      case 'hand':
        handleHand(tile, key);
        break;
      case 'axe':
        handleAxe(tile, key);
        break;
      case 'pickaxe':
        handlePickaxe(tile, key);
        break;
      case 'hoe':
        handleHoe(tile, key);
        break;
      case 'watering':
        handleWatering(tile, key);
        break;
      case 'rod':
        startFishing(tile);
        break;
      case 'net':
        handleNet();
        break;
    }
  }

  function executeNearby(nearby) {
    if (nearby.type === 'star') {
      wishOnStar();
    } else if (nearby.type === 'npc') {
      window.ISLAND_UI.openNpcDialog(nearby.npc, nearby.def);
    } else if (nearby.type === 'hotspring') {
      restoreStamina(state.player.maxStamina);
      A.sfx.water();
      spawnBurst(state.player.x, state.player.y, '#80deea', 16, 2.2);
      addFloatText(state.player.x, state.player.y - 1, '♨️ 體力全滿！好舒服～', '#80deea');
      window.ISLAND_UI.toast('泡了暖呼呼的山間溫泉，體力完全恢復！', 'info');
    } else if (nearby.type === 'building') {
      const it = nearby.building.interact;
      A.sfx.ui();
      if (it === 'sleep') sleepNextDay();
      else if (it === 'shop') window.ISLAND_UI.openModal('shop');
      else if (it === 'craft') window.ISLAND_UI.openModal('craft');
      else if (it === 'cook') window.ISLAND_UI.openModal('cook');
      else if (it === 'projects') window.ISLAND_UI.openModal('projects');
    }
  }

  function handleHand(tile, key) {
    const obj = state.world.objects[key];
    // 採集地面物品
    if (obj && obj.kind === 'pickup') {
      addItem(obj.item, obj.qty);
      delete state.world.objects[key];
      A.sfx.pickup();
      spawnBurst(tile.x + 0.5, tile.y + 0.5, '#fff59d', 8, 1.8);
      return;
    }
    // 採摘漿果
    if (obj && obj.kind === 'bush' && obj.hasFruit) {
      obj.hasFruit = false;
      addItem('berry', 2);
      A.sfx.harvest();
      spawnBurst(tile.x + 0.5, tile.y + 0.5, '#7e57c2', 9, 1.8);
      return;
    }
    // 搖果樹
    if (obj && obj.kind === 'tree' && obj.hasFruit) {
      obj.hasFruit = false;
      const fruit = obj.type === 'apple' ? 'apple' : obj.type === 'orange' ? 'orange' : 'coconut';
      addItem(fruit, 2);
      A.sfx.pickup();
      spawnBurst(tile.x + 0.5, tile.y + 0.5, '#ffcc80', 10, 2);
      return;
    }
    // 收起已擺放的家具
    if (state.world.decor[key]) {
      const d = state.world.decor[key];
      addItem(d.id, 1, false);
      delete state.world.decor[key];
      A.sfx.pickup();
      addFloatText(tile.x + 0.5, tile.y, `收回 ${D.ITEMS[d.id].name}`, '#b2dfdb');
      return;
    }
    // 站太遠但附近有可互動建築
    const nearby = findNearbyInteractable();
    if (nearby) {
      executeNearby(nearby);
      return;
    }
    // 自動檢查周圍 1 格地面物品
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const k = `${tile.x + dx},${tile.y + dy}`;
        const o = state.world.objects[k];
        if (o && o.kind === 'pickup') {
          addItem(o.item, o.qty);
          delete state.world.objects[k];
          A.sfx.pickup();
          return;
        }
      }
    }
  }

  function handleAxe(tile, key) {
    const obj = state.world.objects[key];
    if (!obj || (obj.kind !== 'tree' && obj.kind !== 'bush')) {
      A.sfx.chop();
      return;
    }
    if (!spendStamina(getToolCost('axe'))) return;
    obj.hp -= getToolPower('axe');
    A.sfx.chop();
    screenShake = 0.1;
    spawnBurst(tile.x + 0.5, tile.y + 0.4, '#a1887f', 8, 2.2);

    if (obj.hasFruit && obj.kind === 'tree') {
      obj.hasFruit = false;
      const fruit = obj.type === 'apple' ? 'apple' : obj.type === 'orange' ? 'orange' : 'coconut';
      addItem(fruit, 1);
    }

    if (obj.hp <= 0) {
      if (obj.kind === 'bush') {
        addItem('fiber', 2);
        if (obj.hasFruit) addItem('berry', 1);
      } else {
        addItem('wood', obj.type === 'hardwood' ? 2 : 3);
        if (obj.type === 'hardwood') addItem('hardwood', 2);
        if (Math.random() < 0.35) addItem('fiber', 1);
      }
      delete state.world.objects[key];
      spawnBurst(tile.x + 0.5, tile.y + 0.3, '#8d6e63', 14, 2.8);
    }
  }

  function handlePickaxe(tile, key) {
    const obj = state.world.objects[key];
    if (!obj || obj.kind !== 'rock') {
      A.sfx.mine();
      return;
    }
    if (!spendStamina(getToolCost('pickaxe'))) return;
    obj.hp -= getToolPower('pickaxe');
    A.sfx.mine();
    screenShake = 0.12;
    spawnBurst(tile.x + 0.5, tile.y + 0.4, '#cfd8dc', 9, 2.5);

    if (obj.hp <= 0) {
      addItem('stone', 2);
      if (obj.type === 'iron') addItem('iron', Math.random() < 0.4 ? 2 : 1);
      if (obj.type === 'gold_ore') addItem('gold_ore', Math.random() < 0.35 ? 2 : 1);
      if (obj.type === 'crystal') addItem('crystal', 1);
      if (obj.type === 'stone' && Math.random() < 0.2) addItem('iron', 1);
      delete state.world.objects[key];
      spawnBurst(tile.x + 0.5, tile.y + 0.4, obj.type === 'crystal' ? '#80deea' : '#ffe082', 14, 3);
    }
  }

  function handleHoe(tile, key) {
    const obj = state.world.objects[key];
    // 挖掘隱藏寶藏
    if (obj && obj.kind === 'treasure') {
      if (!spendStamina(3)) return;
      delete state.world.objects[key];
      A.sfx.harvest();
      spawnBurst(tile.x + 0.5, tile.y + 0.5, '#ffd54f', 18, 3);
      const roll = Math.random();
      if (roll < 0.35) addCoins(45 + Math.floor(Math.random() * 55));
      else if (roll < 0.58) addItem('iron', 2);
      else if (roll < 0.76) addItem('pearl', 1);
      else if (roll < 0.90) addItem('gold_ore', 1);
      else addItem('crystal', 1);
      window.ISLAND_UI.toast('✨ 挖到了埋藏的小島寶藏！', 'ach');
      return;
    }
    const t = state.world.tiles[tile.y][tile.x];
    if (t === W.TILE.GRASS || t === W.TILE.DIRT) {
      if (obj || state.world.decor[key]) return;
      if (!spendStamina(getToolCost('hoe'))) return;
      state.world.tilled[key] = { watered: state.world.weather === 'rain' };
      A.sfx.hoe();
      spawnBurst(tile.x + 0.5, tile.y + 0.5, '#8d6e63', 7, 1.5);
    }
  }

  function handleWatering(tile, key) {
    if (!spendStamina(Math.max(1, getToolCost('watering') - 1))) return;
    A.sfx.water();
    spawnBurst(tile.x + 0.5, tile.y + 0.5, '#4fc3f7', 12, 2);
    const lv = state.player.toolLevels.watering || 1;
    // 等級越高澆水範圍越大
    const range = lv >= 3 ? 1 : 0;
    for (let dy = -range; dy <= range; dy++) {
      for (let dx = -range; dx <= range; dx++) {
        const k = `${tile.x + dx},${tile.y + dy}`;
        if (state.world.tilled[k]) state.world.tilled[k].watered = true;
      }
    }
  }

  function handleNet() {
    if (!spendStamina(2)) return;
    A.sfx.cast();
    const p = state.player;
    const f = getFacingTile();
    let caught = null;
    let caughtIdx = -1;
    for (let i = 0; i < state.world.bugs.length; i++) {
      const b = state.world.bugs[i];
      if (Math.hypot(b.x - (f.x + 0.5), b.y - (f.y + 0.5)) < 1.5 || Math.hypot(b.x - p.x, b.y - p.y) < 1.7) {
        caught = b;
        caughtIdx = i;
        break;
      }
    }
    if (caught) {
      state.world.bugs.splice(caughtIdx, 1);
      addItem(caught.id, 1);
      state.stats.bugsCaught++;
      A.sfx.catchFish();
      spawnBurst(caught.x, caught.y, '#ffeb3b', 14, 2.5);
      window.ISLAND_UI.toast(`🦋 抓到了「${D.ITEMS[caught.id].name}」！`, 'info');
      checkAchievements();
    } else {
      addFloatText(f.x + 0.5, f.y, '撲空了～', '#eceff1');
    }
  }

  // ===== 釣魚系統 =====
  function pickFish(waterType, usedBait) {
    const season = getCurrentSeason().id;
    const night = isNight();
    const rain = state.world.weather === 'rain';
    const hasLighthouse = !!state.world.projects.lighthouse;
    const fest = getFestivalToday();
    const luck = (usedBait ? 0.28 : 0) + (hasLighthouse ? 0.2 : 0) + (rain ? 0.14 : 0) + (fest?.name === '夏日煙火大會' ? 0.15 : 0);

    const candidates = Object.entries(D.ITEMS).filter(([, v]) => {
      if (v.cat !== 'fish') return false;
      if (v.where !== waterType) return false;
      if (!v.seasons.includes(season)) return false;
      if (v.nightOnly && !night) return false;
      return true;
    });

    const roll = Math.random();
    let targetRarity = 'common';
    if (roll < 0.08 + luck * 0.25) targetRarity = 'legend';
    else if (roll < 0.34 + luck * 0.45) targetRarity = 'rare';

    let pool = candidates.filter(([, v]) => v.rarity === targetRarity);
    if (pool.length === 0) pool = candidates;
    return pool[Math.floor(Math.random() * pool.length)][0];
  }

  function startFishing(tile) {
    const p = state.player;
    // 尋找面對方向 1~3 格內的水面
    const dx = p.dir === 'right' ? 1 : p.dir === 'left' ? -1 : 0;
    const dy = p.dir === 'down' ? 1 : p.dir === 'up' ? -1 : 0;
    let found = null;
    for (let dist = 1; dist <= 3; dist++) {
      const tx = Math.floor(p.x + dx * dist);
      const ty = Math.floor(p.y + dy * dist);
      const wt = W.isWaterTile(state.world, tx, ty);
      if (wt) {
        found = { x: tx + 0.5, y: ty + 0.5, wt };
        break;
      }
    }
    if (!found && W.isWaterTile(state.world, tile.x, tile.y)) {
      found = { x: tile.x + 0.5, y: tile.y + 0.5, wt: W.isWaterTile(state.world, tile.x, tile.y) };
    }
    if (!found) {
      window.ISLAND_UI.toast('面向大海、碼頭邊或池塘才能拋竿喔！', 'warn');
      return;
    }
    if (!spendStamina(getToolCost('rod'))) return;

    const usedBait = hasItem('bait', 1);
    if (usedBait) {
      removeItem('bait', 1);
      window.ISLAND_UI.toast('🪱 使用了高級魚餌，稀有魚機率 UP！', 'info');
    }

    fishing.active = true;
    fishing.phase = 'waiting';
    fishing.bobberX = found.x;
    fishing.bobberY = found.y;
    fishing.waterType = found.wt;
    fishing.usedBait = usedBait;
    fishing.timer = 1.6 + Math.random() * 2.4;
    fishing.holding = false;
    A.sfx.cast();
    spawnBurst(found.x, found.y, '#e1f5fe', 6, 1.3);
  }

  function handleFishingInput() {
    if (fishing.phase === 'waiting') {
      fishing.active = false;
      fishing.phase = 'idle';
      window.ISLAND_UI.toast('太早拉竿囉！', 'warn');
      window.ISLAND_UI.hideFishingBar();
      return;
    }
    if (fishing.phase === 'bite') {
      fishing.phase = 'reeling';
      fishing.fishId = pickFish(fishing.waterType, fishing.usedBait);
      const rarity = D.ITEMS[fishing.fishId].rarity;
      const rodLv = state.player.toolLevels.rod || 1;
      fishing.progress = 38;
      fishing.zoneSize = Math.min(44, 24 + rodLv * 4 + (rarity === 'common' ? 6 : rarity === 'rare' ? 0 : -4));
      fishing.zonePos = 35;
      fishing.fishPos = 50;
      fishing.fishVel = 0;
      fishing.holding = false;
      window.ISLAND_UI.showFishingBar(rarity);
      return;
    }
  }

  function setFishingHold(holding) {
    fishing.holding = holding;
  }

  function updateFishing(dt) {
    if (!fishing.active) return;

    if (fishing.phase === 'waiting') {
      fishing.timer -= dt;
      if (fishing.timer <= 0) {
        fishing.phase = 'bite';
        fishing.timer = 1.85;
        A.sfx.bite();
        spawnBurst(fishing.bobberX, fishing.bobberY, '#ffffff', 12, 2);
        addFloatText(fishing.bobberX, fishing.bobberY - 0.6, '❗ 上鉤了！快按空白鍵/點擊', '#ffeb3b');
      }
    } else if (fishing.phase === 'bite') {
      fishing.timer -= dt;
      if (fishing.timer <= 0) {
        fishing.active = false;
        fishing.phase = 'idle';
        A.sfx.fail();
        addFloatText(fishing.bobberX, fishing.bobberY - 0.5, '跑掉了...', '#ffab91');
      }
    } else if (fishing.phase === 'reeling') {
      const rarity = D.ITEMS[fishing.fishId].rarity;
      const diff = rarity === 'legend' ? 1.5 : rarity === 'rare' ? 1.1 : 0.72;

      // 移動綠條
      if (fishing.holding) fishing.zonePos += 68 * dt;
      else fishing.zonePos -= 58 * dt;
      fishing.zonePos = Math.max(0, Math.min(100 - fishing.zoneSize, fishing.zonePos));

      // 魚隨機游動
      if (Math.random() < 0.045 * diff) {
        fishing.fishVel = (Math.random() - 0.5) * 95 * diff;
      }
      fishing.fishPos += fishing.fishVel * dt;
      if (fishing.fishPos < 4 || fishing.fishPos > 96) {
        fishing.fishVel *= -0.7;
        fishing.fishPos = Math.max(4, Math.min(96, fishing.fishPos));
      }

      const inside = fishing.fishPos >= fishing.zonePos && fishing.fishPos <= fishing.zonePos + fishing.zoneSize;
      if (inside) {
        fishing.progress += 28 * dt;
      } else {
        fishing.progress -= 16 * dt;
      }

      window.ISLAND_UI.updateFishingBar(fishing);

      if (fishing.progress >= 100) {
        const id = fishing.fishId;
        const def = D.ITEMS[id];
        fishing.active = false;
        fishing.phase = 'idle';
        window.ISLAND_UI.hideFishingBar();
        addItem(id, 1);
        state.stats.fished++;
        if (def.rarity === 'legend') state.stats.legendFished++;
        A.sfx.catchFish();
        spawnBurst(state.player.x, state.player.y - 0.5, '#4fc3f7', 18, 3);
        if (id === 'message_bottle') {
          const msg = D.BOTTLE_MESSAGES[Math.floor(Math.random() * D.BOTTLE_MESSAGES.length)];
          const bonus = 40 + Math.floor(Math.random() * 55);
          addCoins(bonus, false);
          window.ISLAND_UI.toast(`🍾 漂流瓶紙條：${msg}（附贈 🪙${bonus}）`, 'ach');
        } else {
          const tag = def.rarity === 'legend' ? '🌟傳說' : def.rarity === 'rare' ? '✨稀有' : '';
          window.ISLAND_UI.toast(`🎣 釣到了 ${tag} ${def.icon} ${def.name}！`, def.rarity === 'legend' ? 'ach' : 'info');
        }
        checkAchievements();
      } else if (fishing.progress <= 0) {
        fishing.active = false;
        fishing.phase = 'idle';
        window.ISLAND_UI.hideFishingBar();
        A.sfx.fail();
        window.ISLAND_UI.toast('魚掙脫逃走了，再試一次吧！', 'warn');
      }
    }
  }

  function wishOnStar() {
    if (!shootingStar) return;
    shootingStar = null;
    starWishCooldown = 20;
    addItem('star_fragment', 1);
    state.stats.wishesMade++;
    A.sfx.wish();
    spawnBurst(state.player.x, state.player.y - 0.8, '#fff59d', 24, 3.2);
    window.ISLAND_UI.toast('🌠 向流星許下願望，獲得了「星之碎片」！', 'ach');
    checkAchievements();
  }

  // ===== 換日與季節推進 =====
  function sleepNextDay() {
    const w = state.world;
    w.day += 1;
    const newSeasonIdx = Math.floor((w.day - 1) / D.DAYS_PER_SEASON) % D.SEASONS.length;
    const seasonChanged = newSeasonIdx !== w.seasonIndex;
    w.seasonIndex = newSeasonIdx;
    w.year = Math.floor((w.day - 1) / (D.DAYS_PER_SEASON * 4)) + 1;
    w.timeMinutes = 7 * 60; // 07:00
    state.player.stamina = state.player.maxStamina;

    // 決定天氣
    const r = Math.random();
    if (getFestivalToday()) w.weather = 'sunny';
    else if (r < 0.45) w.weather = 'sunny';
    else if (r < 0.65) w.weather = 'breezy';
    else if (r < 0.80) w.weather = 'cloudy';
    else if (r < 0.94) w.weather = 'rain';
    else w.weather = 'rainbow';

    // 作物生長
    for (const [key, crop] of Object.entries(w.crops)) {
      const soil = w.tilled[key];
      const watered = soil?.watered || w.weather === 'rain';
      if (watered) {
        crop.stageDays += 1;
      }
      if (soil) soil.watered = (w.weather === 'rain');
    }

    // 刷新資源、昆蟲、果樹
    for (const obj of Object.values(w.objects)) {
      if ((obj.kind === 'tree' && (obj.type === 'apple' || obj.type === 'orange' || obj.type === 'palm')) || obj.kind === 'bush') {
        if (Math.random() < 0.72) obj.hasFruit = true;
      }
    }
    W.populateDailyResources(w, false);
    W.spawnBugs(w, false);
    W.assignDailyQuests(w);

    // 每日商店特價
    const specials = ['seed_strawberry', 'seed_tomato', 'seed_corn', 'seed_sunflower', 'seed_pumpkin', 'bait', 'apple'];
    state.dailySpecial = {
      item: specials[Math.floor(Math.random() * specials.length)],
      discount: state.world.projects.market ? 0.65 : 0.78,
    };

    const s = getCurrentSeason();
    const fest = getFestivalToday();
    dayBanner = {
      title: `第 ${w.year} 年・${s.name}季 第 ${((w.day - 1) % D.DAYS_PER_SEASON) + 1} 天`,
      sub: fest ? `${fest.icon} 今日慶典：${fest.name}！` : `今日天氣：${D.WEATHERS.find(x => x.id === w.weather).name} ${D.WEATHERS.find(x => x.id === w.weather).icon}`,
      timer: 3.1,
    };
    A.sfx.newDay();
    if (seasonChanged) {
      window.ISLAND_UI.toast(`季節更替！現在進入「${s.full}」囉！`, 'ach');
    }
    if (fest) {
      window.ISLAND_UI.toast(`${fest.icon} ${fest.name}：${fest.desc}`, 'ach');
    }
    checkAchievements();
    saveGame(true);
    window.ISLAND_UI.refreshHotbar();
  }

  // ===== 製作、烹飪、商店、專案、工具升級 =====
  function getSellPrice(itemId) {
    const def = D.ITEMS[itemId];
    if (!def) return 0;
    let price = def.sell || 0;
    if (def.cat === 'crop' && state.world.projects.windmill) price = Math.round(price * 1.25);
    const fest = getFestivalToday();
    if (fest?.name === '黃金秋收節' && (def.cat === 'crop' || def.cat === 'dish')) {
      price = Math.round(price * 1.5);
    }
    return price;
  }

  function getBuyPrice(itemId) {
    const def = D.ITEMS[itemId];
    if (!def || !def.buy) return 0;
    let price = def.buy;
    if (state.world.projects.market) price = Math.round(price * 0.9);
    if (state.dailySpecial?.item === itemId) price = Math.round(price * state.dailySpecial.discount);
    return Math.max(1, price);
  }

  function canAffordReq(req) {
    for (const [k, v] of Object.entries(req)) {
      if (k === 'coins') {
        if (state.player.coins < v) return false;
      } else if (!hasItem(k, v)) return false;
    }
    return true;
  }

  function consumeReq(req) {
    for (const [k, v] of Object.entries(req)) {
      if (k === 'coins') state.player.coins -= v;
      else removeItem(k, v);
    }
  }

  function craftRecipe(recipe) {
    if (!canAffordReq(recipe.req)) {
      A.sfx.fail();
      return false;
    }
    consumeReq(recipe.req);
    addItem(recipe.out, recipe.qty);
    A.sfx.cook();
    if (D.ITEMS[recipe.out].cat === 'decor') {
      state.player.activeDecor = recipe.out;
    }
    window.ISLAND_UI.toast(`🔨 製作完成：${D.ITEMS[recipe.out].icon} ${D.ITEMS[recipe.out].name} x${recipe.qty}`, 'info');
    return true;
  }

  function cookRecipe(recipe) {
    if (!canAffordReq(recipe.req)) {
      A.sfx.fail();
      return false;
    }
    consumeReq(recipe.req);
    addItem(recipe.out, recipe.qty);
    state.stats.cooked++;
    A.sfx.cook();
    window.ISLAND_UI.toast(`🍳 烹飪完成：${D.ITEMS[recipe.out].icon} ${D.ITEMS[recipe.out].name}`, 'info');
    checkAchievements();
    return true;
  }

  function upgradeTool(toolId) {
    const lv = state.player.toolLevels[toolId] || 1;
    if (lv >= 3) return false;
    const nextTier = D.TOOL_TIERS[lv];
    if (!canAffordReq(nextTier.cost)) {
      A.sfx.fail();
      return false;
    }
    consumeReq(nextTier.cost);
    state.player.toolLevels[toolId] = lv + 1;
    A.sfx.achievement();
    window.ISLAND_UI.toast(`✨ ${D.TOOLS.find(t => t.id === toolId).name} 升級為「${nextTier.name}」！`, 'ach');
    return true;
  }

  function fundProject(projectId) {
    if (state.world.projects[projectId]) return false;
    const proj = D.PROJECTS.find(p => p.id === projectId);
    if (!proj || !canAffordReq(proj.req)) {
      A.sfx.fail();
      return false;
    }
    consumeReq(proj.req);
    state.world.projects[projectId] = true;
    A.sfx.achievement();
    spawnBurst(proj.tileX + 0.5, proj.tileY + 0.5, '#ffd54f', 28, 3.6);
    window.ISLAND_UI.toast(`🎉 公共建設「${proj.name}」完工！效果：${proj.bonus}`, 'ach');
    checkAchievements();
    saveGame(true);
    return true;
  }

  function buyItem(itemId, qty = 1) {
    if (itemId === 'seed_starfruit' && !state.world.projects.market) {
      window.ISLAND_UI.toast('完成「開啟海島市集」專案後才能購買星光果種子！', 'warn');
      return false;
    }
    const cost = getBuyPrice(itemId) * qty;
    if (state.player.coins < cost) {
      window.ISLAND_UI.toast('金幣不夠囉！', 'warn');
      A.sfx.fail();
      return false;
    }
    state.player.coins -= cost;
    addItem(itemId, qty);
    if (D.ITEMS[itemId].cat === 'seed') state.player.activeSeed = itemId;
    A.sfx.coin();
    window.ISLAND_UI.refreshHotbar();
    return true;
  }

  function sellItem(itemId, qty = 1) {
    if (!hasItem(itemId, qty)) return false;
    const price = getSellPrice(itemId) * qty;
    removeItem(itemId, qty);
    addCoins(price);
    A.sfx.coin();
    window.ISLAND_UI.refreshHotbar();
    return true;
  }

  function eatItem(itemId) {
    const def = D.ITEMS[itemId];
    if (!def || !def.stamina || !hasItem(itemId, 1)) return false;
    removeItem(itemId, 1);
    restoreStamina(def.stamina);
    A.sfx.pickup();
    spawnBurst(state.player.x, state.player.y - 0.3, '#a5d6a7', 10, 1.8);
    addFloatText(state.player.x, state.player.y - 1, `⚡ +${def.stamina}`, '#81c784');
    return true;
  }

  function giftNpc(npc, def, itemId) {
    if (npc.giftedToday) {
      return { ok: false, msg: '今天已經收過你的禮物啦，明天再來吧！' };
    }
    if (!removeItem(itemId, 1)) return { ok: false, msg: '你沒有這件物品喔！' };
    npc.giftedToday = true;
    const festDouble = getFestivalToday()?.name === '櫻花野餐祭' ? 2 : 1;
    let delta = 0.25 * festDouble;
    let msg = def.giftNormal[0];
    if (def.loves.includes(itemId)) {
      delta = 0.8 * festDouble;
      msg = def.giftLove[Math.floor(Math.random() * def.giftLove.length)];
      A.sfx.achievement();
    } else if (def.likes.includes(itemId)) {
      delta = 0.45 * festDouble;
      msg = def.giftLike[Math.floor(Math.random() * def.giftLike.length)];
      A.sfx.harvest();
    } else {
      A.sfx.talk();
    }
    npc.friendship = Math.min(5, +(npc.friendship + delta).toFixed(2));
    spawnBurst(npc.x, npc.y - 0.6, '#f48fb1', 12, 2);
    checkAchievements();
    return { ok: true, msg };
  }

  function completeQuest(npc) {
    if (!npc.quest) return false;
    if (!hasItem(npc.quest.item, npc.quest.qty)) return false;
    removeItem(npc.quest.item, npc.quest.qty);
    addCoins(npc.quest.rewardCoins);
    npc.friendship = Math.min(5, +(npc.friendship + 0.65).toFixed(2));
    state.stats.questsDone++;
    const reward = npc.quest.rewardCoins;
    npc.quest = null;
    npc.questDoneToday = true;
    A.sfx.achievement();
    spawnBurst(npc.x, npc.y - 0.6, '#ffd54f', 16, 2.5);
    window.ISLAND_UI.toast(`💌 委託完成！獲得 🪙${reward} 與好感度提升！`, 'ach');
    checkAchievements();
    return true;
  }

  // ===== 存檔系統 =====
  function saveGame(silent = false) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      if (!silent) window.ISLAND_UI.toast('💾 已儲存遊戲進度！', 'info');
    } catch (e) {
      if (!silent) window.ISLAND_UI.toast('存檔失敗（可能空間不足）', 'warn');
    }
  }

  function loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.world || !parsed.player) return false;
      state = parsed;
      // 安全修補舊存檔欄位
      if (!state.codex) state.codex = { fish: {}, bug: {}, crop: {}, dish: {}, material: {} };
      if (!state.stats) state.stats = { harvested: 0, fished: 0, legendFished: 0, bugsCaught: 0, cooked: 0, decorPlaced: 0, questsDone: 0, wishesMade: 0 };
      if (!state.achievements) state.achievements = {};
      if (!state.world.bugs) W.spawnBugs(state.world, isNight());
      return true;
    } catch (e) {
      return false;
    }
  }

  function resetGame() {
    localStorage.removeItem(SAVE_KEY);
    state = createInitialState();
    saveGame(true);
    window.ISLAND_UI.refreshHotbar();
    window.ISLAND_UI.toast('已重新開始全新的晴風嶼生活！', 'info');
  }

  function exportSave() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sunnybreeze-isle-day${state.world.day}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importSave(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed.world || !parsed.player) throw new Error('bad');
        state = parsed;
        saveGame(true);
        window.ISLAND_UI.refreshHotbar();
        window.ISLAND_UI.toast('✅ 成功匯入存檔！', 'ach');
      } catch {
        window.ISLAND_UI.toast('存檔格式錯誤，無法匯入。', 'warn');
      }
    };
    reader.readAsText(file);
  }

  // ===== 主迴圈更新 =====
  function update(dt) {
    gameTimeSec += dt;
    if (!started) return;
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt);
    if (actionSwing > 0) actionSwing = Math.max(0, actionSwing - dt);
    if (starWishCooldown > 0) starWishCooldown = Math.max(0, starWishCooldown - dt);
    if (dayBanner) {
      dayBanner.timer -= dt;
      if (dayBanner.timer <= 0) dayBanner = null;
    }

    if (paused) return;

    // 時間推進（約 1 秒 = 遊戲 4 分鐘）
    state.world.timeMinutes += dt * 4;
    if (state.world.timeMinutes >= 24 * 60) {
      sleepNextDay();
      return;
    }

    // 夜晚流星
    if (isNight() && !shootingStar && starWishCooldown <= 0 && Math.random() < dt * 0.035) {
      shootingStar = { x: Math.random() * 0.6 + 0.1, y: Math.random() * 0.25 + 0.08, life: 6.5 };
      window.ISLAND_UI.toast('🌠 天空劃過流星了！快按 E / 互動鍵許願！', 'ach');
    }
    if (shootingStar) {
      shootingStar.life -= dt;
      if (shootingStar.life <= 0) shootingStar = null;
    }

    // 夏日煙火
    const fest = getFestivalToday();
    if (fest?.name === '夏日煙火大會' && state.world.timeMinutes >= 19 * 60 && Math.random() < dt * 1.1) {
      const fx = 16 + Math.random() * 14;
      const fy = 26 + Math.random() * 4;
      const colors = ['#ff5252', '#ffd740', '#40c4ff', '#ea80fc', '#69f0ae'];
      const col = colors[Math.floor(Math.random() * colors.length)];
      A.sfx.firework();
      for (let i = 0; i < 20; i++) {
        const ang = (i / 20) * Math.PI * 2;
        fireworks.push({
          x: fx, y: fy,
          vx: Math.cos(ang) * (1.8 + Math.random() * 1.5),
          vy: Math.sin(ang) * (1.8 + Math.random() * 1.5) - 0.5,
          color: col, life: 1.1, maxLife: 1.1,
        });
      }
    }

    // 釣魚更新
    if (fishing.active) {
      updateFishing(dt);
    } else {
      // 玩家移動
      let mx = touchMove.x;
      let my = touchMove.y;
      if (keys.KeyW || keys.ArrowUp) my -= 1;
      if (keys.KeyS || keys.ArrowDown) my += 1;
      if (keys.KeyA || keys.ArrowLeft) mx -= 1;
      if (keys.KeyD || keys.ArrowRight) mx += 1;

      const p = state.player;
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my);
        mx /= len; my /= len;
        if (Math.abs(mx) > Math.abs(my)) p.dir = mx > 0 ? 'right' : 'left';
        else p.dir = my > 0 ? 'down' : 'up';

        const nx = p.x + mx * p.speed * dt;
        const ny = p.y + my * p.speed * dt;
        if (W.isWalkable(state.world, nx, p.y)) p.x = nx;
        if (W.isWalkable(state.world, p.x, ny)) p.y = ny;

        p.moving = true;
        p.walkFrame += dt * 10;
        stepTimer -= dt;
        if (stepTimer <= 0) {
          stepTimer = 0.28;
          A.sfx.step();
          particles.push({
            x: p.x, y: p.y + 0.2,
            vx: (Math.random() - 0.5) * 0.5, vy: -0.3,
            color: 'rgba(255,255,255,0.55)', size: 3.5, life: 0.28, maxLife: 0.28, gravity: 0,
          });
        }
      } else {
        p.moving = false;
      }
    }

    // NPC 漫步
    for (const npc of state.world.npcs) {
      const def = D.NPCS.find(x => x.id === npc.id);
      npc.waitTimer -= dt;
      if (npc.waitTimer <= 0) {
        const dist = Math.hypot(npc.targetX - npc.x, npc.targetY - npc.y);
        if (dist < 0.15) {
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.random() * def.wanderRadius;
          const tx = def.home.x + 0.5 + Math.cos(ang) * rad;
          const ty = def.home.y + 0.5 + Math.sin(ang) * rad;
          if (W.isWalkable(state.world, tx, ty)) {
            npc.targetX = tx;
            npc.targetY = ty;
          }
          npc.waitTimer = 2 + Math.random() * 4;
        } else {
          const dx = (npc.targetX - npc.x) / dist;
          const dy = (npc.targetY - npc.y) / dist;
          const nx = npc.x + dx * 1.15 * dt;
          const ny = npc.y + dy * 1.15 * dt;
          if (W.isWalkable(state.world, nx, ny)) {
            npc.x = nx; npc.y = ny;
          } else {
            npc.targetX = npc.x; npc.targetY = npc.y;
          }
          if (Math.abs(dx) > Math.abs(dy)) npc.dir = dx > 0 ? 'right' : 'left';
          else npc.dir = dy > 0 ? 'down' : 'up';
        }
      }
    }

    // 昆蟲飛舞
    for (const b of state.world.bugs) {
      b.timer -= dt;
      b.phase += dt * 10;
      if (b.timer <= 0) {
        b.timer = 1 + Math.random() * 2;
        const ang = Math.random() * Math.PI * 2;
        b.vx = Math.cos(ang) * 0.9;
        b.vy = Math.sin(ang) * 0.9;
        if (Math.hypot(b.x - b.homeX, b.y - b.homeY) > 4) {
          b.vx = (b.homeX - b.x) * 0.4;
          b.vy = (b.homeY - b.y) * 0.4;
        }
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }

    // 粒子更新
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      pt.vy += (pt.gravity || 0) * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const f = fireworks[i];
      f.life -= dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 1.4 * dt;
      if (f.life <= 0) fireworks.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.life -= dt;
      ft.y -= dt * 0.75;
      if (ft.life <= 0) floatTexts.splice(i, 1);
    }

    // 環境粒子（花瓣/落葉/雨/雪）
    if (ambientParticles.length < (state.world.weather === 'rain' ? 95 : 32)) {
      ambientParticles.push({
        x: Math.random(),
        y: -0.05,
        vx: state.world.weather === 'rain' ? -0.18 : (Math.random() - 0.35) * 0.08,
        vy: state.world.weather === 'rain' ? 0.95 : 0.08 + Math.random() * 0.08,
        phase: Math.random() * Math.PI * 2,
        size: 3 + Math.random() * 4,
      });
    }
    for (let i = ambientParticles.length - 1; i >= 0; i--) {
      const ap = ambientParticles[i];
      ap.phase += dt * 2.5;
      ap.x += (ap.vx + (state.world.weather === 'rain' ? 0 : Math.sin(ap.phase) * 0.02)) * dt;
      ap.y += ap.vy * dt;
      if (ap.y > 1.05 || ap.x < -0.1 || ap.x > 1.1) ambientParticles.splice(i, 1);
    }

    window.ISLAND_UI.updateHUD();
  }

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    window.ISLAND_RENDER.render();
    rafId = requestAnimationFrame(loop);
  }

  function start(useSave = true) {
    if (!state) {
      if (!useSave || !loadGame()) {
        state = createInitialState();
      }
    } else if (!useSave) {
      state = createInitialState();
    }
    started = true;
    paused = false;
    A.unlock();
    window.ISLAND_UI.refreshHotbar();
    window.ISLAND_UI.updateHUD();
    const s = getCurrentSeason();
    dayBanner = {
      title: `歡迎來到晴風嶼！`,
      sub: `第 ${state.world.year} 年・${s.name}季 第 ${((state.world.day - 1) % D.DAYS_PER_SEASON) + 1} 天`,
      timer: 2.8,
    };
    if (!rafId) rafId = requestAnimationFrame(loop);
  }

  function preview() {
    if (!state) {
      if (!loadGame()) state = createInitialState();
    }
    started = false;
    paused = true;
    if (!rafId) rafId = requestAnimationFrame(loop);
  }

  function hasSave() {
    return !!localStorage.getItem(SAVE_KEY);
  }

  return {
    getState: () => state,
    getParticles: () => particles,
    getFloatTexts: () => floatTexts,
    getAmbient: () => ambientParticles,
    getFireworks: () => fireworks,
    getShootingStar: () => shootingStar,
    getDayBanner: () => dayBanner,
    getFishing: () => fishing,
    getGameTime: () => gameTimeSec,
    getScreenShake: () => screenShake,
    getActionSwing: () => actionSwing,
    getHoverTile: () => hoverTile,
    setHoverTile: (t) => { hoverTile = t; },
    setPaused: (v) => { paused = v; },
    isPaused: () => paused,
    isStarted: () => started,
    setKey: (code, val) => { keys[code] = val; },
    setTouchMove: (x, y) => { touchMove.x = x; touchMove.y = y; },
    setFishingHold,
    getCurrentSeason, getFestivalToday, isNight,
    getFacingTile, findNearbyInteractable, executeNearby,
    performAction, addItem, removeItem, hasItem, addCoins,
    craftRecipe, cookRecipe, upgradeTool, fundProject,
    buyItem, sellItem, eatItem, getSellPrice, getBuyPrice,
    canAffordReq, giftNpc, completeQuest, sleepNextDay,
    saveGame, loadGame, resetGame, exportSave, importSave,
    start, preview, hasSave,
  };
})();
