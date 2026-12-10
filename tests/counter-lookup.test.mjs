import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createCounterLookup,lookupCounters} from '../dist/counter-lookup.mjs';

const {enemyHeroes:roster}=JSON.parse(fs.readFileSync(new URL('../dist/catalog.json',import.meta.url)));
const data={community:{ranks:{}},counterpick:{ratings:{
 genji:{mei:9,torbjorn:8,echo:9,ashe:2,moira:8,brigitte:6},
 pharah:{mei:1,torbjorn:6,ashe:9,moira:3,brigitte:8}
}}};
const base={roster,rank:'gold',role:'damage',data};
const single=lookupCounters({...base,target:'genji'});
assert.equal(single.find(pick=>pick.hero.key==='mei').signal,1);
assert(!single.some(pick=>pick.hero.key==='ashe'));

const group=lookupCounters({...base,targets:['genji','pharah']});
assert.equal(group[0].hero.key,'torbjorn','A strong, complete matchup beats a strong but partial matchup');
assert.deepEqual(group[0].favorable.map(pair=>pair.name),['Genji','Pharah']);
assert.equal(group.find(pick=>pick.hero.key==='echo').coverage,1);
assert(!group.some(pick=>pick.hero.key==='mei'),'A strong result against one enemy does not cancel the risk of an equally bad matchup');
assert.equal(lookupCounters({...base,targets:['genji','pharah'],role:'support'})[0].hero.key,'brigitte');
assert.deepEqual(group,lookupCounters({...base,targets:['genji','pharah','genji','unknown']}));
const tradeoff=lookupCounters({...base,targets:['genji','pharah'],data:{
 ...data,counterpick:{ratings:{genji:{mei:9},pharah:{mei:1}}}
}});
assert.equal(tradeoff[0].signal,0);
assert.equal(tradeoff[0].unfavorable[0].name,'Pharah');
assert.deepEqual(lookupCounters({...base,targets:['genji','pharah'],data:{
 ...data,counterpick:{ratings:{}}
}}),[]);

const nodes=new Map();
globalThis.document={querySelector:id=>{
 if(!nodes.has(id))nodes.set(id,{
  value:'',innerHTML:'',textContent:'',events:{},
  addEventListener(event,handler){this.events[event]=handler},
  querySelectorAll(){return []},focus(){}
 });
 return nodes.get(id);
}};
globalThis.matchMedia=()=>({matches:true});
const el=id=>document.querySelector('#lookup-'+id);
const click=(element,dataset)=>el(element).events.click({target:{closest:()=>({dataset})}});
el('role').value='all';
el('side').value='any';
const view=createCounterLookup({roster,getRank:()=> 'gold'});
view.open();
click('roster',{lookupHero:'genji'});
assert.equal(el('target').textContent,'Counters to Genji');
click('roster',{lookupHero:'pharah'});
assert.equal(el('count').textContent,'2 of 5 selected');
assert.match(el('target').textContent,/vs 2 enemies/);
assert.match(el('results').innerHTML,/Good into/);
assert.match(el('results').innerHTML,/Matchup ratings/);
el('side').value='defense';
el('side').events.change();
assert.match(el('results').innerHTML,/lookup-side-tip/);
el('role').value='support';
el('role').events.change();
assert.doesNotMatch(el('results').innerHTML,/>DPS</);
el('search').value='D.Va';
el('search').events.input();
el('search').events.keydown({key:'Enter',preventDefault(){}});
assert.equal(el('count').textContent,'3 of 5 selected');
assert.equal(el('search').value,'');
click('selection',{lookupRemove:'pharah'});
assert.equal(el('count').textContent,'2 of 5 selected');
click('roster',{lookupHero:'genji'});
assert.equal(el('target').textContent,'Counters to D.Va');
for(const key of ['tracer','ana','mercy','pharah','echo'])click('roster',{lookupHero:key});
assert.equal(el('count').textContent,'5 of 5 selected');
assert.match(el('status').textContent,/Remove one/);
view.open();
assert.equal(el('count').textContent,'5 of 5 selected');
el('clear').events.click();
assert.equal(el('count').textContent,'0 of 5 selected');
assert.equal(el('results').innerHTML,'');
assert(el('filters').hidden);
console.log('Passed group ranking, tradeoffs, coverage, filters, portrait selection, search, removal, cap and reset.');

const maps=[
 {key:'escort-a',gamemodes:['escort']},{key:'escort-b',gamemodes:['escort']},
 {key:'control-a',gamemodes:['control']},{key:'control-b',gamemodes:['control']}
];
const mapData={
 counterpick:{ratings:{genji:{ashe:8,mei:8,echo:3}}},
 community:{ranks:{gold:{maps:{
  'escort-a':{ashe:{rate:56},mei:{rate:48},echo:{rate:70}},
  'escort-b':{ashe:{rate:54},mei:{rate:50},echo:{rate:70}},
  'control-a':{ashe:{rate:48},mei:{rate:57}},
  'control-b':{ashe:{rate:50},mei:{rate:55}}
 }}}},
 owtics:{regions:{americas:{gold:{
  'escort-a':{rows:[['ashe',60],['mei',45]]},'escort-b':{rows:[['ashe',58]]}
 }}}}
};
const mapArgs={...base,target:'genji',maps,data:mapData};
const ranked=(mapType,platform='pc')=>lookupCounters({...mapArgs,mapType,platform,region:'americas'});
assert.equal(ranked('escort')[0].hero.key,'ashe');
assert.equal(ranked('control')[0].hero.key,'mei');
assert.equal(ranked('escort')[0].mapFit.winRate,58);
assert.equal(ranked('escort','console')[0].mapFit.winRate,55);
assert.equal(ranked('escort')[0].signal,.75);
assert(!ranked('escort').some(pick=>pick.hero.key==='echo'));
assert.equal(ranked('any')[0].mapFit,null);
assert.equal(lookupCounters({...mapArgs,mapType:'escort',rank:'silver'})[0].mapFit,null);
assert.equal(lookupCounters({...mapArgs,mapType:'escort',maps:maps.slice(0,1)})[0].mapFit,null);

const realMaps=JSON.parse(fs.readFileSync(new URL('../dist/catalog.json',import.meta.url))).maps;
const context={map:'kings-row',platform:'pc',region:'americas'};
const mapView=createCounterLookup({roster,maps:realMaps,getRank:()=> 'gold',getContext:()=>context});
el('map-type').value='auto';
el('role').value='all';
el('side').value='any';
mapView.open();
click('roster',{lookupHero:'genji'});
assert.match(el('map-current').textContent,/Hybrid/);
assert.match(el('results').innerHTML,/blended WR · King’s Row/);
el('map-type').value='control';
el('map-type').events.change();
assert.match(el('results').innerHTML,/avg\. on Control/);
el('map-type').value='any';
el('map-type').events.change();
assert(el('map-note').hidden);
assert.doesNotMatch(el('results').innerHTML,/lookup-map-rate/);
console.log('Passed map-type ranking, source coverage, selected-map default, manual override and Any type.');

const contextualData={
 counterpick:{ratings:{genji:{tracer:8,torbjorn:8},pharah:{tracer:3,torbjorn:9}}},
 community:{ranks:{gold:{maps:{
  'escort-a':{tracer:{rate:52},torbjorn:{rate:50},mei:{rate:52}},
  'escort-b':{tracer:{rate:52},torbjorn:{rate:50},mei:{rate:52}},
  'control-a':{tracer:{rate:50},torbjorn:{rate:52},mei:{rate:50}},
  'control-b':{tracer:{rate:50},torbjorn:{rate:52},mei:{rate:50}}
 }}}}
};
const contextual={...base,maps,mapType:'escort',targets:['genji'],data:contextualData};
const order=options=>lookupCounters({...contextual,...options});
assert.equal(order({side:'offense'})[0].hero.key,'tracer');
assert.equal(order({side:'defense'})[0].hero.key,'torbjorn');
assert.equal(order({side:'offense',mapType:'control'})[0].hero.key,'torbjorn');
assert.equal(order({side:'offense',targets:['genji','pharah']})[0].hero.key,'torbjorn');
const getTracer=(side,mapType)=>order({side,mapType}).find(p=>p.hero.key==='tracer');
assert.equal(getTracer('offense','escort').sidePlan.fit,1);
assert.equal(getTracer('offense','control').sidePlan.fit,.5);
assert.match(getTracer('offense','escort').sidePlan.objective,/payload/);
assert.match(getTracer('offense','control').sidePlan.objective,/point/);
assert.equal(getTracer('offense','escort').signal,getTracer('defense','escort').signal);
assert(getTracer('offense','escort').priority>getTracer('offense','control').priority);
el('map-type').value='escort';el('map-type').events.change();
el('side').value='offense';el('side').events.change();
assert.match(el('side-note').textContent,/Escort · Offense/);
assert.match(el('results').innerHTML,/payload/);
el('map-type').value='control';el('map-type').events.change();
assert.match(el('side-note').textContent,/Control · Offense/);
assert.match(el('results').innerHTML,/around the point/);
console.log('Passed combined enemy, map-type and tactical side scoring and objective tips.');
