// Compare a frozen ranking against a later OWTICS season for the default Americas Gold queue.
// Pass the dist directories of two dated releases, oldest first.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [older,newer]=process.argv.slice(2).map(dir=>path.resolve(dir));
const moduleAt=(dir,file)=>import(pathToFileURL(path.join(dir,file)).href);
const {recommend,DATA_SOURCES}=await moduleAt(older,'recommend.mjs');
const {default:later}=await moduleAt(newer,'owtics-data.mjs');
const catalog=JSON.parse(fs.readFileSync(path.join(older,'catalog.json')));
const early=DATA_SOURCES.owtics.regions.americas.gold,late=later.regions.americas.gold;
if(early.all.season===late.all.season)throw Error('Choose non-overlapping seasons.');
const groups=[];
for(const map of catalog.maps){
 const group={pairs:0,base:0,candidate:0};
 for(const role of ['damage','support']){
  const state={map:map.key,rank:'gold',platform:'pc',region:'americas',role};
  const target=new Map(late[map.key].rows.map(([hero,rate])=>[hero,rate]));
  const picks=recommend({state,heroes:catalog.heroes}).picks.filter(p=>target.has(p.hero.key));
  const rows=picks.map(p=>{
   const sample=p.mapEvidence.find(e=>e.source==='Counterwatch')?.sample??0;
   const tier=Math.max(-1,Math.min(1,(p.tierRate-50)/12));
   return {rate:target.get(p.hero.key),base:p.score,candidate:tier+(p.score-tier)*sample/(sample+400)};
  });
  for(const [i,a] of rows.entries())for(const b of rows.slice(i+1)){
   if(a.rate===b.rate)continue;
   group.pairs++;
   for(const method of ['base','candidate'])group[method]+=(a.rate-b.rate)*(a[method]-b[method])>0;
  }
 }
 groups.push(group);
}
const total=(g,key)=>g.reduce((n,row)=>n+row[key],0);
const agreement=(g,key)=>total(g,key)/total(g,'pairs');
let seed=1;
function draw(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return groups[Math.floor(seed/2**32*groups.length)]}
const deltas=Array.from({length:3000},()=>{
 const sample=groups.map(draw);
 return agreement(sample,'candidate')-agreement(sample,'base');
}).sort((a,b)=>a-b);
console.log({pairs:total(groups,'pairs'),baseline:agreement(groups,'base'),candidate:agreement(groups,'candidate'),mapBootstrap95:[deltas[75],deltas[2924]]});
