// =============================================
// 游戏配置 - 装备数据、掉落表、难度参数
// =============================================

const CONFIG = {
  // 屏幕尺寸
  CANVAS_WIDTH: 1200,
  CANVAS_HEIGHT: 700,
  FLOOR_OFFSET: 60,
  
  // 玩家基础属性
  PLAYER: {
    baseHp: 100,
    baseMp: 100,
    baseAtk: 12,
    baseDef: 5,
    speed: 4.5,
    critRate: 0.08,
    dodgeMaxCd: 3,
    normalCd: 0.35,
    skill1Cd: 8,   // 斩击波
    skill2Cd: 12,  // 旋风剑
    skill3Cd: 10,  // 护盾
    skill4Cd: 20,  // 嗜血
    skill5Cd: 8,   // 回血
  },
  
  // 难度等级配置
  DIFFICULTIES: {
    1: { name: '简单', color: '#6bcb77', bossHp: 800, bossAtk: [12, 18, 24], playerHp: 120, desc: '适合新手' },
    2: { name: '普通', color: '#4d96ff', bossHp: 1200, bossAtk: [18, 26, 38], playerHp: 100, desc: '有一定挑战' },
    3: { name: '困难', color: '#ffd93d', bossHp: 1800, bossAtk: [25, 38, 55], playerHp: 85, desc: '需要技巧' },
    4: { name: '噩梦', color: '#ff6b6b', bossHp: 2600, bossAtk: [35, 52, 75], playerHp: 70, desc: '极限挑战' },
    5: { name: '地狱', color: '#a855f7', bossHp: 4000, bossAtk: [50, 75, 100], playerHp: 50, desc: '最强Boss' },
  },
};

// 装备数据库
const EQUIP_DB = {
  // 武器
  sword_iron: { id: 'sword_iron', name: '铁剑', icon: '🗡', slot: 'weapon', rarity: 'common', desc: '攻击+15', stats: { attack: 15 } },
  sword_flame: { id: 'sword_flame', name: '炎魔之刃', icon: '🔥', slot: 'weapon', rarity: 'epic', desc: '攻击+40，技能伤害+20%', stats: { attack: 40, skillBonus: 0.2 } },
  sword_void: { id: 'sword_void', name: '虚空裂刃', icon: '⚡', slot: 'weapon', rarity: 'legendary', desc: '攻击+60，暴击率+15%', stats: { attack: 60, critRate: 0.15 } },
  sword_holy: { id: 'sword_holy', name: '圣裁之剑', icon: '✨', slot: 'weapon', rarity: 'legendary', desc: '攻击+80，技能伤害+30%', stats: { attack: 80, skillBonus: 0.3 } },
  sword_dragon: { id: 'sword_dragon', name: '龙魂之刃', icon: '🐉', slot: 'weapon', rarity: 'legendary', desc: '攻击+100，全伤害+15%', stats: { attack: 100, allBonus: 0.15 } },
  
  // 防具
  armor_leather: { id: 'armor_leather', name: '皮革护甲', icon: '🧥', slot: 'armor', rarity: 'common', desc: '防御+10', stats: { defense: 10 } },
  armor_chain: { id: 'armor_chain', name: '锁链甲', icon: '⛓', slot: 'armor', rarity: 'rare', desc: '防御+25，HP+50', stats: { defense: 25, maxHp: 50 } },
  armor_void: { id: 'armor_void', name: '虚空护甲', icon: '💜', slot: 'armor', rarity: 'epic', desc: '防御+40，闪避CD-30%', stats: { defense: 40, dodgeBonus: 0.3 } },
  armor_holy: { id: 'armor_holy', name: '神圣铠甲', icon: '⚔', slot: 'armor', rarity: 'legendary', desc: '防御+60，HP+100', stats: { defense: 60, maxHp: 100 } },
  armor_dragon: { id: 'armor_dragon', name: '龙鳞战甲', icon: '🐲', slot: 'armor', rarity: 'legendary', desc: '防御+80，受到伤害-20%', stats: { defense: 80, damageReduction: 0.2 } },
  
  // 饰品
  amulet_hp: { id: 'amulet_hp', name: '生命护符', icon: '💎', slot: 'amulet', rarity: 'rare', desc: 'HP+80，回血+20', stats: { maxHp: 80, healBonus: 20 } },
  amulet_power: { id: 'amulet_power', name: '力量宝珠', icon: '🔮', slot: 'amulet', rarity: 'epic', desc: '攻击+30，技能CD-20%', stats: { attack: 30, cdBonus: 0.2 } },
  amulet_legend: { id: 'amulet_legend', name: '传说神符', icon: '🌟', slot: 'amulet', rarity: 'legendary', desc: '全属性大幅提升', stats: { attack: 40, defense: 30, maxHp: 80, skillBonus: 0.15 } },
  amulet_speed: { id: 'amulet_speed', name: '疾风徽章', icon: '💨', slot: 'amulet', rarity: 'epic', desc: '移动速度+30%，闪避距离+50%', stats: { speedBonus: 0.3, dodgeDistBonus: 0.5 } },
  amulet_dragon: { id: 'amulet_dragon', name: '龙之心', icon: '❤️', slot: 'amulet', rarity: 'legendary', desc: 'HP+150，致命伤害50%存活', stats: { maxHp: 150, lethalSurvive: 0.5 } },
};

// 掉落表 - 按难度等级
const DROP_TABLE = {
  1: [
    { id: 'sword_iron', rate: 0.8 },
    { id: 'armor_leather', rate: 0.6 },
    { id: 'amulet_hp', rate: 0.3 },
  ],
  2: [
    { id: 'sword_flame', rate: 0.6 },
    { id: 'armor_chain', rate: 0.5 },
    { id: 'amulet_power', rate: 0.4 },
    { id: 'sword_iron', rate: 0.7 },
  ],
  3: [
    { id: 'sword_void', rate: 0.5 },
    { id: 'armor_void', rate: 0.5 },
    { id: 'amulet_legend', rate: 0.4 },
    { id: 'amulet_speed', rate: 0.4 },
  ],
  4: [
    { id: 'sword_holy', rate: 0.5 },
    { id: 'armor_holy', rate: 0.6 },
    { id: 'amulet_legend', rate: 0.6 },
    { id: 'sword_void', rate: 0.6 },
  ],
  5: [
    { id: 'sword_dragon', rate: 0.4 },
    { id: 'armor_dragon', rate: 0.5 },
    { id: 'amulet_dragon', rate: 0.4 },
    { id: 'sword_holy', rate: 0.6 },
    { id: 'amulet_legend', rate: 0.5 },
  ],
};

// 稀有度颜色
const RARITY_COLORS = {
  common: '#aaa',
  rare: '#4d96ff',
  epic: '#a855f7',
  legendary: '#ffd93d',
};

const RARITY_NAMES = {
  common: '普通',
  rare: '稀有',
  epic: '史诗',
  legendary: '传说',
};
