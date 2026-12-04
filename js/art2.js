/* 星烬骑士 - 美术扩展：英雄分层部件 / 新敌人 / 新武器 / 第四生态区 Boss / 新物件
   （全部手绘字符画；16 网格会在 util.js 里经 Scale2x + 自动体积光变成 32×32） */
(function () {
  'use strict';
  const K = window.K;
  const A = K.defArt;
  const cat = (...rows) => rows;
  const mirror = (rows) => rows.map((r) => r + r.split('').reverse().join(''));
  const remap = (src, dst, map) => {
    const rows = K.ART[src].rows.map((r) => r.split('').map((c) => (map[c] || c)).join(''));
    A(dst, rows, K.ART[src].opt);
  };

  // ================= 英雄：头 / 躯干分层（腿、披风、盔缨由渲染层程序化生成） =================
  A('h_knight_head', cat(
    '......rRR........',
    '.....rRRRR.......',
    '....bbbbbbbb....',
    '...bBBBBBBBBb...',
    '..bBBBBBBBBBBb..',
    '..BBkkkkkkkkBB..',
    '..BBkAkkkkAkBB..',
    '..BBBBBBBBBBBB..',
    '..bBBBBBBBBBBb..',
    '...bbbbbbbbbb...'), { native: false });
  A('h_knight_body', cat(
    '..sBBBBBBBBBBs..',
    '.sSBBByyyyBBBSs.',
    '.sSBBBBBBBBBBSS.',
    '..sBBBBBBBBBBs..',
    '..bBBBBBBBBBBb..',
    '..bBBBkkkkBBBb..',
    '...bbbbbbbbbb...'), { native: false });

  A('h_rogue_head', cat(
    '.....gggggg.....',
    '...ggGGGGGGgg...',
    '..gGGGGGGGGGGg..',
    '..gGGkkkkkkGGg..',
    '..gGkkWkkWkkGg..',
    '..gGkkkkkkkkGg..',
    '..gGGkkkkkkGGg..',
    '...gGGGGGGGGg...',
    '....gggggggg....'), { native: false });
  A('h_rogue_body', cat(
    '..rRRRRRRRRRRr..',
    '.rRRRRRRRRRRRRr.',
    '..rRRRRRRRRRRr..',
    '...nNNNNNNNNn...',
    '...nNNnnnnNNn...',
    '...nNNNNNNNNn...',
    '...nnnnnnnnnn...'), { native: false });

  A('h_mage_head', cat(
    '.......yy.......',
    '......pppp......',
    '.....pPPPPp.....',
    '....pPPPPPPp....',
    '...pPPPPPPPPp...',
    '.ppPPPPPPPPPPpp.',
    '..HHHHHHHHHHHH..',
    '..HkkHkkkkHkkH..',
    '..HHHHHHHHHHHH..',
    '...HHHHHHHHHH...'), { native: false });
  A('h_mage_body', cat(
    '...pPPPPPPPPp...',
    '..pPPyyPPPPPPp..',
    '..pPPPPPPPPPPp..',
    '..pPPPPPPPPPPp..',
    '..pPPPppppPPPp..',
    '..pPPPPPPPPPPp..',
    '..ppPPPPPPPPpp..'), { native: false });

  /** 英雄装配参数（单位：美术像素；x 以身体中线为 0） */
  K.HERO = {
    knight: {
      head: 'h_knight_head', body: 'h_knight_body',
      headY: 0, bodyY: 17, hipY: 30, legW: 3, legCol: ['b', 'B'], bootCol: ['d', 'k'],
      cape: { x: -6, y: 19, len: 10, w: 5, cols: ['r', 'R', 'R'] },
      plume: { x: -1, y: 1, len: 5, cols: ['r', 'R'] },
      eyes: [[8, 12], [17, 12]], eyeCol: 'A', lidCol: 'k',
      hand: { x: 4, y: 22 }, glow: '#8fd3ff'
    },
    rogue: {
      head: 'h_rogue_head', body: 'h_rogue_body',
      headY: 2, bodyY: 17, hipY: 30, legW: 3, legCol: ['n', 'N'], bootCol: ['d', 'k'],
      cape: { x: -6, y: 19, len: 8, w: 4, cols: ['r', 'R', 'o'] },
      plume: null,
      eyes: [[7, 9], [13, 9]], eyeCol: 'W', lidCol: 'k',
      hand: { x: 4, y: 22 }, glow: '#9be05a'
    },
    mage: {
      head: 'h_mage_head', body: 'h_mage_body',
      headY: 0, bodyY: 18, hipY: 30, legW: 3, legCol: ['p', 'P'], bootCol: ['n', 'k'],
      cape: { x: -6, y: 20, len: 9, w: 5, cols: ['p', 'P', 'm'] },
      plume: { x: 0, y: 0, len: 4, cols: ['y', 'Y'] },
      eyes: [[6, 14], [14, 14]], eyeCol: 'k', lidCol: 'H',
      hand: { x: 4, y: 23 }, glow: '#d57ae0'
    }
  };

  // ================= 新敌人 =================
  A('shroom0', cat(
    '.....RRRRRR.....',
    '...RRRRRRRRRR...',
    '..RRWRRRRRRWRR..',
    '..RRRRRRRRRRRR..',
    '.RRRRRRRRRRRRRR.',
    '.RRRWRRRRRRWRRR.',
    '..RRRRRRRRRRRR..',
    '....hHHHHHHh....',
    '....hHkkkkHh....',
    '....hHHHHHHh....',
    '....hHHkkHHh....',
    '.....hHHHHh.....',
    '.....hHHHHh.....'));
  A('shroom1', cat(
    '................',
    '.....RRRRRR.....',
    '...RRRRRRRRRR...',
    '..RRWRRRRRRWRR..',
    '.RRRRRRRRRRRRRR.',
    '.RRRWRRRRRRWRRR.',
    '..RRRRRRRRRRRR..',
    '....hHHHHHHh....',
    '....hHkkkkHh....',
    '....hHHHHHHh....',
    '....hHHkkHHh....',
    '....hHHHHHHh....',
    '.....hHHHHh.....'));

  A('shaman', cat(
    '.....GGGGGG.....',
    '....GGGGGGGG....',
    '...gGGGGGGGGg...',
    '...GGkkkkkkGG...',
    '...GGkYkkYkGG...',
    '...GGkkkkkkGG...',
    '....GGGGGGGG....',
    '...pPPPPPPPPp...',
    '..pPPyPPPPPPpp..',
    '..pPPPPPPPPPPp..',
    '..pPPPPPPPPPPp..',
    '...pPPPPPPPPp...',
    '...pPPPPPPPPp...',
    '....pp....pp....',
    '....dd....dd....',
    '...dddd..dddd...'));

  A('guard', cat(
    '.....SSSSSS.....',
    '....SSSSSSSS....',
    '...SSSSSSSSSS...',
    '...SSkkkkkkSS...',
    '...SSkRkkRkSS...',
    '...SSSSSSSSSS...',
    '....SSSSSSSS....',
    '..bbbbbbbbbbbb..',
    '.bBBBBBBBBBBBBb.',
    '.bBWBBBBBBBBBBb.',
    '.bBBBBBBBBBBBBb.',
    '.bBBBBBBBBBBBBb.',
    '..bbbbbbbbbbbb..',
    '....SS....SS....',
    '....SS....SS....',
    '...SSS....SSS...'));

  A('gargoyle0', cat(
    '.s............s.',
    '.sS..........Ss.',
    '.sSS..ssss..SSs.',
    '.sSSs.sSSs.sSSs.',
    '..sSSsSSSSsSSs..',
    '...sSSSSSSSSs...',
    '....SSkkkkSS....',
    '....SkYkkYkS....',
    '....SSSSSSSS....',
    '.....SSSSSS.....',
    '....sSSSSSSs....',
    '...sS.SSSS.Ss...',
    '...s..SSSS..s...',
    '......SSSS......',
    '......s..s......',
    '.....ss..ss.....'));
  A('gargoyle1', cat(
    '................',
    '......ssss......',
    '.....sSSSSs.....',
    '....sSSSSSSs....',
    '..ssSSkkkkSSss..',
    '.sSSSSkYkYkSSSs.',
    'sSSSSSSSSSSSSSSs',
    'sSSsSSSSSSSSsSSs',
    'sSs.sSSSSSSs.sSs',
    's....SSSSSS....s',
    '.....SSSSSS.....',
    '.....SSSSSS.....',
    '......SSSS......',
    '......s..s......',
    '.....ss..ss.....',
    '................'));

  A('mimic0', cat(
    '..nnnnnnnnnnnn..',
    '.nNNNNNNNNNNNNn.',
    'nNNhhhhhhhhhhNNn',
    'nNNNNNNNNNNNNNNn',
    'nKKKKKKKKKKKKKKn',
    'nKWkWkWkWkWkWkWn',
    'nKKKKKKKKKKKKKKn',
    'nNkkkkkkkkkkkkNn',
    'nNNNNNNNNNNNNNNn',
    '.nNNNNNNNNNNNNn.',
    '..nnnnnnnnnnnn..',
    '...nn......nn...',
    '..nnn......nnn..'));
  A('mimic1', cat(
    '..nnnnnnnnnnnn..',
    '.nNNNNNNNNNNNNn.',
    'nNNhhhhhhhhhhNNn',
    'nNNNNNNNNNNNNNNn',
    'nKKKKKKKKKKKKKKn',
    'nRRRRRRRRRRRRRRn',
    'nWkWkWkWkWkWkWkWn',
    'nkkkkkkkkkkkkkkkn',
    'nNNNNNNNNNNNNNNn',
    '.nNNNNNNNNNNNNn.',
    '..nnnnnnnnnnnn..',
    '...nn......nn...',
    '..nnn......nnn..'));

  A('golem0', cat(
    '....vv......vv....',
    '...vRRv....vRRv...',
    '...vRRRvvvvRRRv...',
    '..vvRRRRRRRRRRvv..',
    '.vvRRRRkkkkRRRRvv.',
    '.vvRRRkOyyOkRRRvv.',
    '.vvRRRRkkkkRRRRvv.',
    '.vvRRRRRRRRRRRRvv.',
    '..vvRRRRRRRRRRvv..',
    '..vvRRRvvvvRRRvv..',
    '.vvRRRRRRRRRRRRvv.',
    '.vvRRRRRRRRRRRRvv.',
    '..vvRRRRRRRRRRvv..',
    '...vvRRR..RRRvv...',
    '...vvRR....RRvv...',
    '...vvRR....RRvv...',
    '..vvRRR....RRRvv..',
    '..vvvv......vvvv..'));
  A('golem1', cat(
    '..................',
    '....vv......vv....',
    '...vRRv....vRRv...',
    '...vRRRvvvvRRRv...',
    '..vvRRRRRRRRRRvv..',
    '.vvRRRRkkkkRRRRvv.',
    '.vvRRRkYyyYkRRRvv.',
    '.vvRRRRkkkkRRRRvv.',
    '.vvRRRRRRRRRRRRvv.',
    '..vvRRRRRRRRRRvv..',
    '.vvRRRRRRRRRRRRvv.',
    '.vvRRRRRRRRRRRRvv.',
    '..vvRRRRRRRRRRvv..',
    '..vvRRRR..RRRRvv..',
    '..vvRRR....RRRvv..',
    '...vvRR....RRvv...',
    '..vvRRR....RRRvv..',
    '..vvvv......vvvv..'));

  A('wisp0', cat(
    '......o......',
    '.....oOo.....',
    '....oOYOo....',
    '...oOYYYOo...',
    '..oOYYWYYOo..',
    '..oOYWWWYOo..',
    '..oOYYWYYOo..',
    '...oOYYYOo...',
    '....oOYOo....',
    '.....oOo.....',
    '......o......'));
  A('wisp1', cat(
    '.....o.......',
    '....oOo..o...',
    '...oOYOo.oOo.',
    '..oOYYYOoOYOo',
    '..oOYYWYYOYOo',
    '..oOYWWWYOOo.',
    '..oOYYWYYOo..',
    '...oOYYYOo...',
    '....oOYOo....',
    '.....oOo.....',
    '......o......'));

  A('assassin', cat(
    '.....kkkkkk.....',
    '....kKKKKKKk....',
    '...kKKKKKKKKk...',
    '...kKkkkkkkKk...',
    '...kKkRkkRkKk...',
    '...kKkkkkkkKk...',
    '....kKKKKKKk....',
    '...kKKKKKKKKk...',
    '..kKKpKKKKpKKk..',
    '..kKKKKKKKKKKk..',
    '...kKKKKKKKKk...',
    '...kKKKKKKKKk...',
    '....kKK..KKk....',
    '....kKk..kKk....',
    '...kKKk..kKKk...',
    '...kkk....kkk...'));

  // ================= 新武器（朝右；ax/ay 为握把） =================
  A('w_crossbow', cat(
    '.......nn.......',
    '......nNNn......',
    '.nnnnnnNNNNnnnn.',
    'nNNNNNNNNNNNNNNn',
    'nNkkkkkkkkkkkkNn',
    '.nnnnnnnnnnnnnn.',
    '.....nNNNNn.....',
    '.....nN..Nn.....',
    '......n..n......'), { ax: 2, ay: 4, mx: 13 });
  A('w_grenade', cat(
    '..dddddddddd....',
    '.dSSSSSSSSSSd...',
    '.dSSkkkkkkSSd...',
    '.dSSkGGGGkSSd...',
    '.dSSkGGGGkSSd...',
    '.dSSkkkkkkSSd...',
    '.dSSSSSSSSSSd...',
    '..dddddddddd....'), { ax: 2, ay: 4, mx: 11 });
  A('w_missile', cat(
    '......WWWW......',
    '.....WWWWWW.....',
    '.rrrrrrrrrrrrrr.',
    'rRRRRRRRRRRRRRRr',
    'rRRkkkkkkkkkkRRr',
    'rRRRRRRRRRRRRRRr',
    '.rrrrrrrrrrrrrr.',
    '.....WWWWWW.....',
    '......WWWW......'), { ax: 2, ay: 4, mx: 14 });
  A('w_boomerang', cat(
    '..nnnnnn....',
    '.nNNNNNNNNn.',
    'nNN......NNn',
    'nN........Nn',
    'nN........Nn',
    'nNN......NNn',
    '.nNNNNNNNNn.',
    '..nnnnnn....'), { ax: 5, ay: 4, mx: 5 });
  A('w_tesla', cat(
    '...cccccccc...',
    '..cCCCCCCCCc..',
    '..cCCyyyyCCc..',
    '..cCCyYYyCCc..',
    '..cCCyyyyCCc..',
    '..cCCCCCCCCc..',
    '..cCCCCCCCCc..',
    '...cccccccc...',
    '....dddddd....'), { ax: 2, ay: 4, mx: 12 });
  A('w_saw', cat(
    '....ssssss....',
    '..ssSSSSSSss..',
    '.sSSWWSSSSSSs.',
    '.sSSWSSSSSSSs.',
    'sSSSSSSSSSSSSs',
    'sSSSSSSSSSSSSs',
    '.sSSSSSSSSSSs.',
    '.sSSSSSSSSSSs.',
    '..ssSSSSSSss..',
    '....ssssss....'), { ax: 5, ay: 5, mx: 5 });
  A('w_dart', cat(
    '..........nn..',
    '........nNNNn.',
    '.nnnnnnnNNNNNn',
    'nNNNNNNNNNNNNn',
    '.nnnnnnnnnNNNn',
    '.........nnn..'), { ax: 2, ay: 3, mx: 13 });
  A('w_hammer', cat(
    '............ssssss..',
    '...........sSSSSSSs.',
    '...........sSSSSSSs.',
    '...........sSSSSSSs.',
    'nnnnnnnnnnnsSSSSSSs.',
    'nNNNNNNNNNNNsSSSSSSs',
    'nnnnnnnnnnnnsSSSSSSs',
    '............sSSSSSSs.',
    '.............ssssss..'), { ax: 2, ay: 5, mx: 18 });

  // ================= 第四生态区 Boss：星烬君主 =================
  A('bossStar', mirror(cat(
    '..............yy',
    '.............yYY',
    '............yYYY',
    '...........yYYYy',
    '..........yYYYYy',
    '.........yYYYYyy',
    '........pPPPPPPy',
    '.......pPPkkkkPP',
    '.......pPkkYYkkP',
    '.......pPkkkkkkP',
    '.......pPPkkkkPP',
    '........pPPPPPPp',
    '.......ppPPPPPPp',
    '......pPPPPPPPPp',
    '.....pPPPPmPPPPP',
    '....pPPPPPmPPPPP',
    '...pPPPPPPPPPPPP',
    '...pPPPPPPPPPPPP',
    '..pPPPPPPPPPPPPp',
    '..pPPPPPPPPPPPPp',
    '.pPPPPPPPPPPPPp.',
    '.pPPPPPPPPPPPPp.',
    'pPPPPPPPPPPPPPPp',
    'pPPPPPPPPPPPPPPp',
    '.pPPPPPPPPPPPPp.',
    '..ppPPPPPPPPpp..',
    '....pppppppp....',
    '.....pp..pp.....',
    '................')));

  // ================= 新物件 =================
  A('shrine', cat(
    '.......yy.......',
    '......yYYy......',
    '.....yYYYYy.....',
    '....ssssssss....',
    '...sSSSSSSSSs...',
    '...sSScCCcSSs...',
    '...sSScCCcSSs...',
    '...sSSSSSSSSs...',
    '...sSSSSSSSSs...',
    '..sSSSSSSSSSSs..',
    '..ssssssssssss..',
    '...sSSSSSSSSs...',
    '...sSSSSSSSSs...',
    '..sSSSSSSSSSSs..',
    '..ssssssssssss..'));
  A('shrineUsed', cat(
    '................',
    '................',
    '................',
    '....ssssssss....',
    '...sSSSSSSSSs...',
    '...sSSssssSSs...',
    '...sSSssssSSs...',
    '...sSSSSSSSSs...',
    '...sSSSSSSSSs...',
    '..sSSSSSSSSSSs..',
    '..ssssssssssss..',
    '...sSSSSSSSSs...',
    '...sSSSSSSSSs...',
    '..sSSSSSSSSSSs..',
    '..ssssssssssss..'));

  // ================= 生态区换色（星陨圣所） =================
  remap('wraith', 'starWraith', { w: 'A', W: 'C', k: 'b' });
  remap('skeleton', 'starSkel', { W: 'Y', w: 'O', R: 'C', k: 'u' });
  remap('bat0', 'starBat0', { p: 'b', P: 'a', r: 'Y' });
  remap('bat1', 'starBat1', { p: 'b', P: 'a', r: 'Y' });
  remap('dmage', 'starMage', { p: 'b', P: 'B', m: 'Y', Y: 'W' });
  remap('slime0', 'starSlime0', { G: 'P', L: 'M', g: 'p' });
  remap('slime1', 'starSlime1', { G: 'P', L: 'M', g: 'p' });
  remap('golem0', 'starGolem0', { v: 'b', R: 'B', O: 'Y', k: 'u' });
  remap('golem1', 'starGolem1', { v: 'b', R: 'B', O: 'Y', k: 'u' });
  remap('assassin', 'starAssassin', { k: 'u', K: 'p', R: 'Y' });
  remap('shaman', 'starShaman', { G: 'a', g: 'b', P: 'p', p: 'u', Y: 'W', y: 'Y' });
  remap('flame0', 'flameS0', { o: 'P', O: 'm', Y: 'W' });
  remap('flame1', 'flameS1', { o: 'P', O: 'm', Y: 'W' });
})();
