// 晴風嶼 — 啟動與輸入事件綁定
(() => {
  const G = window.ISLAND_GAME;
  const R = window.ISLAND_RENDER;
  const UI = window.ISLAND_UI;
  const A = window.ISLAND_AUDIO;

  const canvas = document.getElementById('gameCanvas');
  R.init(canvas);

  // 初始化標題畫面背景動態預覽
  const hasSave = G.hasSave();
  const btnContinue = document.getElementById('btnContinue');
  const btnNewGame = document.getElementById('btnNewGame');
  if (hasSave) btnContinue.classList.remove('hidden');
  G.preview();

  function enterGame(useSave) {
    document.getElementById('titleScreen').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    G.start(useSave);
    A.unlock();
  }

  btnContinue.onclick = () => enterGame(true);
  btnNewGame.onclick = () => {
    if (hasSave && !confirm('開始新遊戲會覆蓋原本的小島進度，確定嗎？')) return;
    enterGame(false);
  };

  // 右上角選單按鈕
  document.querySelectorAll('.icon-btn[data-modal]').forEach(btn => {
    btn.onclick = () => {
      if (UI.isModalOpen()) UI.closeModal();
      UI.openModal(btn.dataset.modal);
    };
  });

  // 彈窗關閉
  document.getElementById('modalClose').onclick = () => UI.closeModal();
  document.getElementById('modalBackdrop').onclick = (e) => {
    if (e.target.id === 'modalBackdrop') UI.closeModal();
  };

  // 匯入存檔
  document.getElementById('importFileInput').onchange = (e) => {
    const file = e.target.files[0];
    if (file) G.importSave(file);
    e.target.value = '';
  };

  // 鍵盤事件
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    G.setKey(e.code, true);

    if (e.code === 'Escape' && UI.isModalOpen()) {
      UI.closeModal();
      return;
    }

    if (!G.isStarted()) return;

    // 快捷鍵開關面板
    if (!e.repeat) {
      if (e.code === 'KeyB') return UI.isModalOpen() ? UI.closeModal() : UI.openModal('bag');
      if (e.code === 'KeyC') return UI.isModalOpen() ? UI.closeModal() : UI.openModal('craft');
      if (e.code === 'KeyK') return UI.isModalOpen() ? UI.closeModal() : UI.openModal('cook');
      if (e.code === 'KeyP') return UI.isModalOpen() ? UI.closeModal() : UI.openModal('projects');
      if (e.code === 'KeyX') return UI.isModalOpen() ? UI.closeModal() : UI.openModal('codex');
      if (e.code === 'KeyJ') return UI.isModalOpen() ? UI.closeModal() : UI.openModal('achievements');
      if (e.code === 'KeyM') return UI.isModalOpen() ? UI.closeModal() : UI.openModal('map');
    }

    if (UI.isModalOpen()) return;

    // 釣魚長按
    if (e.code === 'Space' && G.getFishing().active) {
      if (G.getFishing().phase === 'reeling') {
        G.setFishingHold(true);
      } else if (!e.repeat) {
        G.performAction();
      }
      return;
    }

    if (!e.repeat) {
      if (e.code === 'Space' || e.code === 'Enter') {
        G.performAction();
      } else if (e.code === 'KeyE') {
        const nearby = G.findNearbyInteractable();
        if (nearby) G.executeNearby(nearby);
        else G.performAction();
      } else if (e.code.startsWith('Digit')) {
        const num = Number(e.code.replace('Digit', ''));
        const p = G.getState().player;
        if (num >= 1 && num <= 7) {
          p.mode = 'tool';
          p.selectedSlot = num - 1;
          A.sfx.ui();
          UI.refreshHotbar();
        } else if (num === 8) {
          p.mode = 'seed';
          A.sfx.ui();
          UI.refreshHotbar();
        } else if (num === 9) {
          p.mode = 'decor';
          A.sfx.ui();
          UI.refreshHotbar();
        }
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    G.setKey(e.code, false);
    if (e.code === 'Space') G.setFishingHold(false);
  });

  // 滑鼠移動 & 點擊 Canvas
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    G.setHoverTile(R.screenToTile(e.clientX - rect.left, e.clientY - rect.top));
  });
  canvas.addEventListener('mouseleave', () => G.setHoverTile(null));

  canvas.addEventListener('mousedown', (e) => {
    if (UI.isModalOpen() || !G.isStarted()) return;
    if (G.getFishing().active && G.getFishing().phase === 'reeling') {
      G.setFishingHold(true);
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const tile = R.screenToTile(e.clientX - rect.left, e.clientY - rect.top);
    const p = G.getState().player;
    // 自動面向點擊方向
    const dx = tile.x + 0.5 - p.x;
    const dy = tile.y + 0.5 - p.y;
    if (Math.abs(dx) > Math.abs(dy)) p.dir = dx > 0 ? 'right' : 'left';
    else p.dir = dy > 0 ? 'down' : 'up';

    // 如果點擊夠近就直接對目標格執行
    if (Math.hypot(dx, dy) <= 3.2) G.performAction(tile);
    else G.performAction();
  });

  window.addEventListener('mouseup', () => G.setFishingHold(false));

  // 手機觸控搖桿按鈕
  document.querySelectorAll('.dpad-btn').forEach(btn => {
    const dir = btn.dataset.dir;
    const start = (e) => {
      e.preventDefault();
      if (dir === 'up') G.setTouchMove(0, -1);
      if (dir === 'down') G.setTouchMove(0, 1);
      if (dir === 'left') G.setTouchMove(-1, 0);
      if (dir === 'right') G.setTouchMove(1, 0);
    };
    const end = (e) => { e.preventDefault(); G.setTouchMove(0, 0); };
    btn.addEventListener('touchstart', start, { passive: false });
    btn.addEventListener('touchend', end, { passive: false });
    btn.addEventListener('touchcancel', end, { passive: false });
  });

  const touchAct = document.getElementById('btnTouchAct');
  touchAct.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (G.getFishing().active && G.getFishing().phase === 'reeling') {
      G.setFishingHold(true);
    } else {
      G.performAction();
    }
  }, { passive: false });
  touchAct.addEventListener('touchend', (e) => {
    e.preventDefault();
    G.setFishingHold(false);
  }, { passive: false });

  document.getElementById('btnTouchInteract').addEventListener('touchstart', (e) => {
    e.preventDefault();
    const nearby = G.findNearbyInteractable();
    if (nearby) G.executeNearby(nearby);
    else G.performAction();
  }, { passive: false });
})();
