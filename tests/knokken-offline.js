const {chromium}=require('playwright');
const SP='/tmp/claude-0/s/074761889260/scratchpad/';
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1366,height:900}});
await c.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',body:'window.PAUZE_CONFIG={}'}));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.addInitScript(()=>{localStorage.setItem('pz:seen:knokken','1');});
await p.goto('file:///home/user/pauze/index.html#spel-knokken');await p.waitForTimeout(1200);
await p.evaluate(()=>{const m=document.getElementById('modal');if(m&&!m.hidden)document.getElementById('mClose').click()});
await p.screenshot({path:SP+'kk-menu.png'});
// P3: the match options sit in the collapsed 'Potje aanpassen' panel
await p.evaluate(()=>{const d=document.querySelector('.kk-more');if(d)d.open=true});
await p.selectOption('#kkBots','3');await p.selectOption('#kkLv','3');
await p.click('#kkOff');await p.waitForTimeout(3600);
// play a bit with keys
await p.keyboard.down('KeyD');await p.waitForTimeout(400);await p.keyboard.press('KeyJ');await p.waitForTimeout(200);await p.keyboard.press('Space');await p.waitForTimeout(150);await p.keyboard.press('KeyK');await p.keyboard.up('KeyD');await p.waitForTimeout(500);
await p.screenshot({path:SP+'kk-match.png'});
// fast forward: let bots fight
const r=await p.evaluate(async()=>{const k=document.querySelector('.pz-knok canvas').__knok;const out=[];for(let i=0;i<60;i++){k.step(300);const G=k.G;if(!G)break;out.push(G.fighters.map(f=>f.name.slice(0,6)+':'+f.stocks+'/'+Math.round(f.dmg)+'%'+(f.out?'X':'')).join(' '));if(G.ended)break;}return {out:out.filter((_,i)=>i%5==0||i==out.length-1),ended:k.G&&k.G.ended,frame:k.G&&k.G.frame,screen:k.screen}});
console.log(r.out.join('\n'));console.log('ended',r.ended,'frame',r.frame,'sec',Math.round(r.frame/60));
await p.waitForTimeout(2500);await p.screenshot({path:SP+'kk-result.png'});
console.log('score text:',await p.textContent('.kk-score').catch(()=>'-'));
console.log('errors',errs);await b.close()})();
