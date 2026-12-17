const {chromium}=require('playwright');
async function ctx(b){const c=await b.newContext({viewport:{width:1366,height:800}});
await c.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',body:"window.PAUZE_CONFIG={supabaseUrl:'http://pz.test',supabaseKey:'sb_publishable_test'}"}));
await c.route('http://pz.test/**',async r=>{const u=r.request().url().replace('http://pz.test/rest/v1','http://localhost:3399');const res=await r.fetch({url:u});await r.fulfill({response:res,headers:{...res.headers(),'access-control-allow-origin':'*'}})});
const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));return p}
async function login(p,n,pin){await p.goto('file:///home/user/pauze/index.html');await p.waitForTimeout(700);await p.click('#who');await p.click('[data-lt=login]');await p.fill('#lgName',n);await p.fill('#lgPin',pin);await p.click('#lgGo');await p.waitForTimeout(1500);await p.goto('file:///home/user/pauze/index.html#ranglijst');await p.waitForTimeout(800);}
(async()=>{const b=await chromium.launch();
const n=await ctx(b);await login(n,'Speeltijd Sam','5555');console.log('Sam ziet Speeltijd-tab:',await n.isVisible('[data-t=tijd]'));
const a=await ctx(b);await login(a,'kyaro de ritter','1234');console.log('Kyaro ziet Speeltijd-tab:',await a.isVisible('[data-t=tijd]'));
await a.click('[data-t=tijd]');await a.waitForTimeout(1500);console.log((await a.textContent('#rb')).replace(/\s+/g,' ').match(/Per persoon.*/)[0].slice(0,140));
await a.screenshot({path:'/tmp/claude-0/s/074761889260/scratchpad/admin.png',fullPage:true});
console.log('errors',n.errs,a.errs);await b.close()})();
