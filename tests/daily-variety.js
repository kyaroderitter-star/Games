// For each daily game: 30 consecutive dates -> all puzzles distinct, and regenerating gives identical output.
const fs=require('fs');
global.window=global;global.document={head:{appendChild(){}},createElement:()=>({}),querySelector:()=>null,documentElement:{},addEventListener(){}};
global.getComputedStyle=()=>({getPropertyValue:()=>''});global.matchMedia=()=>({matches:false});
eval(fs.readFileSync(__dirname+'/../js/core.js','utf8'));
const P=window.Pauze;
const ids=['torens','duo','pad','zesje','woord','bruggen','lampjes','pixel','draadjes','kernwoord'];
for(const id of ids){
  const f=__dirname+'/../js/games/'+id+'.js';
  if(!fs.existsSync(f)){console.log(id.padEnd(10),'(nog niet aanwezig)');continue;}
  try{eval(fs.readFileSync(f,'utf8'));}catch(e){console.log(id.padEnd(10),'LOAD ERROR',e.message);continue;}
  const g=P.byId[id];if(!g||typeof g.generate!=='function'){console.log(id.padEnd(10),'geen generate()');continue;}
  const seen=new Set();let dup=0,nondet=0,maxMs=0;const start='2026-12-17';
  for(let i=0;i<30;i++){const d=P.addDays(start,i);const seed='pauze:'+id+':'+d;const diff=P.difficulty(d);
    const t=Date.now();const a=JSON.stringify(g.generate(seed,diff));maxMs=Math.max(maxMs,Date.now()-t);
    const b=JSON.stringify(g.generate(seed,diff));if(a!==b)nondet++;if(seen.has(a))dup++;seen.add(a);}
  console.log(id.padEnd(10),'30 dagen:',seen.size,'verschillend,',dup,'dubbel,',nondet,'niet-deterministisch, traagste',maxMs+'ms');
}
