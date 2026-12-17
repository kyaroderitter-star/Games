/* Pauze — Pixel: kleur vakjes met de cijferhints en onthul het verborgen plaatje. */
(() => {
  const P = window.Pauze;
  const ID = 'pixel';

  /* =========================================================
     Picture library — hand-drawn originals.
     Every char except '.' is a filled cell; the char picks the reveal colour.
     ========================================================= */
  const PAL = {
    k: '#3b3355', g: '#8b90a5', l: '#c8ccd8', w: '#ffffff', r: '#e5484d', R: '#a8323a',
    o: '#f28c28', y: '#ffc928', Y: '#f6e27a', G: '#46b15a', d: '#2a7a3e', b: '#3b82f6',
    n: '#1f3f9e', c: '#8fd3f7', p: '#f07fb0', v: '#8b5cf6', B: '#8b5a2b', t: '#d29a5c',
    h: '#5a3726', s: '#f6c9a2', m: '#e85d75', a: '#b9e769',
  };
  const BG = '#fbf4e6';
  // [name, art rows joined by '/', options]  options: n = never mirror, bg = backdrop, alt = 'x:y,z' colour swaps
  /*PIXEL-LIB-START*/
  const LIB = [
    ['Koffiemok', '..g..g..../...g..g.../..g..g..../........../rrrrrrrr../rwrrrrrrrr/rwrrrrrr.r/rwrrrrrr.r/rrrrrrrrrr/.rrrrrr...', { alt: 'r:b,G,m,v' }],
    ['Kamerplant', '....GG..../..GGdGG.../.GGGdGGG../GG..d..GG./GGG.d.GGGG/.GGGdGGG../....d...../.oooooooo./..oooooo../..oooooo..', { alt: 'o:t,r,b' }],
    ['Hartje', '........../.rrr..rrr./rrrrrrrrrr/rwwrrrrrrr/rwrrrrrrrr/rrrrrrrrrr/.rrrrrrrr./..rrrrrr../...rrrr.../....rr....', { alt: 'r:p,m,v' }],
    ['Ster', '....yy..../...yyyy.../...yyyy.../yyyyyyyyyy/.yyyyyyyy./..yyyyyy../..yyyyyy../.yyyyyyyy./.yyy..yyy./.yy....yy.', {}],
    ['Huisje', '....rr..../...rrrr.k./..rrrrrrk./.rrrrrrrr./rrrrrrrrrr/.tttttttt./.t..tt..t./.t..tt..t./.tttBBttt./.tttBBttt.', { alt: 'r:n,R' }],
    ['Sleutel', '........../........../.yyyy...../yy..yy..../y....yyyyy/y....yyyyy/yy..yy.y.y/.yyyy..y.y/........../..........', { alt: 'y:l,t' }],
    ['Paraplu', '....kk..../..rrwrrr../rrrwrrrrr./rrrwrrrrrr/r..r.kr..r/.....k..../.....k..../.....k..../..k..k..../...kk.....', { alt: 'r:b,v,G,m' }],
    ['Vis', '........../....bb..../..bbbbb..b/.bbbbbbbbb/bb.bbbbbb./bbcccbbbb./.bcccbbbbb/..bbbbb..b/....bb..../..........', { alt: 'b:o,m' }],
    ['Boom', '...GGGG.../.GGGGGGG../GGGGdGGGGG/GGdGGGGdGG/GGGGGGGGGG/.GGGGdGGG./..GGGGGG../....BB..../....BB..../..BBBBBB..', {}],
    ['Tulp', '..r.rr.r../..rrrrrr../..rrrrrr../..rrrrrr../...rrrr.../....GG..../GG..GG..GG/.GG.GG.GG./..GGGGGG../....GG....', { alt: 'r:y,p,o,v' }],
    ['Klomp', '........../........../......yyyy/.....yhhhy/yy..yyyyyy/yyyryyyyyy/yyrrryyyyy/.yyyyyyyyy/..yyyyyyy./..........', { alt: 'y:t,Y' }],
    ['Bureaulamp', '..vvvv..../.vvvvvv.../vvvvvvvv../...yy..g../..yyyy.g../......g.../.....g..../....g...../...kkkkk../..kkkkkkk.', { alt: 'v:G,r,b' }],
    ['Laptop', '........../.kkkkkkkk./.k......k./.k.c..c.k./.k.cccc.k./.k......k./.kkkkkkkk./gggggggggg/gglllllggg/.gggggggg.', {}],
    ['Poes', '.k...k..../.kk.kk..../.kkkkk..../.k.k.k..../.kkkkk...k/..kkk....k/.kkkkk..k./kkkkkkk.k./kkkkkkkkk./kkkkkkkk..', { alt: 'k:o,g' }],
    ['Raket', '....rr..../...rwwr.../...wwww.../...wbbw.../...wbbw.../...wwww.../..rwwwwr../.rrwwwwrr./.r.oyyo.r./....oo....', { bg: '#dfe9fb' }],
    ['Zeilboot', '....k...../....kw..../....kww.../...wkwww../..wwkwwww./.wwwkwwwww/....k...../rrrrrrrrrr/.rrrrrrrr./..rrrrrr..', { bg: '#cfeefe', alt: 'r:B,n' }],
    ['Appel', '.....B..../....B.GG../..rrBrGG../.rrrrrrrr./rrwrrrrrrr/rwrrrrrrrr/rrrrrrrrrr/rrrrrrrrrr/.rrrrrrrr./..rrr.rr..', { alt: 'r:G,y' }],
    ['Peer', '.....B..../....B...../....aa..../...aaaa.../...aaaa.../..aaaaaa../.aaaaaaaa./.aaaaaaaa./.aaaaaaaa./..aaaaaa..', { alt: 'a:y' }],
    ['Kersen', '......ddGG/.....dd.GG/.....d..../....dd..../...d..dd../..dd...d../.rr....rr./rrrr..rrrr/rwrr..rwrr/.rr....rr.', {}],
    ['Paddenstoel', '...rrrr.../.rr..rrrr./rrr..rr..r/rrrrrrr..r/r..rrrrrrr/.rrrrrrrr./...llll.../...llll.../...llll.../..llllll..', {}],
    ['Envelop', '........../kkkkkkkkkk/kkkkkkkkkk/k.kkkkkk.k/k..kkkk..k/k...kk...k/k........k/k........k/kkkkkkkkkk/..........', { alt: 'k:b,r' }],
    ['Gloeilamp', '...yyyy.../..yyyyyy../.yyyywyyy./.yyyyywyy./.yyyyyyyy./..yyyyyy../...yyyy.../...gggg.../...llll.../....gg....', {}],
    ['Wekker', '.rr....rr./rr.kkkk.rr/r.k....k.r/.k...k..k./k....k...k/k....kkk.k/k........k/.k......k./..kkkkkk../.k......k.', { alt: 'k:r,b' }],
    ['Potlood', '.......kk./.....ykkkk/.....yykk./....yyyy../...yyyy.../..yyyy..../.tyyy...../.tty....../.k......../..........', {}],
    ['Regenwolk', '...ll...../..llll.ll./.lllllllll/llllllllll/llllllllll/.llllllll./........../....b..bb./b..b..b.../..b.bb..b.', {}],
    ['Bliksem', '.....yyyy./....yyyy../...yyyy.../..yyyy..../.yyyyyyyy./.....yyy../....yyy.../...yyy..../..yy....../.y........', {}],
    ['Muzieknoot', '...kkkkkkk/...kkkkkkk/...k.....k/...k.....k/...k.....k/...k.....k/.kkk...kkk/kkkk..kkkk/kkkk..kkkk/.kk....kk.', { alt: 'k:v,n' }],
    ['Kroon', '........../....yy...y/yy..yy..yy/yyyyyyyyyy/yyyyyyyyyy/yryybbyyry/yyyyyyyyyy/yyyyyyyyyy/.yyyyyyyy./..........', {}],
    ['Diamant', '........../........../..cccccc../.cwcccccc./cccccccccc/.cccccccc./..cccccc../...cccc.../....cc..../..........', { alt: 'c:p,G' }],
    ['Vlinder', '.vv....vv./vvvv..vvvv/vvyvkkvyvv/vvvvkkvvvv/.vvvkkvvv./..vvkkvv../.vvvkkvvv./vvyvkkvyvv/vvvv..vvvv/.vv....vv.', { alt: 'v:o,b,p' }],
    ['Slak', '........../....oooo../...oBBBBo./..oBooooBo/k.oBoBBoBo/.koBooBoBo/.aaoBBBoo./aaaaoooo../aaaaaaaaaa/.aaaaaaaa.', {}],
    ['Badeend', '..yyy...../.yyyyy..../.yy.yyoo../.yyyyyooo./..yyyy..../...yyy..../yyyyyyyyy./yyyyyyyyyy/.yyyyyyyy./..yyyyyy..', { bg: '#d8f1fb' }],
    ['IJsje', '....pp..../..pppppp../.ppwppppp./.pppppppp./.pppppppp./.tttttttt./..tttttt../..tttttt../...tttt.../....tt....', { alt: 'p:a,c,h' }],
    ['Taart', '..y..y..y./..r..r..r./..r..r..r./.pppppppp./.pwpwpwpp./.pppppppp./.tttttttt./.tttttttt./.pppppppp./gggggggggg', {}],
    ['Cadeau', '..rr..rr../..r.rr.r../...rrrr.../mmmmrrmmmm/mmmmrrmmmm/.mmmrrmmm./.mmmrrmmm./.mmmrrmmm./.mmmrrmmm./.mmmrrmmm.', { alt: 'm:b,G,v' }],
    ['Beker', '.yyyyyyyy./yyyyyyyyyy/y.yyyyyy.y/y.yyyyyy.y/.yyyyyyyy./...yyyy.../....yy..../....yy..../..yyyyyy../..kkkkkk..', {}],
    ['Bel', '....yy..../...yyyy.../..yyyyyy../..yyyyyy../..yyyyyy../.yyyyyyyy./.yyyyyyyy./yyyyyyyyyy/....yy..../..........', {}],
    ['Anker', '....nn..../...n..n.../....nn..../..nnnnnn../....nn..../....nn..../....nn...n/nn..nn..nn/.nnnnnnnn./...nnnn...', {}],
    ['Stekker', '..k....k../..k....k../..k....k../.gggggggg./.gggggggg./.gggggggg./..gggggg../...gggg.../....kk..../....kk....', {}],
    ['Batterij', '........../........../.gggggggg./.gGGGGG.g./.gGGGGG.gg/.gGGGGG.gg/.gGGGGG.g./.gggggggg./........../..........', {}],
    ['Banaan', '........kk/........G./.......yy./......yyy./.....yyyy./...yyyyy../yyyyyyyy../.yyyyyy.../..yyyy..../..........', {}],
    ['Wortel', '.......G.G/......GGG./....oooGGG/...oo.oo../...oooo.../..o.oo..../..ooo...../.ooo....../.oo......./.o........', {}],
    ['Druiven', '....dGG.../....d...../..vvvvvv../.vvvvvvvv./..vvvvvvv./..vvvvvv../...vvvvv../...vvvv.../....vvv.../.....v....', { alt: 'v:a' }],
    ['Uil', 'B........B/BB......BB/BBBBBBBBBB/B..BBBB..B/B.kBBBBk.B/BBBBooBBBB/.BBBooBBB./.BBttttBB./..BttttB../..o....o..', {}],
    ['Memobriefje', 'yyyyyyyyyy/yyyyyyyyyy/y......yyy/yyyyyyyyyy/y.....yyyy/yyyyyyyyyy/y.......yy/yyyyyyyyo./yyyyyyyoo./yyyyyyy...', { alt: 'y:p,a,c' }],
    ['Ballon', '...rrrr.../..rrrrrr../.rwrrrrrr./.rwrrrrrr./.rrrrrrrr./..rrrrrr../...rrrr.../....rr..../.....k..../....k.....', { alt: 'r:b,y,G,p' }],
    ['Bloem', '...pppp.../.pppppppp./.ppyyyypp./pppyyyyppp/.ppyyyypp./.pppppppp./...pppp.../....GG.GG./.GG.GGGG../..GGGG....', { alt: 'p:v,o,r' }],
    ['Hamburger', '...oooo.../.ooowoooo./oowooooowo/oooooooooo/.G.GG.GG.G/hhhhhhhhhh/hhhhhhhhhh/.yyyyyyyy./oooooooooo/.oooooooo.', {}],
    ['Cactus', '....GG..../...GGGG.../...GGGG.G./.G.GGGG.G./.G.GGGGGG./.GGGGGG.../...GGGG.../..oooooo../..oooooo../...oooo...', {}],
    ['Vrachtwagen', '........../........../bbbbbbrrr./bbbbbbr..r/bbbbbbr..r/bbbbbbrrrr/bbbbbbrrrr/rrrrrrrrrr/.kk...kk../.kk...kk..', { alt: 'b:G,y,o' }],

    // ---------------- 15 x 15 ----------------
    ['Fiets', '.............../...........r.p./...........GpG./...........BBBB/...ttt...kkBBBB/....r.....r..../....rrrrrrr..../....rr....r..../..kkkr...rkkk../.k.r.kr.rk.r.k./k..r..krk..r..k/k..rrrrrk..k..k/kk....k.k....kk/.k...k...k...k./..kkk.....kkk..', { alt: 'r:b,G,v' }],
    ['Molen', '.ll.........ll./.lll.......lll./..lll.....lll../...lll...lll.../....llBBBll..../.....BBkBB...../....llBBBll..../...lllBBBlll.../..lllBBBBBlll../.lll.BBBBB.lll./.ll.BBBBBBB.ll./....BBBBBBB..../....BBB.BBB..../...BBBB.BBBB.../GGGGGGGGGGGGGGG', { bg: '#dcefff' }],
    ['Grachtenpand', '......hhh....../......hhh....../....hhhhhhh..../....hhh.hhh..../..hhhhhhhhhhh../..hh..hhh..hh../..hh..hhh..hh../..hhhhhhhhhhh../..hh..hhh..hh../..hh..hhh..hh../..hhhhhhhhhhh../..hh..hhh..hh../..hh..h.h..hh../..hhhhh.hhhhh../bbbbbbbbbbbbbbb', { alt: 'h:R,B' }],
    ['Vuurtoren', '......rrr....../.....rrrrr...../yy..kkkkkkk..yy/..yykyyyyykyy../....kkkkkkk..../.....rrrrr...../.....wwwww...../.....rrrrr...../....wwwwwww..../....rrrrrrr..../....wwwwwww..../...rrrrrrrrr.../...rrrr.rrrr.../...rrrr.rrrr.../ggggggggggggggg', { bg: '#d6ecfb' }],
    ['Kat', '.oo.........oo./.ooo.......ooo./.oooo.....oooo./.ooooooooooooo./ooooooooooooooo/oooo.ooooo.oooo/oooo.ooooo.oooo/ooooooooooooooo/kooooooppoooook/.kooooooooooook/ooooo.o.o.ooooo/.ooooo...ooooo./..ooooooooooo../....ooooooo..../...............', { alt: 'o:g,t' }],
    ['Koffiezetapparaat', '.............../..ggggggggggg../..gkkkkkkkkkg../..gkrkykkkkkg../..gkkkkkkkkkg../..ggggggggggg../..gg..kkk..gg../..gg...h...gg../..gg...h...gg../..gg.rrrr..gg../..gg.rrrrr.gg../..gg.rrrr..gg../..gg..rr...gg../.ggggggggggggg./.ggggggggggggg.', {}],
    ['Bureaustoel', '....nnnnnnn..../...nnnnnnnnn.../...nnnnnnnnn.../...nnnnnnnnn.../...nnnnnnnnn.../...nnnnnnnnn.../....nnnnnnn..../.k...........k./.k.nnnnnnnnn.k./.kknnnnnnnnnkk./......kkk....../.......k......./....kkkkkkk..../...k...k...k.../..kk..kkk..kk..', { alt: 'n:r,G,h' }],
    ['Koptelefoon', '....kkkkkkk..../..kkkkkkkkkkk../.kkk.......kkk./.kk.........kk./kk...........kk/k.............k/k.............k/k.............k/kvv.........vvk/kvvv.......vvvk/kvvv.......vvvk/kvvv.......vvvk/kvv.........vvk/.k...........k./...............', { alt: 'v:r,b,G' }],
    ['Fototoestel', '.............../...kkkk......../.kkkkkkkkkkkkk./.kkkkkkkkkkyyk./.kkkklllllkkkk./.kkkl.....lkkk./.kkl..c....lkk./.kkl.......lkk./.kkl.......lkk./.kkkl.....lkkk./.kkkklllllkkkk./.kkkkkkkkkkkkk./.............../.............../...............', { alt: 'k:n,v' }],
    ['Gitaar', '............kk./...........kkk./..........kk.../.........kk..../........kk...../...ttt.kk....../..ttttkk......./.ttttkkt......./.ttt.k.t......./tttt..tt......./tttttttt......./.ttttttt......./..tttttt......./...tttt......../...............', {}],
    ['Robot', '.......r......./.......k......./...lllllllll.../...l.l...l.l.../...l.c...c.l.../...lllllllll.../...ll.....ll.../...lllllllll.../.....lllll...../.lllllllllllll./.l.llrrbblll.l./.l.lllllllll.l./.k.lllllllll.k./....ll...ll..../...lll...lll...', { bg: '#e6eaf5' }],
    ['Auto', '.............../.............../.............../.............../....rrrrrr...../...rr.r...rr.../..rr..r....rr../.rrrrrrrrrrrrr./rrrrrrrrrrrrrrr/rrrrrrrrrrrrrrr/rrr...rrr...rrr/..k.k.....k.k../...k.......k.../.............../...............', { alt: 'r:b,y,G' }],
    ['Tulpen in vaas', '.r...y...p...../rrr.yyy.ppp..../rrr.yyy.ppp..../.r...y...p...../.G...G...G...../..G..G..G....../..G.GG.G......./...GGGGG......./...bbbbb......./..bbbbbbb....../..bbbbbbb....../..bcbbbbb....../..bcbbbbb....../..bbbbbbb....../...bbbbb.......', {}],
    ['Ananas', '.....G.G.G...../......GGG....../.....GGGGG...../......GGG....../.....yyyyy...../....yoyyyoy..../...yyyoyoyyy.../...yoyyoyyoy.../...yyoyyyoyy.../...yoyyoyyoy.../...yyyoyoyyy.../....yoyyyoy..../.....yyyyy...../.............../...............', {}],
    ['Aardbei', '.....G...G...../......GGG....../...GGGGGGGGG.../..rrrrGGGrrrr../.rrrrrrrrrrrrr./.rryrrrryrrrrr./.rrrrrrrrrryrr./..rrrryrrrrrr../..rrrrrrryrrr../...ryrrrrrrr.../....rrrrryr..../.....rrrrr...../......rrr....../.............../...............', {}],
    ['Kerstboom', '.......y......./......yyy....../.......G......./......GGG....../.....GGrGG...../....GGGGGGG..../......GGG....../.....GGGGbG..../....GGyGGGGG.../...GGGGGGGrGG../..GGGGGGGGGGGG./.....GGGGG...../.......B......./......BBB....../.....rrrrr.....', {}],
    ['Sneeuwpop', '.....kkkkk...../.....kkkkk...../.....kkkkk...../....kkkkkkk..../.....lllll...../....ll.l.ll..../....lllolll..../.....lllll...../...rrrrrrrr..../....rllllll..../...lllllklll.../...llllllllll../...lllllklll.../....lllllll..../.....lllll.....', { bg: '#d9ecfb' }],
    ['Stroopwafel', '....ttttttt..../..ttttttttttt../.tt.t.t.t.t.tt./.ttttttttttttt./tt.t.t.t.t.t.tt/ttttttttttttttt/tt.t.t.t.t.t.tt/ttttttttttttttt/tt.t.t.t.t.t.tt/ttttttttttttttt/tt.t.t.t.t.t.tt/.ttttttttttttt./.tt.t.t.t.t.tt./..ttttttttttt../....ttttttt....', {}],
    ['Kaas', '.............../.............../.........yyy.../......yyyyyyy../...yyyyyyyyyyy./yyyyyyyyyyyyyyy/YYYYYYYYYYYYYYY/YY.YYYYYY.YYYYY/Y...YYYY...YYYY/YY.YYYYYY.YY.YY/YYYYYY.YYYYYYYY/YYYYY...YYYYYYY/YYYYYY.YYYYYYYY/YYYYYYYYYYYYYYY/...............', {}],
    ['Egel', '.............../.............../.......h......./....h.hhhhh.h../..h.hhhhhhhhh../...hhhhhhhhhhh./.hhhhhhhhhhhhh./..hhhhhhhhhhtt./.hhhhhhhhhttktt/..hhhhhhhtttttk/.hhhhhhhtttttt./..hhhhhhtttt.../....t..t..t..../.............../...............', {}],
    ['Vos', 'o...........o../oo.........oo../ooo.......ooo../ooooo...ooooo../ooooooooooooo../oo.oooooooo.o../ooo.ooooo.oo.../.oooooooooo..../.wwoooooowwo.../..wwwwwwwww..../...wwwwwww...../....wwwww....../.....wkw......./.............../...............', {}],
    ['Pinguin', '.....kkkkk...../....kkkkkkk..../...kkwwkwwkk.../...kwkwwwkwk.../...kwwwowwwk.../..kkwwoooww.k../.kkkwwwwwwwkk../.kkkwwwwwwwkk../kk.kwwwwwwwk.kk/k..kwwwwwwwk..k/...kwwwwwwwk.../...kkwwwwwkk.../....kkkkkkk..../...ooo...ooo.../...............', { bg: '#dff1fb' }],
    ['Schildpad', '.............../.............../.............../.....GGGGG...../...GGdGGGdGG.../..GdGGGdGGGdG../.GGGGdGGGdGGGG./.GdGGGGdGGGGdGa/aaaaaaaaaaaaaka/aaaaaaaaaaaaaaa/.aa..aa..aa..../.aa..aa..aa..../.............../.............../...............', {}],
    ['Walvis', '.............../..........b.b../...........b.../.........bbbbb./....bbbbb....../..bbbbbbbbb..../.bbbbbbbbbbb..b/.bkbbbbbbbbbbbb/bbbbbbbbbbbbbb./bbbbbbbbbbbbb../cccccccbbbbb.../.ccccccccbb..../..ccccccc....../.............../...............', {}],
    ['Konijn', '...pp...pp...../...pp...pp...../...pp...pp...../...pp...pp...../...lll.lll...../..lllllllll..../..l.lllll.l..../..lllllllll..../..llllplllll.../...lllllll...../..lllllllll..../.lllllllllll.../.lllllllllll.../..lllllllll..../...ll...ll.....', {}],
    ['Hond', '.............../..hh......hh.../.hhhh....hhhh../.hhttttttthh.../.hhtt.tt.tthh../.hht.ttt.tthh../..ttttttttt..../..tttkkkttt..../...tttkttt...../....ttrtt....../...ttttttt...../..ttttttttt..../..tt.ttt.tt..../..tt.ttt.tt..../...............', {}],
    ['Printer', '.............../....wwwwwww..../....wkkkkkw..../....wwwwwww..../....wkkkkkw..../.ggggggggggggg./ggggggggggggggg/gggggggggggGgrg/ggggggggggggggg/gg...........gg/gg.wwwwwwwww.gg/ggggwwwwwwwgggg/....wkkkkkw..../....wwwwwww..../...............', {}],
    ['Theepot', '.......k......./......kkk....../....rrrrrrr..../...rrrrrrrrr.../rr.rrrrrrrrr.rr/r.rrrwrrrrrrr.r/r.rrwrrrrrrrrr./.rrrwrrrrrrrr../..rrrrrrrrrrr../..rrrrrrrrrrr../...rrrrrrrrr.../....rrrrrrr..../...kkkkkkkkk.../.............../...............', { alt: 'r:b,G,v' }],
    ['Kasteel', 'g.g.g.....g.g.g/ggggg.....ggggg/ggggg.r...ggggg/.ggg..rr...ggg./.ggg..r....ggg./.gggg.g.g.gggg./.ggggggggggggg./.ggg.ggggg.ggg./.ggg.ggggg.ggg./.ggggggggggggg./.gggggg.gggggg./.ggggg...ggggg./.ggggg...ggggg./.ggggg...ggggg./bbbbbbbbbbbbbbb', {}],
    ['Brievenbus', '..........r..../..........rr.../..rrrrrrrrrr.../.rrrrrrrrrrrr../rrrrrrrrrrrrrr./rr.......rrrrr./rrrrrrrrrrrrrr./rrrrrrrrrrrrrr./rrrrrrrrrrrrrr./.rrrrrrrrrrrr../......kk......./......kk......./......kk......./....kkkkkk...../...............', { alt: 'r:b,o' }],
    ['Gieter', '.............../....kkkkkk...../...k......k..../...k......k..../.bbbbbbbbbb..bb/.bbbbbbbbbb.bb./bbbbbbbbbbbbb../b.bbbbbbbbbb.../b.bbbbbbbbbb.../b.bbbbbbbbbb.../.bbbbbbbbbb..../.bbbbbbbbbb..../.bbbbbbbbbb..../.............../...............', { alt: 'b:G,r' }],
    ['Zonnebloem', '.....y.y.y...../....yyyyyyy..../...yyhhhhhyy.../..yyhhhhhhhyy../...yhhhhhhhy.../..yyhhhhhhhyy../...yyhhhhhyy.../....yyyyyyy..../.....y.G.y...../.......G......./...GG..G......./....GGGG..GG.../.......GGGG..../.......G......./.....ooooo.....', {}],
    ['Trein', '.............../...kk........../...kk........../..rrrr.rrrrrr../..rrrr.rc.ccr../.rrrrrrrc.ccr../.rrrrrrrrrrrr../.rrrrrrrrrrrr../rrrrrrrrrrrrrr./kkkkkkkkkkkkkk./.kkk..kkk..kk../.kkk..kkk..kk../.............../ggggggggggggggg/.g.g.g.g.g.g.g.', {}],
    ['Ruimteraket', '.......r......./......rrr....../.....rwwwr...../.....wwwww...../.....wbbbw...../.....wbbbw...../.....wwwww...../.....wwwww...../....rwwwwwr..../...rrwwwwwrr.../..rrrwwwwwrrr../..rr.wwwww.rr../......ooo....../.....ooyoo...../......ooo......', { bg: '#1e2a52' }],
    ['Vogel', '.............../.............../......kkk....../....kkkkkk...../...kk.kkkkoo.../...kkkkkkkooo../....kkkkkk...../kk...kkkkkk..../kkkk.kkkkkkk.../.kkkkkkkkkkk.../..kkkkkkkkkk.../....kkkkkkk..../......o..o...../.....oo.oo...../...............', { alt: 'k:b,r,G' }],
    ['Bus', '.............../.............../yyyyyyyyyyyyyy./y.....y.....yy./y.....y.....yy./y.....y.....yy./yyyyyyyyyyyyyy./yyyyyyyyyyyyyyy/yyyyyyyyyyyyyyy/yykyyyyyyyykyyy/yykyyyyyyyykyyy/..kkk.....kkk../...k.......k.../.............../...............', { alt: 'y:r,G,b' }],
    ['Paddenstoelen', '.............../...rrrrr......./.rrrwrrrrr...../rrrrrrrwrr...../rwrrrrrrrrr..../.rrrrrrrrr.rrr./....lll..rrwrr./....lll.rrrrrr./....lll....l.../....lll....l.../...llll...lll../.GG.lll.G.lll../GGGGGGGGGGGGGGG/.GGGGGGGGGGGGG./...............', {}],
  ];
  /*PIXEL-LIB-END*/
  /* =========================================================
     Logic (pure, deterministic)
     Cell states: 0 unknown/empty, 1 filled, 2 crossed (known empty).
     ========================================================= */
  function parseArt(art) {
    const rows = art.split('/');
    return { w: rows[0].length, h: rows.length, rows };
  }
  function runsOf(arr, from, step, n, filled) {
    const out = [];
    let run = 0;
    for (let i = 0, p = from; i < n; i++, p += step) {
      if (filled(arr[p])) run++;
      else if (run) { out.push(run); run = 0; }
    }
    if (run) out.push(run);
    return out;
  }
  /** Clues for a 0/1 solution array. */
  function cluesOf(w, h, sol) {
    const f = (v) => v === 1;
    const rows = [], cols = [];
    for (let r = 0; r < h; r++) rows.push(runsOf(sol, r * w, 1, w, f));
    for (let c = 0; c < w; c++) cols.push(runsOf(sol, c, w, h, f));
    return { rows, cols };
  }

  /* Line solver: given a clue and a partial line, find every cell that is forced.
     Writes into out (0 unknown, 1 filled, 2 empty). Returns false on contradiction. */
  const LS = { F: new Uint8Array(0), B: new Uint8Array(0), e: new Int16Array(0), d: new Int16Array(0) };
  function lineSolve(clue, line, n, out) {
    const k = clue.length, K = k + 1;
    const need = (n + 2) * K;
    if (LS.F.length < need) { LS.F = new Uint8Array(need * 2); LS.B = new Uint8Array(need * 2); }
    if (LS.e.length < n + 2) { LS.e = new Int16Array((n + 2) * 2); LS.d = new Int16Array((n + 2) * 2); }
    const F = LS.F, B = LS.B, e = LS.e, d = LS.d;
    e[0] = 0;
    for (let i = 0; i < n; i++) e[i + 1] = e[i] + (line[i] === 2 ? 1 : 0);
    // F[i][j]: cells [0,i) hold exactly blocks 0..j-1
    F.fill(0, 0, (n + 1) * K);
    F[0] = 1;
    for (let i = 1; i <= n; i++) {
      for (let j = 0; j <= k; j++) {
        let v = 0;
        if (line[i - 1] !== 1 && F[(i - 1) * K + j]) v = 1;
        else if (j > 0) {
          const L = clue[j - 1], s = i - L;
          if (s >= 0 && e[i] - e[s] === 0) {
            if (s === 0) v = j === 1 ? 1 : 0;
            else if (line[s - 1] !== 1 && F[(s - 1) * K + j - 1]) v = 1;
          }
        }
        F[i * K + j] = v;
      }
    }
    if (!F[n * K + k]) return false;
    // B[i][j]: cells [i,n) hold exactly blocks j..k-1
    B.fill(0, 0, (n + 1) * K);
    B[n * K + k] = 1;
    for (let i = n - 1; i >= 0; i--) {
      for (let j = k; j >= 0; j--) {
        let v = 0;
        if (line[i] !== 1 && B[(i + 1) * K + j]) v = 1;
        else if (j < k) {
          const L = clue[j], t = i + L;
          if (t <= n && e[t] - e[i] === 0) {
            if (t === n) v = j === k - 1 ? 1 : 0;
            else if (line[t] !== 1 && B[(t + 1) * K + j + 1]) v = 1;
          }
        }
        B[i * K + j] = v;
      }
    }
    d.fill(0, 0, n + 1);
    for (let j = 0; j < k; j++) {
      const L = clue[j];
      for (let s = 0; s + L <= n; s++) {
        const t = s + L;
        if (e[t] - e[s] !== 0) continue;
        if (s === 0 ? j !== 0 : line[s - 1] === 1 || !F[(s - 1) * K + j]) continue;
        if (t === n ? j !== k - 1 : line[t] === 1 || !B[(t + 1) * K + j + 1]) continue;
        d[s]++; d[t]--;
      }
    }
    let acc = 0;
    for (let p = 0; p < n; p++) {
      acc += d[p];
      let can0 = false;
      if (line[p] !== 1) for (let j = 0; j <= k; j++) if (F[p * K + j] && B[(p + 1) * K + j]) { can0 = true; break; }
      const can1 = acc > 0;
      if (!can0 && !can1) return false;
      out[p] = can0 && can1 ? 0 : can1 ? 1 : 2;
    }
    return true;
  }

  /** Propagate line logic over the whole grid until nothing changes.
      Returns { ok, rounds, unknown }. g is modified in place. */
  function propagate(pz, g, onlyRows, onlyCols) {
    const { w, h, rows, cols } = pz;
    const rowDirty = new Uint8Array(h), colDirty = new Uint8Array(w);
    if (onlyRows) { for (const r of onlyRows) rowDirty[r] = 1; for (const c of onlyCols) colDirty[c] = 1; }
    else { rowDirty.fill(1); colDirty.fill(1); }
    const n = Math.max(w, h);
    const line = new Int8Array(n), out = new Int8Array(n);
    let rounds = 0, any = true;
    while (any) {
      any = false;
      rounds++;
      for (let r = 0; r < h; r++) {
        if (!rowDirty[r]) continue;
        rowDirty[r] = 0;
        for (let c = 0; c < w; c++) line[c] = g[r * w + c];
        if (!lineSolve(rows[r], line, w, out)) return { ok: false, rounds };
        for (let c = 0; c < w; c++) if (out[c] && !line[c]) { g[r * w + c] = out[c]; colDirty[c] = 1; any = true; }
      }
      for (let c = 0; c < w; c++) {
        if (!colDirty[c]) continue;
        colDirty[c] = 0;
        for (let r = 0; r < h; r++) line[r] = g[r * w + c];
        if (!lineSolve(cols[c], line, h, out)) return { ok: false, rounds };
        for (let r = 0; r < h; r++) if (out[r] && !line[r]) { g[r * w + c] = out[r]; rowDirty[r] = 1; any = true; }
      }
    }
    let unknown = 0;
    for (let i = 0; i < w * h; i++) if (!g[i]) unknown++;
    return { ok: true, rounds, unknown };
  }

  /** Number of solutions, capped at cap (default 2). */
  function countSolutions(pz, cap = 2) {
    const { w, h } = pz;
    let found = 0, nodes = 0;
    const rec = (g, rr, cc) => {
      if (++nodes > 200000) { found = cap; return; }
      const res = propagate(pz, g, rr, cc);
      if (!res.ok) return;
      if (!res.unknown) { found++; return; }
      let i = 0;
      while (g[i]) i++;
      for (const v of [1, 2]) {
        if (found >= cap) return;
        const g2 = g.slice();
        g2[i] = v;
        rec(g2, [Math.floor(i / w)], [i % w]);
      }
    };
    rec(new Int8Array(w * h), null, null);
    return Math.min(found, cap);
  }
  /** Line-solvable without guessing? Returns rounds needed, or 0 if not. */
  function lineRounds(pz) {
    const g = new Int8Array(pz.w * pz.h);
    const res = propagate(pz, g);
    return res.ok && !res.unknown ? res.rounds : 0;
  }

  /* ---------- puzzles from the library ---------- */
  const PICS = LIB.map(([name, art, opt], idx) => {
    const { w, h, rows } = parseArt(art);
    return { idx, name, w, h, rows, opt: opt || {} };
  });
  function picPuzzle(pic, mirror, swap) {
    const { w, h } = pic;
    const sol = new Int8Array(w * h), colors = new Array(w * h).fill(null);
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      const ch = pic.rows[r][mirror ? w - 1 - c : c];
      if (ch !== '.') { sol[r * w + c] = 1; colors[r * w + c] = PAL[swap && swap[0] === ch ? swap[1] : ch] || PAL.k; }
    }
    const cl = cluesOf(w, h, sol);
    return { kind: 'pic', id: pic.idx + (mirror ? 'm' : '') + (swap ? swap : ''), name: pic.name, w, h, rows: cl.rows, cols: cl.cols, sol, colors, bg: pic.opt.bg || BG };
  }
  // Pools per difficulty: 10x10 split by how many line-logic rounds they need; 15x15 = hard.
  let POOLS = null;
  function pools() {
    if (POOLS) return POOLS;
    const small = PICS.filter((p) => p.w === 10);
    const big = PICS.filter((p) => p.w === 15);
    const rated = small.map((p) => ({ p, r: lineRounds(picPuzzle(p)) })).sort((a, b) => a.r - b.r || a.p.idx - b.p.idx);
    const half = Math.ceil(rated.length / 2);
    POOLS = { 1: rated.slice(0, half).map((x) => x.p), 2: rated.slice(half).map((x) => x.p), 3: big };
    return POOLS;
  }

  /* ---------- random symmetric patterns (infinite practice / fallback) ---------- */
  const PAT_COLS = [['#e85d75', '#ffc928'], ['#3b82f6', '#8fd3f7'], ['#46b15a', '#b9e769'], ['#8b5cf6', '#f07fb0'], ['#f28c28', '#e5484d'], ['#1f3f9e', '#46b15a'], ['#5a3726', '#d29a5c']];
  const PAT_NAMES = [['Pixelwezen', 'Ruimtebeestje', 'Kantoorkriebel', 'Monstertje'], ['Mozaïek', 'Tegeltje', 'Glas-in-lood', 'Vloerkleed'], ['Borduursel', 'Draaimolen', 'Windroos', 'Kaleidoscoop']];
  function patternPuzzle(seed, size) {
    const r = P.rng('pixel-pat:' + seed);
    const w = size, h = size;
    for (let attempt = 0; attempt < 80; attempt++) {
      const style = Math.floor(r() * 3); // 0 mirror LR (creature), 1 four-fold, 2 rotational
      const sol = new Int8Array(w * h);
      const dens = 0.42 + r() * 0.2;
      const mates = (i) => {
        const y = Math.floor(i / w), x = i % w;
        const out = [i, y * w + (w - 1 - x)];
        if (style === 1) out.push((h - 1 - y) * w + x, (h - 1 - y) * w + (w - 1 - x));
        if (style === 2) { out.length = 1; out.push((h - 1 - y) * w + (w - 1 - x)); }
        return out;
      };
      for (let i = 0; i < w * h; i++) if (Math.min(...mates(i)) === i && r() < dens) for (const j of mates(i)) sol[j] = 1;
      // one smoothing step: majority of the 3x3 neighbourhood keeps shapes blobby
      const sm = sol.slice();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let s = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const yy = y + dy, xx = x + dx;
          if (yy >= 0 && yy < h && xx >= 0 && xx < w) s += sol[yy * w + xx];
        }
        sm[y * w + x] = s >= 5 ? 1 : s <= 3 ? 0 : sol[y * w + x];
      }
      // re-symmetrise after smoothing
      for (let i = 0; i < w * h; i++) if (sm[i]) for (const j of mates(i)) sm[j] = 1;
      // tweak undetermined cells until line logic alone solves it
      let ok = false;
      for (let it = 0; it < size * 8; it++) {
        const cl = cluesOf(w, h, sm);
        const pz = { w, h, rows: cl.rows, cols: cl.cols };
        const g = new Int8Array(w * h);
        const res = propagate(pz, g);
        if (res.ok && !res.unknown) { ok = true; break; }
        // flip an undetermined cell, nudging the density towards ~55%
        const und = [[], []];
        let fill = 0;
        for (let i = 0; i < w * h; i++) { fill += sm[i]; if (!g[i]) und[sm[i]].push(i); }
        const want = fill > w * h * 0.55 ? 1 : 0;
        const list = und[want].length ? und[want] : und[1 - want];
        const i = list[Math.floor(r() * list.length)];
        const v = sm[i] ? 0 : 1;
        for (const j of mates(i)) sm[j] = v;
      }
      if (!ok) continue;
      let filled = 0;
      for (let i = 0; i < w * h; i++) filled += sm[i];
      if (filled < w * h * 0.3 || filled > w * h * 0.75) continue;
      const cl = cluesOf(w, h, sm);
      if (cl.rows.some((x) => !x.length) && r() < 0.7) continue;
      const pair = P.pick(r, PAT_COLS);
      const colors = new Array(w * h).fill(null);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (sm[i]) colors[i] = (style === 0 ? y < h / 2 : ((x + y) & 1) === 0 || Math.abs(x - (w - 1) / 2) + Math.abs(y - (h - 1) / 2) < size / 3) ? pair[0] : pair[1];
      }
      return { kind: 'pat', id: 'pat', name: P.pick(r, PAT_NAMES[style]), w, h, rows: cl.rows, cols: cl.cols, sol: sm, colors, bg: BG };
    }
    return null;
  }

  /* ---------- generate ---------- */
  function dayNumber(seed) {
    const m = /(\d{4})-(\d\d)-(\d\d)$/.exec(String(seed));
    if (!m) return null;
    return Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(2026, 11, 1)) / 864e5);
  }
  const DIFF_BY_WEEKDAY = [3, 1, 1, 2, 2, 3, 3]; // same rule as the hub (Sunday = 0)
  /** How many earlier days (since the epoch, a Tuesday) had this difficulty: the pool slot. */
  function slotOf(day, diff) {
    let n = 0;
    const full = Math.floor(day / 7);
    for (let i = 0; i < 7; i++) if (DIFF_BY_WEEKDAY[(2 + i) % 7] === diff) n++;
    n *= full;
    for (let d = full * 7; d < day; d++) if (DIFF_BY_WEEKDAY[(((2 + d) % 7) + 7) % 7] === diff) n++;
    return n;
  }
  /** Seeded order of a pool for one cycle; the first items never repeat the previous cycle's last ones. */
  function cycleOrder(diff, L, cycle) {
    const raw = (c) => P.shuffle(P.rng('pixel-order:' + diff + ':' + c), Array.from({ length: L }, (_, i) => i));
    const ord = raw(cycle);
    const gap = Math.min(8, Math.floor(L / 3));
    const recent = new Set(raw(cycle - 1).slice(L - gap));
    for (let i = 0; i < gap; i++) {
      if (!recent.has(ord[i])) continue;
      for (let j = gap; j < L - gap; j++) if (!recent.has(ord[j])) { [ord[i], ord[j]] = [ord[j], ord[i]]; break; }
    }
    return ord;
  }
  function generate(seed, difficulty) {
    const diff = Math.min(3, Math.max(1, difficulty | 0 || 2));
    seed = String(seed);
    const r = P.rng('pixel:' + seed + ':' + diff);
    const pool = pools()[diff];
    const day = dayNumber(seed);
    let pic;
    if (day != null && day >= 0) {
      // Daily: walk a seeded shuffle of the pool so pictures don't repeat for weeks.
      const L = pool.length, slot = slotOf(day, diff);
      pic = pool[cycleOrder(diff, L, Math.floor(slot / L))[slot % L]];
    } else {
      // Practice: mostly pictures, sometimes an endless random pattern.
      if (r() < 0.3) {
        const pz = patternPuzzle(seed, [8, 10, 15][diff - 1]);
        if (pz) return finalize(pz, seed, diff);
      }
      pic = P.pick(r, pool);
    }
    const mirror = !pic.opt.n && r() < 0.5;
    let swap = null;
    if (pic.opt.alt && r() < 0.5) {
      const [from, tos] = pic.opt.alt.split(':');
      swap = from + P.pick(r, tos.split(','));
    }
    let pz = picPuzzle(pic, mirror, swap);
    for (let n = 1; countSolutions(pz) !== 1 && n < 20; n++) pz = patternPuzzle(seed + '#' + n, [8, 10, 15][diff - 1]) || pz;
    return finalize(pz, seed, diff);
  }
  function finalize(pz, seed, diff) {
    pz.seed = seed;
    pz.difficulty = diff;
    pz.solution = Array.from(pz.sol).join('');
    return pz;
  }
  /** Count solutions of a puzzle {w,h,rows,cols} (capped at 2). */
  function solve(pz) { return countSolutions(pz, 2); }

  const LOGIC = { PICS, PAL, parseArt, cluesOf, lineSolve, propagate, countSolutions, lineRounds, picPuzzle, pools, patternPuzzle, dayNumber };

  /* =========================================================
     UI
     ========================================================= */
  const CSS = `
.pz-pixel{--fill:color-mix(in srgb,var(--ink) 86%,var(--g,#e85d75));display:flex;flex-direction:column;align-items:center;gap:14px;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.pz-pixel .px-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;max-width:640px;flex-wrap:wrap}
.pz-pixel .px-seg{display:inline-flex;background:var(--card2);border-radius:999px;padding:4px;gap:2px}
.pz-pixel .px-seg button{display:inline-flex;align-items:center;gap:7px;border:0;background:transparent;border-radius:999px;min-height:40px;padding:0 16px;font:600 15px/1 Inter,system-ui,sans-serif;color:var(--muted);cursor:pointer;transition:background .15s,color .15s,box-shadow .15s}
.pz-pixel .px-seg button[aria-pressed=true]{background:var(--card);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.18)}
.pz-pixel .px-seg i{display:inline-block;width:15px;height:15px;border-radius:3px;position:relative}
.pz-pixel .px-seg .sq{background:var(--fill)}
.pz-pixel .px-seg .xx::before,.pz-pixel .px-seg .xx::after{content:"";position:absolute;left:-1px;right:-1px;top:6.5px;height:2.5px;border-radius:2px;background:var(--g,#e85d75);transform:rotate(45deg)}
.pz-pixel .px-seg .xx::after{transform:rotate(-45deg)}
.pz-pixel .px-info{color:var(--muted);font-size:14px;font-weight:600}
.pz-pixel .px-wrap{width:100%;display:flex;justify-content:center}
.pz-pixel .px-board{position:relative;display:grid;outline:none;--c:30px;font-family:Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums}
.pz-pixel .px-corner{display:grid;place-items:center}
.pz-pixel .px-mini{border-radius:4px;background:var(--card2);image-rendering:pixelated;transition:transform .4s cubic-bezier(.3,1.6,.5,1)}
.pz-pixel .px-cc,.pz-pixel .px-rc{display:flex;color:var(--ink);font-weight:700;transition:color .2s,background .2s,opacity .3s}
.pz-pixel .px-cc{flex-direction:column;justify-content:flex-end;align-items:center;padding-bottom:5px;line-height:1.08;border-radius:8px 8px 0 0}
.pz-pixel .px-rc{justify-content:flex-end;align-items:center;padding-right:7px;gap:.42em;border-radius:8px 0 0 8px}
.pz-pixel .px-cc.odd,.pz-pixel .px-rc.odd{background:color-mix(in srgb,var(--card2) 55%,transparent)}
.pz-pixel .px-cc span,.pz-pixel .px-rc span{transition:color .2s,opacity .2s}
.pz-pixel .px-cc span.d,.pz-pixel .px-rc span.d{color:var(--muted);opacity:.45}
.pz-pixel .px-cc.ok,.pz-pixel .px-rc.ok{color:var(--muted)}
.pz-pixel .px-cc.ok span,.pz-pixel .px-rc.ok span{opacity:.4}
.pz-pixel .px-cc.bad,.pz-pixel .px-rc.bad{color:var(--bad);background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--bad) 16%,transparent) 0 5px,transparent 5px 10px)}
.pz-pixel .px-cc.bad span,.pz-pixel .px-rc.bad span{opacity:1;color:var(--bad)}
.pz-pixel .px-cc.hl,.pz-pixel .px-rc.hl{background:color-mix(in srgb,var(--g,#e85d75) 22%,transparent)}
.pz-pixel .px-cell{touch-action:none;position:relative;background:var(--card);border-right:1px solid var(--line);border-bottom:1px solid var(--line);transition:background-color .12s}
.pz-pixel .px-cell.alt{background:color-mix(in srgb,var(--card2) 50%,var(--card))}
.pz-pixel .px-cell.r5{border-right:2px solid color-mix(in srgb,var(--ink) 45%,var(--line))}
.pz-pixel .px-cell.b5{border-bottom:2px solid color-mix(in srgb,var(--ink) 45%,var(--line))}
.pz-pixel .px-cell.L{border-left:2px solid color-mix(in srgb,var(--ink) 45%,var(--line))}
.pz-pixel .px-cell.T{border-top:2px solid color-mix(in srgb,var(--ink) 45%,var(--line))}
.pz-pixel .px-cell.Rr{border-right:2px solid color-mix(in srgb,var(--ink) 45%,var(--line))}
.pz-pixel .px-cell.Bb{border-bottom:2px solid color-mix(in srgb,var(--ink) 45%,var(--line))}
.pz-pixel .px-cell::before{content:"";position:absolute;inset:1px;border-radius:max(2px,calc(var(--c) * .12));background:var(--fill);transform:scale(0);transition:transform .14s cubic-bezier(.3,1.5,.6,1),background-color .3s}
.pz-pixel .px-cell.f::before{transform:scale(1)}
.pz-pixel .px-cell.x::after{content:"";position:absolute;inset:26%;background:
 linear-gradient(45deg,transparent calc(50% - 1.3px),var(--muted) calc(50% - 1.3px),var(--muted) calc(50% + 1.3px),transparent calc(50% + 1.3px)),
 linear-gradient(-45deg,transparent calc(50% - 1.3px),var(--muted) calc(50% - 1.3px),var(--muted) calc(50% + 1.3px),transparent calc(50% + 1.3px));opacity:.8;animation:pxX .16s ease-out}
@keyframes pxX{from{transform:scale(.3);opacity:0}}
.pz-pixel .px-band{position:absolute;pointer-events:none;background:color-mix(in srgb,var(--g,#e85d75) 11%,transparent);opacity:0;transition:opacity .12s}
.pz-pixel .px-board.hov .px-band{opacity:1}
.pz-pixel .px-cur{position:absolute;pointer-events:none;border:3px solid var(--g,#e85d75);border-radius:5px;box-shadow:0 0 0 2px var(--card);opacity:0;transition:left .08s,top .08s,opacity .15s;z-index:2}
.pz-pixel .px-board.kb .px-cur{opacity:1}
.pz-pixel .px-cell.hint{animation:pxHint .9s ease-out}
@keyframes pxHint{0%,40%{box-shadow:inset 0 0 0 3px var(--sun);background:color-mix(in srgb,var(--sun) 40%,var(--card))}100%{box-shadow:inset 0 0 0 3px transparent}}
.pz-pixel .px-cell.fix{animation:pxFix 1s ease-out}
@keyframes pxFix{0%,40%{box-shadow:inset 0 0 0 3px var(--bad)}100%{box-shadow:inset 0 0 0 3px transparent}}
/* solved: the board turns into a framed pixel picture */
.pz-pixel .px-board.done .px-cell{border-color:var(--bgc);background:var(--bgc);transition:background-color .35s ease var(--dl,0s),border-color .35s ease var(--dl,0s)}
.pz-pixel .px-board.done .px-cell::before{inset:0 -2px -2px 0;border-radius:0;background:var(--pc);transition:transform .14s,background-color .35s ease var(--dl,0s)}
.pz-pixel .px-board.done .px-cell.x::after{display:none}
.pz-pixel .px-board.done .px-cc,.pz-pixel .px-board.done .px-rc{opacity:.35;background:transparent}
.pz-pixel .px-board.done .px-band,.pz-pixel .px-board.done .px-cur{display:none}
.pz-pixel .px-frame{position:absolute;pointer-events:none;border-radius:6px;box-shadow:0 0 0 0 var(--card2);transition:box-shadow .5s ease .2s}
.pz-pixel .px-board.done .px-frame{box-shadow:0 0 0 6px var(--card),0 0 0 8px var(--line),0 14px 40px -12px rgba(0,0,0,.45)}
.pz-pixel .px-board.pop{animation:pxPop .6s cubic-bezier(.3,1.5,.5,1) var(--pd,.3s) both}
@keyframes pxPop{0%{transform:scale(1)}40%{transform:scale(1.035)}100%{transform:scale(1)}}
.pz-pixel .px-board.instant,.pz-pixel .px-board.instant *,.pz-pixel .px-board.instant .px-cell::before,.pz-pixel .px-board.instant .px-cell::after{transition:none!important;animation:none!important}
.pz-pixel .px-reveal{display:flex;flex-direction:column;align-items:center;gap:2px;min-height:58px;opacity:0;transform:translateY(8px) scale(.9);transition:opacity .35s,transform .45s cubic-bezier(.3,1.6,.5,1)}
.pz-pixel .px-reveal.on{opacity:1;transform:none}
.pz-pixel .px-reveal small{color:var(--muted);font-weight:600;font-size:13px;letter-spacing:.3px}
.pz-pixel .px-reveal b{font:700 26px/1.1 Fredoka,Inter,sans-serif;background:var(--g,#e85d75);color:#fff;padding:6px 16px 7px;border-radius:999px;box-shadow:0 6px 18px -8px var(--g,#e85d75)}
.pz-pixel .px-help{color:var(--muted);font-size:13px;margin:0;text-align:center}
@media (hover:none){.pz-pixel .px-help .k{display:none}}
@media (hover:hover){.pz-pixel .px-help .t{display:none}}
`;
  function injectCss() {
    if (document.head.querySelector('style[data-game="' + ID + '"]')) return;
    const st = document.createElement('style');
    st.dataset.game = ID;
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /** For each clue number: is it already satisfied by a closed run counted from either edge? */
  function doneMarks(clue, arr, n) {
    const k = clue.length, mark = new Uint8Array(k);
    let pos = 0, j = 0;
    while (pos < n && j < k) {
      if (arr[pos] === 2) { pos++; continue; }
      if (arr[pos] === 0) break;
      let e = pos;
      while (e < n && arr[e] === 1) e++;
      if ((e < n && arr[e] === 0) || e - pos !== clue[j]) break;
      mark[j++] = 1; pos = e;
    }
    let q = n - 1, jj = k - 1;
    while (q >= 0 && jj >= j) {
      if (arr[q] === 2) { q--; continue; }
      if (arr[q] === 0) break;
      let s = q;
      while (s >= 0 && arr[s] === 1) s--;
      if ((s >= 0 && arr[s] === 0) || q - s !== clue[jj]) break;
      mark[jj--] = 1; q = s;
    }
    return mark;
  }

  function mount(el, ctx) {
    injectCss();
    const pz = generate(ctx.seed, ctx.difficulty);
    const W = pz.w, H = pz.h, N = W * H, sol = pz.sol;
    const cells = new Int8Array(N);
    let done = !!ctx.done;
    if (done) for (let i = 0; i < N; i++) cells[i] = sol[i];
    else if (ctx.saved && typeof ctx.saved.g === 'string' && ctx.saved.g.length === N && /^[012]+$/.test(ctx.saved.g)) {
      for (let i = 0; i < N; i++) cells[i] = +ctx.saved.g[i];
    }
    const undoStack = [];
    let mode = 'fill';
    let destroyed = false;
    const timers = [];
    const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

    /* ---------- DOM ---------- */
    const root = document.createElement('div');
    root.className = 'pz-pixel';
    const kindTxt = pz.kind === 'pat' ? 'Patroon' : 'Plaatje';
    root.innerHTML =
      '<div class="px-bar"><div class="px-seg" role="group" aria-label="Wat zet je neer?">' +
      '<button type="button" data-m="fill" aria-pressed="true"><i class="sq"></i>Kleuren</button>' +
      '<button type="button" data-m="x" aria-pressed="false"><i class="xx"></i>Kruisje</button></div>' +
      '<span class="px-info">' + W + ' × ' + H + ' · ' + kindTxt + '</span></div>' +
      '<div class="px-wrap"><div class="px-board" tabindex="0" role="grid" aria-label="Pixelpuzzel ' + W + ' bij ' + H + '"></div></div>' +
      '<div class="px-reveal" aria-live="polite"><small>' + (pz.kind === 'pat' ? 'Je onthulde' : 'Het plaatje is') + '</small><b>' + P.esc(pz.name) + '</b></div>' +
      '<p class="px-help"><span class="k">Klik = kleuren → kruisje → leeg · rechtsklik = kruisje · slepen = veel tegelijk · pijltjes + spatie/X</span><span class="t">Tik om te kleuren, nog eens voor een kruisje · sleep voor veel vakjes tegelijk</span></p>';
    el.appendChild(root);
    const board = root.querySelector('.px-board');
    const reveal = root.querySelector('.px-reveal');
    const segBtns = root.querySelectorAll('.px-seg button');

    const corner = document.createElement('div');
    corner.className = 'px-corner';
    const mini = document.createElement('canvas');
    mini.className = 'px-mini';
    mini.width = W; mini.height = H;
    mini.setAttribute('aria-hidden', 'true');
    corner.appendChild(mini);
    board.appendChild(corner);
    const numHtml = (clue) => (clue.length ? clue : [0]).map((v) => '<span>' + v + '</span>').join('');
    const colEls = [], rowEls = [], cellEls = new Array(N);
    for (let c = 0; c < W; c++) {
      const d = document.createElement('div');
      d.className = 'px-cc' + (c % 2 ? '' : ' odd');
      d.innerHTML = numHtml(pz.cols[c]);
      board.appendChild(d);
      colEls.push(d);
    }
    for (let r = 0; r < H; r++) {
      const d = document.createElement('div');
      d.className = 'px-rc' + (r % 2 ? '' : ' odd');
      d.innerHTML = numHtml(pz.rows[r]);
      board.appendChild(d);
      rowEls.push(d);
      for (let c = 0; c < W; c++) {
        const i = r * W + c;
        const x = document.createElement('div');
        let cls = 'px-cell';
        if ((Math.floor(r / 5) + Math.floor(c / 5)) % 2) cls += ' alt';
        if ((c + 1) % 5 === 0 && c < W - 1) cls += ' r5';
        if ((r + 1) % 5 === 0 && r < H - 1) cls += ' b5';
        if (c === 0) cls += ' L';
        if (r === 0) cls += ' T';
        if (c === W - 1) cls += ' Rr';
        if (r === H - 1) cls += ' Bb';
        x.className = cls;
        x.dataset.base = cls;
        x.style.setProperty('--pc', pz.colors[i] || 'transparent');
        x.style.setProperty('--dl', ((r + c) * (W > 10 ? 0.022 : 0.03)).toFixed(3) + 's');
        board.appendChild(x);
        cellEls[i] = x;
      }
    }
    board.style.setProperty('--bgc', pz.bg);
    const bandR = document.createElement('div'), bandC = document.createElement('div'), cur = document.createElement('div'), frame = document.createElement('div');
    bandR.className = bandC.className = 'px-band';
    cur.className = 'px-cur';
    frame.className = 'px-frame';
    board.append(bandR, bandC, cur, frame);

    /* ---------- layout ---------- */
    const rowU = Math.max(...pz.rows.map((cl) => { const v = cl.length ? cl : [0]; return v.reduce((a, x) => a + (x > 9 ? 1.24 : 0.62), 0) + (v.length - 1) * 0.42; }));
    const colL = Math.max(1, ...pz.cols.map((cl) => cl.length));
    let C = 30, RW = 60, CH = 60;
    function layout() {
      const avail = root.clientWidth || el.clientWidth || 320;
      const maxC = W <= 8 ? 50 : W <= 10 ? 44 : 34;
      const vh = window.innerHeight || 800;
      const fOf = (c) => Math.max(9, Math.min(17, Math.round(c * 0.47)));
      let c = Math.floor((avail - 16) / (W + 0.47 * rowU));
      c = Math.min(c, maxC, Math.floor((Math.max(380, vh - 250) - 16) / (H + 0.52 * colL)));
      c = Math.max(13, c);
      let f = fOf(c), rw = Math.ceil(f * rowU + 14);
      while (rw + W * c > avail && c > 13) { c--; f = fOf(c); rw = Math.ceil(f * rowU + 14); }
      C = c; RW = rw;
      CH = Math.ceil(f * 1.1 * colL + 12);
      board.style.setProperty('--c', c + 'px');
      board.style.fontSize = f + 'px';
      board.style.gridTemplateColumns = RW + 'px repeat(' + W + ',' + c + 'px)';
      board.style.gridTemplateRows = CH + 'px repeat(' + H + ',' + c + 'px)';
      const m = Math.max(16, Math.min(RW, CH) - 10);
      const s = Math.min(m / W, m / H);
      mini.style.width = Math.round(W * s) + 'px';
      mini.style.height = Math.round(H * s) + 'px';
      frame.style.left = RW + 'px'; frame.style.top = CH + 'px';
      frame.style.width = W * c + 'px'; frame.style.height = H * c + 'px';
      bandR.style.left = RW + 'px'; bandR.style.width = W * c + 'px'; bandR.style.height = c + 'px';
      bandC.style.top = CH + 'px'; bandC.style.height = H * c + 'px'; bandC.style.width = c + 'px';
      cur.style.width = cur.style.height = c + 'px';
      placeCursor();
      if (hover >= 0) placeBands(hover);
    }

    /* ---------- painting ---------- */
    const mctx = mini.getContext('2d');
    function drawMini() {
      mctx.clearRect(0, 0, W, H);
      if (done) { mctx.fillStyle = pz.bg; mctx.fillRect(0, 0, W, H); }
      const ink = done ? '#222' : getComputedStyle(cellEls[0], '::before').backgroundColor || getComputedStyle(root).color || '#222';
      for (let i = 0; i < N; i++) {
        if (cells[i] !== 1) continue;
        mctx.fillStyle = done ? pz.colors[i] || ink : ink;
        mctx.fillRect(i % W, Math.floor(i / W), 1, 1);
      }
    }
    function paintCell(i) {
      const x = cellEls[i];
      const s = cells[i];
      const want = x.dataset.base + (s === 1 ? ' f' : s === 2 ? ' x' : '');
      if (x.className !== want && !x.classList.contains('hint') && !x.classList.contains('fix')) x.className = want;
      else if (x.className !== want) { const keep = x.classList.contains('hint') ? ' hint' : ' fix'; x.className = want + keep; }
    }
    const lineArr = new Int8Array(Math.max(W, H)), lineOut = new Int8Array(Math.max(W, H));
    function updateLine(isRow, idx) {
      const n = isRow ? W : H, clue = isRow ? pz.rows[idx] : pz.cols[idx], elx = isRow ? rowEls[idx] : colEls[idx];
      for (let t = 0; t < n; t++) lineArr[t] = cells[isRow ? idx * W + t : t * W + idx];
      const runs = runsOf(lineArr, 0, 1, n, (v) => v === 1);
      const ok = runs.length === clue.length && runs.every((v, t) => v === clue[t]);
      const bad = !ok && !lineSolve(clue, lineArr, n, lineOut);
      const marks = ok ? null : doneMarks(clue, lineArr, n);
      elx.classList.toggle('ok', ok);
      elx.classList.toggle('bad', bad);
      const spans = elx.children;
      if (clue.length) for (let t = 0; t < spans.length; t++) spans[t].classList.toggle('d', !ok && !bad && !!marks[t]);
    }
    function refreshAll() {
      for (let i = 0; i < N; i++) paintCell(i);
      for (let r = 0; r < H; r++) updateLine(true, r);
      for (let c = 0; c < W; c++) updateLine(false, c);
      drawMini();
    }
    function touched(list) {
      const rs = new Set(), cs = new Set();
      for (const i of list) { paintCell(i); rs.add(Math.floor(i / W)); cs.add(i % W); }
      for (const r of rs) updateLine(true, r);
      for (const c of cs) updateLine(false, c);
      drawMini();
    }
    const save = () => ctx.save({ g: Array.prototype.join.call(cells, '') });

    /* ---------- moves ---------- */
    const nextState = (action, s) =>
      action === 'cycle' ? (s === 0 ? 1 : s === 1 ? 2 : 0) :
      action === 'x' ? (s === 2 ? 0 : 2) :
      action === 'fill' ? (s === 1 ? 0 : 1) : 0;
    function commit(changes) {
      if (!changes.length) return;
      undoStack.push(changes);
      if (undoStack.length > 400) undoStack.shift();
      save();
      checkSolved();
    }
    function checkSolved() {
      if (done) return;
      for (let i = 0; i < N; i++) if ((cells[i] === 1) !== (sol[i] === 1)) return;
      solved();
    }
    function solved() {
      done = true;
      endStroke(true);
      board.classList.remove('kb', 'hov');
      for (let i = 0; i < N; i++) if (cells[i] === 2) cells[i] = 0;
      for (let i = 0; i < N; i++) paintCell(i);
      ctx.save({ g: Array.prototype.join.call(cells, ''), done: 1 });
      const rm = P.reducedMotion();
      if (rm) board.classList.add('instant');
      board.classList.add('done');
      board.style.setProperty('--pd', ((W + H) * (W > 10 ? 0.022 : 0.03)).toFixed(2) + 's');
      if (!rm) board.classList.add('pop');
      drawMini();
      later(() => reveal.classList.add('on'), rm ? 0 : Math.round((W + H) * (W > 10 ? 22 : 30) + 150));
      try { ctx.finish(); } catch (e) { console.error(e); }
    }

    /* ---------- strokes (mouse/touch drag and held space) ---------- */
    let stroke = null; // {start, orig, target, snap, set:Set, axis, last}
    function beginStroke(i, action) {
      const orig = cells[i];
      stroke = { start: i, orig, target: nextState(action, orig), snap: cells.slice(), set: new Set(), axis: null, last: i };
      extendStroke(i);
    }
    function extendStroke(i) {
      if (!stroke) return;
      const sr = Math.floor(stroke.start / W), sc = stroke.start % W;
      let r = Math.floor(i / W), c = i % W;
      if (stroke.axis == null && i !== stroke.start) stroke.axis = Math.abs(r - sr) >= Math.abs(c - sc) ? 'v' : 'h';
      if (stroke.axis === 'v') c = sc; else if (stroke.axis === 'h') r = sr;
      const seg = new Set();
      const r0 = Math.min(r, sr), r1 = Math.max(r, sr), c0 = Math.min(c, sc), c1 = Math.max(c, sc);
      for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) seg.add(y * W + x);
      const changed = [];
      for (const j of stroke.set) if (!seg.has(j)) { cells[j] = stroke.snap[j]; changed.push(j); }
      stroke.set = new Set();
      for (const j of seg) {
        if (stroke.snap[j] !== stroke.orig) continue;
        stroke.set.add(j);
        if (cells[j] !== stroke.target) { cells[j] = stroke.target; changed.push(j); }
      }
      stroke.last = r * W + c;
      if (changed.length) touched(changed);
    }
    function endStroke(silent) {
      if (!stroke) return;
      const changes = [];
      for (let j = 0; j < N; j++) if (cells[j] !== stroke.snap[j]) changes.push([j, stroke.snap[j], cells[j]]);
      stroke = null;
      if (!silent) commit(changes);
    }

    /* ---------- pointer input ---------- */
    let pid = null, hover = -1;
    const cellAt = (e, clamp) => {
      const rect = board.getBoundingClientRect();
      let c = Math.floor((e.clientX - rect.left - RW) / C), r = Math.floor((e.clientY - rect.top - CH) / C);
      if (clamp) { c = Math.max(0, Math.min(W - 1, c)); r = Math.max(0, Math.min(H - 1, r)); }
      else if (c < 0 || r < 0 || c >= W || r >= H) return -1;
      return r * W + c;
    };
    function placeBands(i) {
      if (i < 0) { board.classList.remove('hov'); highlightClues(-1); return; }
      const r = Math.floor(i / W), c = i % W;
      bandR.style.top = CH + r * C + 'px';
      bandC.style.left = RW + c * C + 'px';
      highlightClues(i);
    }
    let hlR = -1, hlC = -1;
    function highlightClues(i) {
      const r = i < 0 ? -1 : Math.floor(i / W), c = i < 0 ? -1 : i % W;
      if (hlR !== r) { if (hlR >= 0) rowEls[hlR].classList.remove('hl'); if (r >= 0) rowEls[r].classList.add('hl'); hlR = r; }
      if (hlC !== c) { if (hlC >= 0) colEls[hlC].classList.remove('hl'); if (c >= 0) colEls[c].classList.add('hl'); hlC = c; }
    }
    function onDown(e) {
      if (done || pid != null) return;
      if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
      const i = cellAt(e);
      if (i < 0) return;
      e.preventDefault();
      try { board.focus({ preventScroll: true }); } catch (_) {}
      board.classList.remove('kb');
      pid = e.pointerId;
      try { board.setPointerCapture(pid); } catch (_) {}
      kbCur = i;
      beginStroke(i, e.button === 2 ? 'x' : mode === 'x' ? 'x' : 'cycle');
      if (e.pointerType === 'mouse') { hover = i; board.classList.add('hov'); placeBands(i); }
    }
    function onMove(e) {
      if (done) return;
      if (pid != null && e.pointerId === pid) {
        const i = cellAt(e, true);
        if (i !== stroke?.last) extendStroke(i);
        if (e.pointerType === 'mouse' && i !== hover) { hover = i; placeBands(i); }
        return;
      }
      if (e.pointerType !== 'mouse') return;
      const i = cellAt(e);
      if (i !== hover) {
        hover = i;
        board.classList.toggle('hov', i >= 0);
        placeBands(i);
      }
    }
    function onUp(e) {
      if (e.pointerId !== pid) return;
      pid = null;
      try { board.releasePointerCapture(e.pointerId); } catch (_) {}
      endStroke(e.type === 'pointercancel' && false);
      if (e.pointerType !== 'mouse') { hover = -1; placeBands(-1); }
    }
    function onLeave(e) {
      if (pid != null || e.pointerType !== 'mouse') return;
      hover = -1;
      placeBands(-1);
    }
    board.addEventListener('pointerdown', onDown);
    board.addEventListener('pointermove', onMove);
    board.addEventListener('pointerup', onUp);
    board.addEventListener('pointercancel', onUp);
    board.addEventListener('pointerleave', onLeave);
    board.addEventListener('contextmenu', (e) => e.preventDefault());
    segBtns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.m)));
    function setMode(m) {
      mode = m;
      segBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === m)));
    }

    /* ---------- keyboard ---------- */
    let kbCur = Math.floor(H / 2) * W + Math.floor(W / 2), kbHeld = null;
    function placeCursor() {
      cur.style.left = RW + (kbCur % W) * C + 'px';
      cur.style.top = CH + Math.floor(kbCur / W) * C + 'px';
    }
    function ours(e) {
      if (!root.isConnected || P.isModalOpen() || destroyed) return false;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return false;
      if (t === document.body || t === document.documentElement || root.contains(t)) return true;
      // a hub button (Hint, Ongedaan…) still has focus: arrows and X move over to the board
      return /^(BUTTON|A)$/.test(t.tagName) && !t.closest('.modal') && /^(Arrow|x$|X$)/.test(e.key);
    }
    function onKey(e) {
      if (!ours(e)) return;
      const k = e.key;
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === 'z' || k === 'Z')) {
        if (!done) { e.preventDefault(); undo(); }
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || done) return;
      if (!root.contains(e.target) && e.target !== document.body) { try { board.focus({ preventScroll: true }); } catch (_) {} }
      const onButton = e.target.tagName === 'BUTTON' && root.contains(e.target);
      const dirs = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
      if (dirs[k]) {
        e.preventDefault();
        const [dr, dc] = dirs[k];
        const r = Math.max(0, Math.min(H - 1, Math.floor(kbCur / W) + dr)), c = Math.max(0, Math.min(W - 1, (kbCur % W) + dc));
        kbCur = r * W + c;
        showKb();
        if (kbHeld && stroke) applyHeld(kbCur);
        return;
      }
      if (onButton && (k === ' ' || k === 'Enter')) return;
      if (k === ' ' || k === 'Enter' || k === 'x' || k === 'X' || k === 'Backspace' || k === 'Delete') {
        e.preventDefault();
        if (e.repeat) return;
        const action = k === 'x' || k === 'X' ? 'x' : k === 'Backspace' || k === 'Delete' ? 'clear' : 'fill';
        showKb();
        endStroke();
        beginStroke(kbCur, action);
        if (k === ' ' || k === 'x' || k === 'X') kbHeld = k.toLowerCase();
        else endStroke();
      }
    }
    function applyHeld(i) {
      // held key paints each visited cell that had the stroke's original state
      if (stroke.snap[i] === stroke.orig && cells[i] !== stroke.target) { cells[i] = stroke.target; touched([i]); }
    }
    function onKeyUp(e) {
      if (!kbHeld) return;
      if (e.key.toLowerCase() === kbHeld) { kbHeld = null; endStroke(); }
    }
    function showKb() {
      board.classList.add('kb');
      placeCursor();
      placeBands(kbCur);
      board.classList.add('hov');
    }
    function onBlur() { if (kbHeld) { kbHeld = null; endStroke(); } }
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    /* ---------- hint / undo / reset ---------- */
    function hint() {
      if (done) return false;
      endStroke();
      // 1) fix a wrong cell first
      for (let i = 0; i < N; i++) {
        const wrong = (cells[i] === 1 && !sol[i]) || (cells[i] === 2 && sol[i]);
        if (!wrong) continue;
        const to = sol[i] ? 1 : 2;
        flash(i, 'fix');
        const ch = [[i, cells[i], to]];
        cells[i] = to;
        touched([i]);
        commit(ch);
        return true;
      }
      // 2) a cell line logic can deduce, in the most constrained line
      let best = null;
      const lines = [];
      for (let r = 0; r < H; r++) lines.push([true, r]);
      for (let c = 0; c < W; c++) lines.push([false, c]);
      for (const [isRow, idx] of lines) {
        const n = isRow ? W : H, clue = isRow ? pz.rows[idx] : pz.cols[idx];
        let unknown = 0;
        for (let t = 0; t < n; t++) { lineArr[t] = cells[isRow ? idx * W + t : t * W + idx]; if (!lineArr[t]) unknown++; }
        if (!unknown || !lineSolve(clue, lineArr, n, lineOut)) continue;
        const forced = [];
        for (let t = 0; t < n; t++) if (!lineArr[t] && lineOut[t]) forced.push([isRow ? idx * W + t : t * W + idx, lineOut[t]]);
        if (!forced.length) continue;
        const tight = (clue.reduce((a, v) => a + v, 0) + Math.max(0, clue.length - 1)) / n;
        const score = tight * 10 + forced.length * 0.1 - unknown * 0.05;
        if (!best || score > best.score) best = { score, forced };
      }
      let pickI = -1, to = 0;
      if (best) {
        const f = best.forced.find(([, v]) => v === 1) || best.forced[0];
        pickI = f[0]; to = f[1];
      } else {
        for (let i = 0; i < N; i++) if (!cells[i] && sol[i]) { pickI = i; to = 1; break; }
        if (pickI < 0) for (let i = 0; i < N; i++) if (!cells[i]) { pickI = i; to = 2; break; }
      }
      if (pickI < 0) return false;
      flash(pickI, 'hint');
      const ch = [[pickI, cells[pickI], to]];
      cells[pickI] = to;
      touched([pickI]);
      commit(ch);
      return true;
    }
    function flash(i, cls) {
      const x = cellEls[i];
      x.classList.remove('hint', 'fix');
      void x.offsetWidth;
      x.classList.add(cls);
      later(() => { x.classList.remove(cls); }, 1000);
    }
    function undo() {
      if (done) return;
      endStroke();
      const ch = undoStack.pop();
      if (!ch) return;
      const list = [];
      for (let t = ch.length - 1; t >= 0; t--) { cells[ch[t][0]] = ch[t][1]; list.push(ch[t][0]); }
      touched(list);
      save();
    }
    function reset() {
      if (done) return;
      endStroke(true);
      cells.fill(0);
      undoStack.length = 0;
      refreshAll();
      save();
    }

    /* ---------- go ---------- */
    const ro = new ResizeObserver(() => layout());
    ro.observe(root);
    const onResize = () => layout();
    window.addEventListener('resize', onResize);
    layout();
    refreshAll();
    if (done) {
      board.classList.add('instant', 'done');
      reveal.classList.add('on');
      drawMini();
      requestAnimationFrame(() => requestAnimationFrame(() => board.classList.remove('instant')));
    }
    // redraw the mini preview when the theme changes (its ink colour comes from CSS)
    const mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
    const onScheme = () => drawMini();
    if (mq && mq.addEventListener) mq.addEventListener('change', onScheme);
    const mo = new MutationObserver(onScheme);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    root._px = { pz, cells, get done() { return done; }, get mode() { return mode; }, get cursor() { return kbCur; }, undoStack };
    return {
      destroy() {
        destroyed = true;
        timers.forEach(clearTimeout);
        ro.disconnect();
        mo.disconnect();
        if (mq && mq.removeEventListener) mq.removeEventListener('change', onScheme);
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
        window.removeEventListener('resize', onResize);
      },
      reset, hint, undo,
    };
  }

  const ICON = '<svg viewBox="0 0 64 64">' +
    (() => {
      const pat = ['.#.#.', '#####', '#####', '.###.', '..#..'];
      let s = '';
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
        const on = pat[r][c] === '#';
        s += '<rect x="' + (6.5 + c * 10.5) + '" y="' + (6.5 + r * 10.5) + '" width="9" height="9" rx="2.2" fill="#fff"' + (on ? '' : ' opacity=".28"') + '/>';
      }
      return s;
    })() + '</svg>';

  P.register({
    id: ID,
    name: 'Pixel',
    kind: 'daily',
    tagline: 'Kleur de vakjes en onthul het verborgen plaatje.',
    color: '#e85d75',
    icon: ICON,
    par: [75, 150, 330],
    howTo:
      '<p>Kleur de juiste vakjes en onthul het verborgen pixelplaatje. De cijfers bij elke rij en kolom vertellen welke groepjes gekleurde vakjes erin zitten, op volgorde: <b>3 1</b> betekent eerst drie vakjes aaneen, dan minstens één leeg vakje, dan één vakje.</p>' +
      '<ul><li><b>Tik of klik</b> op een vakje om het te kleuren, nog eens voor een kruisje (zeker leeg), nog eens om het te wissen.</li>' +
      '<li><b>Sleep</b> over een rij of kolom om veel vakjes in één streek te kleuren of af te kruisen.</li>' +
      '<li>Met de knop <b>Kruisje</b> (of de rechtermuisknop) zet je meteen kruisjes. Handig op je telefoon.</li>' +
      '<li><b>Toetsenbord</b>: pijltjes om te bewegen, <b>spatie</b> kleurt, <b>X</b> zet een kruisje. Houd de toets ingedrukt en beweeg om te slepen. Ctrl+Z maakt ongedaan.</li>' +
      '<li>Klopt een rij of kolom, dan worden de cijfers grijs. Rood betekent dat het zo niet kan.</li></ul>' +
      '<p>Elke puzzel heeft precies één oplossing en is op te lossen zonder te gokken.</p>',
    mount,
    generate,
    solve,
    _logic: LOGIC,
  });
})();
