/* 星烬骑士 - 像素美术（全部手绘字符画，无外部素材） */
(function () {
  'use strict';
  const K = window.K;
  const A = K.defArt;
  const cat = (...rows) => rows;
  const mirror = (rows) => rows.map((r) => r + r.split('').reverse().join(''));

  // ================= 角色 =================
  const KNIGHT = cat(
    '......RR........',
    '.....RRRR.......',
    '....bbbbbbbb....',
    '...bBBBBBBBBb...',
    '...BBBBBBBBBB...',
    '...BBkkkkkkBB...',
    '...BBkAkkAkBB...',
    '...BBBBBBBBBB...',
    '....bbbbbbbb....',
    '..sBBBBBBBBBBs..',
    '..sBBByyyyBBBs..',
    '..sBBBBBBBBBBs..',
    '...bbbbbbbbbb...');
  const KN_L = [
    cat('...bbb....bbb...', '...ddd....ddd...', '..dddd....dddd..'),
    cat('...bbb....bbb...', '..dddd....ddd...', '..ddd......ddd..'),
    cat('...bbb....bbb...', '...ddd....dddd..', '..ddd......ddd..')
  ];
  KN_L.forEach((l, i) => A('knight' + i, KNIGHT.concat(l)));

  const ROGUE = cat(
    '.....gggggg.....',
    '...ggGGGGGGgg...',
    '..gGGGGGGGGGGg..',
    '..gGGkkkkkkGGg..',
    '..gGkkWkkWkkGg..',
    '..gGkkkkkkkkGg..',
    '..gGGkkkkkkGGg..',
    '...gGGGGGGGGg...',
    '..rRRRRRRRRRRr..',
    '...rRRRRRRRRr...',
    '...nNNNNNNNNn...',
    '...nNNnnnnNNn...',
    '...nnnnnnnnnn...');
  const RG_L = [
    cat('...nnn....nnn...', '...ddd....ddd...', '..dddd....dddd..'),
    cat('...nnn....nnn...', '..dddd....ddd...', '..ddd......ddd..'),
    cat('...nnn....nnn...', '...ddd....dddd..', '..ddd......ddd..')
  ];
  RG_L.forEach((l, i) => A('rogue' + i, ROGUE.concat(l)));

  const MAGE = cat(
    '.......yy.......',
    '......pppp......',
    '.....pPPPPp.....',
    '....pPPPPPPp....',
    '...pPPPPPPPPp...',
    '.ppPPPPPPPPPPpp.',
    '..HHHHHHHHHHHH..',
    '..HkkHkkkkHkkH..',
    '..HHHHHHHHHHHH..',
    '...pPPPPPPPPp...',
    '..pPPyyPPPPPPp..',
    '..pPPPPPPPPPPp..',
    '..pPPPPPPPPPPp..');
  const MG_L = [
    cat('..pPPPPPPPPPPp..', '..ppPPPPPPPPpp..', '...pp......pp...'),
    cat('..pPPPPPPPPPPp..', '.ppPPPPPPPPPPpp.', '..pp........pp..'),
    cat('..pPPPPPPPPPPp..', '..ppPPPPPPPPpp..', '....pp....pp....')
  ];
  MG_L.forEach((l, i) => A('mage' + i, MAGE.concat(l)));

  // ================= 敌人 =================
  A('slime0', cat(
    '.....GGGGGG.....',
    '...GGLLLLGGGG...',
    '..GLLLLGGGGGGG..',
    '.GLLGGGGGGGGGGG.',
    '.GGGGGGGGGGGGGG.',
    'GGGGkkGGGGkkGGGG',
    'GGGGkkGGGGkkGGGG',
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGG',
    '.GGGGgGGGGgGGGG.',
    '.gGGGGGGGGGGGGg.',
    '..gggggggggggg..'));
  A('slime1', cat(
    '................',
    '................',
    '....GLLLLGGGG...',
    '..GLLGGGGGGGGGG.',
    '.GLGGGGGGGGGGGGG',
    '.GGGGkkGGGGkkGGG',
    'GGGGGkkGGGGkkGGG',
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGG',
    'gGGGGgGGGGgGGGGg',
    '.gGGGGGGGGGGGGg.',
    '..gggggggggggg..'));
  A('slimeS', cat(
    '..GGGGGG..',
    '.GLLGGGGG.',
    'GLGGGGGGGG',
    'GGkkGGkkGG',
    'GGkkGGkkGG',
    'GGGGGGGGGG',
    '.gGGGGGGg.',
    '..gggggg..'));

  A('bat0', cat(
    '.pp..........pp.',
    'pPPp........pPPp',
    'pPPPp.pppp.pPPPp',
    'pPPPPppPPppPPPPp',
    '.pPPPPPPPPPPPPp.',
    '..ppPPPPPPPPpp..',
    '...pPkkPPkkPp...',
    '...pPPPPPPPPp...',
    '....pPPrrPPp....',
    '....ppPrrPpp....',
    '.....p.pp.p.....',
    '................'));
  A('bat1', cat(
    '................',
    '................',
    '......pppp......',
    '.....pPPPPp.....',
    '....pPPPPPPp....',
    '..ppPPPPPPPPpp..',
    '.pPPPkkPPkkPPPp.',
    'pPPPPPPPPPPPPPPp',
    'pPPpPPrrPPpPPPPp',
    'pPp.pPrrPp.pPPp.',
    'p.....pp.....p..',
    '................'));

  A('goblin', cat(
    '....GGGGGGGG....',
    '...GGGGGGGGGG...',
    '..gGrrRRRRrrGg..',
    '.gGGGGGGGGGGGGg.',
    'gGGGGGGGGGGGGGGg',
    'gGGkkkGGGGkkkGGg',
    '.GGkRkGGGGkRkGG.',
    '.GGGGGGGGGGGGGG.',
    '..GGGGkkkkGGGG..',
    '...nNNNNNNNNn...',
    '..nNNNNNNNNNNn..',
    '..nNNnnnnnnNNn..',
    '...nnnnnnnnnn...',
    '...nnn....nnn...',
    '...ddd....ddd...',
    '..dddd....dddd..'));

  A('skeleton', cat(
    '.....WWWWWW.....',
    '...WWWWWWWWWW...',
    '..WWWWWWWWWWWW..',
    '..WWkkkWWkkkWW..',
    '..WWkRkWWkRkWW..',
    '..WWkkkWWkkkWW..',
    '..WWWWWWWWWWWW..',
    '...WWWkWWkWWW...',
    '....WWWWWWWW....',
    '...wWWwWWwWWw...',
    '..wWwWWWWWWwWw..',
    '..wWwWWWWWWwWw..',
    '...wWWWWWWWWw...',
    '....WW....WW....',
    '....wW....Ww....',
    '...wWW....WWw...'));

  A('boar', cat(
    '..nn......nn....',
    '..nNn....nNn....',
    '...nNNNNNNNNn...',
    '..nNNNNNNNNNNn..',
    '.nNNNNNNNNNNNNn.',
    '.nNNkkNNNNkkNNn.',
    '.nNNkRNNNNkRNNn.',
    'nNNNNNNNNNNNNNNn',
    'nNNWWNNNNNNWWNNn',
    'nNNWNNNNNNNNWNNn',
    'nNNNkkkkkkkkNNNn',
    '.nNNNNNNNNNNNNn.',
    '.nNNNNNNNNNNNNn.',
    '.nnNNNNNNNNNNnn.',
    '..nn........nn..',
    '..kk........kk..'));

  A('dmage', cat(
    '......pppp......',
    '....ppPPPPpp....',
    '...pPPPPPPPPp...',
    '..pPPPPPPPPPPp..',
    '..pPPkkkkkkPPp..',
    '..pPkkkkkkkkPp..',
    '..pPkkYkkYkkPp..',
    '..pPkkkkkkkkPp..',
    '..pPPkkkkkkPPp..',
    '...pPPPPPPPPp...',
    '..pPPPPPPPPPPp..',
    '.pPPPPmPPPPPPPp.',
    '.pPPPPPPPPPPPPp.',
    '.pPPPPPPPPPPPPp.',
    'pPPPPPPPPPPPPPPp',
    'pppppppppppppppp'));

  A('spider', cat(
    '................',
    '.k..kk....kk..k.',
    '..kk..kkkk..kk..',
    'k..kkPPPPPPkk..k',
    '.kkkPPPPPPPPkkk.',
    '..kPPkRPPkRPPk..',
    '.kkPPPPPPPPPPkk.',
    'k..kPPkkkkPPk..k',
    '...kPPPPPPPPk...',
    '..k..kkkkkk..k..',
    '.k............k.',
    '................'));

  A('turret', cat(
    '....ssssssss....',
    '...sSSSSSSSSs...',
    '..sSSSSSSSSSSs..',
    '..sSSkkkkkkSSs..',
    '..sSkkRRRRkkSs..',
    '..sSkkRyyRkkSs..',
    '..sSSkkkkkkSSs..',
    '..sSSSSSSSSSSs..',
    '...sSSSSSSSSs...',
    '....ssssssss....',
    '...sSSSSSSSSs...',
    '...sSSSSSSSSs...',
    '..sSSSSSSSSSSs..',
    '..ssssssssssss..',
    '..dddddddddddd..',
    '..dddddddddddd..'));

  A('bomber', cat(
    '.......oo.......',
    '......oOO.......',
    '......nN........',
    '....dddddddd....',
    '...dKKKKKKKKd...',
    '..dKKKKKKKKKKd..',
    '..dKKWWKKWWKKd..',
    '..dKKWWKKWWKKd..',
    '..dKKKKKKKKKKd..',
    '..dKKWkWWkWKKd..',
    '..dKKKKKKKKKKd..',
    '...dKKKKKKKKd...',
    '....dddddddd....',
    '...ddd....ddd...',
    '...dd......dd...',
    '................'));

  A('wraith', cat(
    '....wwwwwwww....',
    '...wWWWWWWWWw...',
    '..wWWWWWWWWWWw..',
    '..wWWkkWWkkWWw..',
    '..wWWkkWWkkWWw..',
    '..wWWWWWWWWWWw..',
    '..wWWWWkkWWWWw..',
    '..wWWWWWWWWWWw..',
    '.wWWWWWWWWWWWWw.',
    '.wWWWWWWWWWWWWw.',
    '.wWWWWWWWWWWWWw.',
    '..wWWWWWWWWWWw..',
    '..wWWwWWwWWwWw..',
    '...wW.wW.wW.w...',
    '....w..w..w.....',
    '................'));

  A('imp', cat(
    '..o..........o..',
    '..oo........oo..',
    '...oO......Oo...',
    '...vRRRRRRRRv...',
    '..vRRRRRRRRRRv..',
    '..vRRkkRRkkRRv..',
    '..vRRkYRRkYRRv..',
    '..vRRRRRRRRRRv..',
    '..vRRRkkkkRRRv..',
    '...vRRRRRRRRv...',
    '...vRRRRRRRRv...',
    '..vRRRRRRRRRRv..',
    '..vRRRRRRRRRRv..',
    '...vv......vv...',
    '...vv......vv...',
    '................'));

  // ================= Boss（左半镜像） =================
  A('bossSlime', mirror(cat(
    '..............yy',
    '.............yOO',
    '.............yOO',
    '............yyOO',
    '............yyyy',
    '...........GGGGy',
    '.........GGLLLGG',
    '........GLLLLGGG',
    '.......GLLGGGGGG',
    '......GLGGGGGGGG',
    '.....GLGGGGGGGGG',
    '.....GGGGGGGGGGG',
    '....GGGGkkkGGGGG',
    '....GGGkkkkkGGGG',
    '....GGGkkkkkGGGG',
    '....GGGGkkkGGGGG',
    '....GGGGGGGGGGGG',
    '...GGGGGGGGGGGGG',
    '...GGGGGGGGGGGGG',
    '...GGGGkkkkkGGGG',
    '...GGGGkkkkkGGGG',
    '...GGGGGGGGGGGGG',
    '...GGGGGGGGGGGGG',
    '....GGGGGGGGGGGG',
    '....gGGGGGGGGGGG',
    '.....gGGGGGGGGGG',
    '......ggGGGGGGGG',
    '........gggggggg')));
  A('bossNecro', mirror(cat(
    '..............pp',
    '.............pPP',
    '............pPPP',
    '..........ppPPPP',
    '.........pPPPPPP',
    '........pPPPPPPP',
    '.......pPPkkkkkk',
    '.......pPkkkkkkk',
    '.......pPkkYkkkk',
    '.......pPkkkkkkk',
    '.......pPPkkkkkk',
    '........pPPPPPPP',
    '.......ppPPPPPPP',
    '......pPPPPPPPPp',
    '.....pPPPPPPPPPP',
    '....pPPPPPmPPPPP',
    '...pPPPPPPmPPPPP',
    '..pPPPPPPPPPPPPP',
    '..pPPPPPPPPPPPPp',
    '.pPPPPPPPPPPPPp.',
    '.pPPPPPPPPPPPPp.',
    'pPPPPPPPPPPPPPp.',
    'pPPPPPPPPPPPPpp.',
    'pPPPPPPPPPPPPp..',
    'pPPPPPPPPPPPPp..',
    '.pPPPPPPPPPPp...',
    '.ppPPPPPPPPpp...',
    '..pppPPPPppp....',
    '...pppppppp.....',
    '....pp..pp......',
    '................',
    '................')));
  A('bossDemon', mirror(cat(
    '..oo............',
    '..oOo...........',
    '...oOo..........',
    '...oOOo.........',
    '....oOOo........',
    '....vOOo........',
    '........vRRRRRRr',
    '.......vRRRRRRRr',
    '......vRRRRRRRRr',
    '.....vRRRRRRRRRr',
    '....vRRRkkkkRRRr',
    '...vRRkkkkkkRRRr',
    '..vRRkYkkkkkRRRr',
    '..vRRkkkkkkkkRRr',
    '..vRRRRkkkkkkRRr',
    '..vRRRRRRRRRRRRr',
    '...vRRRkWWkRRRRr',
    '...vRRRkWWkRRRRr',
    '...vRRRRkkRRRRRr',
    '....vRRRRRRRRRRr',
    '....vRRRRRRRRRRr',
    '.....vRRRRRRRRRr',
    '.....vRRRRRRRRRr',
    '......vRRRRRRRRr',
    '......vRRRRRRRRr',
    '.......vRRRRRRr.',
    '.......vRRRRRRr.',
    '........vRRRRr..',
    '........vRRRRr..',
    '.........vRRr...',
    '..........vv....',
    '................',
    '................')));

  // ================= 武器（朝右；ax/ay 为握把，mx 为枪口距离） =================
  A('w_pistol', cat(
    '..EEEEEEEE..',
    '.EWWWWWWWWE.',
    '.EEEEEEEEEE.',
    '.EEEkkkkEEE.',
    '.EEE....kE..',
    '.ddd...kk...',
    '.ddd........',
    '.ddd........'), { ax: 2, ay: 5, mx: 9 });
  A('w_smg', cat(
    '..EEEEEEEEEEEE..',
    '.EWWWWWWWWWWWWE.',
    '.EEEEEEEEEEEEEE.',
    '.EEEkkkkkEEEEEE.',
    '.EE......kkkEE..',
    '.EE.......kk....',
    '.EE.............',
    '.EE.............'), { ax: 2, ay: 5, mx: 13 });
  A('w_shotgun', cat(
    '..nnnnnnnnEEEEEEEE',
    '.nnnnnnnnEWWWWWWWE',
    '.nnnkkkEEEEEEEEEE.',
    '.nn....kkkEEEE....',
    '.nn.....kk........',
    '.nn...............',
    '.nn...............'), { ax: 2, ay: 4, mx: 15 });
  A('w_sniper', cat(
    '......cccc..........',
    '.....cCCCCc.........',
    '..ddddddddEEEEEEEEEE',
    '.ddddddddEWWWWWWWWWE',
    '.dddEEEEEkkkkEEEEEEE',
    '.dd...........kk....',
    '.dd.................'), { ax: 2, ay: 4, mx: 17 });
  A('w_laser', cat(
    '..aaaaaaaaaaa..',
    '.aAAAAAAAAAAAa.',
    '.aAAccccccCAAa.',
    '.aAAcCCCCCcAAa.',
    '.aAAccccccCAAa.',
    '.aAAAAAAAAAAAa.',
    '..aaAAAAAAAAa..',
    '....aa....aa...'), { ax: 3, ay: 4, mx: 12 });
  A('w_rocket', cat(
    '...GGGGGGGGGGGGGG.',
    '..GGLLLLLLLLLLLLGG',
    '.GGGGLLLLLLLLLLGGG',
    '.GGGkkkkkkkkkkGGGG',
    '.GGGrrrrrrrrrrGGGG',
    '.GGG..........GGGG',
    '.GGG..............',
    '.GGG..............',
    '.GGG..............'), { ax: 3, ay: 6, mx: 15 });
  A('w_minigun', cat(
    '..sssssssssssss..',
    '.sSSSSSSSSSSSSSs.',
    '.sSSkkkkkkkkkSSs.',
    '.sSS........SSs..',
    '.sSS.............',
    '.sSS.............',
    '.sSS.............',
    '.sSS.............'), { ax: 3, ay: 5, mx: 14 });
  A('w_flame', cat(
    '..RRRRRRRRooooooo',
    '.RWWWWWWWRooOOOOo',
    '.RRRRRRRRRoOOOOOo',
    '.RRkkkkRRRooOOoo.',
    '.RR.....RRo.ooo..',
    '.RR......RR......',
    '.RR..............',
    '.RR..............'), { ax: 2, ay: 5, mx: 15 });
  A('w_ice', cat(
    '..nnnnnnCCCC....',
    '.nnnnnnnCCCCCC..',
    '.nnnkkkCCCCCCCC.',
    '.nn....cCCCCCCc.',
    '.nn.....cCCCCc..',
    '.nn......ccc....',
    '.nn.............'), { ax: 2, ay: 3, mx: 13 });
  A('w_thunder', cat(
    '..nnnnnnyyyy....',
    '.nnnnnnnyYYYYy..',
    '.nnnkkkyyyyyyyy.',
    '.nn....yYYYYYYy.',
    '.nn.....yyyyyy..',
    '.nn......yyy....',
    '.nn.............'), { ax: 2, ay: 3, mx: 13 });
  A('w_shuriken', cat(
    '....e....',
    '...eEe...',
    '..eEEEe..',
    '.eEEkEEe.',
    'eEEkkkEEe',
    '.eEEkEEe.',
    '..eEEEe..',
    '...eEe...',
    '....e....'), { ax: 4, ay: 4, mx: 5 });
  A('w_wand', cat(
    '..nnnnnnmm..',
    '.nnnnnnmmmm.',
    '.nnkkkmmMMm.',
    '.nn.....mm..',
    '.nn.........'), { ax: 2, ay: 2, mx: 9 });
  A('w_sword', cat(
    '............wWWWW.',
    'nnnn.yy....wWWWWWW',
    'nnnnkyyywwwWWWWWWW',
    'nnnn.yy....wWWWWWW',
    '............wWWWW.'), { ax: 2, ay: 2, mx: 16 });
  A('w_gsword', cat(
    '................wWWWW.',
    '...............wWWWWWW',
    '..............wWWWWWWW',
    'nnnn.yyyy.....wWWWWWWW',
    'nnnnkyyyywwwwwWWWWWWWW',
    'nnnn.yyyy.....wWWWWWWW',
    '...............wWWWWWW',
    '................wWWWW.'), { ax: 3, ay: 4, mx: 19 });

  // ================= 场景物件 =================
  A('crate', cat(
    'nnnnnnnnnnnnnnnn',
    'nNNNNNNNNNNNNNNn',
    'nNnnnnnnnnnnnnNn',
    'nNnNNNNNNNNNNnNn',
    'nNnNNNNNNNNNNnNn',
    'nNnNNNNNNNNNNnNn',
    'nNnNNNNNNNNNNnNn',
    'nNnNNNNNNNNNNnNn',
    'nNnNNNNNNNNNNnNn',
    'nNnNNNNNNNNNNnNn',
    'nNnNNNNNNNNNNnNn',
    'nNnNNNNNNNNNNnNn',
    'nNnnnnnnnnnnnnNn',
    'nNNNNNNNNNNNNNNn',
    'nnnnnnnnnnnnnnnn'));
  A('barrel', cat(
    '....nnnnnnnn....',
    '...nNNNNNNNNn...',
    '..nNNhhhhhhNNn..',
    '..nNNNNNNNNNNn..',
    '.nNNnnnnnnnNNn..',
    '.nNNNNNNNNNNNNn.',
    '.nNNhhhhhhhhNNn.',
    '.nNNNNNNNNNNNNn.',
    '.nNNNNNNNNNNNNn.',
    '.nNNhhhhhhhhNNn.',
    '.nNNNNNNNNNNNNn.',
    '.nNNnnnnnnnNNn..',
    '..nNNNNNNNNNNn..',
    '..nNNhhhhhhNNn..',
    '...nNNNNNNNNn...',
    '....nnnnnnnn....'));
  A('tnt', cat(
    '....nnnnnnnn....',
    '...nRRRRRRRRn...',
    '..nRRrrrrrrRRn..',
    '..nRRRRRRRRRRn..',
    '.nRRnnnnnnnnRRn.',
    '.nRRRRRRRRRRRRn.',
    '.nRRRRyyyyRRRRn.',
    '.nRRRyYYYYyRRRn.',
    '.nRRRyYYYYyRRRn.',
    '.nRRRRyyyyRRRRn.',
    '.nRRRRRRRRRRRRn.',
    '.nRRnnnnnnnnRRn.',
    '..nRRRRRRRRRRn..',
    '..nRRrrrrrrRRn..',
    '...nRRRRRRRRn...',
    '....nnnnnnnn....'));
  A('pillar', cat(
    '..ssssssssssss..',
    '.sSSSSSSSSSSSSs.',
    '.sSSSSSSSSSSSSs.',
    '..swSSSSSSSSSs..',
    '..swSSSSSSSSSs..',
    '..swSSSSSSSSSs..',
    '..swSSSSSSSSSs..',
    '..swSSSSSSSSSs..',
    '..swSSSSSSSSSs..',
    '..swSSSSSSSSSs..',
    '..swSSSSSSSSSs..',
    '..swSSSSSSSSSs..',
    '.sSSSSSSSSSSSSs.',
    '.sSSSSSSSSSSSSs.',
    '..ssssssssssss..',
    '..dddddddddddd..'));
  const BRAZ = cat(
    '................',
    '.......o........',
    '......oOo.......',
    '.....oOYOo......',
    '.....oOYYo......',
    '....oOOYYOo.....',
    '....oOYYYYOo....',
    '.....oOOOOo.....',
    '...ssssssssss...',
    '...sSSSSSSSSs...',
    '....sSSSSSSs....',
    '.....sSSSSs.....',
    '......ssss......',
    '......sSSs......',
    '.....sSSSSs.....',
    '.....ssssss.....');
  A('brazier0', BRAZ);
  A('brazier1', cat(
    '................',
    '........o.......',
    '......oOo.......',
    '.....oOYOo......',
    '....oOYYOo......',
    '....oOOYYOo.....',
    '....oOYYYYOo....',
    '.....oOOOOo.....',
    '...ssssssssss...',
    '...sSSSSSSSSs...',
    '....sSSSSSSs....',
    '.....sSSSSs.....',
    '......ssss......',
    '......sSSs......',
    '.....sSSSSs.....',
    '.....ssssss.....'));
  A('pot', cat(
    '................',
    '................',
    '.....nnnnnn.....',
    '....nNNNNNNn....',
    '.....nNNNNn.....',
    '....nNNNNNNn....',
    '...nNNhhhhNNn...',
    '..nNNNhhhhNNNn..',
    '..nNNNhhhhNNNn..',
    '..nNNNNNNNNNNn..',
    '..nNNNNNNNNNNn..',
    '...nNNNNNNNNn...',
    '....nnnnnnnn....',
    '................',
    '................',
    '................'));
  A('crystal', cat(
    '................',
    '.......cc.......',
    '......cCCc......',
    '.....cCCCCc.....',
    '....cCCWCCCc....',
    '....cCCCCCcc....',
    '...cCCCCCccc....',
    '...cCCCCcccc....',
    '...cCCCccccc....',
    '....cCccccc.....',
    '....ccccccc.....',
    '.....ccccc......',
    '....sssssss.....',
    '...sSSSSSSSs....',
    '................',
    '................'));
  A('bones', cat(
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '...ww......ww...',
    '..wWWw....wWWw..',
    '..wWWwwwwwwWWw..',
    '...wWWWWWWWWw...',
    '....wWWWWWWw....',
    '.....wwwwww.....',
    '................'));
  A('shroom', cat(
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '......RRRR......',
    '.....RRRRRR.....',
    '....RRWWRRRR....',
    '....RRRRRRRR....',
    '.....RRRRRR.....',
    '......hHHh......',
    '..GGG..hh..GGG..',
    '.GGGGGG.hh.GGGGG',
    '..GGGG......GGG.'));
  A('shelf', cat(
    'nnnnnnnnnnnnnnnn',
    'nNNNNNNNNNNNNNNn',
    'nNRRBBGGRRBBGGRn',
    'nNRRBBGGRRBBGGRn',
    'nNPPPPPPPPPPPPPn',
    'nNNNNNNNNNNNNNNn',
    'nNBBGGRRPPBBGGRn',
    'nNBBGGRRPPBBGGRn',
    'nNPPPPPPPPPPPPPn',
    'nNNNNNNNNNNNNNNn',
    'nNGGRRBBPPGGRRBn',
    'nNGGRRBBPPGGRRBn',
    'nNPPPPPPPPPPPPPn',
    'nNNNNNNNNNNNNNNn',
    'nnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnn'));
  A('table', cat(
    '................',
    '................',
    '................',
    '................',
    '................',
    'nnnnnnnnnnnnnnnn',
    'nhhhhhhhhhhhhhhn',
    'nHHHHHHHHHHHHHHn',
    'nnnnnnnnnnnnnnnn',
    '.nn..........nn.',
    '.nn..........nn.',
    '.nn..........nn.',
    '.nn..........nn.',
    '.nn..........nn.',
    '.nn..........nn.',
    '.nn..........nn.'));
  A('chest0', cat(
    '................',
    '................',
    '................',
    '..nnnnnnnnnnnn..',
    '.nNNNNNNNNNNNNn.',
    'nNNhhhhhhhhhhNNn',
    'nNNNNNNNNNNNNNNn',
    'nNNnnnnnnnnnnNNn',
    'nnnnnnnnyynnnnnn',
    'nNNNNNNyYYyNNNNn',
    'nNNnnnyYYynnnNNn',
    'nNNNNNNyyNNNNNNn',
    'nNNNNNNNNNNNNNNn',
    '.nnnnnnnnnnnnnn.',
    '................',
    '................'));
  A('chest1', cat(
    '..nnnnnnnnnnnn..',
    '.nNNNNNNNNNNNNn.',
    'nNNhhhhhhhhhhNNn',
    'nNNNNNNNNNNNNNNn',
    'nnnnnnnnnnnnnnnn',
    'nKKKKKKKKKKKKKKn',
    'nKyyyyyyyyyyyyKn',
    'nKKKKKKKKKKKKKKn',
    'nnnnnnnnyynnnnnn',
    'nNNNNNNyYYyNNNNn',
    'nNNnnnyYYynnnNNn',
    'nNNNNNNyyNNNNNNn',
    'nNNNNNNNNNNNNNNn',
    '.nnnnnnnnnnnnnn.',
    '................',
    '................'));
  A('pedestal', cat(
    '................',
    '................',
    '................',
    '................',
    '................',
    '..ssssssssssss..',
    '.sSSSSSSSSSSSSs.',
    '.sSSSSSSSSSSSSs.',
    '..ssssssssssss..',
    '...sSSSSSSSSs...',
    '...sSSSSSSSSs...',
    '...sSSSSSSSSs...',
    '...sSSSSSSSSs...',
    '..sSSSSSSSSSSs..',
    '..ssssssssssss..',
    '..dddddddddddd..'));

  // ================= 掉落物 =================
  A('coin0', cat(
    '...yy...',
    '..yYYy..',
    '.yYYYYy.',
    'yYYooYYy',
    'yYYooYYy',
    '.yYYYYy.',
    '..yYYy..',
    '...yy...'));
  A('coin1', cat(
    '........',
    '...yy...',
    '..yYYy..',
    '..yYYy..',
    '..yYYy..',
    '..yYYy..',
    '...yy...',
    '........'));
  A('orb', cat(
    '..aaaa..',
    '.aAAAAa.',
    'aAAWWAAa',
    'aAAWWAAa',
    'aAAAAAAa',
    'aAAAAAAa',
    '.aAAAAa.',
    '..aaaa..'));
  A('potion', cat(
    '...nn...',
    '...ww...',
    '...ww...',
    '..wWWw..',
    '.wRRRRw.',
    'wRRWRRRw',
    'wRRRRRRw',
    'wRRRRRRw',
    '.wRRRRw.',
    '..wwww..'));
  A('shard', cat(
    'ssssssss',
    'sSSSSSSs',
    'sSWWWSSs',
    'sSWWWSSs',
    'sSSSSSSs',
    '.sSSSSs.',
    '..sSSs..',
    '...ss...'));

  // ================= HUD 图标 =================
  A('heart', cat(
    '.RR...RR.',
    'RWRR.RRRR',
    'RWRRRRRRR',
    'RRRRRRRRR',
    '.RRRRRRR.',
    '..RRRRR..',
    '...RRR...',
    '....R....'));
  A('heartH', cat(
    '.RR...kk.',
    'RWRR.kkkk',
    'RWRRRkkkk',
    'RRRRRkkkk',
    '.RRRRkkk.',
    '..RRRkk..',
    '...RRk...',
    '....R....'));
  A('heartE', cat(
    '.kk...kk.',
    'kKKk.kKKk',
    'kKKkkkkkk',
    'kKKkkkkkk',
    '.kKKkkkk.',
    '..kKkkk..',
    '...kkk...',
    '....k....'));
  A('shield', cat(
    'aaaaaaa',
    'aAAAAAa',
    'aAWWWAA',
    'aAAAAAa',
    'aAAAAAa',
    '.aAAAa.',
    '..aAa..',
    '...a...'));
  A('shieldE', cat(
    'kkkkkkk',
    'kKKKKKk',
    'kKKKKKk',
    'kKKKKKk',
    'kKKKKKk',
    '.kKKKk.',
    '..kKk..',
    '...k...'));
  A('bolt', cat(
    '..yy.',
    '.yy..',
    'yyyy.',
    '.yy..',
    '..y..'));
  A('sk_knight', cat(
    '............',
    '.E........E.',
    '.EE......EE.',
    '..EE....EE..',
    '...EE..EE...',
    '....EEEE....',
    '....EEEE....',
    '...EE..EE...',
    '..EE....EE..',
    '.yE......Ey.',
    '.yy......yy.',
    '............'));
  A('sk_rogue', cat(
    '............',
    '....aaaaaa..',
    '..aaaaaaaa..',
    '....aaaaaa..',
    '............',
    '.cccccccccc.',
    '...cccccc...',
    '............',
    '....aaaaaa..',
    '..aaaaaaaa..',
    '....aaaaaa..',
    '............'));
  A('sk_mage', cat(
    '.....CC.....',
    '..C..CC..C..',
    '...C.CC.C...',
    '....CCCC....',
    '.CCC.CC.CCC.',
    'CCCCCCCCCCCC',
    'CCCCCCCCCCCC',
    '.CCC.CC.CCC.',
    '....CCCC....',
    '...C.CC.C...',
    '..C..CC..C..',
    '.....CC.....'));
  A('ic_attack', cat(
    '....yyyy....',
    '....yyyy....',
    '....yyyy....',
    '............',
    'yyyy....yyyy',
    'yyyy....yyyy',
    '............',
    '....yyyy....',
    '....yyyy....',
    '....yyyy....'));
  A('ic_swap', cat(
    '............',
    '...aaaaaa...',
    '..aaaaaaaa..',
    '.aa......aa.',
    '............',
    '............',
    '.aa......aa.',
    '..aaaaaaaa..',
    '...aaaaaa...',
    '............'));
  A('ic_interact', cat(
    '....yy....',
    '....yy....',
    '....yy....',
    '..yyyyyy..',
    '...yyyy...',
    '....yy....',
    '..........',
    '.wwwwwwww.',
    '.w......w.',
    '.w......w.',
    '.w......w.',
    '.wwwwwwww.'));
  A('ic_pause', cat(
    '..........',
    '.WW....WW.',
    '.WW....WW.',
    '.WW....WW.',
    '.WW....WW.',
    '.WW....WW.',
    '.WW....WW.',
    '.WW....WW.',
    '..........'));
  A('ic_gun', cat(
    '............',
    '..EEEEEEEE..',
    '.EEEEEEEEEE.',
    '.EEkkkkkkEE.',
    '.EE......EE.',
    '.EE.........',
    '............'));
  A('ic_perk', cat(
    '....yy....',
    '....yy....',
    '...yYYy...',
    'yyyyYYyyyy',
    '.yYYYYYYy.',
    '..yYYYYy..',
    '..yYYYYy..',
    '.yYYyYYyy.',
    '.yYy..yYy.',
    '.yy....yy.'));
  A('flame0', cat(
    '..o..',
    '.oO..',
    '.oOo.',
    'oOYOo',
    'oOYYo',
    '.oOo.',
    '..o..'));
  A('flame1', cat(
    '.....',
    '..o..',
    '.oOo.',
    'oOYOo',
    'oOYYo',
    '.oOo.',
    '..o..'));
  A('portal', cat(
    '.....pppppp.....',
    '...ppPPPPPPpp...',
    '..pPPmmmmmmPPp..',
    '.pPPmmMMMMmmPPp.',
    '.pPmmMMkkMMmmPp.',
    'pPPmMMkkkkMMmPPp',
    'pPmmMkkkkkkMmmPp',
    'pPmmMkkkkkkMmmPp',
    'pPmmMkkkkkkMmmPp',
    'pPmmMkkkkkkMmmPp',
    'pPPmMMkkkkMMmPPp',
    '.pPmmMMkkMMmmPp.',
    '.pPPmmMMMMmmPPp.',
    '..pPPmmmmmmPPp..',
    '...ppPPPPPPpp...',
    '.....pppppp.....'));

  // ================= 调色板变体（生态区换色） =================
  const remap = (src, dst, map) => {
    const rows = K.ART[src].rows.map((r) => r.split('').map((c) => (map[c] || c)).join(''));
    A(dst, rows, K.ART[src].opt);
  };
  remap('slime0', 'slimeF0', { G: 'o', L: 'Y', g: 'v' });
  remap('slime1', 'slimeF1', { G: 'o', L: 'Y', g: 'v' });
  remap('slime0', 'slimeI0', { G: 'a', L: 'C', g: 'b' });
  remap('slime1', 'slimeI1', { G: 'a', L: 'C', g: 'b' });
  remap('bat0', 'batI0', { p: 'b', P: 'a', r: 'C' });
  remap('bat1', 'batI1', { p: 'b', P: 'a', r: 'C' });
  remap('skeleton', 'skelE', { W: 'w', w: 'S', R: 'o', k: 'K' });
  remap('goblin', 'goblinE', { G: 'o', g: 'v', R: 'y', r: 'v', n: 'K', N: 'd', d: 'k' });
  remap('dmage', 'dmageF', { p: 'v', P: 'o', m: 'Y', Y: 'W' });
  remap('spider', 'spiderF', { P: 'R', k: 'K', R: 'Y' });
  remap('bossSlime', 'bossSlimeF', { G: 'o', L: 'Y', g: 'v', k: 'K' });
  remap('flame0', 'flameC0', { o: 'a', O: 'C', Y: 'W' });
  remap('flame1', 'flameC1', { o: 'a', O: 'C', Y: 'W' });
  remap('flame0', 'flameR0', { o: 'R', O: 'o', Y: 'Y' });
  remap('flame1', 'flameR1', { o: 'R', O: 'o', Y: 'Y' });
})();
