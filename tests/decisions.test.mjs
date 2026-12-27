import assert from 'node:assert/strict';
import fs from 'node:fs';
import {recommend} from '../dist/recommend.mjs';
import {competitiveOrder,heroHistory,seasonGames,eligible} from '../dist/competition.mjs';
import {seasonId} from '../dist/season-scope.mjs';
import {capabilities,teamAdjustment,situation} from '../dist/fight.mjs';
import {positioning} from '../dist/playbook.mjs';
import {planPool} from '../dist/coverage.mjs';
import {signalCheck} from '../dist/pair-view.mjs';
import pairs from '../dist/pair-data.mjs';
const catalog=JSON.parse(fs.readFileSync(new URL('../dist/catalog.json',import.meta.url)));
const state={role:'damage',queue:'5v5',map:'kings-row',rank:'platinum',region:'americas',platform:'pc'};
const run=minimum=>recommend({state:{...state,minimum},heroes:catalog.heroes,comp:['pharah','mercy']});
const soft=run(48),none=run(0),strict=run(50);
for(const p of none.picks){
 const q=soft.picks.find(s=>s.hero.key===p.hero.key);
 assert(q);
 assert(Math.abs(p.score-q.score-Math.min(.12,Math.max(0,48-q.tierRate)*.014))<.0001);
}
assert(strict.picks.every(p=>p.tierRate>=50));
assert(!eligible('ashe',{ashe:'Learning'}));
assert(!eligible('ashe',{strict:true}));
assert.deepEqual(competitiveOrder(soft.picks,null,state,{strict:true,'soldier-76':'Comfortable'}).map(p=>p.hero.key),['soldier-76']);
assert.equal(teamAdjustment(['ashe'],['pharah'],'soldier-76').bonus,0);
assert(teamAdjustment(['reaper'],['pharah'],'soldier-76').bonus>0);
assert.equal(capabilities(['reaper','torbjorn','moira'],['pharah'])[0].providers.length,0);
const win={...state,hero:'torbjorn',result:'win',season:seasonId};
const rows=Array(12).fill(win);
assert.equal(heroHistory('torbjorn',rows.slice(0,9)).bonus,0);
assert.equal(heroHistory('torbjorn',[...rows,{...win,swap:'ashe'}]).n,12);
assert.equal(heroHistory('torbjorn',rows).bonus,.055);
assert.equal(seasonGames(state,[win,{...win,season:'old'},{...win,role:'tank'},{...win,queue:'6v6-open'}]).length,1);
for(const h of catalog.heroes){
 const plan=planPool({...state,role:h.role},catalog,h.key);
 assert(plan.selected.length<=3);
 assert.equal(new Set(plan.selected.flatMap(p=>p.adds)).size,plan.total-plan.uncovered);
 for(const p of plan.selected)assert(p.hero.key!==h.key&&p.hero.role===h.role);
}
for(const m of catalog.maps)for(const phase of situation(m,'defense').phases){
 const p=positioning(m,'defense',{key:'torbjorn',role:'damage'},{phase},['pharah']);
 assert(p.landmark&&p.one&&p.danger&&p.job&&p.objective&&p.cue);
}
const entry=pairs.heroes.torbjorn;
const [enemy,[,rate]]=Object.entries(entry.opponents).find(([,v])=>Math.abs(v[1]-entry.baseline)>2&&v[0]>=200);
const judge=signal=>signalCheck({hero:{key:'torbjorn'},pairs:[{enemy,signal}]}).label;
assert.equal(judge(Math.sign(rate-entry.baseline)),'Signals agree');
assert.equal(judge(-Math.sign(rate-entry.baseline)),'Mixed evidence');
assert.equal(judge(null),'Limited evidence');
