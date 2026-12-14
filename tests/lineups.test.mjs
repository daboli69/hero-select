import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lineup,mapOptions,mapBans,routes,sixRecord} from '../dist/lineups.mjs';
import snapshot from '../dist/ranked-six.mjs';
import {queues} from '../dist/queues.mjs';
import {recommend} from '../dist/recommend.mjs';
const {maps,heroes,ranks}=JSON.parse(readFileSync(new URL('../dist/catalog.json',import.meta.url)));
const state={map:'kings-row',queue:'6v6-role',role:'damage',rank:'platinum',platform:'pc',region:'americas'};
assert.deepEqual(Object.keys(routes).sort(),maps.map(m=>m.key).sort());
for(const rank of ranks) {
 for(const hero of heroes){
  const [n,w]=snapshot.ranks[rank][hero.key];
  const row=sixRecord({...state,rank},hero.key);
  assert.equal(row?.rate??null,n>=80?100*w/n:null);
 }
}
assert.equal(sixRecord({...state,queue:'5v5'},'ana'),null);
const keys=team=>team.groups.flatMap(g=>g.members.map(m=>m.hero.key));
for(const {key:map} of maps)for(const queue of Object.keys(queues))
 for(const role of ['tank','damage','support'])for(const side of ['offense','defense','any'])for(const variant of [0,1]){
  const s={...state,map,queue,role,side};
  const team=lineup(s,heroes,[],variant);
  const ids=keys(team);
  assert.equal(new Set(ids).size,queues[queue].size);
  assert.equal(team.shape,queue==='5v5'?'1–2–2':queue==='6v6-open'&&variant?'1–3–2':'2–2–2');
  const changed=keys(lineup(s,heroes,ids.slice(0,2),variant));
  assert(!changed.some(k=>ids.slice(0,2).includes(k)));
  assert.equal(changed.length,ids.length);
  if(queue==='5v5')continue;
  const picks=mapOptions(s,heroes,[],null,variant);
  assert(picks.length>=6&&picks.every(p=>p.hero.role===role&&p.reason));
  const bans=mapBans(s,heroes,ids,'all',variant);
  assert(bans.length>=3&&bans.every(b=>!ids.includes(b.hero.key)&&b.reason));
 }
assert.equal(keys(lineup(state,heroes,['reinhardt']))[0],'ramattra');
const locked=['genji','ashe','hanzo','mercy','ana'];
const flex=lineup({...state,queue:'6v6-open'},heroes,[],0,locked);
assert(locked.every(k=>keys(flex).includes(k)));
const pick=map=>recommend({state:{...state,map},heroes,comp:['pharah']}).all.find(p=>p.hero.key==='cassidy');
assert(pick('kings-row').six);
assert.notEqual(pick('kings-row').score,pick('watchpoint-gibraltar').score);
console.log('Verified',maps.length,'maps, all queue shapes, bans, map fit and pooled rank evidence');
