// 晴風嶼 — 16-bit 像素風精靈圖產生器（純程式生成離屏 Canvas，零外部圖片）
window.ISLAND_SPRITES = (() => {
  const cache = new Map();

  function makeCanvas(w, h, drawFn) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, w, h);
    return c;
  }

  function makePixelSprite(rows, palette) {
    const h = rows.length;
    const w = Math.max(...rows.map(r => r.length));
    return makeCanvas(w, h, (ctx) => {
      for (let y = 0; y < h; y++) {
        const row = rows[y];
        for (let x = 0; x < row.length; x++) {
          const ch = row[x];
          if (ch === '.' || ch === ' ') continue;
          const col = palette[ch];
          if (!col) continue;
          ctx.fillStyle = col;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
  }

  function flipX(sprite) {
    return makeCanvas(sprite.width, sprite.height, (ctx, w, h) => {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(sprite, 0, 0);
    });
  }

  function getCached(key, builder) {
    if (!cache.has(key)) cache.set(key, builder());
    return cache.get(key);
  }

  // ===== 季節調色盤 =====
  const SEASON_PAL = {
    spring: {
      grassA: '#6ab855', grassB: '#5ea84b', grassHi: '#85d16b', grassSh: '#4d8e3e', flower: '#f9a8c9',
      leafA: '#f6a8c6', leafB: '#e47ba4', leafC: '#ffd1e3', leafOut: '#7d3a58',
      altA: '#64b85e', altB: '#4a9448', altC: '#8ad47f', altOut: '#2b572d',
    },
    summer: {
      grassA: '#55ad4c', grassB: '#4b9e43', grassHi: '#74c863', grassSh: '#3d8538', flower: '#ffe066',
      leafA: '#449e49', leafB: '#2f7a38', leafC: '#6ec464', altOut: '#1f4d26',
      altA: '#54b457', altB: '#3a8c41', altC: '#81d479', leafOut: '#1f4d26',
    },
    autumn: {
      grassA: '#9eb04d', grassB: '#8fa144', grassHi: '#b8c963', grassSh: '#738235', flower: '#ffb74d',
      leafA: '#e37734', leafB: '#b84b22', leafC: '#f6a74b', leafOut: '#5c2414',
      altA: '#d95442', altB: '#9e2e24', altC: '#f0825b', altOut: '#521a16',
    },
    winter: {
      grassA: '#dceaf0', grassB: '#cde0e8', grassHi: '#f4fbff', grassSh: '#a8c2ce', flower: '#90caf9',
      leafA: '#e5f0f5', leafB: '#9cb5c2', leafC: '#ffffff', leafOut: '#4d6775',
      altA: '#8ea8b5', altB: '#6a8694', altC: '#dceaf0', altOut: '#3c515c',
    },
  };

  // ===== 地形磁貼 (16x16) =====
  function getTile(kind, seasonId, variant = 0) {
    return getCached(`tile:${kind}:${seasonId}:${variant}`, () => {
      const sp = SEASON_PAL[seasonId] || SEASON_PAL.spring;
      return makeCanvas(16, 16, (ctx) => {
        if (kind === 'water') {
          ctx.fillStyle = '#1b78a8';
          ctx.fillRect(0, 0, 16, 16);
          ctx.fillStyle = '#238bc0';
          ctx.fillRect(0, (variant * 4) % 16, 16, 2);
          ctx.fillStyle = '#6ec8e8';
          if (variant % 2 === 0) {
            ctx.fillRect(2, 4, 4, 1);
            ctx.fillRect(10, 11, 4, 1);
          } else {
            ctx.fillRect(5, 6, 4, 1);
            ctx.fillRect(1, 13, 3, 1);
          }
          return;
        }
        if (kind === 'shallow') {
          ctx.fillStyle = '#42b3cf';
          ctx.fillRect(0, 0, 16, 16);
          ctx.fillStyle = '#5ac6de';
          ctx.fillRect(0, (variant * 3) % 16, 16, 2);
          ctx.fillStyle = '#c4f2fc';
          if (variant % 2 === 0) {
            ctx.fillRect(3, 5, 5, 1);
            ctx.fillRect(9, 12, 4, 1);
          } else {
            ctx.fillRect(6, 7, 5, 1);
            ctx.fillRect(2, 13, 4, 1);
          }
          return;
        }
        if (kind === 'pond') {
          ctx.fillStyle = '#339ebc';
          ctx.fillRect(0, 0, 16, 16);
          ctx.fillStyle = '#4eb8d1';
          ctx.fillRect(2, (variant * 5) % 16, 8, 1);
          ctx.fillStyle = '#bdf2fc';
          ctx.fillRect((variant * 3 + 4) % 12, 9, 3, 1);
          return;
        }
        if (kind === 'sand') {
          ctx.fillStyle = variant % 2 === 0 ? '#f0d79e' : '#e8cc8e';
          ctx.fillRect(0, 0, 16, 16);
          ctx.fillStyle = '#fff0c7';
          ctx.fillRect((variant * 5) % 14, 2, 2, 1);
          ctx.fillRect(9, (variant * 7 + 4) % 14, 2, 1);
          ctx.fillStyle = '#cfb073';
          if (variant === 0) { ctx.fillRect(3, 11, 2, 1); ctx.fillRect(12, 5, 1, 1); }
          if (variant === 2) { ctx.fillRect(6, 6, 1, 1); ctx.fillRect(11, 13, 2, 1); }
          return;
        }
        if (kind === 'highland') {
          ctx.fillStyle = seasonId === 'winter' ? '#b0c5cf' : variant % 2 === 0 ? '#8c837a' : '#80776e';
          ctx.fillRect(0, 0, 16, 16);
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.fillRect(1, 1, 5, 1);
          ctx.fillRect(9, 8, 4, 1);
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          ctx.fillRect(0, 14, 16, 2);
          if (variant === 1) { ctx.fillRect(4, 5, 2, 2); }
          return;
        }
        if (kind === 'path') {
          ctx.fillStyle = '#c4ab88';
          ctx.fillRect(0, 0, 16, 16);
          // 像素石板路
          const stones = [
            [1, 1, 6, 6], [8, 1, 7, 5],
            [1, 8, 5, 7], [7, 7, 8, 8],
          ];
          stones.forEach(([sx, sy, sw, sh], i) => {
            ctx.fillStyle = i % 2 === 0 ? '#dfcba8' : '#d5bf9a';
            ctx.fillRect(sx, sy, sw, sh);
            ctx.fillStyle = '#efe0c5';
            ctx.fillRect(sx, sy, sw, 1);
            ctx.fillStyle = '#a88f6c';
            ctx.fillRect(sx, sy + sh - 1, sw, 1);
          });
          return;
        }
        if (kind === 'pier') {
          ctx.fillStyle = '#1b78a8';
          ctx.fillRect(0, 0, 16, 16);
          // 4 條木板
          for (let y = 0; y < 16; y += 4) {
            ctx.fillStyle = y % 8 === 0 ? '#b88454' : '#a97648';
            ctx.fillRect(0, y, 16, 3);
            ctx.fillStyle = '#d19d6b';
            ctx.fillRect(0, y, 16, 1);
            ctx.fillStyle = '#634125';
            ctx.fillRect(0, y + 3, 16, 1);
            // 鐵釘
            ctx.fillStyle = '#47301e';
            ctx.fillRect(2, y + 1, 1, 1);
            ctx.fillRect(13, y + 1, 1, 1);
          }
          return;
        }
        if (kind === 'dirt') {
          ctx.fillStyle = variant % 2 === 0 ? '#b07f4f' : '#a67647';
          ctx.fillRect(0, 0, 16, 16);
          ctx.fillStyle = '#c49362';
          ctx.fillRect(3, 4, 2, 1); ctx.fillRect(11, 10, 2, 1);
          ctx.fillStyle = '#875c36';
          ctx.fillRect(7, 12, 2, 1); ctx.fillRect(13, 3, 1, 1);
          return;
        }
        if (kind === 'tilled_dry' || kind === 'tilled_wet') {
          const wet = kind === 'tilled_wet';
          ctx.fillStyle = wet ? '#52321b' : '#855836';
          ctx.fillRect(0, 0, 16, 16);
          ctx.fillStyle = wet ? '#3b2210' : '#633f24';
          ctx.fillRect(1, 0, 14, 1);
          ctx.fillRect(1, 15, 14, 1);
          for (let y = 3; y <= 12; y += 3) {
            ctx.fillStyle = wet ? '#3b2210' : '#633f24';
            ctx.fillRect(2, y, 12, 1);
            ctx.fillStyle = wet ? '#6e4729' : '#a16e47';
            ctx.fillRect(2, y + 1, 12, 1);
          }
          return;
        }
        // grass
        ctx.fillStyle = variant % 2 === 0 ? sp.grassA : sp.grassB;
        ctx.fillRect(0, 0, 16, 16);
        if (variant === 0) {
          ctx.fillStyle = sp.grassHi;
          ctx.fillRect(2, 4, 1, 2); ctx.fillRect(3, 5, 1, 1);
          ctx.fillRect(11, 10, 1, 2); ctx.fillRect(12, 9, 1, 3);
        } else if (variant === 1) {
          ctx.fillStyle = sp.grassSh;
          ctx.fillRect(6, 12, 2, 1); ctx.fillRect(12, 3, 1, 2);
          ctx.fillStyle = sp.grassHi;
          ctx.fillRect(4, 3, 1, 1);
        } else if (variant === 2) {
          ctx.fillStyle = sp.flower;
          ctx.fillRect(10, 5, 1, 1);
          ctx.fillStyle = '#fff';
          ctx.fillRect(11, 5, 1, 1); ctx.fillRect(10, 4, 1, 1);
        } else {
          ctx.fillStyle = sp.grassHi;
          ctx.fillRect(5, 8, 1, 2);
          ctx.fillStyle = sp.grassSh;
          ctx.fillRect(11, 12, 2, 1);
        }
      });
    });
  }

  // ===== 角色精靈 (16x20 像素) =====
  function buildCharFrames(pal) {
    const downIdle = makePixelSprite([
      '....OOOOOOOO....',
      '...OSSSSSSSSO...',
      '..OSHHHHHHHHSO..',
      '.OOSSSSSSSSSSOO.',
      '..OFFFFFFFFFTO..',
      '..OFKEFFFFEKFO..',
      '..OFPFFFFFFPFO..',
      '..OFFFFFFFFFTO..',
      '...OCCCCCCCCO...',
      '...OBBBBBBBBO...',
      '..OABBBBBBBAOO..',
      '..OABBBBBBBBAO..',
      '..OOBBBBBBBBOO..',
      '...OOBB..BBOO...',
      '...ODDO..ODDO...',
      '...OOOO..OOOO...',
    ], pal);

    const downWalk = makePixelSprite([
      '....OOOOOOOO....',
      '...OSSSSSSSSO...',
      '..OSHHHHHHHHSO..',
      '.OOSSSSSSSSSSOO.',
      '..OFFFFFFFFFTO..',
      '..OFKEFFFFEKFO..',
      '..OFPFFFFFFPFO..',
      '..OFFFFFFFFFTO..',
      '...OCCCCCCCCO...',
      '..OOBBBBBBBBOO..',
      '..OABBBBBBBBAO..',
      '..OABBBBBBBBAO..',
      '...OBBBBBBBBO...',
      '...ODDO..OBBO...',
      '...OOOO..ODDO...',
      '.........OOOO...',
    ], pal);

    const upIdle = makePixelSprite([
      '....OOOOOOOO....',
      '...OSSSSSSSSO...',
      '..OSHHHHHHHHSO..',
      '.OOSSSSSSSSSSOO.',
      '..OOHHHHHHHHOO..',
      '..OHHHHHHHHHHO..',
      '..OHHHHHHHHHHO..',
      '...OHHHHHHHHO...',
      '...OCCCCCCCCO...',
      '...OBBBBBBBBO...',
      '..OABBBBBBBAOO..',
      '..OABBBBBBBBAO..',
      '..OOBBBBBBBBOO..',
      '...OOBB..BBOO...',
      '...ODDO..ODDO...',
      '...OOOO..OOOO...',
    ], pal);

    const upWalk = makePixelSprite([
      '....OOOOOOOO....',
      '...OSSSSSSSSO...',
      '..OSHHHHHHHHSO..',
      '.OOSSSSSSSSSSOO.',
      '..OOHHHHHHHHOO..',
      '..OHHHHHHHHHHO..',
      '..OHHHHHHHHHHO..',
      '...OHHHHHHHHO...',
      '...OCCCCCCCCO...',
      '..OOBBBBBBBBOO..',
      '..OABBBBBBBBAO..',
      '..OABBBBBBBBAO..',
      '...OBBBBBBBBO...',
      '...ODDO..OBBO...',
      '...OOOO..ODDO...',
      '.........OOOO...',
    ], pal);

    const rightIdle = makePixelSprite([
      '....OOOOOOOO....',
      '...OSSSSSSSSO...',
      '..OSHHHHHHHHSO..',
      '.OOSSSSSSSSSSOO.',
      '...OFFFFFFFTO...',
      '...OFFFFFEKFO...',
      '...OFFFFFPFFO...',
      '...OFFFFFFFTO...',
      '...OCCCCCCCCO...',
      '...OBBBBBBBBO...',
      '...OBBBBBBBBO...',
      '...OAAABBBBBO...',
      '...OBBBBBBBBO...',
      '...OOBB..BBOO...',
      '...ODDO..ODDO...',
      '...OOOO..OOOO...',
    ], pal);

    const rightWalk = makePixelSprite([
      '....OOOOOOOO....',
      '...OSSSSSSSSO...',
      '..OSHHHHHHHHSO..',
      '.OOSSSSSSSSSSOO.',
      '...OFFFFFFFTO...',
      '...OFFFFFEKFO...',
      '...OFFFFFPFFO...',
      '...OFFFFFFFTO...',
      '...OCCCCCCCCO...',
      '...OBBBBBBBBO...',
      '...OABBBBBBAO...',
      '...OBBBBBBBBO...',
      '...OBBBBBBBBO...',
      '..ODDO...OBBO...',
      '..OOOO...ODDO...',
      '.........OOOO...',
    ], pal);

    return {
      down: [downIdle, downWalk],
      up: [upIdle, upWalk],
      right: [rightIdle, rightWalk],
      left: [flipX(rightIdle), flipX(rightWalk)],
    };
  }

  function getCharFrame(id, dir, frameIdx) {
    const frames = getCached(`char:${id}`, () => {
      const palettes = {
        player: {
          O: '#2e221b', S: '#f5d07a', H: '#d49d44', F: '#ffdfc4', T: '#f0bfa0',
          K: '#262626', E: '#403025', P: '#f48fb1', C: '#e86f52', B: '#3b82d6',
          A: '#ffdfc4', D: '#5d4037',
        },
        amu: {
          O: '#2e221b', S: '#546e7a', H: '#37474f', F: '#9c6644', T: '#7f4f24',
          K: '#1f1a17', E: '#1f1a17', P: '#e89b8e', C: '#e0a96d', B: '#5c4033',
          A: '#9c6644', D: '#3e2723',
        },
        mikan: {
          O: '#2e221b', S: '#5cb85c', H: '#3e8e41', F: '#f08b32', T: '#d9721e',
          K: '#1f1a17', E: '#1f1a17', P: '#f8bbd0', C: '#fff3d6', B: '#4e944f',
          A: '#f08b32', D: '#5d4037',
        },
        umi: {
          O: '#1e272e', S: '#1e88e5', H: '#0d47a1', F: '#455a64', T: '#37474f',
          K: '#111111', E: '#111111', P: '#ffb74d', C: '#eceff1', B: '#263238',
          A: '#eceff1', D: '#ff9800',
        },
        bobo: {
          O: '#4a2c3a', S: '#ff7043', H: '#e64a19', F: '#f8bbd0', T: '#f48fb1',
          K: '#2b1b22', E: '#2b1b22', P: '#ff8a80', C: '#fff8e1', B: '#fff3e0',
          A: '#f8bbd0', D: '#a1887f',
        },
      };
      return buildCharFrames(palettes[id] || palettes.player);
    });
    const list = frames[dir] || frames.down;
    return list[frameIdx % list.length];
  }

  // ===== 樹木 (24x28) =====
  function getTree(type, seasonId, hasFruit) {
    return getCached(`tree:${type}:${seasonId}:${hasFruit ? 1 : 0}`, () => {
      const sp = SEASON_PAL[seasonId] || SEASON_PAL.spring;
      if (type === 'palm') {
        return makePixelSprite([
          '..........GGGG..........',
          '....GGGG.GGLLGG.GGGG....',
          '..GGLLLLGGLLLLGGLLLLGG..',
          '.GLLLGGLLLLOOLLLLGGLLLG.',
          '..GG...GGLLFFLLGG...GG..',
          '......GG.GGFFGG.GG......',
          '..........OTTO..........',
          '.........OTBTO..........',
          '.........OTTO...........',
          '........OTBTO...........',
          '........OTTO............',
          '........OTBTO...........',
          '.........OTTO...........',
          '.........OTBTO..........',
          '.........OTTO...........',
          '........OTBBTO..........',
          '........OOTTOO..........',
        ], {
          G: '#2e7d32', L: '#66bb6a', O: '#4e342e', T: '#a4754b', B: '#7c5331',
          F: hasFruit ? '#6d4c41' : '#66bb6a',
        });
      }

      const isHard = type === 'hardwood';
      const fruitCol = type === 'apple' ? '#e53935' : type === 'orange' ? '#fb8c00' : (isHard ? sp.altA : sp.leafA);
      const pal = {
        O: isHard ? sp.altOut : sp.leafOut,
        A: isHard ? sp.altA : sp.leafA,
        B: isHard ? sp.altB : sp.leafB,
        C: isHard ? sp.altC : sp.leafC,
        F: hasFruit ? fruitCol : (isHard ? sp.altA : sp.leafA),
        T: isHard ? '#6d4c41' : '#9c6644',
        D: isHard ? '#4a3126' : '#6e452b',
        K: '#2e221b',
      };
      return makePixelSprite([
        '.......OOOOOOOOOO.......',
        '.....OOCCCCCCCCCCOO.....',
        '....OCCCCCAAACCCCCCO....',
        '...OCCCAAAFAAAAACCCCO...',
        '..OCCCAAAAAAAAAAAAACCO..',
        '.OCAAAAFAAAAAAAAAAAFACO.',
        '.OAAAAAABBBBBBBAAAAAAAO.',
        '.OBAAABBBBBBBBBBBBAAABO.',
        '.OBBBBBBAFFABBBABBBBBBO.',
        '..OBBBBBBBBBBBBBBBBBBO..',
        '...OOBBBBBBBBBBBBBBOO...',
        '....OOBBBBBBBBBBBBOO....',
        '......OOKTTDDTKOO.......',
        '........KTTDDTK.........',
        '........KTTDDTK.........',
        '........KTTDDTK.........',
        '.......KTTTDDTTK........',
        '.......KKKTTTTKK........',
      ], pal);
    });
  }

  // ===== 灌木叢 (16x14) =====
  function getBush(seasonId, hasFruit) {
    return getCached(`bush:${seasonId}:${hasFruit ? 1 : 0}`, () => {
      const f = hasFruit ? '#7e57c2' : (seasonId === 'winter' ? '#b0c5cf' : '#43a047');
      const g1 = seasonId === 'winter' ? '#dceaf0' : '#43a047';
      const g2 = seasonId === 'winter' ? '#8ea8b5' : '#2e7d32';
      const g3 = seasonId === 'winter' ? '#f4fbff' : '#66bb6a';
      return makePixelSprite([
        '....OOOOOOOO....',
        '..OOGGGGGGGGOO..',
        '.OGGHGGFGGGGHGO.',
        '.OGGGHGGGGGGGOO.',
        'OGGFGGGGGGGFGGGO',
        'OGDDDDDDDDDDDDGO',
        'OODDDDDDDDDDDDOO',
        '..OODDD..DDDOO..',
        '...OOOO..OOOO...',
      ], { O: '#1f3b21', G: g1, D: g2, H: g3, F: f });
    });
  }

  // ===== 岩石與礦脈 (16x14) =====
  function getRock(type) {
    return getCached(`rock:${type}`, () => {
      const ore = type === 'iron' ? '#cfd8dc' : type === 'gold_ore' ? '#ffd54f' : type === 'crystal' ? '#4dd0e1' : '#9e9e9e';
      const oreHi = type === 'iron' ? '#ffffff' : type === 'gold_ore' ? '#fff59d' : type === 'crystal' ? '#e0f7fa' : '#bdbdbd';
      return makePixelSprite([
        '....OOOOOOOO....',
        '..OOHHHHHHHHOO..',
        '.OHHGGGGXGGGHGO.',
        '.OHGGXXGGYGGDDO.',
        'OGGGGGGGGXGGDDDO',
        'OGGDDGGYGGGGDDDO',
        'OGDDDDDDDDDDDDDO',
        'ODDDDDDDDDDDDDDO',
        '.OODDDDDDDDDDOO.',
        '...OOOOOOOOOO...',
      ], { O: '#263238', H: '#bdbdbd', G: '#8e969a', D: '#5e676c', X: ore, Y: oreHi });
    });
  }

  // ===== 拾取物與寶藏 (12x12) =====
  function getPickup(itemId) {
    return getCached(`pickup:${itemId}`, () => {
      const map = {
        shell: makePixelSprite([
          '...OOOO...', '..OPPPPO..', '.OPWPWPPO.', '.OWPWPWPO.', 'OOPPPPPPOO', '..OOOOOO..',
        ], { O: '#5d4037', P: '#f8bbd0', W: '#fff8e1' }),
        coral: makePixelSprite([
          '.OO...OO..', 'ORRO.ORRO.', '.OORORRO..', '..OORRO...', '..ORROO...', '..OOOOO...',
        ], { O: '#5d1c1c', R: '#ff6f61' }),
        pearl: makePixelSprite([
          '...OOOO...', '..OWWWWO..', '.OWWCCWWO.', '.OWWWWWWO.', '..OWWWWO..', '...OOOO...',
        ], { O: '#455a64', W: '#fafafa', C: '#b2ebf2' }),
        flower: makePixelSprite([
          '...OOOO...', '..OYYYYO..', '.OYOOWOYO.', '..OYYYYO..', '...OGGO...', '...OGGO...',
        ], { O: '#2e221b', Y: '#ffca28', W: '#fff', G: '#43a047' }),
        mushroom: makePixelSprite([
          '..OOOOOO..', '.ORWWRWRO.', 'ORRRRRWWRO', '.OOSSSSOO.', '..OSSSSO..', '..OOOOOO..',
        ], { O: '#3e2723', R: '#e53935', W: '#fff8e1', S: '#f5e1c8' }),
        fiber: makePixelSprite([
          '.O..O..O..', 'OG.OG.OG..', '.OGOGOG...', '..OGGG....', '..OOOOO...',
        ], { O: '#1f3b21', G: '#66bb6a' }),
        honey: makePixelSprite([
          '..OOOOOO..', '.OYYYYYYO.', '.OYYOOYYO.', '.OYYYYYYO.', '.OADDDDAO.', '..OOOOOO..',
        ], { O: '#4e342e', Y: '#ffca28', A: '#fb8c00', D: '#f57c00' }),
        treasure: makePixelSprite([
          'YY......YY', '.YY....YY.', '..YY..YY..', '...YYYY...', '..YY..YY..', '.YY....YY.', 'YY......YY',
        ], { Y: '#ffeb3b' }),
      };
      return map[itemId] || map.flower;
    });
  }

  // ===== 農作物 (16x16) =====
  function getCrop(cropId, stage) {
    return getCached(`crop:${cropId}:${stage}`, () => {
      if (stage === 0) {
        return makePixelSprite([
          '................',
          '................',
          '....OO...OO.....',
          '...OGGO.OGGO....',
          '....OO...OO.....',
          '.....G...G......',
          '................',
        ], { O: '#2b572d', G: '#7ed957' });
      }
      if (stage === 1) {
        return makePixelSprite([
          '.....OOOOOO.....',
          '...OOGGGGGGOO...',
          '..OGGGHHGGGGGO..',
          '...OGGGGGGGGO...',
          '....OOOGGOOO....',
          '......OGGO......',
          '......OOOO......',
        ], { O: '#214723', G: '#43a047', H: '#81c784' });
      }
      const palMap = {
        turnip: { F: '#fafafa', H: '#e1bee7', G: '#43a047' },
        strawberry: { F: '#e53935', H: '#ff8a80', G: '#43a047' },
        tomato: { F: '#ef5350', H: '#ffcdd2', G: '#2e7d32' },
        corn: { F: '#fdd835', H: '#fff59d', G: '#66bb6a' },
        pumpkin: { F: '#fb8c00', H: '#ffcc80', G: '#4e342e' },
        sunflower: { F: '#ffca28', H: '#5d4037', G: '#43a047' },
        blueberry: { F: '#5c6bc0', H: '#9fa8da', G: '#2e7d32' },
        starfruit: { F: '#ffe082', H: '#ffffff', G: '#26a69a' },
      };
      const cp = palMap[cropId] || palMap.turnip;
      return makePixelSprite([
        '....OO..OO......',
        '...OGGOOGGO.....',
        '..OOFFFFFFOO....',
        '.OFFFFHHFFFFO...',
        '.OFFFFFFFFFFO...',
        '.OFFFFFFFFFFO...',
        '..OOFFFFFFOO....',
        '....OOOOOO......',
      ], { O: '#2e221b', ...cp });
    });
  }

  // ===== 家具與裝飾 (16x16) =====
  function getDecor(id, frame = 0) {
    return getCached(`decor:${id}:${frame}`, () => {
      const m = {
        decor_bench: makePixelSprite([
          '..OOOOOOOOOOOO..',
          '..OBBBBBBBBBBO..',
          '..ODDDDDDDDDDO..',
          '.OOBBBBBBBBBBOO.',
          '.OBBBBBBBBBBBBO.',
          '.OO..O....O..OO.',
          '.OO..O....O..OO.',
        ], { O: '#2e221b', B: '#b88454', D: '#805532' }),
        decor_lamp: makePixelSprite([
          '.....OOOOOO.....',
          '....OYYYYYYO....',
          '...OYYWWWWYYO...',
          '....OYYYYYYO....',
          '.....OOAAOO.....',
          '......OAAO......',
          '......OAAO......',
          '......OAAO......',
          '......OAAO......',
          '.....OOAAOO.....',
          '....OOOOOOOO....',
        ], { O: '#263238', Y: '#ffeb3b', W: '#ffffff', A: '#607d8b' }),
        decor_flowerbed: makePixelSprite([
          '.O.RO..YO..PO.O.',
          'OGOGGOGGGOGGOGGO',
          'OOBBBBBBBBBBBBOO',
          'ODDDDDDDDDDDDDDO',
          '.OOOOOOOOOOOOOO.',
        ], { O: '#2e221b', R: '#ef5350', Y: '#ffca28', P: '#f48fb1', G: '#43a047', B: '#8d5b3e', D: '#5c3a21' }),
        decor_campfire: makePixelSprite(frame % 2 === 0 ? [
          '......OOOO......',
          '.....OYYOFO.....',
          '....OYYWWFFO....',
          '...OYYFFFFFRO...',
          '..OOBOORROOBOO..',
          '.OBBDDDDDDDDBBO.',
          '..OOOOOOOOOOOO..',
        ] : [
          '.....OOOO.......',
          '....OFYOYYO.....',
          '...OFFWWYYYO....',
          '...ORFFFFYYRO...',
          '..OOBOORROOBOO..',
          '.OBBDDDDDDDDBBO.',
          '..OOOOOOOOOOOO..',
        ], { O: '#2e221b', Y: '#ffeb3b', W: '#fffde7', F: '#ff9800', R: '#e53935', B: '#8d5b3e', D: '#546e7a' }),
        decor_scarecrow: makePixelSprite([
          '.....OOOOOO.....',
          '....OYYYYYYO....',
          '.....OSSSSO.....',
          '.....OKEKSO.....',
          '.OOOBBBBBBBBOOO.',
          '..OOBBRRRRBBBO..',
          '....OBBBBBBO....',
          '......OTTO......',
          '......OTTO......',
          '......OOOO......',
        ], { O: '#2e221b', Y: '#f5d07a', S: '#ffe0b2', K: '#111', E: '#111', B: '#6d4c41', R: '#ef5350', T: '#a1887f' }),
        decor_umbrella: makePixelSprite([
          '....OOOOOOOO....',
          '..OORRWWRRWROO..',
          '.ORRWWRRWWRRWRO.',
          'OORRWWRRWWRRWROO',
          '.OOOOOOOOOOOOOO.',
          '.......OO.......',
          '.......OO.......',
          '.......OO.......',
          '......OOOO......',
        ], { O: '#2e221b', R: '#ef5350', W: '#fff8e1' }),
        decor_fountain: makePixelSprite([
          '......OAAO......',
          '.....OAWWAO.....',
          '....OACWCCAO....',
          '..OOBBBBBBBBOO..',
          '.OBBCCCCCCCCBBO.',
          '.OBBCCWWWWCCBBO.',
          '.OOBBBBBBBBBBOO.',
          '..OOOOOOOOOOOO..',
        ], { O: '#37474f', A: '#64d8f0', W: frame % 2 === 0 ? '#ffffff' : '#b2ebf2', C: '#29b6f6', B: '#cfd8dc' }),
        decor_lantern: makePixelSprite([
          '.....OOOOOO.....',
          '....ODDDDDDO....',
          '...OORRRRRROO...',
          '..ORRYWWWWYRRO..',
          '..ORRYWWWWYRRO..',
          '...OORRRRRROO...',
          '....ODDDDDDO....',
          '......OTTO......',
          '......OOOO......',
        ], { O: '#2e221b', D: '#5d4037', R: '#e53935', Y: '#ffca28', W: '#fff59d', T: '#795548' }),
        decor_signpost: makePixelSprite([
          '..OOOOOOOOOO....',
          '.OBBBBBBBBBBO...',
          '.OBWWWWWWWWBBO..',
          '.OBBBBBBBBBBO...',
          '..OOOOOOOOOO....',
          '.....OTTO.......',
          '.....OTTO.......',
          '.....OTTO.......',
          '.....OOOO.......',
        ], { O: '#2e221b', B: '#b88454', W: '#fff8e1', T: '#7c5331' }),
        decor_chest: makePixelSprite([
          '..OOOOOOOOOOOO..',
          '.OBBBBBBBBBBBBO.',
          '.OBYYYYYYYYYYBO.',
          '.ODDDDDYYDDDDDO.',
          '.ODDDDDWWDDDDDO.',
          '.ODDDDDDDDDDDDO.',
          '..OOOOOOOOOOOO..',
        ], { O: '#2e221b', B: '#b88454', D: '#7c5331', Y: '#ffd54f', W: '#fffde7' }),
      };
      return m[id] || m.decor_flowerbed;
    });
  }

  // ===== 建築物 (高解析像素屋 64x48) =====
  function getBuilding(type, night) {
    return getCached(`bldg:${type}:${night ? 1 : 0}`, () => {
      if (type === 'home') {
        return makeCanvas(64, 48, (ctx) => {
          // 屋頂
          ctx.fillStyle = '#5c1f1f';
          for (let i = 0; i < 20; i++) {
            const x = 22 - i;
            const w = 20 + i * 2;
            ctx.fillRect(x, i + 2, w, 1);
          }
          ctx.fillStyle = '#d9534f';
          for (let i = 1; i < 19; i++) {
            ctx.fillRect(23 - i, i + 2, 18 + i * 2, 1);
          }
          // 瓦片紋理
          ctx.fillStyle = '#b53c38';
          for (let y = 6; y < 20; y += 4) {
            ctx.fillRect(24 - y, y, 16 + y * 2, 1);
          }
          // 煙囪
          ctx.fillStyle = '#4e342e'; ctx.fillRect(42, 2, 8, 12);
          ctx.fillStyle = '#8d6e63'; ctx.fillRect(43, 3, 6, 10);
          ctx.fillStyle = '#b08e82'; ctx.fillRect(43, 3, 6, 2);
          // 牆體
          ctx.fillStyle = '#4e342e'; ctx.fillRect(8, 21, 48, 25);
          ctx.fillStyle = '#fff0d6'; ctx.fillRect(10, 22, 44, 22);
          ctx.fillStyle = '#e8cfa9'; ctx.fillRect(10, 41, 44, 3);
          // 木門
          ctx.fillStyle = '#3e2723'; ctx.fillRect(26, 29, 12, 16);
          ctx.fillStyle = '#9c6644'; ctx.fillRect(27, 30, 10, 15);
          ctx.fillStyle = '#ffd54f'; ctx.fillRect(34, 37, 2, 2);
          // 窗戶
          const wc = night ? '#ffe066' : '#7ec8e8';
          const wh = night ? '#fffde7' : '#d6f4ff';
          [13, 41].forEach(wx => {
            ctx.fillStyle = '#5d4037'; ctx.fillRect(wx, 26, 10, 10);
            ctx.fillStyle = wc; ctx.fillRect(wx + 1, 27, 8, 8);
            ctx.fillStyle = wh; ctx.fillRect(wx + 1, 27, 3, 3);
            ctx.fillStyle = '#5d4037'; ctx.fillRect(wx + 4, 27, 1, 8); ctx.fillRect(wx + 1, 31, 8, 1);
          });
        });
      }
      if (type === 'shop') {
        return makeCanvas(48, 48, (ctx) => {
          ctx.fillStyle = '#3e2723'; ctx.fillRect(4, 16, 40, 30);
          ctx.fillStyle = '#fff6e0'; ctx.fillRect(6, 18, 36, 26);
          // 條紋遮陽棚
          for (let i = 0; i < 9; i++) {
            ctx.fillStyle = i % 2 === 0 ? '#1d8a8a' : '#fff8e1';
            ctx.fillRect(1 + i * 5, 10, 5, 11);
          }
          ctx.fillStyle = '#0f4c4c';
          ctx.fillRect(2, 9, 44, 1); ctx.fillRect(2, 21, 44, 1);
          // 櫃檯與窗
          ctx.fillStyle = '#4e342e'; ctx.fillRect(10, 26, 28, 14);
          ctx.fillStyle = night ? '#ffe066' : '#263238'; ctx.fillRect(12, 28, 24, 9);
          ctx.fillStyle = '#b88454'; ctx.fillRect(8, 37, 32, 3);
          ctx.fillStyle = '#ffca28'; ctx.fillRect(15, 33, 4, 3);
          ctx.fillStyle = '#e53935'; ctx.fillRect(22, 32, 4, 4);
          ctx.fillStyle = '#66bb6a'; ctx.fillRect(29, 33, 4, 3);
        });
      }
      return makeCanvas(32, 16, (ctx) => {
        ctx.fillStyle = '#3e2723'; ctx.fillRect(2, 4, 28, 10);
        ctx.fillStyle = type === 'workbench' ? '#b88454' : type === 'stove' ? '#546e7a' : '#d7b48a';
        ctx.fillRect(3, 5, 26, 8);
      });
    });
  }

  return {
    getTile, getCharFrame, getTree, getBush, getRock,
    getPickup, getCrop, getDecor, getBuilding,
  };
})();
