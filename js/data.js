// 晴風嶼 (Sunnybreeze Isle) — 遊戲資料表
window.ISLAND_DATA = (() => {
  const TILE_SIZE = 48;
  const MAP_W = 44;
  const MAP_H = 34;
  const DAYS_PER_SEASON = 7;

  const SEASONS = [
    { id: 'spring', name: '春', full: '春日・櫻花', icon: '🌸', grass: '#7ec868', grassAlt: '#72be5d', treeLeaf: '#f6a6c1', treeLeafAlt: '#68b863', accent: '#f48fb1', particle: 'petal', skyTint: 'rgba(255,235,240,0.06)' },
    { id: 'summer', name: '夏', full: '夏日・艷陽', icon: '☀️', grass: '#62bc59', grassAlt: '#57b04e', treeLeaf: '#3e9f4d', treeLeafAlt: '#53b856', accent: '#26c6da', particle: 'sparkle', skyTint: 'rgba(255,244,190,0.08)' },
    { id: 'autumn', name: '秋', full: '秋日・楓紅', icon: '🍁', grass: '#9fb458', grassAlt: '#92a84c', treeLeaf: '#e57c3a', treeLeafAlt: '#d9534f', accent: '#ff8a65', particle: 'leaf', skyTint: 'rgba(255,196,130,0.10)' },
    { id: 'winter', name: '冬', full: '冬日・初雪', icon: '❄️', grass: '#dce9ee', grassAlt: '#cfe0e8', treeLeaf: '#90a4ae', treeLeafAlt: '#b0c4ce', accent: '#90caf9', particle: 'snow', skyTint: 'rgba(200,225,255,0.12)' },
  ];

  const FESTIVALS = {
    spring: { day: 7, name: '櫻花野餐祭', desc: '全島櫻花紛飛，和島民聊天贈禮可獲得雙倍好感！', icon: '🌸' },
    summer: { day: 7, name: '夏日煙火大會', desc: '夜晚 19:00 起海邊會施放絢麗煙火，釣魚幸運值提升！', icon: '🎆' },
    autumn: { day: 7, name: '黃金秋收節', desc: '今日作物與料理售價提升 50%，快來豐收吧！', icon: '🎃' },
    winter: { day: 7, name: '冬夜祈燈節', desc: '小島點起暖暖燈籠，向星星許願獲得稀有星之碎片！', icon: '🏮' },
  };

  const WEATHERS = [
    { id: 'sunny', name: '晴朗', icon: '☀️', rain: false },
    { id: 'breezy', name: '微風', icon: '🍃', rain: false },
    { id: 'cloudy', name: '多雲', icon: '☁️', rain: false },
    { id: 'rain', name: '陣雨', icon: '🌧️', rain: true },
    { id: 'rainbow', name: '虹晴', icon: '🌈', rain: false },
  ];

  const TOOLS = [
    { id: 'hand', name: '萬能手', icon: '✋', desc: '採集、對話、互動、開寶箱' },
    { id: 'axe', name: '斧頭', icon: '🪓', desc: '砍伐樹木獲得木材，搖落果實' },
    { id: 'pickaxe', name: '鎬子', icon: '⛏️', desc: '敲開岩石與礦脈獲得礦產' },
    { id: 'hoe', name: '鋤頭', icon: '🌾', desc: '翻鬆草地種菜，挖掘地上寶藏' },
    { id: 'watering', name: '水壺', icon: '💧', desc: '替農田澆水加速作物生長' },
    { id: 'rod', name: '釣竿', icon: '🎣', desc: '在海邊、碼頭或池塘釣魚' },
    { id: 'net', name: '捕蟲網', icon: '🦋', desc: '捕捉島上飛舞的昆蟲' },
  ];

  const TOOL_TIERS = [
    { level: 1, name: '木製', color: '#a8764c', staminaCost: 6, power: 1, cost: null },
    { level: 2, name: '鐵製', color: '#8a9ba8', staminaCost: 4, power: 2, cost: { coins: 220, iron: 4, wood: 6 } },
    { level: 3, name: '黃金', color: '#f0b83a', staminaCost: 2, power: 3, cost: { coins: 580, gold_ore: 4, hardwood: 6 } },
  ];

  // 所有物品圖鑑
  const ITEMS = {
    // 資源與礦產
    wood: { name: '木材', icon: '🪵', cat: 'material', sell: 8, desc: '建築與製作的基本材料。' },
    hardwood: { name: '硬木', icon: '🌳', cat: 'material', sell: 20, desc: '結實的古樹心材，進階工藝必備。' },
    stone: { name: '石頭', icon: '🪨', cat: 'material', sell: 6, desc: '島上常見的堅硬石塊。' },
    iron: { name: '鐵礦', icon: '🔩', cat: 'material', sell: 28, desc: '可用來強化工具與建造設施。' },
    gold_ore: { name: '金礦', icon: '🥇', cat: 'material', sell: 68, desc: '閃閃發光的珍貴金礦。' },
    crystal: { name: '海島水晶', icon: '💎', cat: 'material', sell: 120, desc: '深埋礦岩中的澄澈水晶。' },
    fiber: { name: '草纖維', icon: '🌿', cat: 'material', sell: 5, desc: '柔韌的植物纖維。' },
    shell: { name: '貝殼', icon: '🐚', cat: 'beach', sell: 18, desc: '海浪帶上沙灘的螺旋貝殼。' },
    coral: { name: '紅珊瑚', icon: '🪸', cat: 'beach', sell: 42, desc: '鮮豔的海底珊瑚枝。' },
    pearl: { name: '珍珠', icon: '🦪', cat: 'beach', sell: 95, desc: '圓潤透亮的海洋之淚。' },
    star_fragment: { name: '星之碎片', icon: '🌟', cat: 'special', sell: 150, desc: '向流星許願後飄落的小島奇蹟。' },
    bait: { name: '高級魚餌', icon: '🪱', cat: 'consumable', sell: 10, buy: 25, desc: '提升下一次釣到稀有魚的機率。' },

    // 水果與採集
    apple: { name: '蘋果', icon: '🍎', cat: 'food', sell: 15, buy: 28, stamina: 18, desc: '清脆香甜的紅蘋果。' },
    orange: { name: '小島橘子', icon: '🍊', cat: 'food', sell: 16, stamina: 20, desc: '陽光味十足的橘子。' },
    coconut: { name: '椰子', icon: '🥥', cat: 'food', sell: 22, stamina: 24, desc: '海風吹拂長大的清涼椰子。' },
    berry: { name: '野莓', icon: '🫐', cat: 'food', sell: 14, stamina: 15, desc: '灌木叢採摘的酸甜果實。' },
    mushroom: { name: '森林菇', icon: '🍄', cat: 'food', sell: 24, stamina: 16, desc: '雨後特別容易長出的鮮菇。' },
    honey: { name: '野蜂蜜', icon: '🍯', cat: 'food', sell: 38, stamina: 28, desc: '花香濃郁的天然蜂蜜。' },
    flower: { name: '小島野花', icon: '🌼', cat: 'material', sell: 12, desc: '很適合拿來送給島民當禮物。' },

    // 種子
    seed_turnip: { name: '白蘿蔔種子', icon: '🌱', cat: 'seed', crop: 'turnip', buy: 18, sell: 9, seasons: ['spring','summer','autumn','winter'], desc: '四季皆可種植，生長快速。' },
    seed_strawberry: { name: '草莓種子', icon: '🌱', cat: 'seed', crop: 'strawberry', buy: 32, sell: 16, seasons: ['spring','summer'], desc: '春夏當季，果實香甜值錢。' },
    seed_tomato: { name: '番茄種子', icon: '🌱', cat: 'seed', crop: 'tomato', buy: 36, sell: 18, seasons: ['spring','summer','autumn'], desc: '多汁飽滿，烹飪愛用食材。' },
    seed_corn: { name: '玉米種子', icon: '🌱', cat: 'seed', crop: 'corn', buy: 40, sell: 20, seasons: ['summer','autumn'], desc: '夏秋豐收作物，金黃香脆。' },
    seed_pumpkin: { name: '南瓜種子', icon: '🌱', cat: 'seed', crop: 'pumpkin', buy: 55, sell: 27, seasons: ['autumn','winter'], desc: '秋冬人氣王，做派超級好吃！' },
    seed_sunflower: { name: '向日葵種子', icon: '🌱', cat: 'seed', crop: 'sunflower', buy: 45, sell: 22, seasons: ['spring','summer'], desc: '開出燦爛大花，極受島民喜愛。' },
    seed_blueberry: { name: '藍莓種子', icon: '🌱', cat: 'seed', crop: 'blueberry', buy: 48, sell: 24, seasons: ['summer','autumn','winter'], desc: '小小一顆卻富含活力。' },
    seed_starfruit: { name: '星光果種子', icon: '✨', cat: 'seed', crop: 'starfruit', buy: 110, sell: 55, seasons: ['spring','summer','autumn','winter'], desc: '市集限定的傳說種子，售價驚人！', rare: true },

    // 農作物
    turnip: { name: '白蘿蔔', icon: '🥕', cat: 'crop', sell: 42, stamina: 20, desc: '剛拔起來還帶著泥土香的白蘿蔔。' },
    strawberry: { name: '草莓', icon: '🍓', cat: 'crop', sell: 78, stamina: 24, desc: '紅通通、酸甜誘人的草莓。' },
    tomato: { name: '番茄', icon: '🍅', cat: 'crop', sell: 84, stamina: 22, desc: '陽光熟成的飽滿紅番茄。' },
    corn: { name: '玉米', icon: '🌽', cat: 'crop', sell: 98, stamina: 26, desc: '顆粒晶亮的金黃玉米。' },
    pumpkin: { name: '大南瓜', icon: '🎃', cat: 'crop', sell: 145, stamina: 30, desc: '抱起來沉甸甸的圓胖南瓜。' },
    sunflower: { name: '向日葵', icon: '🌻', cat: 'crop', sell: 110, desc: '朝著太陽微笑的燦爛花朵。' },
    blueberry: { name: '藍莓', icon: '🫐', cat: 'crop', sell: 118, stamina: 26, desc: '清香滿口的紫藍果實。' },
    starfruit: { name: '星光果', icon: '⭐', cat: 'crop', sell: 320, stamina: 50, desc: '宛如夜空星辰般發光的奇蹟果實！' },

    // 魚類 & 海中寶物
    clownfish: { name: '小丑魚', icon: '🐠', cat: 'fish', rarity: 'common', sell: 32, where: 'sea', seasons: ['spring','summer','autumn','winter'], desc: '橘白相間的珊瑚礁小明星。' },
    snapper: { name: '紅鯛魚', icon: '🐟', cat: 'fish', rarity: 'common', sell: 40, where: 'sea', seasons: ['spring','summer','autumn','winter'], desc: '肉質鮮美，非常適合燒烤。' },
    salmon: { name: '銀鮭', icon: '🐟', cat: 'fish', rarity: 'common', sell: 48, where: 'pond', seasons: ['spring','autumn','winter'], desc: '活力充沛的淡水好手。' },
    koi: { name: '花錦鯉', icon: '🎏', cat: 'fish', rarity: 'rare', sell: 85, where: 'pond', seasons: ['spring','summer','autumn'], desc: '花紋優雅的池塘貴客。' },
    squid: { name: '海島花枝', icon: '🦑', cat: 'fish', rarity: 'common', sell: 46, where: 'sea', seasons: ['summer','autumn','winter'], desc: '噴墨逃跑的海洋精靈。' },
    octopus: { name: '章魚', icon: '🐙', cat: 'fish', rarity: 'rare', sell: 92, where: 'sea', seasons: ['summer','autumn','winter'], desc: '聰明又害羞的八腕旅人。' },
    jellyfish: { name: '發光水母', icon: '🪼', cat: 'fish', rarity: 'rare', sell: 108, where: 'sea', nightOnly: true, seasons: ['spring','summer','autumn','winter'], desc: '只在夜晚的海面輕盈漂浮。' },
    tuna: { name: '藍鰭鮪魚', icon: '🐟', cat: 'fish', rarity: 'rare', sell: 135, where: 'sea', seasons: ['summer','winter'], desc: '拉力十足的深海泳者。' },
    swordfish: { name: '旗魚', icon: '🦈', cat: 'fish', rarity: 'legend', sell: 240, where: 'sea', seasons: ['summer','autumn'], desc: '乘風破浪的海洋速度王者！' },
    gold_koi: { name: '黃金鯉', icon: '✨', cat: 'fish', rarity: 'legend', sell: 280, where: 'pond', rainBonus: true, seasons: ['spring','summer','autumn','winter'], desc: '據說能帶來好運的金色錦鯉。' },
    message_bottle: { name: '漂流瓶', icon: '🍾', cat: 'fish', rarity: 'rare', sell: 65, where: 'sea', seasons: ['spring','summer','autumn','winter'], desc: '裝著遠方旅人信件與零錢的玻璃瓶。' },
    sea_crown: { name: '海神王冠', icon: '👑', cat: 'fish', rarity: 'legend', sell: 420, where: 'sea', seasons: ['spring','summer','autumn','winter'], desc: '沉睡在碼頭外海的傳說寶物！' },

    // 昆蟲
    cabbage_butterfly: { name: '紋白蝶', icon: '🦋', cat: 'bug', rarity: 'common', sell: 22, seasons: ['spring','summer','autumn'], desc: '最常在花叢間翩翩飛舞的小蝶。' },
    monarch: { name: '帝王斑蝶', icon: '🦋', cat: 'bug', rarity: 'common', sell: 35, seasons: ['spring','summer','autumn'], desc: '橙黑翅膀宛如彩繪玻璃。' },
    honeybee: { name: '勤勞蜜蜂', icon: '🐝', cat: 'bug', rarity: 'common', sell: 30, seasons: ['spring','summer'], desc: '忙碌採蜜的可愛毛球。' },
    dragonfly: { name: '琉璃蜻蜓', icon: '🪰', cat: 'bug', rarity: 'common', sell: 42, seasons: ['summer','autumn'], desc: '停在池塘邊的藍色閃電。' },
    firefly: { name: '螢火蟲', icon: '✨', cat: 'bug', rarity: 'rare', sell: 78, nightOnly: true, seasons: ['spring','summer'], desc: '夏夜裡會一閃一閃的小燈籠。' },
    beetle: { name: '獨角仙', icon: '🪲', cat: 'bug', rarity: 'rare', sell: 95, seasons: ['summer','autumn'], desc: '棲息於果樹上的昆蟲界大力士。' },
    blue_morpho: { name: '閃蝶', icon: '🦋', cat: 'bug', rarity: 'rare', sell: 120, seasons: ['spring','summer','winter'], desc: '翅膀閃耀著寶石藍光。' },
    orchid_mantis: { name: '蘭花螳螂', icon: '🦗', cat: 'bug', rarity: 'legend', sell: 220, seasons: ['spring','autumn'], desc: '偽裝成花朵的夢幻昆蟲！' },

    // 料理
    grilled_fish: { name: '香烤海魚', icon: '🍢', cat: 'dish', sell: 78, stamina: 48, desc: '炭火烤到外酥內嫩的鮮魚串。' },
    berry_jam: { name: '野莓果醬', icon: '🫙', cat: 'dish', sell: 68, stamina: 42, desc: '酸甜濃郁，抹麵包最對味。' },
    veggie_salad: { name: '田園沙拉', icon: '🥗', cat: 'dish', sell: 125, stamina: 55, desc: '清爽脆口的新鮮蔬菜組合。' },
    corn_soup: { name: '金黃玉米濃湯', icon: '🥣', cat: 'dish', sell: 148, stamina: 62, desc: '暖呼呼又香甜的濃湯。' },
    pumpkin_pie: { name: '南瓜派', icon: '🥧', cat: 'dish', sell: 220, stamina: 80, desc: '節慶感滿滿的酥香南瓜派！' },
    sushi_platter: { name: '海島壽司盤', icon: '🍣', cat: 'dish', sell: 235, stamina: 85, desc: '大海現捕的頂級鮮味拼盤。' },
    island_tea: { name: '花蜜海風茶', icon: '🍵', cat: 'dish', sell: 92, stamina: 65, desc: '喝一口立刻恢復精神的香草茶。' },
    star_tart: { name: '星光水果塔', icon: '🍰', cat: 'dish', sell: 460, stamina: 120, desc: '閃閃發光的夢幻甜點，全島最愛！' },

    // 可擺放家具與裝飾
    decor_bench: { name: '木頭長椅', icon: '🪑', cat: 'decor', sell: 40, solid: true, desc: '擺在海邊或公園裡特別愜意。' },
    decor_lamp: { name: '復古路燈', icon: '💡', cat: 'decor', sell: 55, solid: true, light: true, desc: '夜晚會發出溫暖的黃色光暈。' },
    decor_flowerbed: { name: '彩虹花壇', icon: '🌷', cat: 'decor', sell: 35, solid: false, desc: '為小島增添繽紛色彩。' },
    decor_campfire: { name: '海邊營火', icon: '🔥', cat: 'decor', sell: 50, solid: true, light: true, desc: '劈啪作響的溫暖營火，照亮夜晚。' },
    decor_scarecrow: { name: '微笑稻草人', icon: '🧍', cat: 'decor', sell: 48, solid: true, desc: '守護農田的可愛好夥伴。' },
    decor_umbrella: { name: '條紋遮陽傘', icon: 'parasol', iconDisplay: '🏖️', cat: 'decor', sell: 65, solid: true, desc: '沙灘度假氛圍立刻滿點！' },
    decor_fountain: { name: '許願噴泉', icon: '⛲', cat: 'decor', sell: 180, solid: true, desc: '水聲潺潺的廣場焦點裝飾。' },
    decor_lantern: { name: '祈福燈籠', icon: '🏮', cat: 'decor', sell: 60, solid: true, light: true, desc: '散發柔和橘紅光芒的燈籠。' },
    decor_signpost: { name: '小木路標', icon: '🪧', cat: 'decor', sell: 24, solid: true, desc: '指引旅人方向的可愛路牌。' },
    decor_chest: { name: '藏寶木箱', icon: '🧰', cat: 'decor', sell: 75, solid: true, desc: '裝滿回憶的海盜風擺飾。' },
  };
  // 修補遮陽傘圖示
  ITEMS.decor_umbrella.icon = '🏖️';

  // 農作物成長資料
  const CROPS = {
    turnip: { name: '白蘿蔔', days: 2, color: '#f5f5f5', icon: '🥕', seasons: ['spring','summer','autumn','winter'] },
    strawberry: { name: '草莓', days: 3, color: '#e53935', icon: '🍓', seasons: ['spring','summer'] },
    tomato: { name: '番茄', days: 3, color: '#ef5350', icon: '🍅', seasons: ['spring','summer','autumn'] },
    corn: { name: '玉米', days: 4, color: '#fdd835', icon: '🌽', seasons: ['summer','autumn'] },
    pumpkin: { name: '大南瓜', days: 5, color: '#fb8c00', icon: '🎃', seasons: ['autumn','winter'] },
    sunflower: { name: '向日葵', days: 3, color: '#ffca28', icon: '🌻', seasons: ['spring','summer'] },
    blueberry: { name: '藍莓', days: 4, color: '#5c6bc0', icon: '🫐', seasons: ['summer','autumn','winter'] },
    starfruit: { name: '星光果', days: 5, color: '#ffe082', icon: '⭐', seasons: ['spring','summer','autumn','winter'] },
  };

  // 製作藍圖（家具）
  const CRAFT_RECIPES = [
    { id: 'decor_bench', out: 'decor_bench', qty: 1, req: { wood: 4 } },
    { id: 'decor_flowerbed', out: 'decor_flowerbed', qty: 1, req: { fiber: 3, flower: 2 } },
    { id: 'decor_signpost', out: 'decor_signpost', qty: 1, req: { wood: 3 } },
    { id: 'decor_campfire', out: 'decor_campfire', qty: 1, req: { wood: 4, stone: 4 } },
    { id: 'decor_scarecrow', out: 'decor_scarecrow', qty: 1, req: { wood: 3, fiber: 4 } },
    { id: 'decor_lamp', out: 'decor_lamp', qty: 1, req: { wood: 3, iron: 2 } },
    { id: 'decor_lantern', out: 'decor_lantern', qty: 1, req: { wood: 2, fiber: 2, gold_ore: 1 } },
    { id: 'decor_umbrella', out: 'decor_umbrella', qty: 1, req: { wood: 4, fiber: 5, shell: 2 } },
    { id: 'decor_chest', out: 'decor_chest', qty: 1, req: { hardwood: 2, iron: 2 } },
    { id: 'decor_fountain', out: 'decor_fountain', qty: 1, req: { stone: 10, iron: 3, crystal: 1 } },
    { id: 'bait_pack', out: 'bait', qty: 3, req: { shell: 1, fiber: 2 } },
  ];

  // 烹飪食譜
  const COOK_RECIPES = [
    { id: 'grilled_fish', out: 'grilled_fish', qty: 1, req: { snapper: 1, wood: 1 } },
    { id: 'grilled_fish_alt', out: 'grilled_fish', qty: 1, req: { clownfish: 1, wood: 1 } },
    { id: 'berry_jam', out: 'berry_jam', qty: 1, req: { berry: 2 } },
    { id: 'island_tea', out: 'island_tea', qty: 1, req: { flower: 1, honey: 1 } },
    { id: 'veggie_salad', out: 'veggie_salad', qty: 1, req: { turnip: 1, tomato: 1 } },
    { id: 'corn_soup', out: 'corn_soup', qty: 1, req: { corn: 1, mushroom: 1 } },
    { id: 'pumpkin_pie', out: 'pumpkin_pie', qty: 1, req: { pumpkin: 1, honey: 1 } },
    { id: 'sushi_platter', out: 'sushi_platter', qty: 1, req: { salmon: 1, koi: 1 } },
    { id: 'star_tart', out: 'star_tart', qty: 1, req: { starfruit: 1, strawberry: 1, honey: 1 } },
  ];

  // 商店商品
  const SHOP_STOCK = [
    'seed_turnip', 'seed_strawberry', 'seed_tomato', 'seed_corn',
    'seed_pumpkin', 'seed_sunflower', 'seed_blueberry', 'seed_starfruit',
    'bait', 'apple',
  ];

  // 小島公共建設專案
  const PROJECTS = [
    {
      id: 'lighthouse',
      name: '修復海角燈塔',
      icon: '🗼',
      desc: '重建東北角的古老燈塔！夜晚會旋轉照明，且釣到稀有魚機率提升 +20%。',
      req: { coins: 350, wood: 12, stone: 10, iron: 2 },
      tileX: 35, tileY: 9,
      bonus: '稀有魚機率 +20%',
    },
    {
      id: 'windmill',
      name: '建造風車廣場',
      icon: '🌬️',
      desc: '在農田旁豎起歐風木造風車！所有農作物售價永久提升 +25%。',
      req: { coins: 480, wood: 15, hardwood: 4, iron: 3 },
      tileX: 11, tileY: 11,
      bonus: '作物售價 +25%',
    },
    {
      id: 'hotspring',
      name: '開鑿山間溫泉',
      icon: '♨️',
      desc: '在西北高地打造露天溫泉！走近互動即可免費完全恢復體力。',
      req: { coins: 520, stone: 18, iron: 3, crystal: 1 },
      tileX: 8, tileY: 9,
      bonus: '可免費泡湯回滿體力',
    },
    {
      id: 'market',
      name: '開啟海島市集',
      icon: '🎪',
      desc: '擴建中央廣場為熱鬧市集！解鎖「星光果種子」且每日商店特價更優惠。',
      req: { coins: 650, wood: 14, stone: 10, gold_ore: 2 },
      tileX: 25, tileY: 17,
      bonus: '解鎖星光果 & 商店折扣',
    },
  ];

  // 島民 NPC
  const NPCS = [
    {
      id: 'amu',
      name: '阿木',
      role: '小島木匠',
      icon: '🐻',
      bodyColor: '#8d5b3e',
      accentColor: '#e0a96d',
      hatColor: '#455a64',
      home: { x: 18, y: 12 },
      wanderRadius: 4,
      loves: ['wood', 'hardwood', 'iron', 'grilled_fish', 'corn_soup'],
      likes: ['stone', 'apple', 'orange', 'decor_bench'],
      greetings: [
        '早安！今天的海風很適合鋸木頭呀。',
        '如果想讓小島更熱鬧，多來看看「建設專案」吧！',
        '一把好斧頭能省下一半力氣，別忘了升級工具喔。',
        '最近有在礦場敲到水晶嗎？那可是好東西！',
      ],
      giftLove: ['哇啊啊！這正是我夢寐以求的！謝謝你，夥伴！', '太感動了！改天我幫你的小屋修得更堅固！'],
      giftLike: ['謝謝你～很實用的禮物！', '你真貼心，我會好好珍藏的。'],
      giftNormal: ['哦，謝謝！很有趣的東西呢。'],
      questPool: [
        { item: 'wood', qty: 6, rewardCoins: 95, text: '我需要一些木材修補碼頭欄杆，能幫我找來嗎？' },
        { item: 'stone', qty: 5, rewardCoins: 85, text: '廣場的地磚有點鬆動了，可以給我些石頭嗎？' },
        { item: 'iron', qty: 2, rewardCoins: 140, text: '我想打一把新鎚子，有多的鐵礦嗎？' },
        { item: 'grilled_fish', qty: 1, rewardCoins: 135, text: '工作了一整天好餓啊…真想吃一串香烤海魚。' },
      ],
    },
    {
      id: 'mikan',
      name: '小橘',
      role: '園藝花師',
      icon: '🦊',
      bodyColor: '#e67e22',
      accentColor: '#ffe0b2',
      hatColor: '#66bb6a',
      home: { x: 14, y: 19 },
      wanderRadius: 4,
      loves: ['flower', 'sunflower', 'strawberry', 'island_tea', 'berry_jam'],
      likes: ['berry', 'turnip', 'tomato', 'blueberry', 'honey'],
      greetings: [
        '今天的土壤濕度剛剛好，很適合播種呢！',
        '下雨天不用澆水，可以趁機去海邊撿貝殼喔～',
        '種幾盆彩虹花壇在路邊，心情都會亮起來！',
        '聽說小島的櫻花祭超級浪漫，好期待呀！',
      ],
      giftLove: ['哇～好香好漂亮！你最懂我的心意了！', '太開心了！我要把它種在最顯眼的花圃裡！'],
      giftLike: ['嘻嘻，謝謝你送我這個！', '大自然真是最棒的寶庫呢～'],
      giftNormal: ['謝謝你的心意！'],
      questPool: [
        { item: 'flower', qty: 3, rewardCoins: 80, text: '我想編幾個花環送給大家，能幫我採些野花嗎？' },
        { item: 'turnip', qty: 2, rewardCoins: 130, text: '想試試新鮮的白蘿蔔，你的農園有收成嗎？' },
        { item: 'strawberry', qty: 2, rewardCoins: 210, text: '最近超想做草莓花束，可以幫我找兩顆草莓嗎？' },
        { item: 'honey', qty: 1, rewardCoins: 105, text: '小蜜蜂最近好忙，有看到野蜂蜜的話能分我一罐嗎？' },
      ],
    },
    {
      id: 'umi',
      name: '阿海',
      role: '退役船長',
      icon: '🐧',
      bodyColor: '#37474f',
      accentColor: '#eceff1',
      hatColor: '#1e88e5',
      home: { x: 24, y: 26 },
      wanderRadius: 3,
      loves: ['salmon', 'koi', 'pearl', 'sushi_platter', 'message_bottle'],
      likes: ['clownfish', 'snapper', 'shell', 'coral', 'coconut'],
      greetings: [
        '喲呼！今天海浪溫柔，正是拋竿的好日子！',
        '碼頭盡頭的水比較深，容易釣到大家伙喔。',
        '夜晚的海面有時會冒出發光水母，去瞧瞧吧！',
        '如果看到沙灘上有閃閃發光的 X，快拿鋤頭挖看看！',
      ],
      giftLove: ['哈哈！這可是大海的珍寶啊，船長我超愛！', '不得了！你已經有老水手的眼光了！'],
      giftLike: ['唔，不錯嘛！很有海的味道！', '謝啦，年輕人！'],
      giftNormal: ['哦，謝啦！祝你順風！'],
      questPool: [
        { item: 'shell', qty: 3, rewardCoins: 95, text: '我想做一串貝殼風鈴掛在碼頭，幫我撿幾個貝殼吧！' },
        { item: 'snapper', qty: 2, rewardCoins: 130, text: '好久沒看到新鮮紅鯛魚啦，有釣到嗎？' },
        { item: 'clownfish', qty: 2, rewardCoins: 115, text: '碼頭邊的小丑魚真可愛，能帶兩隻給我看嗎？' },
        { item: 'coral', qty: 1, rewardCoins: 110, text: '想幫舊舵輪鑲點紅珊瑚，你有撿到嗎？' },
      ],
    },
    {
      id: 'bobo',
      name: '波波',
      role: '島上美食家',
      icon: '🐰',
      bodyColor: '#f8bbd0',
      accentColor: '#fff3e0',
      hatColor: '#ff7043',
      home: { x: 27, y: 15 },
      wanderRadius: 4,
      loves: ['pumpkin_pie', 'star_tart', 'corn_soup', 'veggie_salad', 'starfruit'],
      likes: ['strawberry', 'pumpkin', 'corn', 'mushroom', 'honey', 'berry'],
      greetings: [
        '聞到了嗎？好像有人在烤超香的東西！',
        '吃料理不只恢復體力，還可以拿來送人加超多好感喔！',
        '秋天的南瓜派是我人生的動力來源～',
        '收集不同食材做料理，是我最幸福的時光！',
      ],
      giftLove: ['天哪！！這個味道太夢幻了！！我給一萬分！！', '你根本是晴風嶼的五星主廚吧！'],
      giftLike: ['嗯～好香好可口！謝謝你！', '這個拿去料理一定很棒！'],
      giftNormal: ['哇，謝謝你的禮物～'],
      questPool: [
        { item: 'berry', qty: 3, rewardCoins: 85, text: '我想熬一鍋野莓果醬，能幫我摘些野莓嗎？' },
        { item: 'mushroom', qty: 2, rewardCoins: 95, text: '今天的濃湯少了一點森林菇的香氣！' },
        { item: 'berry_jam', qty: 1, rewardCoins: 125, text: '好想嚐嚐你親手做的野莓果醬呀～' },
        { item: 'corn', qty: 1, rewardCoins: 145, text: '聽說你種的玉米超級甜，能讓我試試嗎？' },
      ],
    },
  ];

  // 成就清單
  const ACHIEVEMENTS = [
    { id: 'first_harvest', name: '小島農夫', icon: '🥕', desc: '收成第 1 株農作物', reward: 60 },
    { id: 'harvest_20', name: '豐收季節', icon: '🌾', desc: '累計收成 20 株作物', reward: 220 },
    { id: 'first_fish', name: '海風釣客', icon: '🎣', desc: '釣起第 1 條魚或寶物', reward: 60 },
    { id: 'fish_15', name: '垂釣達人', icon: '🐟', desc: '累計釣起 15 次魚獲', reward: 250 },
    { id: 'legend_fish', name: '傳說漁夫', icon: '👑', desc: '釣到任一「傳說」稀有度魚獲', reward: 300 },
    { id: 'bug_5', name: '捕蟲少年', icon: '🦋', desc: '捕捉 5 隻昆蟲', reward: 120 },
    { id: 'cook_5', name: '島嶼小廚神', icon: '🍳', desc: '完成 5 次料理烹飪', reward: 150 },
    { id: 'decor_5', name: '島嶼建築師', icon: '🏡', desc: '在島上擺放 5 件家具裝飾', reward: 180 },
    { id: 'quest_3', name: '熱心好鄰居', icon: '💌', desc: '完成 3 個島民委託任務', reward: 200 },
    { id: 'friend_3', name: '人見人愛', icon: '💖', desc: '與任一島民達到 3 顆心好感', reward: 200 },
    { id: 'project_1', name: '共建晴風嶼', icon: '🗼', desc: '完成第 1 項小島公共建設', reward: 250 },
    { id: 'project_all', name: '五星級樂園', icon: '🌟', desc: '完成全部 4 項公共建設！', reward: 1000 },
    { id: 'rich_1000', name: '金幣小富翁', icon: '💰', desc: '累計賺取 1,000 金幣', reward: 150 },
    { id: 'season_change', name: '四季旅人', icon: '🌸', desc: '迎來第 2 個季節', reward: 180 },
    { id: 'wish_star', name: '星夜願望', icon: '🌠', desc: '向流星許願獲得星之碎片', reward: 160 },
  ];

  const BOTTLE_MESSAGES = [
    '「願海風帶走所有煩惱，留下甜甜的陽光。— 遠方的旅人」',
    '「聽說在晴風嶼的夜晚，抬頭就能遇見會實現願望的流星喔！」',
    '「黃金鯉最喜歡在雨天的池塘裡游動，試試看吧！」',
    '「把草莓、星光果和蜂蜜一起做成水果塔，島民會愛死你！」',
    '「我在瓶子裡塞了幾枚閃亮亮的幸運金幣，希望你過得開心！」',
  ];

  return {
    TILE_SIZE, MAP_W, MAP_H, DAYS_PER_SEASON,
    SEASONS, FESTIVALS, WEATHERS, TOOLS, TOOL_TIERS,
    ITEMS, CROPS, CRAFT_RECIPES, COOK_RECIPES, SHOP_STOCK,
    PROJECTS, NPCS, ACHIEVEMENTS, BOTTLE_MESSAGES,
  };
})();
