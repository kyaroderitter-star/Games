const {chromium}=require('playwright');
const SHOT='/tmp/claude-0/s/074761889260/scratchpad/smoke-';
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1366,height:800}});
await c.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',body:'window.PAUZE_CONFIG={}'}));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/pauze/index.html');await p.waitForTimeout(800);
const ids=await p.evaluate(()=>Pauze.games.map(g=>g.id+':'+g.kind));console.log('registered',ids.length,ids.join(' '));
await p.screenshot({path:SHOT+'home.png',fullPage:true});
for(const x of ids){const id=x.split(':')[0];errs.length=0;
  await p.goto('file:///home/user/pauze/index.html#spel-'+id);await p.waitForTimeout(700);
  if(await p.isVisible('#howOk'))await p.click('#howOk');await p.waitForTimeout(600);
  if(x.endsWith('arcade')){await p.keyboard.press('Space');await p.waitForTimeout(1200);}
  const n=await p.evaluate(()=>document.getElementById('stage').children.length);
  await p.screenshot({path:SHOT+id+'.png'});
  console.log(id.padEnd(10),'stage-nodes',n,errs.length?'ERR '+errs.slice(0,2).join(' | '):'ok');
  await p.goto('file:///home/user/pauze/index.html');await p.waitForTimeout(200);}
await b.close()})();
