const {chromium}=require('playwright');const fs=require('fs');
const stub=fs.readFileSync(__dirname+'/stub.js','utf8');const U='file:///home/user/pauze/index.html';
async function ctx(b){const c=await b.newContext({viewport:{width:1200,height:900}});await c.route('**/js/games/torens.js',r=>r.fulfill({contentType:'text/javascript',body:stub}));const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));return p}
(async()=>{const b=await chromium.launch();
const A=await ctx(b);await A.goto(U);await A.waitForTimeout(1500);await A.click('#joinBtn');await A.fill('#lgName','ZZ Test Anna');await A.fill('#lgPin','1111');await A.click('#lgGo');await A.waitForTimeout(2500);
console.log('A:',await A.textContent('#sync'));
await A.goto(U+'#spel-torens');await A.waitForTimeout(500);if(await A.isVisible('#howOk'))await A.click('#howOk');await A.waitForTimeout(1200);await A.click('#solve');await A.waitForTimeout(3000);
const B=await ctx(b);await B.goto(U);await B.waitForTimeout(1500);await B.click('#joinBtn');await B.fill('#lgName','ZZ Test Bram');await B.fill('#lgPin','2222');await B.click('#lgGo');await B.waitForTimeout(2500);
await B.goto(U+'#ranglijst');await B.waitForTimeout(2500);console.log('B ranglijst:',(await B.textContent('#rb')).replace(/\s+/g,' ').slice(0,100));
console.log('errors',A.errs,B.errs);await b.close()})();
