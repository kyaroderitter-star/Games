const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:900}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_FILE_NOT_FOUND|Failed to load/.test(m.text()))errs.push(m.text())});
await p.goto('file:///home/user/pauze/index.html');await p.waitForTimeout(500);await p.screenshot({path:'/tmp/claude-0/s/074761889260/scratchpad/home.png'});
await p.goto('file:///home/user/pauze/index.html#spel-torens');await p.waitForTimeout(300);await p.click('#howOk');await p.waitForTimeout(1200);await p.click('#solve');await p.waitForTimeout(1300);
await p.screenshot({path:'/tmp/claude-0/s/074761889260/scratchpad/result.png'});
await p.goto('file:///home/user/pauze/index.html#spel-sprint');await p.waitForTimeout(300);await p.click('#howOk');await p.click('#go');await p.waitForTimeout(300);
for(const h of ['ranglijst','profiel','archief-torens','oefen-torens','dag-torens-2026-12-05']){await p.goto('file:///home/user/pauze/index.html#'+h);await p.waitForTimeout(300)}
await p.screenshot({path:'/tmp/claude-0/s/074761889260/scratchpad/arch.png'});
await p.goto('file:///home/user/pauze/index.html#profiel');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/claude-0/s/074761889260/scratchpad/prof.png',fullPage:true});
console.log(JSON.stringify(await p.evaluate(()=>Pauze._app.me())));console.log('errors',errs);await b.close()})();
