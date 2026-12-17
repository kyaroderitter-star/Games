const {chromium}=require('playwright');
const SP='/tmp/claude-0/s/074761889260/scratchpad/';
async function ctx(b){const c=await b.newContext({viewport:{width:1366,height:800}});
await c.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',body:"window.PAUZE_CONFIG={supabaseUrl:'http://pz.test',supabaseKey:'sb_publishable_test'}"}));
await c.route('http://pz.test/**',async r=>{const u=r.request().url().replace('http://pz.test/rest/v1','http://localhost:3399');const res=await r.fetch({url:u});await r.fulfill({response:res,headers:{...res.headers(),'access-control-allow-origin':'*'}})});
const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));return p}
async function login(p,n,pin){await p.goto('file:///home/user/pauze/index.html');await p.waitForTimeout(700);await p.click('#who');await p.click('[data-lt=login]');await p.fill('#lgName',n);await p.fill('#lgPin',pin);await p.click('#lgGo');await p.waitForTimeout(1500);}
(async()=>{const b=await chromium.launch();
// maak een testfoto (groot, 1200x800)
const g=await (await b.newPage()).evaluate(()=>{const c=document.createElement('canvas');c.width=1200;c.height=800;const x=c.getContext('2d');const gr=x.createLinearGradient(0,0,1200,800);gr.addColorStop(0,'#ff5b3a');gr.addColorStop(1,'#2340ff');x.fillStyle=gr;x.fillRect(0,0,1200,800);x.fillStyle='#ffc928';x.beginPath();x.arc(600,400,250,0,7);x.fill();return c.toDataURL('image/png').split(',')[1]});
require('fs').writeFileSync(SP+'testfoto.png',Buffer.from(g,'base64'));
const a=await ctx(b);await login(a,'Speeltijd Sam','5555');
await a.goto('file:///home/user/pauze/index.html#profiel');await a.waitForTimeout(800);
console.log('knop:',await a.textContent('.ph-row label'));
await a.setInputFiles('#phFile',SP+'testfoto.png');await a.waitForTimeout(2000);
console.log('na upload knoppen:',(await a.textContent('.ph-row')).trim());
console.log('who heeft foto:',await a.$eval('#who img',i=>i.src.slice(0,22)).catch(()=>'nee'));
await a.screenshot({path:SP+'photo-profile.png'});
// tweede speler ziet de foto op de ranglijst
const k=await ctx(b);await login(k,'kyaro de ritter','1234');
await k.goto('file:///home/user/pauze/index.html#ranglijst');await k.waitForTimeout(2500);
const srcs=await k.$$eval('#rb img',l=>l.map(i=>i.src.slice(0,22)));console.log('kyaro ziet afbeeldingen:',srcs);console.log('kyaro cache:',await k.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('pz:photos')||'{}')).map(x=>x.v+':'+x.u.slice(0,22))));console.log('rb namen:',(await k.textContent('#rb')).replace(/\s+/g,' ').slice(0,200));
// ongeldige upload
await a.goto('file:///home/user/pauze/index.html#profiel');await a.waitForTimeout(500);
require('fs').writeFileSync(SP+'nep.png','geen plaatje');
await a.setInputFiles('#phFile',SP+'nep.png');await a.waitForTimeout(1200);console.log('toast:',await a.textContent('#toast'));
await a.click('#phDel');await a.waitForTimeout(1500);console.log('na verwijderen:',(await a.textContent('.ph-row')).trim());
console.log('errors',a.errs,k.errs);await b.close()})();
