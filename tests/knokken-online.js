// Two players in a test room over the LIVE Supabase realtime (no database writes). Hub DB calls are stubbed out.
const {chromium}=require('playwright');
const SP='/tmp/claude-0/s/074761889260/scratchpad/';
const ROOM='test'+Date.now().toString(36).slice(-5);
async function page(b,name){const c=await b.newContext({viewport:{width:1366,height:900}});
await c.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',body:"window.PAUZE_CONFIG={supabaseUrl:'https://qcwvszteremjrtcxdhhl.supabase.co',supabaseKey:'sb_publishable_CefWUzumzn276uSUMtLYMQ_Sdlv8uQV'}"}));
await c.route('https://qcwvszteremjrtcxdhhl.supabase.co/rest/**',r=>r.fulfill({contentType:'application/json',body:'[]'}));
const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem('pz:seen:knokken','1');});
await p.goto('file:///home/user/pauze/index.html#spel-knokken');await p.waitForTimeout(1000);
await p.evaluate(()=>{const m=document.getElementById('modal');if(m&&!m.hidden)document.getElementById('mClose').click()});
return p}
(async()=>{const b=await chromium.launch();
const a=await page(b,'A');await a.click('[data-ch=damien]');await a.fill('#kkRoom',ROOM);await a.click('#kkOn');await a.waitForTimeout(1500);
const c=await page(b,'C');await c.click('[data-ch=kyaro]');await c.fill('#kkRoom',ROOM);await c.click('#kkOn');
await c.waitForTimeout(6000);
console.log('A lobby:',(await a.textContent('.kk-pl')).replace(/\s+/g,' '));
console.log('C lobby:',(await c.textContent('.kk-panel')).replace(/\s+/g,' ').slice(0,260));
await a.screenshot({path:SP+'kk-lobby.png'});
await a.selectOption('#kkHB','1');await a.waitForTimeout(2500);
console.log('C sees host cfg:',(await c.textContent('.kk-panel')).match(/arena:[^)]*\)/)?.[0]);
await a.click('#kkStart');await c.waitForTimeout(4200);
const st=async(p)=>p.evaluate(()=>{const k=document.querySelector('.pz-knok canvas').__knok;return {screen:k.screen,fs:k.G&&k.G.fighters.map(f=>f.name+(f.local?'*':'')+'@'+Math.round(f.x)+','+Math.round(f.y)+' '+Math.round(f.dmg)+'%')}});
console.log('A',JSON.stringify(await st(a)));console.log('C',JSON.stringify(await st(c)));
// C walks toward A and attacks repeatedly
for(let i=0;i<14;i++){await c.keyboard.down(i%2?'KeyA':'KeyD');await c.waitForTimeout(160);await c.keyboard.up(i%2?'KeyA':'KeyD');await c.keyboard.press('KeyJ');await c.waitForTimeout(120);}
await c.waitForTimeout(600);
console.log('A',JSON.stringify(await st(a)));console.log('C',JSON.stringify(await st(c)));
// put C next to A and hit
const K='document.querySelector(".pz-knok canvas").__knok';
await c.evaluate(`(()=>{const k=${K};const A=k.G.fighters.find(f=>!f.local&&!f.bot);const me=k.G.fighters.find(f=>f.local);me.x=A.x+55;me.y=0;me.face=-1;me.vx=0;})()`);
const before=await a.evaluate(`${K}.G.fighters.find(f=>f.local&&!f.bot).dmg`);
await c.evaluate(`window.__log=[];const r=${K}.room();const o=r.send;r.send=(e,d,x)=>{if(e!=='st')window.__log.push(e+JSON.stringify(d));return o(e,d,x)}`);
console.log('C state voor J:',await c.evaluate(`(()=>{const k=${K};const me=k.G.fighters.find(f=>f.local);const A=k.G.fighters.find(f=>!f.local&&!f.bot);return {me:[me.x,me.y,me.code,me.stun,me.atk&&me.atk.k],A:[A.x,A.y,A.inv,A.code,A.dead]}})()`));
await c.keyboard.press('KeyJ');await c.waitForTimeout(500);
console.log('C verstuurd:',await c.evaluate('window.__log'), 'active:',await c.evaluate('document.activeElement.tagName'));
const after=await a.evaluate(`${K}.G.fighters.find(f=>f.local&&!f.bot).dmg`);
console.log('A schade door klap van C:',before,'->',after);
// weapon pickup over the network: the host owns the drops
await a.evaluate(`(()=>{const k=${K};for(const f of k.G.fighters)if(f.bot){f.bot_t=1e9;f.bot_inp={};f.x=-600;}})()`);
const gy=await a.evaluate(`(()=>{const k=${K};const g=k.G.plats.find(q=>!q.soft);k.G.items.push({id:'net1',t:'wapen',x:200,y:g.y,vy:0,ground:true,life:9999});return g.y})()`);
await c.waitForTimeout(500);
await c.evaluate(`(()=>{const k=${K};const me=k.G.fighters.find(f=>f.local);me.x=200;me.y=${gy};me.vx=0;me.vy=0;me.atk=null;me.stun=0;})()`);
await c.waitForTimeout(120);
await c.keyboard.press('KeyH');await c.waitForTimeout(1200);
console.log('C wapen na H:',await c.evaluate(`${K}.G.fighters.find(f=>f.local).wpn`),'| A ziet bij C:',await a.evaluate(`${K}.G.fighters.find(f=>!f.local&&!f.bot).wpn`),'| drops bij host:',await a.evaluate(`${K}.G.items.map(i=>i.id).join(',')||'geen'`));
// a bomb thrown by C explodes on A
await a.evaluate(`(()=>{const k=${K};const me=k.G.fighters.find(f=>f.local&&!f.bot);me.inv=0;me.x=0;me.y=k.G.plats.find(q=>!q.soft).y;me.vx=0;})()`);
await c.waitForTimeout(400);
await c.evaluate(`(()=>{const k=${K};const A=k.G.fighters.find(f=>!f.local&&!f.bot);const me=k.G.fighters.find(f=>f.local);me.x=A.x+160;me.y=A.y;me.vx=0;me.face=-1;me.gadget='bom';me.atk=null;me.stun=0;})()`);
const bb=await a.evaluate(`${K}.G.fighters.find(f=>f.local&&!f.bot).dmg`);
await c.keyboard.press('KeyH');await c.waitForTimeout(1000);
console.log('A schade door bom van C:',bb,'->',await a.evaluate(`${K}.G.fighters.find(f=>f.local&&!f.bot).dmg`));
// KO: A on last life with huge damage, C smashes
await a.evaluate(`(()=>{const k=${K};for(const f of k.G.fighters)if(f.bot){f.stocks=0;f.dead=true;f.out=true;}const me=k.G.fighters.find(f=>f.local&&!f.bot);me.stocks=1;me.dmg=400;me.inv=0;})()`);
await a.waitForTimeout(300);
await c.evaluate(`(()=>{const k=${K};const A=k.G.fighters.find(f=>!f.local&&!f.bot);const me=k.G.fighters.find(f=>f.local);me.x=A.x+55;me.y=A.y;me.face=-1;me.vx=0;})()`);
await c.keyboard.press('KeyK');await c.waitForTimeout(4000);
console.log('A na smash:',await a.evaluate(`JSON.stringify(${K}.G.fighters.map(f=>[f.name,f.local,f.stocks,f.dead,f.out,Math.round(f.dmg),Math.round(f.x),Math.round(f.y),f.code]))`), 'C log', await c.evaluate('window.__log.slice(-3)'));
console.log('A scherm:',await a.evaluate(`${K}.screen`),'| C scherm:',await c.evaluate(`${K}.screen`));
console.log('C uitslag:',(await c.textContent('.kk-res').catch(()=>'-')).replace(/\s+/g,' '));
console.log('direct:',await a.evaluate(()=>document.querySelector('.pz-knok canvas').__knok.peers().map(p=>p.n+':'+p.p2p).join(' ')));
await a.screenshot({path:SP+'kk-online-a.png'});await c.screenshot({path:SP+'kk-online-c.png'});
console.log('errors',a.errs,c.errs);await b.close()})();
