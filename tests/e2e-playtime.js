const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1366,height:800}});
await c.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',body:"window.PAUZE_CONFIG={supabaseUrl:'http://pz.test',supabaseKey:'sb_publishable_test'}"}));
await c.route('http://pz.test/**',async r=>{const u=r.request().url().replace('http://pz.test/rest/v1','http://localhost:3399');const res=await r.fetch({url:u});await r.fulfill({response:res,headers:{...res.headers(),'access-control-allow-origin':'*'}})});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/pauze/index.html');await p.waitForTimeout(800);
await p.click('#who');await p.fill('#lgName','Speeltijd Sam');await p.fill('#lgPin','5555');await p.click('#lgGo');await p.waitForTimeout(1200);
await p.goto('file:///home/user/pauze/index.html#spel-zesje');await p.waitForTimeout(500);if(await p.isVisible('#howOk'))await p.click('#howOk');
for(let i=0;i<8;i++){await p.mouse.click(400,300+i*10);await p.waitForTimeout(1000);}
await p.goto('file:///home/user/pauze/index.html#spel-sprint');await p.waitForTimeout(500);if(await p.isVisible('#howOk'))await p.click('#howOk');
for(let i=0;i<5;i++){await p.keyboard.press('Space');await p.waitForTimeout(1000);}
await p.goto('file:///home/user/pauze/index.html#ranglijst');await p.waitForTimeout(500);await p.click('[data-t=tijd]');await p.waitForTimeout(1500);
console.log('stats tab:',(await p.textContent('#rb')).replace(/\s+/g,' ').slice(0,160));
await p.screenshot({path:'/tmp/claude-0/s/074761889260/scratchpad/stats.png'});
await p.goto('file:///home/user/pauze/index.html#profiel');await p.waitForTimeout(1200);console.log('profile mytime:',(await p.textContent('#myTime')).replace(/\s+/g,' '));
console.log('errors',errs);await b.close()})();
