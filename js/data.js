/* 星烬骑士 - 数据表：武器 / 职业 / 敌人 / 生态区 / 强化 */
(function () {
  'use strict';
  const K = window.K;

  K.RARITY = [
    { name: '普通', color: '#f6f7fb', mult: 1 },
    { name: '优秀', color: '#9be05a', mult: 1.3 },
    { name: '稀有', color: '#4fa4f4', mult: 1.65 },
    { name: '史诗', color: '#d57ae0', mult: 2.1 },
    { name: '传说', color: '#f7a440', mult: 2.8 }
  ];

  // type: gun | melee | beam | flame
  K.WEAPONS = {
    pistol: { name: '手枪', spr: 'w_pistol', mx: 9, type: 'gun', dmg: 4, rate: 4.5, energy: 0, speed: 270, spread: 0.04, pellets: 1, range: 210, sfx: 'pistol', col: '#ffd95a', br: 2 },
    smg: { name: '冲锋枪', spr: 'w_smg', mx: 13, type: 'gun', dmg: 3, rate: 11, energy: 1, speed: 290, spread: 0.12, pellets: 1, range: 190, sfx: 'smg', col: '#ffd95a', br: 2 },
    shotgun: { name: '霰弹枪', spr: 'w_shotgun', mx: 15, type: 'gun', dmg: 4, rate: 1.5, energy: 2, speed: 250, spread: 0.4, pellets: 6, range: 120, sfx: 'shotgun', col: '#f7a440', br: 2 },
    sniper: { name: '狙击步枪', spr: 'w_sniper', mx: 17, type: 'gun', dmg: 22, rate: 1.1, energy: 4, speed: 430, spread: 0, pellets: 1, range: 330, pierce: 3, sfx: 'sniper', col: '#f6f7fb', br: 3 },
    laser: { name: '激光枪', spr: 'w_laser', mx: 12, type: 'beam', dmg: 5, rate: 7, energy: 1, range: 210, sfx: 'laser', col: '#4fd3c4' },
    rocket: { name: '火箭筒', spr: 'w_rocket', mx: 15, type: 'gun', dmg: 26, rate: 0.9, energy: 6, speed: 170, spread: 0.02, pellets: 1, range: 260, explode: 38, sfx: 'rocket', col: '#e8733a', br: 3 },
    minigun: { name: '重机枪', spr: 'w_minigun', mx: 14, type: 'gun', dmg: 3, rate: 14, energy: 1, speed: 310, spread: 0.17, pellets: 1, range: 210, sfx: 'smg', col: '#f7a440', br: 2 },
    flame: { name: '火焰喷射器', spr: 'w_flame', mx: 15, type: 'flame', dmg: 2.2, rate: 14, energy: 1, range: 72, sfx: 'flame', col: '#f7a440' },
    ice: { name: '冰霜法杖', spr: 'w_ice', mx: 13, type: 'gun', dmg: 7, rate: 2.2, energy: 3, speed: 170, spread: 0, pellets: 1, range: 220, slow: 2.5, sfx: 'magic', col: '#9af3ea', br: 3 },
    thunder: { name: '雷霆法杖', spr: 'w_thunder', mx: 13, type: 'gun', dmg: 9, rate: 1.6, energy: 4, speed: 240, spread: 0, pellets: 1, range: 220, chain: 3, sfx: 'zap', col: '#fff2a6', br: 3 },
    wand: { name: '学徒法杖', spr: 'w_wand', mx: 9, type: 'gun', dmg: 3, rate: 3.5, energy: 0, speed: 240, spread: 0.06, pellets: 1, range: 180, sfx: 'magic', col: '#d57ae0', br: 2 },
    shuriken: { name: '手里剑', spr: 'w_shuriken', mx: 5, type: 'gun', dmg: 6, rate: 4, energy: 0, speed: 300, spread: 0.05, pellets: 1, range: 150, bounce: 2, rot: true, sfx: 'throw', col: '#c9cfe0', br: 2 },
    sword: { name: '骑士剑', spr: 'w_sword', mx: 16, type: 'melee', dmg: 12, rate: 2.6, energy: 0, reach: 28, arc: 1.9, sfx: 'swing' },
    gsword: { name: '巨剑', spr: 'w_gsword', mx: 19, type: 'melee', dmg: 26, rate: 1.5, energy: 0, reach: 38, arc: 2.5, knock: 1.7, sfx: 'swing2' }
  };
  K.WEAPON_IDS = Object.keys(K.WEAPONS);
  K.DROP_IDS = K.WEAPON_IDS.filter((id) => id !== 'wand');

  K.makeWeapon = function (id, rar) {
    const d = K.WEAPONS[id];
    const R = K.RARITY[rar];
    return {
      id, d, rar, name: (rar > 0 ? R.name + '·' : '') + d.name,
      dmg: d.dmg * R.mult, rate: d.rate, energy: d.energy,
      pierce: (d.pierce || 0) + (rar >= 4 ? 1 : 0), bounce: d.bounce || 0
    };
  };
  K.rollRarity = function (depth, min) {
    const r = Math.random() + depth * 0.035;
    let v = r < 0.5 ? 0 : r < 0.78 ? 1 : r < 0.93 ? 2 : r < 0.99 ? 3 : 4;
    return Math.max(min || 0, v);
  };
  K.rollWeapon = function (depth, minRar) {
    const id = K.pick(K.DROP_IDS);
    return K.makeWeapon(id, K.rollRarity(depth, minRar));
  };

  K.CLASSES = [
    {
      id: 'knight', name: '骑士', spr: 'knight', hp: 8, shield: 4, energy: 180, speed: 110, start: 'pistol',
      skill: { name: '双持', icon: 'sk_knight', cd: 14, desc: '5 秒内双手各持一把武器同时开火，且不消耗能量' }
    },
    {
      id: 'rogue', name: '游侠', spr: 'rogue', hp: 6, shield: 3, energy: 200, speed: 124, start: 'shuriken',
      skill: { name: '闪避', icon: 'sk_rogue', cd: 5, desc: '向移动方向翻滚冲刺，期间无敌，之后 3 秒必定暴击' }
    },
    {
      id: 'mage', name: '法师', spr: 'mage', hp: 6, shield: 5, energy: 320, speed: 106, start: 'ice', start2: 'wand',
      skill: { name: '冰封', icon: 'sk_mage', cd: 16, desc: '冻结房间内所有敌人 4 秒并造成伤害' }
    }
  ];

  // ai: hop | fly | shoot | melee | charge | leap | cast | turret | bomber
  const E = K.ENEMIES = {
    slime: { name: '史莱姆', frames: ['slime0', 'slime1'], r: 6, hp: 16, dmg: 1, ai: 'hop', cost: 1, xp: 3, coin: 1, orb: 10, col: '#4faa4b' },
    slimeI: { name: '冰史莱姆', frames: ['slimeI0', 'slimeI1'], r: 6, hp: 26, dmg: 1, ai: 'hop', cost: 1, xp: 4, coin: 1, orb: 10, col: '#4fa4f4' },
    slimeF: { name: '熔岩史莱姆', frames: ['slimeF0', 'slimeF1'], r: 6, hp: 34, dmg: 2, ai: 'hop', cost: 1, xp: 5, coin: 2, orb: 12, col: '#e8733a' },
    slimeS: { name: '小史莱姆', frames: ['slime0', 'slime1'], r: 4, hp: 10, dmg: 1, ai: 'hop', cost: 1, xp: 1, coin: 0, orb: 5, col: '#4faa4b', small: true },
    bat: { name: '蝙蝠', frames: ['bat0', 'bat1'], r: 5, hp: 9, dmg: 1, ai: 'fly', speed: 64, cost: 1, xp: 2, coin: 1, orb: 6, col: '#9a4bc2', fly: true },
    batI: { name: '冰蝠', frames: ['batI0', 'batI1'], r: 5, hp: 18, dmg: 1, ai: 'fly', speed: 74, cost: 1, xp: 4, coin: 1, orb: 8, col: '#4fa4f4', fly: true },
    goblin: { name: '哥布林枪手', frames: ['goblin'], r: 6, hp: 20, dmg: 1, ai: 'shoot', speed: 42, range: 120, cd: 1.7, bs: 105, cost: 2, xp: 4, coin: 2, orb: 12, col: '#4faa4b', weapon: 'w_smg' },
    goblinE: { name: '炎枪哥布林', frames: ['goblinE'], r: 6, hp: 34, dmg: 2, ai: 'shoot', speed: 50, range: 110, cd: 1.4, bs: 125, cost: 2, xp: 6, coin: 3, orb: 14, col: '#e8733a', weapon: 'w_smg' },
    skeleton: { name: '骷髅兵', frames: ['skeleton'], r: 6, hp: 32, dmg: 2, ai: 'melee', speed: 52, cost: 2, xp: 5, coin: 2, orb: 12, col: '#f6f7fb', weapon: 'w_sword' },
    skelE: { name: '灰烬骷髅', frames: ['skelE'], r: 6, hp: 46, dmg: 2, ai: 'melee', speed: 60, cost: 2, xp: 7, coin: 3, orb: 14, col: '#c9cfe0', weapon: 'w_sword' },
    boar: { name: '野猪', frames: ['boar'], r: 7, hp: 40, dmg: 2, ai: 'charge', speed: 38, cs: 190, cost: 3, xp: 5, coin: 3, orb: 14, col: '#8f5b34' },
    spider: { name: '毒蛛', frames: ['spider'], r: 5, hp: 14, dmg: 1, ai: 'leap', speed: 70, cost: 1, xp: 3, coin: 1, orb: 8, col: '#9a4bc2' },
    spiderF: { name: '火蛛', frames: ['spiderF'], r: 5, hp: 26, dmg: 2, ai: 'leap', speed: 82, cost: 1, xp: 5, coin: 2, orb: 10, col: '#d2434b' },
    dmage: { name: '暗影术士', frames: ['dmage'], r: 6, hp: 26, dmg: 2, ai: 'cast', speed: 30, cd: 2.6, bs: 95, cost: 3, xp: 6, coin: 3, orb: 18, col: '#9a4bc2' },
    dmageF: { name: '烈焰术士', frames: ['dmageF'], r: 6, hp: 40, dmg: 2, ai: 'cast', speed: 34, cd: 2.2, bs: 110, cost: 3, xp: 8, coin: 4, orb: 20, col: '#e8733a' },
    turret: { name: '石像魔眼', frames: ['turret'], r: 7, hp: 48, dmg: 2, ai: 'turret', cd: 2.6, bs: 80, cost: 3, xp: 6, coin: 3, orb: 20, col: '#8b8fa3' },
    bomber: { name: '炸弹鬼', frames: ['bomber'], r: 6, hp: 14, dmg: 3, ai: 'bomber', speed: 80, cost: 2, xp: 4, coin: 2, orb: 10, col: '#e8733a' },
    wraith: { name: '怨灵', frames: ['wraith'], r: 6, hp: 22, dmg: 1, ai: 'fly', speed: 56, cost: 2, xp: 5, coin: 2, orb: 14, col: '#c9cfe0', fly: true, through: true },
    imp: { name: '炎魔小鬼', frames: ['imp'], r: 5, hp: 24, dmg: 2, ai: 'shoot', speed: 55, range: 100, cd: 1.4, bs: 120, spread: 3, cost: 3, xp: 6, coin: 3, orb: 16, col: '#d2434b' }
  };

  K.BOSSES = {
    bossSlime: { name: '史莱姆之王', frames: ['bossSlime'], r: 15, hp: 520, dmg: 2, ai: 'bossSlime', xp: 60, coin: 40, orb: 90, col: '#4faa4b', boss: true, summon: 'slimeS' },
    bossNecro: { name: '死灵大祭司', frames: ['bossNecro'], r: 13, hp: 920, dmg: 2, ai: 'bossNecro', xp: 110, coin: 60, orb: 130, col: '#9a4bc2', boss: true, summon: 'skeleton' },
    bossDemon: { name: '熔火领主', frames: ['bossDemon'], r: 14, hp: 1500, dmg: 3, ai: 'bossDemon', xp: 220, coin: 110, orb: 220, col: '#d2434b', boss: true, summon: 'imp' }
  };

  K.BIOMES = [
    {
      id: 'forest', name: '森林遗迹', music: 'forest',
      floor: ['#486a52', '#3f5f49', '#567b5d'], speck: ['#6fae5a', '#35523f', '#7bbf68'],
      brick: ['#6b8b76', '#5a7764', '#7fa088'], mortar: '#3a5244', top: ['#20362c', '#1a2e25', '#284235'],
      ambient: [122, 132, 152], torch: '#ffb04a', particle: 'leaf',
      pools: [
        [['slime', 5], ['bat', 3], ['goblin', 2]],
        [['slime', 3], ['bat', 4], ['goblin', 4], ['spider', 3], ['boar', 2]],
        [['slime', 3], ['bat', 3], ['goblin', 3], ['boar', 3], ['spider', 3]]
      ],
      boss: 'bossSlime'
    },
    {
      id: 'crypt', name: '幽暗墓穴', music: 'crypt',
      floor: ['#474768', '#3e3e5c', '#555577'], speck: ['#6a6a94', '#2f2f48', '#7d7da8'],
      brick: ['#66668a', '#565678', '#7b7ba0'], mortar: '#35354f', top: ['#21213a', '#1b1b30', '#2a2a47'],
      ambient: [110, 112, 150], torch: '#7fd6ff', particle: 'dust',
      pools: [
        [['slimeI', 4], ['batI', 4], ['skeleton', 3], ['spider', 3]],
        [['skeleton', 4], ['spider', 3], ['dmage', 2], ['wraith', 3], ['batI', 2], ['slimeI', 2]],
        [['skeleton', 4], ['dmage', 3], ['wraith', 3], ['turret', 2], ['batI', 3]]
      ],
      boss: 'bossNecro'
    },
    {
      id: 'magma', name: '熔火核心', music: 'magma',
      floor: ['#573a34', '#4c312c', '#68453c'], speck: ['#e8733a', '#38231f', '#8a5a48'],
      brick: ['#7a4c3c', '#68402f', '#91604b'], mortar: '#3d241d', top: ['#281a1a', '#201414', '#33211f'],
      ambient: [150, 112, 104], torch: '#ff7a3a', particle: 'ember',
      pools: [
        [['slimeF', 4], ['skelE', 3], ['imp', 2], ['bomber', 3]],
        [['skelE', 3], ['imp', 3], ['bomber', 3], ['dmageF', 2], ['spiderF', 3], ['goblinE', 3]],
        [['imp', 3], ['dmageF', 3], ['turret', 3], ['bomber', 3], ['skelE', 3], ['spiderF', 3]]
      ],
      boss: 'bossDemon'
    }
  ];

  K.PERKS = [
    { id: 'hp', name: '强健体魄', desc: '生命上限 +2，并回复 2 点生命', icon: 'heart', apply: (p) => { p.maxHp += 2; p.hp = Math.min(p.maxHp, p.hp + 2); } },
    { id: 'shield', name: '坚固护盾', desc: '护盾上限 +1，并立刻回满护盾', icon: 'shield', apply: (p) => { p.maxShield += 1; p.shield = p.maxShield; } },
    { id: 'regen', name: '快速充能', desc: '护盾恢复速度提升 40%', icon: 'shield', apply: (p) => { p.shieldRegen *= 1.4; } },
    { id: 'speed', name: '疾风步', desc: '移动速度 +12%', icon: 'sk_rogue', apply: (p) => { p.speed *= 1.12; } },
    { id: 'dmg', name: '锋锐', desc: '武器伤害 +15%', icon: 'w_sword', apply: (p) => { p.dmgMul *= 1.15; } },
    { id: 'rate', name: '急速射击', desc: '攻击速度 +15%', icon: 'ic_attack', apply: (p) => { p.rateMul *= 1.15; } },
    { id: 'crit', name: '致命一击', desc: '暴击率 +12%', icon: 'bolt', apply: (p) => { p.crit += 0.12; } },
    { id: 'energy', name: '能量扩容', desc: '能量上限 +60，并回满能量', icon: 'orb', apply: (p) => { p.maxEnergy += 60; p.energy = p.maxEnergy; } },
    { id: 'eco', name: '节能', desc: '武器能量消耗 -20%', icon: 'orb', apply: (p) => { p.energyMul *= 0.8; } },
    { id: 'pierce', name: '穿透弹', desc: '子弹可多穿透 1 个敌人', icon: 'w_sniper', apply: (p) => { p.pierce += 1; } },
    { id: 'bounce', name: '弹射弹', desc: '子弹碰到墙壁可反弹 1 次', icon: 'w_shuriken', apply: (p) => { p.bounce += 1; } },
    { id: 'magnet', name: '磁力', desc: '拾取范围大幅提升', icon: 'coin0', apply: (p) => { p.magnet *= 2.2; } },
    { id: 'leech', name: '嗜血', desc: '击杀敌人时 12% 几率回复 1 点生命', icon: 'potion', apply: (p) => { p.leech += 0.12; } },
    { id: 'skillcd', name: '技能精通', desc: '技能冷却 -25%', icon: 'sk_mage', apply: (p) => { p.cdMul *= 0.75; } },
    { id: 'coin', name: '贪婪', desc: '金币掉落 +50%', icon: 'coin0', apply: (p) => { p.coinMul *= 1.5; } },
    { id: 'boom', name: '爆裂', desc: '击杀敌人时产生爆炸', icon: 'tnt', once: true, apply: (p) => { p.killBoom += 1; } },
    { id: 'revive', name: '不屈', desc: '死亡时复活一次并回满生命', icon: 'heart', once: true, apply: (p) => { p.revive += 1; } }
  ];
})();
