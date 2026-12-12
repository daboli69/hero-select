import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import fs from 'node:fs';
import {recommend,compareHero,DATA_SOURCES} from '../dist/recommend.mjs';
const catalog=JSON.parse(fs.readFileSync(new URL('../dist/catalog.json',import.meta.url)));
const heroes=[{key:'alpha',name:'Alpha',role:'damage'},{key:'beta',name:'Beta',role:'damage'},{key:'healer',name:'Healer',role:'support'}];
const state={role:'damage',map:'map-a',rank:'gold',region:'americas',platform:'pc',minimum:48};
const data={owtics:{retrievedAt:'2026-11-24',regions:{americas:{gold:{all:{rows:[['alpha',52,10],['beta',51,10]]},'map-a':{rows:[['alpha',55,10],['beta',49,10]]},'map-b':{rows:[['alpha',46,10],['beta',59,10]]}},silver:{all:{rows:[['alpha',44,10],['beta',54,10]]},'map-a':{rows:[['alpha',52,10],['beta',53,10]]}}}}},community:{ranks:{gold:{baseline:{alpha:{rate:52},beta:{rate:51}},maps:{'map-a':{alpha:{rate:55},beta:{rate:49}}},matchups:{enemy:{alpha:{score:-15,users:100},beta:{score:15,users:100}}}}}},counterpick:{ratings:{enemy:{alpha:1,beta:9}},retrievedAt:'2026-11-24'}};
const run=(extra={})=>recommend({state,heroes,data,...extra});
assert.equal(run().picks[0].hero.key,'alpha');
assert.equal(run({state:{...state,map:'map-b'}}).picks[0].hero.key,'beta','Map must change ranking, not just break ties');
assert.equal(run({state:{...state,rank:'silver'}}).picks[0].hero.key,'beta');assert(!run({state:{...state,rank:'silver'}}).picks.some(p=>p.hero.key==='alpha'),'Weak tier records must be excluded');
const enemy=run({comp:['enemy']});assert.equal(enemy.picks[0].hero.key,'beta','Enemy evidence must affect the recommendation');assert.equal(compareHero(enemy,'alpha').action,'consider');assert.equal(compareHero(enemy,'beta').action,'stay');
assert.deepEqual(run({pool:[]}).picks,[]);assert.deepEqual(run({state:{...state,rank:'unknown'}}).picks,[]);assert(run().picks.every(p=>p.hero.role==='damage'));
assert.equal(run({state:{...state,minimum:60}}).picks.length,0);
// Source ablations prove that both map/record sources and both counter sources affect score.
const clone=()=>structuredClone(data),base=run({comp:['enemy']}).all.find(p=>p.hero.key==='alpha').score;
for(const source of ['owtics','community','counterpick']){const d=clone();if(source==='owtics')d.owtics.regions.americas.gold['map-a'].rows[0][1]=40;if(source==='community')d.community.ranks.gold.matchups.enemy.alpha.score=15;if(source==='counterpick')d.counterpick.ratings.enemy.alpha=9;assert.notEqual(run({data:d,comp:['enemy']}).all.find(p=>p.hero.key==='alpha').score,base,source+' must influence score')}
assert.notEqual(run({mapStats:[{hero:'alpha',winrate:40,pickrate:10}]}).all[0].mapRate,run().all[0].mapRate,'OverFast influences official family');
const sameOfficial=run({mapStats:[{hero:'alpha',winrate:55,pickrate:10}],tierStats:[{hero:'alpha',winrate:52,pickrate:10}]}).all.find(p=>p.hero.key==='alpha');assert.equal(sameOfficial.officialMap,55,'Duplicated official rates must not be summed');
assert(!run({state:{...state,platform:'console'}}).all.some(p=>p.sources.includes('OWTICS')),'Unknown platform scope must not leak into console');
const unknown=run({comp:['unrated']});assert(unknown.all.every(p=>p.matchScore===0&&p.knownCount===0),'Missing is not favorable');
const thin=clone();thin.community.ranks.gold.matchups.enemy.alpha.users=20;assert.equal(run({data:thin,comp:['enemy']}).all.find(p=>p.hero.key==='alpha').pairs[0].cwScore,null,'Thin counter samples excluded');
// Validate full production slices, exact scopes, source orientation and output across settings.
assert.equal(DATA_SOURCES.owtics.regions.americas.gold['kings-row'].tier,'GOLD');assert(DATA_SOURCES.owtics.regions.americas.gold.all.rows.length>=39);
assert.equal(DATA_SOURCES.counterpick.ratings.genji.mei,9);
import {seasonId,verifiedRegions} from '../dist/season-scope.mjs';
import bans from '../dist/banrate-data.mjs';
assert.deepEqual(verifiedRegions({americas:{gold:{old:{season:'U2Vhc29uOlMyNU0x'},unknown:{},ok:{season:seasonId}}}}),{americas:{gold:{ok:{season:seasonId}}}});
for(const region of ['americas','europe','asia'])for(const rank of catalog.ranks)for(const map of catalog.maps){
 const key=`${region}/${rank}/${map.key}`,ow=DATA_SOURCES.owtics.regions[region][rank][map.key];
 assert.equal(ow.season,seasonId,key);
 assert.equal(DATA_SOURCES.owtics.regions[region][rank].all.season,seasonId);
 assert.equal(bans.regions[region][rank].season,seasonId);
 assert(ow?.rows?.length>0,key);
 for(const r of ow.rows)assert(r[1]>=0&&r[1]<=100);
}
let prod={...state,map:'kings-row'};const before=recommend({state:prod,heroes:catalog.heroes});assert(before.picks.length>=3);const after=recommend({state:prod,heroes:catalog.heroes,comp:['winston','genji','tracer','ana','mercy']});assert(after.picks.length>=3);assert(after.picks.every(p=>p.qualifies&&Number.isFinite(p.score)));assert(after.all.some(p=>p.sources.includes('OWTICS')&&!p.sources.includes('Counterwatch')&&p.sources.includes('CounterPickGG')));
const start=performance.now();for(let i=0;i<100;i++)recommend({state:prod,heroes:catalog.heroes,comp:['winston','genji','tracer','ana','mercy']});const per=(performance.now()-start)/100;assert(per<100);console.log(`Passed combined engine: maps, ranks, each source, counters, minimum records, stays/swaps, missing data and scope isolation. Local calculation ${per.toFixed(2)} ms per composition.`);

const teamData=clone();
teamData.community.ranks.gold.synergies={alpha:{partner:[-9,600]},beta:{partner:[9,600]}};
const team=run({data:teamData,allies:['partner']});
assert.equal(team.picks[0].hero.key,'beta','Ally results must change picks before enemy entry');
assert.equal(team.picks[0].knownCount,0);
assert.deepEqual(team.picks[0].allyKnown,[{ally:'partner',lift:9,sample:600}]);
assert(!run({allies:['alpha']}).all.some(p=>p.hero.key==='alpha'),'An occupied hero cannot be recommended');
assert.equal(run({allies:['unknown'],comp:['unknown']}).picks[0].score,run().picks[0].score,'Unknown allies and enemies add no score or penalty');
assert.deepEqual(DATA_SOURCES.community.ranks,{});
const unverified=[{hero:'torbjorn',winrate:100,pickrate:99}];
assert.deepEqual(recommend({state:prod,heroes:catalog.heroes,mapStats:unverified,tierStats:unverified}),before);
console.log('Passed ally scoring, partial entry, missing evidence and occupied-hero checks.');

for(const queue of ['6v6-role','6v6-open']){
 const state={role:'damage',rank:'gold',map:'kings-row',platform:'pc',region:'americas',queue};
 const result=recommend({state,heroes:catalog.heroes,mapStats:[{hero:'mei',winrate:100}],tierStats:[{hero:'mei',winrate:100}]});
 assert.equal(result.picks.length,0);
 assert(result.all.every(p=>!p.primaryMap&&!p.primaryTier));
 const guides=recommend({state,heroes:catalog.heroes,comp:['pharah']});
 assert(guides.picks.length&&guides.picks.every(p=>p.tactical&&p.mapRate===null&&p.tierRate===null));
 assert(result.all.some(p=>p.hero.key==='hudson'));
}
