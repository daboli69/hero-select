import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {situation,tune,problems} from '../dist/fight.mjs';
import {recommend} from '../dist/recommend.mjs';
const {heroes,maps}=JSON.parse(readFileSync(new URL('../dist/catalog.json',import.meta.url)));
for(const m of maps){
 const atk=situation(m,'offense'),def=situation(m,'defense');
 if(atk.sided)assert.notDeepEqual(atk.phases,def.phases);
 else assert.deepEqual(atk.phases,def.phases);
 if(atk.mode==='control')assert.equal(atk.zones.length,3);
}
for(const queue of ['5v5','6v6-role','6v6-open']){
 const state={queue,map:'kings-row',role:'damage',region:'americas',platform:'pc',rank:'platinum'};
 const result=recommend({state,heroes,comp:['pharah','genji'],priority:'pharah'});
 const p=result.all.find(p=>p.hero.key==='soldier-76');
 const [a,b]=p.pairs;
 assert(Number.isFinite(a.signal)&&Number.isFinite(b.signal));
 assert(Math.abs(p.matchScore-(2*a.signal+b.signal)/3)<1e-8);
 const before=p.score;
 tune(result,{problem:problems[0],comfort:{'soldier-76':5},ultimate:true,own:'soldier-76'});
 assert(Math.abs(p.score-before-.43)<1e-8);
 assert.equal(p.pairs.length,2);
}
