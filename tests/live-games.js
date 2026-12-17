const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1366,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('https://kyaroderitter-star.github.io/Games/?v='+Date.now(),{waitUntil:'networkidle'});await p.waitForTimeout(1000);
console.log('games live:',await p.evaluate(()=>Pauze.games.length),'| sync:',await p.textContent('#sync'));
for(const id of ['torens','sprint','tennis']){await p.goto('https://kyaroderitter-star.github.io/Games/#spel-'+id);await p.waitForTimeout(900);if(await p.isVisible('#howOk'))await p.click('#howOk');}
console.log('errors',errs);await b.close()})();
