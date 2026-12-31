// 晴風嶼 — UI 與彈窗互動管理
window.ISLAND_UI = (() => {
  const D = window.ISLAND_DATA;
  const G = window.ISLAND_GAME;
  const W = window.ISLAND_WORLD;
  const A = window.ISLAND_AUDIO;

  let currentModal = null;
  let currentTab = null;

  const $ = (id) => document.getElementById(id);

  function toast(msg, type = 'info') {
    const box = $('toastContainer');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.35s';
      setTimeout(() => el.remove(), 360);
    }, type === 'ach' ? 3800 : 2600);
  }

  function updateHUD() {
    const s = G.getState();
    if (!s) return;
    const w = s.world;
    const p = s.player;
    const season = G.getCurrentSeason();
    const weather = D.WEATHERS.find(x => x.id === w.weather);
    const dayInSeason = ((w.day - 1) % D.DAYS_PER_SEASON) + 1;

    $('hudSeasonIcon').textContent = season.icon;
    $('hudDate').textContent = `第${w.year}年 ${season.name} ${dayInSeason}日`;
    $('hudWeather').textContent = `${weather.icon} ${weather.name}`;

    const hh = String(Math.floor(w.timeMinutes / 60)).padStart(2, '0');
    const mm = String(Math.floor((w.timeMinutes % 60) / 5) * 5).padStart(2, '0');
    $('hudClock').textContent = `${hh}:${mm}`;

    $('hudCoins').textContent = p.coins.toLocaleString();
    const pct = Math.max(0, Math.min(100, (p.stamina / p.maxStamina) * 100));
    const fill = $('hudStaminaFill');
    fill.style.width = `${pct}%`;
    fill.style.background = pct < 25 ? 'linear-gradient(90deg,#ef5350,#ff8a65)' : 'linear-gradient(90deg,#66bb6a,#aed581)';
    $('hudStaminaText').textContent = `${Math.round(p.stamina)}/${p.maxStamina}`;

    const fest = G.getFestivalToday();
    const fEl = $('hudFestival');
    if (fest) {
      fEl.classList.remove('hidden');
      fEl.textContent = `${fest.icon} 今日慶典：${fest.name}`;
    } else {
      fEl.classList.add('hidden');
    }
  }

  function refreshHotbar() {
    const s = G.getState();
    if (!s) return;
    const p = s.player;
    const bar = $('hotbar');
    bar.innerHTML = '';

    // 1–7 固定工具
    D.TOOLS.forEach((tool, idx) => {
      const lv = p.toolLevels[tool.id];
      const div = document.createElement('div');
      const isActive = p.mode === 'tool' && p.selectedSlot === idx;
      div.className = `slot ${isActive ? 'active' : ''}`;
      div.title = `${tool.name}：${tool.desc}`;
      div.innerHTML = `
        <span class="slot-key">${idx + 1}</span>
        ${lv && lv > 1 ? `<span class="slot-badge">Lv${lv}</span>` : ''}
        <span class="slot-icon">${tool.icon}</span>
        <span class="slot-name">${tool.name}</span>
      `;
      div.onclick = () => {
        p.mode = 'tool';
        p.selectedSlot = idx;
        A.sfx.ui();
        refreshHotbar();
      };
      bar.appendChild(div);
    });

    // 8 種子快捷欄
    const seedId = p.activeSeed;
    const seedDef = D.ITEMS[seedId];
    const seedQty = p.inventory[seedId] || 0;
    const seedSlot = document.createElement('div');
    seedSlot.className = `slot ${p.mode === 'seed' ? 'active' : ''}`;
    seedSlot.title = '播種（可在背包更換種子）';
    seedSlot.innerHTML = `
      <span class="slot-key">8</span>
      <span class="slot-qty">${seedQty}</span>
      <span class="slot-icon">${seedDef ? seedDef.icon : '🌱'}</span>
      <span class="slot-name">${seedDef ? seedDef.name.replace('種子', '') : '種子'}</span>
    `;
    seedSlot.onclick = () => {
      if (seedQty <= 0) {
        openModal('bag', 'seed');
        return;
      }
      p.mode = 'seed';
      A.sfx.ui();
      refreshHotbar();
    };
    bar.appendChild(seedSlot);

    // 9 家具擺放快捷欄
    const decId = p.activeDecor;
    const decDef = D.ITEMS[decId];
    const decQty = p.inventory[decId] || 0;
    const decSlot = document.createElement('div');
    decSlot.className = `slot ${p.mode === 'decor' ? 'active' : ''}`;
    decSlot.title = '擺放家具（可在背包切換）';
    decSlot.innerHTML = `
      <span class="slot-key">9</span>
      <span class="slot-qty">${decQty}</span>
      <span class="slot-icon">${decDef ? decDef.icon : '🪑'}</span>
      <span class="slot-name">${decDef ? decDef.name : '家具'}</span>
    `;
    decSlot.onclick = () => {
      if (decQty <= 0) {
        openModal('craft');
        return;
      }
      p.mode = 'decor';
      A.sfx.ui();
      refreshHotbar();
    };
    bar.appendChild(decSlot);
  }

  function showFishingBar(rarity) {
    $('fishingBarWrap').classList.remove('hidden');
    const lbl = $('fishRarityLabel');
    lbl.textContent = rarity === 'legend' ? '🌟 傳說！' : rarity === 'rare' ? '✨ 稀有' : '普通';
    lbl.style.color = rarity === 'legend' ? '#d18c18' : rarity === 'rare' ? '#1d8a8a' : '#6d4c3d';
  }

  function updateFishingBar(f) {
    $('fishZone').style.bottom = `${f.zonePos}%`;
    $('fishZone').style.height = `${f.zoneSize}%`;
    $('fishIcon').style.bottom = `${f.fishPos}%`;
    $('fishProgressFill').style.height = `${Math.max(0, Math.min(100, f.progress))}%`;
  }

  function hideFishingBar() {
    $('fishingBarWrap').classList.add('hidden');
  }

  function renderReqTags(req) {
    const s = G.getState();
    return Object.entries(req).map(([k, v]) => {
      if (k === 'coins') {
        const ok = s.player.coins >= v;
        return `<span class="req-tag ${ok ? 'ok' : 'no'}">🪙 ${v}</span>`;
      }
      const def = D.ITEMS[k];
      const have = s.player.inventory[k] || 0;
      const ok = have >= v;
      return `<span class="req-tag ${ok ? 'ok' : 'no'}">${def.icon} ${def.name} ${have}/${v}</span>`;
    }).join('');
  }

  function openModal(type, tab = null) {
    currentModal = type;
    currentTab = tab;
    G.setPaused(true);
    $('modalBackdrop').classList.remove('hidden');
    A.sfx.ui();
    renderModal();
  }

  function closeModal() {
    currentModal = null;
    currentTab = null;
    $('modalBackdrop').classList.add('hidden');
    G.setPaused(false);
    refreshHotbar();
  }

  function setTabs(tabs, activeId, onChange) {
    const wrap = $('modalTabs');
    if (!tabs || tabs.length === 0) {
      wrap.classList.add('hidden');
      wrap.innerHTML = '';
      return;
    }
    wrap.classList.remove('hidden');
    wrap.innerHTML = '';
    tabs.forEach(t => {
      const btn = document.createElement('button');
      btn.className = `tab-btn ${t.id === activeId ? 'active' : ''}`;
      btn.textContent = t.label;
      btn.onclick = () => {
        currentTab = t.id;
        A.sfx.ui();
        onChange(t.id);
      };
      wrap.appendChild(btn);
    });
  }

  function renderModal() {
    const body = $('modalBody');
    const title = $('modalTitle');
    body.innerHTML = '';
    setTabs([]);

    if (currentModal === 'bag') renderBag(title, body);
    else if (currentModal === 'craft') renderCraft(title, body);
    else if (currentModal === 'cook') renderCook(title, body);
    else if (currentModal === 'shop') renderShop(title, body);
    else if (currentModal === 'projects') renderProjects(title, body);
    else if (currentModal === 'codex') renderCodex(title, body);
    else if (currentModal === 'achievements') renderAchievements(title, body);
    else if (currentModal === 'map') renderMap(title, body);
    else if (currentModal === 'settings') renderSettings(title, body);
  }

  function renderBag(title, body) {
    title.textContent = '🎒 背包';
    const tab = currentTab || 'all';
    setTabs([
      { id: 'all', label: '全部' },
      { id: 'seed', label: '種子' },
      { id: 'food', label: '食物/料理' },
      { id: 'decor', label: '家具裝飾' },
      { id: 'material', label: '材料/魚蟲' },
    ], tab, () => renderModal());

    const inv = G.getState().player.inventory;
    const entries = Object.entries(inv).filter(([id]) => {
      const c = D.ITEMS[id]?.cat;
      if (tab === 'all') return true;
      if (tab === 'seed') return c === 'seed';
      if (tab === 'food') return c === 'food' || c === 'dish' || c === 'crop';
      if (tab === 'decor') return c === 'decor';
      return c === 'material' || c === 'beach' || c === 'special' || c === 'fish' || c === 'bug' || c === 'consumable';
    });

    if (entries.length === 0) {
      body.innerHTML = `<p style="text-align:center;color:#8d6e63;padding:30px 0;">這個分類目前空空的喔～</p>`;
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'item-grid';
    entries.forEach(([id, qty]) => {
      const def = D.ITEMS[id];
      const card = document.createElement('div');
      card.className = 'item-card';
      let actions = '';
      if (def.stamina) actions += `<button class="btn btn-primary btn-sm" data-act="eat" data-id="${id}">食用 (+${def.stamina})</button>`;
      if (def.cat === 'seed') actions += `<button class="btn btn-accent btn-sm" data-act="seed" data-id="${id}">裝備播種</button>`;
      if (def.cat === 'decor') actions += `<button class="btn btn-primary btn-sm" data-act="decor" data-id="${id}">擺放到島上</button>`;
      actions += `<button class="btn btn-soft btn-sm" data-act="sell" data-id="${id}">賣出 🪙${G.getSellPrice(id)}</button>`;

      card.innerHTML = `
        <div class="item-card-top">
          <span class="item-emoji">${def.icon}</span>
          <div>
            <div class="item-name">${def.name} <span style="color:#1d8a8a">x${qty}</span></div>
            <div class="item-sub">${def.desc}</div>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:4px;">${actions}</div>
      `;
      grid.appendChild(card);
    });
    body.appendChild(grid);

    body.querySelectorAll('button[data-act]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.id;
        const act = btn.dataset.act;
        if (act === 'eat') G.eatItem(id);
        else if (act === 'seed') {
          G.getState().player.activeSeed = id;
          G.getState().player.mode = 'seed';
          closeModal();
          return;
        } else if (act === 'decor') {
          G.getState().player.activeDecor = id;
          G.getState().player.mode = 'decor';
          closeModal();
          return;
        } else if (act === 'sell') {
          G.sellItem(id, 1);
        }
        renderModal();
      };
    });
  }

  function renderCraft(title, body) {
    title.textContent = '🔨 木工製作與工具升級';
    const tab = currentTab || 'decor';
    setTabs([
      { id: 'decor', label: '家具與道具' },
      { id: 'upgrade', label: '工具升級' },
    ], tab, () => renderModal());

    if (tab === 'upgrade') {
      const levels = G.getState().player.toolLevels;
      ['axe', 'pickaxe', 'hoe', 'watering', 'rod', 'net'].forEach(tid => {
        const tool = D.TOOLS.find(t => t.id === tid);
        const lv = levels[tid] || 1;
        const curTier = D.TOOL_TIERS[lv - 1];
        const nextTier = D.TOOL_TIERS[lv];
        const card = document.createElement('div');
        card.className = `list-card ${!nextTier ? 'done' : ''}`;
        card.innerHTML = `
          <div>
            <div style="font-size:16px;font-weight:800;">${tool.icon} ${tool.name} <span style="color:#1d8a8a;">（${curTier.name} Lv.${lv}）</span></div>
            <div class="item-sub">${tool.desc}｜消耗體力：${curTier.staminaCost}</div>
            ${nextTier ? `<div class="req-tags">${renderReqTags(nextTier.cost)}</div>` : '<div class="item-sub" style="color:#2e7d32;font-weight:700;">✨ 已達最高等級！</div>'}
          </div>
          ${nextTier ? `<button class="btn btn-accent" ${G.canAffordReq(nextTier.cost) ? '' : 'disabled'} data-up="${tid}">升級為${nextTier.name}</button>` : ''}
        `;
        body.appendChild(card);
      });
      body.querySelectorAll('button[data-up]').forEach(btn => {
        btn.onclick = () => {
          G.upgradeTool(btn.dataset.up);
          refreshHotbar();
          renderModal();
        };
      });
      return;
    }

    D.CRAFT_RECIPES.forEach(r => {
      const out = D.ITEMS[r.out];
      const ok = G.canAffordReq(r.req);
      const card = document.createElement('div');
      card.className = 'list-card';
      card.innerHTML = `
        <div>
          <div style="font-size:15px;font-weight:800;">${out.icon} ${out.name} ${r.qty > 1 ? `x${r.qty}` : ''}</div>
          <div class="item-sub">${out.desc}</div>
          <div class="req-tags">${renderReqTags(r.req)}</div>
        </div>
        <button class="btn btn-primary" ${ok ? '' : 'disabled'}>製作</button>
      `;
      card.querySelector('button').onclick = () => {
        G.craftRecipe(r);
        refreshHotbar();
        renderModal();
      };
      body.appendChild(card);
    });
  }

  function renderCook(title, body) {
    title.textContent = '🍳 露營料理鍋';
    D.COOK_RECIPES.forEach(r => {
      const out = D.ITEMS[r.out];
      const ok = G.canAffordReq(r.req);
      const card = document.createElement('div');
      card.className = 'list-card';
      card.innerHTML = `
        <div>
          <div style="font-size:15px;font-weight:800;">${out.icon} ${out.name} <span style="font-size:12px;color:#4ea854;">⚡+${out.stamina}</span> <span style="font-size:12px;color:#b7770d;">🪙${G.getSellPrice(r.out)}</span></div>
          <div class="item-sub">${out.desc}</div>
          <div class="req-tags">${renderReqTags(r.req)}</div>
        </div>
        <button class="btn btn-accent" ${ok ? '' : 'disabled'}>烹飪</button>
      `;
      card.querySelector('button').onclick = () => {
        G.cookRecipe(r);
        renderModal();
      };
      body.appendChild(card);
    });
  }

  function renderShop(title, body) {
    title.textContent = '🏪 晴風雜貨鋪';
    const tab = currentTab || 'buy';
    setTabs([
      { id: 'buy', label: '購買商品' },
      { id: 'sell', label: '出售物品' },
    ], tab, () => renderModal());

    const s = G.getState();
    const special = s.dailySpecial;

    if (tab === 'buy') {
      const info = document.createElement('p');
      info.className = 'item-sub';
      info.style.marginBottom = '10px';
      info.innerHTML = `持有金幣：<strong>🪙 ${s.player.coins}</strong>｜今日特價：<strong>${D.ITEMS[special.item].icon} ${D.ITEMS[special.item].name}</strong>（${Math.round(special.discount * 10)}折！）`;
      body.appendChild(info);

      D.SHOP_STOCK.forEach(id => {
        const def = D.ITEMS[id];
        const locked = id === 'seed_starfruit' && !s.world.projects.market;
        const price = G.getBuyPrice(id);
        const card = document.createElement('div');
        card.className = `list-card ${locked ? 'done' : ''}`;
        card.style.background = locked ? '#f5f5f5' : '';
        card.innerHTML = `
          <div>
            <div style="font-size:15px;font-weight:800;">
              ${def.icon} ${def.name}
              ${special.item === id ? '<span class="req-tag ok">今日特價</span>' : ''}
              ${locked ? '<span class="req-tag no">需完工「海島市集」</span>' : ''}
            </div>
            <div class="item-sub">${def.desc}${def.seasons ? `｜適合季節：${def.seasons.map(x => D.SEASONS.find(ss => ss.id === x).name).join(' ')}` : ''}</div>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-primary btn-sm" ${locked || s.player.coins < price ? 'disabled' : ''} data-q="1">買 1 (🪙${price})</button>
            <button class="btn btn-accent btn-sm" ${locked || s.player.coins < price * 5 ? 'disabled' : ''} data-q="5">買 5</button>
          </div>
        `;
        card.querySelectorAll('button').forEach(b => {
          b.onclick = () => {
            G.buyItem(id, Number(b.dataset.q));
            renderModal();
          };
        });
        body.appendChild(card);
      });
    } else {
      const entries = Object.entries(s.player.inventory);
      if (entries.length === 0) {
        body.innerHTML = `<p style="text-align:center;color:#8d6e63;padding:30px 0;">背包沒有可以賣出的物品～</p>`;
        return;
      }
      entries.forEach(([id, qty]) => {
        const def = D.ITEMS[id];
        const price = G.getSellPrice(id);
        const card = document.createElement('div');
        card.className = 'list-card';
        card.innerHTML = `
          <div>
            <div style="font-size:15px;font-weight:800;">${def.icon} ${def.name} x${qty}</div>
            <div class="item-sub">單價 🪙${price}（全部賣出可得 🪙${price * qty}）</div>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-soft btn-sm" data-q="1">賣 1</button>
            <button class="btn btn-accent btn-sm" data-q="${qty}">全賣</button>
          </div>
        `;
        card.querySelectorAll('button').forEach(b => {
          b.onclick = () => {
            G.sellItem(id, Number(b.dataset.q));
            renderModal();
          };
        });
        body.appendChild(card);
      });
    }
  }

  function renderProjects(title, body) {
    title.textContent = '🏗️ 小島公共建設 & 委託總覽';
    const tab = currentTab || 'projects';
    setTabs([
      { id: 'projects', label: '公共建設專案' },
      { id: 'quests', label: '島民委託清單' },
    ], tab, () => renderModal());

    const s = G.getState();
    if (tab === 'projects') {
      D.PROJECTS.forEach(p => {
        const built = !!s.world.projects[p.id];
        const ok = !built && G.canAffordReq(p.req);
        const card = document.createElement('div');
        card.className = `list-card ${built ? 'done' : ''}`;
        card.innerHTML = `
          <div style="flex:1;min-width:220px;">
            <div style="font-size:16px;font-weight:800;">${p.icon} ${p.name} ${built ? '<span class="req-tag ok">已完工</span>' : ''}</div>
            <div class="item-sub">${p.desc}</div>
            ${!built ? `<div class="req-tags">${renderReqTags(p.req)}</div>` : `<div class="item-sub" style="color:#2e7d32;font-weight:700;">效果生效中：${p.bonus}</div>`}
          </div>
          ${!built ? `<button class="btn btn-accent" ${ok ? '' : 'disabled'}>出資建造</button>` : ''}
        `;
        const btn = card.querySelector('button');
        if (btn) btn.onclick = () => { G.fundProject(p.id); renderModal(); };
        body.appendChild(card);
      });
    } else {
      s.world.npcs.forEach(npc => {
        const def = D.NPCS.find(x => x.id === npc.id);
        const card = document.createElement('div');
        card.className = 'list-card';
        const hearts = '❤️'.repeat(Math.floor(npc.friendship)) + '🤍'.repeat(5 - Math.floor(npc.friendship));
        let qHtml = '<span class="item-sub">目前沒有新委託</span>';
        if (npc.quest) {
          const itemDef = D.ITEMS[npc.quest.item];
          const have = s.player.inventory[npc.quest.item] || 0;
          const canDo = have >= npc.quest.qty;
          qHtml = `
            <div style="font-size:13px;margin-top:4px;">${npc.quest.text}</div>
            <div class="req-tags">
              <span class="req-tag ${canDo ? 'ok' : 'no'}">${itemDef.icon} ${itemDef.name} ${have}/${npc.quest.qty}</span>
              <span class="req-tag ok">報酬 🪙${npc.quest.rewardCoins}</span>
            </div>
          `;
        }
        card.innerHTML = `
          <div>
            <div style="font-size:15px;font-weight:800;">${def.icon} ${def.name}（${def.role}） <span class="hearts" style="font-size:12px;">${hearts}</span></div>
            ${qHtml}
          </div>
        `;
        body.appendChild(card);
      });
    }
  }

  function renderCodex(title, body) {
    title.textContent = '📖 晴風嶼生態圖鑑';
    const tab = currentTab || 'fish';
    setTabs([
      { id: 'fish', label: '魚類與海寶' },
      { id: 'bug', label: '昆蟲' },
      { id: 'crop', label: '農作物' },
      { id: 'dish', label: '料理' },
      { id: 'material', label: '素材與礦產' },
    ], tab, () => renderModal());

    const codex = G.getState().codex[tab] || {};
    const list = Object.entries(D.ITEMS).filter(([, v]) => {
      if (tab === 'material') return v.cat === 'material' || v.cat === 'beach' || v.cat === 'special';
      return v.cat === tab;
    });
    const found = list.filter(([id]) => codex[id]).length;
    const summary = document.createElement('p');
    summary.className = 'item-sub';
    summary.style.marginBottom = '10px';
    summary.innerHTML = `收集進度：<strong>${found} / ${list.length}</strong>（${Math.round((found / Math.max(1, list.length)) * 100)}%）`;
    body.appendChild(summary);

    const grid = document.createElement('div');
    grid.className = 'item-grid';
    list.forEach(([id, v]) => {
      const ok = !!codex[id];
      const card = document.createElement('div');
      card.className = `item-card ${ok ? 'done' : 'locked'}`;
      card.innerHTML = `
        <div class="item-card-top">
          <span class="item-emoji">${ok ? v.icon : '❓'}</span>
          <div>
            <div class="item-name">${ok ? v.name : '尚未發現'}</div>
            <div class="item-sub">${ok ? v.desc : (v.where ? `棲息：${v.where === 'sea' ? '大海/碼頭' : '池塘'}` : '探索小島收集看看吧！')}</div>
          </div>
        </div>
      `;
      grid.appendChild(card);
    });
    body.appendChild(grid);
  }

  function renderAchievements(title, body) {
    title.textContent = '🏆 成就與統計';
    const s = G.getState();
    const done = D.ACHIEVEMENTS.filter(a => s.achievements[a.id]).length;
    const head = document.createElement('div');
    head.className = 'quest-box';
    head.innerHTML = `
      <strong>達成成就：${done} / ${D.ACHIEVEMENTS.length}</strong>｜
      收成 <strong>${s.stats.harvested}</strong>｜釣魚 <strong>${s.stats.fished}</strong>｜
      捕蟲 <strong>${s.stats.bugsCaught}</strong>｜料理 <strong>${s.stats.cooked}</strong>｜
      委託 <strong>${s.stats.questsDone}</strong>｜累計收益 <strong>🪙${s.player.totalEarned}</strong>
    `;
    body.appendChild(head);

    D.ACHIEVEMENTS.forEach(a => {
      const ok = !!s.achievements[a.id];
      const card = document.createElement('div');
      card.className = `list-card ${ok ? 'done' : ''}`;
      card.innerHTML = `
        <div>
          <div style="font-size:15px;font-weight:800;">${ok ? a.icon : '🔒'} ${a.name}</div>
          <div class="item-sub">${a.desc}</div>
        </div>
        <span class="req-tag ${ok ? 'ok' : 'no'}">${ok ? '已達成' : `獎勵 🪙${a.reward}`}</span>
      `;
      body.appendChild(card);
    });
  }

  function renderMap(title, body) {
    title.textContent = '🗺️ 晴風嶼全島地圖';
    const wrap = document.createElement('div');
    wrap.className = 'minimap-wrap';
    const c = document.createElement('canvas');
    c.id = 'minimapCanvas';
    const scale = 11;
    c.width = D.MAP_W * scale;
    c.height = D.MAP_H * scale;
    const mctx = c.getContext('2d');
    const s = G.getState();
    const season = G.getCurrentSeason();

    for (let y = 0; y < D.MAP_H; y++) {
      for (let x = 0; x < D.MAP_W; x++) {
        const t = s.world.tiles[y][x];
        mctx.fillStyle =
          t === W.TILE.WATER ? '#1e88b8' :
          t === W.TILE.SHALLOW ? '#47b8d4' :
          t === W.TILE.POND ? '#38a6c4' :
          t === W.TILE.SAND ? '#f3ddaa' :
          t === W.TILE.HIGHLAND ? '#8f877e' :
          t === W.TILE.PATH ? '#d7c2a3' :
          t === W.TILE.PIER ? '#a16b3b' :
          t === W.TILE.DIRT ? '#b88959' : season.grass;
        mctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    W.BUILDINGS.forEach(b => {
      mctx.fillStyle = b.type === 'home' ? '#d95b5b' : b.type === 'shop' ? '#26a69a' : '#6d4c41';
      mctx.fillRect(b.x * scale, b.y * scale, b.w * scale, b.h * scale);
    });
    D.PROJECTS.forEach(p => {
      mctx.fillStyle = s.world.projects[p.id] ? '#ffd54f' : '#ffffff';
      mctx.beginPath();
      mctx.arc((p.tileX + 0.5) * scale, (p.tileY + 0.5) * scale, 6, 0, Math.PI * 2);
      mctx.fill();
    });
    s.world.npcs.forEach(npc => {
      mctx.fillStyle = '#e91e63';
      mctx.beginPath();
      mctx.arc(npc.x * scale, npc.y * scale, 4.5, 0, Math.PI * 2);
      mctx.fill();
    });
    mctx.fillStyle = '#2979ff';
    mctx.strokeStyle = '#fff';
    mctx.lineWidth = 2;
    mctx.beginPath();
    mctx.arc(s.player.x * scale, s.player.y * scale, 5.5, 0, Math.PI * 2);
    mctx.fill();
    mctx.stroke();

    wrap.appendChild(c);
    const legend = document.createElement('div');
    legend.className = 'legend';
    legend.innerHTML = `
      <span>🔵 你</span>
      <span>💗 島民</span>
      <span>🟥 我的小屋</span>
      <span>🟩 雜貨鋪</span>
      <span>🟡 已完工建設</span>
      <span>⚪ 建設預定地</span>
    `;
    wrap.appendChild(legend);
    body.appendChild(wrap);
  }

  function renderSettings(title, body) {
    title.textContent = '⚙️ 設定與存檔';
    body.innerHTML = `
      <div class="list-card">
        <div>
          <div style="font-weight:800;">🎵 背景音樂 (BGM)</div>
          <div class="item-sub">五聲音階輕鬆島嶼旋律</div>
        </div>
        <button id="btnToggleBgm" class="btn ${A.isBgmOn() ? 'btn-primary' : 'btn-soft'}">${A.isBgmOn() ? '開啟中' : '已靜音'}</button>
      </div>
      <div class="list-card">
        <div>
          <div style="font-weight:800;">🔊 音效 (SFX)</div>
          <div class="item-sub">伐木、釣魚、收成與對話音效</div>
        </div>
        <button id="btnToggleSfx" class="btn ${A.isSfxOn() ? 'btn-primary' : 'btn-soft'}">${A.isSfxOn() ? '開啟中' : '已靜音'}</button>
      </div>
      <div class="list-card">
        <div>
          <div style="font-weight:800;">💾 進度存檔</div>
          <div class="item-sub">遊戲會自動在換日時儲存，也可手動匯出備份檔。</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button id="btnSaveNow" class="btn btn-primary btn-sm">立即存檔</button>
          <button id="btnExport" class="btn btn-soft btn-sm">匯出 JSON</button>
          <button id="btnImport" class="btn btn-soft btn-sm">匯入存檔</button>
        </div>
      </div>
      <div class="list-card">
        <div>
          <div style="font-weight:800;">🌙 快速休息</div>
          <div class="item-sub">直接進入下一天並恢復全部體力（作物會生長）</div>
        </div>
        <button id="btnSleepNow" class="btn btn-accent btn-sm">睡到明天</button>
      </div>
      <div class="list-card">
        <div>
          <div style="font-weight:800;color:#c62828;">🗑️ 重新開始</div>
          <div class="item-sub">清除目前存檔，從第 1 天重新遊玩</div>
        </div>
        <button id="btnReset" class="btn btn-danger btn-sm">重置小島</button>
      </div>
    `;
    $('btnToggleBgm').onclick = () => { A.toggleBgm(); renderModal(); };
    $('btnToggleSfx').onclick = () => { A.toggleSfx(); renderModal(); };
    $('btnSaveNow').onclick = () => G.saveGame(false);
    $('btnExport').onclick = () => G.exportSave();
    $('btnImport').onclick = () => $('importFileInput').click();
    $('btnSleepNow').onclick = () => { closeModal(); G.sleepNextDay(); };
    $('btnReset').onclick = () => {
      if (confirm('確定要清除存檔並重新開始嗎？')) {
        G.resetGame();
        closeModal();
      }
    };
  }

  // NPC 對話彈窗
  function openNpcDialog(npc, def) {
    currentModal = 'npc';
    G.setPaused(true);
    $('modalBackdrop').classList.remove('hidden');
    setTabs([]);
    $('modalTitle').textContent = `${def.icon} ${def.name}・${def.role}`;
    const body = $('modalBody');
    const festDouble = G.getFestivalToday()?.name === '櫻花野餐祭' ? 2 : 1;

    if (!npc.talkedToday) {
      npc.talkedToday = true;
      npc.friendship = Math.min(5, +(npc.friendship + 0.15 * festDouble).toFixed(2));
      A.sfx.talk();
    }

    const hearts = '❤️'.repeat(Math.floor(npc.friendship)) + '🤍'.repeat(5 - Math.floor(npc.friendship));
    const greeting = def.greetings[Math.floor(Math.random() * def.greetings.length)];
    const inv = G.getState().player.inventory;

    let questHtml = '';
    if (npc.quest) {
      const qDef = D.ITEMS[npc.quest.item];
      const have = inv[npc.quest.item] || 0;
      const canDo = have >= npc.quest.qty;
      questHtml = `
        <div class="quest-box">
          <strong>💌 委託任務：</strong>${npc.quest.text}
          <div class="req-tags" style="margin-top:8px;align-items:center;">
            <span class="req-tag ${canDo ? 'ok' : 'no'}">${qDef.icon} ${qDef.name} ${have}/${npc.quest.qty}</span>
            <span class="req-tag ok">報酬 🪙${npc.quest.rewardCoins}</span>
            <button id="btnTurnIn" class="btn btn-accent btn-sm" ${canDo ? '' : 'disabled'}>交付委託</button>
          </div>
        </div>
      `;
    }

    const giftCandidates = Object.entries(inv).filter(([id]) => D.ITEMS[id].cat !== 'seed').slice(0, 10);

    body.innerHTML = `
      <div class="npc-header">
        <div class="npc-avatar">${def.icon}</div>
        <div>
          <div style="font-size:20px;font-weight:900;">${def.name}</div>
          <div class="hearts">${hearts} <span style="font-size:12px;color:#795548;letter-spacing:0;">(${npc.friendship.toFixed(1)}/5)</span></div>
          <div class="item-sub">最喜歡：${def.loves.slice(0, 3).map(id => D.ITEMS[id].icon + D.ITEMS[id].name).join('、')}</div>
        </div>
      </div>
      <div id="npcSpeech" class="npc-speech">${greeting}</div>
      ${questHtml}
      <div>
        <div style="font-weight:800;font-size:13px;margin-bottom:8px;">🎁 送一份禮物（今日${npc.giftedToday ? '已贈禮' : '尚未贈禮'}）：</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;" id="giftBtns">
          ${giftCandidates.length === 0 ? '<span class="item-sub">背包暫時沒有可送的禮物喔～</span>' :
            giftCandidates.map(([id, qty]) => `<button class="btn btn-soft btn-sm" data-gift="${id}" ${npc.giftedToday ? 'disabled' : ''}>${D.ITEMS[id].icon} ${D.ITEMS[id].name} (${qty})</button>`).join('')}
        </div>
      </div>
    `;

    const turnIn = $('btnTurnIn');
    if (turnIn) {
      turnIn.onclick = () => {
        if (G.completeQuest(npc)) {
          openNpcDialog(npc, def);
        }
      };
    }
    body.querySelectorAll('button[data-gift]').forEach(btn => {
      btn.onclick = () => {
        const res = G.giftNpc(npc, def, btn.dataset.gift);
        $('npcSpeech').textContent = res.msg;
        setTimeout(() => {
          if (currentModal === 'npc') openNpcDialog(npc, def);
        }, 1200);
      };
    });
  }

  return {
    toast, updateHUD, refreshHotbar,
    openModal, closeModal, openNpcDialog,
    showFishingBar, updateFishingBar, hideFishingBar,
    isModalOpen: () => currentModal !== null,
  };
})();
