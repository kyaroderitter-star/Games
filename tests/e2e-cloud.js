// End-to-end: site against local PostgREST (emulating Supabase /rest/v1).
const {chromium}=require('playwright');
const fs=require('fs');
const SHOT='/tmp/claude-0/s/074761889260/scratchpad/';
const stub=fs.readFileSync(__dirname+'/stub.js','utf8');
async function ctx(b){
  const c=await b.newContext({viewport:{width:1200,height:900}});
  await c.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',body:"window.PAUZE_CONFIG={supabaseUrl:'http://pz.test',supabaseKey:'sb_publishable_test'}"}));
  await c.route('**/js/games/torens.js',r=>r.fulfill({contentType:'text/javascript',body:stub}));
  await c.route('http://pz.test/**',async r=>{const u=r.request().url().replace('http://pz.test/rest/v1','http://localhost:3399');const res=await r.fetch({url:u});await r.fulfill({response:res,headers:{...res.headers(),'access-control-allow-origin':'*'}})});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.errs=errs;return p;
}
const U='file:///home/user/pauze/index.html';
async function register(p,name,pin,tab){await p.click('#who');if(tab)await p.click('[data-lt=login]');await p.fill('#lgName',name);await p.fill('#lgPin',pin);await p.click('#lgGo');await p.waitForTimeout(900);}
(async()=>{
  const b=await chromium.launch();
  const A=await ctx(b);await A.goto(U);await A.waitForTimeout(800);
  console.log('A join banner:',await A.isVisible('#joinBtn'),'| who:',await A.textContent('#who'));
  // play as guest first, then register → guest score should be pushed
  await A.goto(U+'#spel-torens');await A.waitForTimeout(300);if(await A.isVisible('#howOk'))await A.click('#howOk');await A.waitForTimeout(1500);await A.click('#solve');await A.waitForTimeout(1300);
  console.log('A result join prompt:',await A.isVisible('#resJoin'));await A.click('#resJoin');
  await A.fill('#lgName','Anna');await A.fill('#lgPin','1111');await A.click('#lgGo');await A.waitForTimeout(1500);
  console.log('A who:',await A.textContent('#who'),'| sync:',await A.textContent('#sync'));
  const B=await ctx(b);await B.goto(U);await B.waitForTimeout(800);
  await register(B,'anna','2222');console.log('B dup error:',await B.textContent('#lgErr'));
  await B.fill('#lgName','Bram');await B.click('#lgGo');await B.waitForTimeout(1200);
  await B.goto(U+'#ranglijst');await B.waitForTimeout(800);console.log('B sees today board:',(await B.textContent('#rb')).replace(/\s+/g,' ').slice(0,120));
  await B.goto(U+'#spel-sprint');await B.waitForTimeout(300);if(await B.isVisible('#howOk'))await B.click('#howOk');await B.click('#go');await B.waitForTimeout(1200);
  await A.goto(U+'#ranglijst');await A.waitForTimeout(400);await A.click('[data-t=arcade]');await A.waitForTimeout(300);
  console.log('A sees arcade board:',(await A.textContent('#rb')).replace(/\s+/g,' ').slice(0,120));
  await A.screenshot({path:SHOT+'cloud-rank.png'});
  // Anna on another device
  const C=await ctx(b);await C.goto(U);await C.waitForTimeout(600);
  await register(C,'Anna','0000',true);console.log('C wrong pin:',await C.textContent('#lgErr'));
  await C.fill('#lgPin','1111');await C.click('#lgGo');await C.waitForTimeout(1500);
  const me=await C.evaluate(()=>Pauze._app.me());console.log('C (Anna 2nd device) has today torens:',!!(me.days[Object.keys(me.days)[0]]||{}).torens,'streak',me.streak.cur);
  await C.goto(U);await C.waitForTimeout(700);await C.screenshot({path:SHOT+'cloud-home.png'});
  await C.click('#who');await C.click('#accOut');await C.waitForTimeout(800);console.log('C after logout who:',await C.textContent('#who'),'| player reset:',JSON.stringify((await C.evaluate(()=>Pauze._app.me())).days));
  console.log('errors',A.errs,B.errs,C.errs);
  await b.close();
})();
