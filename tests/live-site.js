const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const fails=[];p.on('response',r=>{if(r.status()>=400&&!/js\/games\//.test(r.url()))fails.push(r.status()+' '+r.url())});
await p.goto('https://kyaroderitter-star.github.io/Games/',{waitUntil:'networkidle'});await p.waitForTimeout(1500);
console.log('title',await p.title(),'| sync:',await p.textContent('#sync'),'| who visible:',await p.isVisible('#who'));
await p.screenshot({path:'/tmp/claude-0/s/074761889260/scratchpad/live.png'});console.log('errors',errs,'fails',fails);await b.close()})();
