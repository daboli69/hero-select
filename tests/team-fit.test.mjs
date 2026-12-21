import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {votes,planFor} from '../dist/team-board.mjs';
import {personalPairs,teamFit} from '../dist/team-fit.mjs';
import {recommend} from '../dist/recommend.mjs';
import {seasonId} from '../dist/season-scope.mjs';
const catalog=JSON.parse(readFileSync(new URL('../dist/catalog.json',import.meta.url)));
const state={map:'numbani',rank:'platinum',role:'damage',side:'offense',queue:'6v6-role',platform:'pc',region:'americas'};
const ctx={state,catalog,variant:1,allies:[],enemies:[],banned:[],current:'torbjorn',replace:{self:'ashe'}};
const {team,plan}=planFor(ctx);
assert.equal(plan.known,1);
assert.deepEqual(team.groups[1].members.map(m=>m.hero.key),['widowmaker','torbjorn']);
assert.match(plan.you,/sniper/);
const allies=['reinhardt','orisa'];
const next=planFor({...ctx,allies,enemies:['pharah']});
assert.match(next.plan.label,/Brawl/);
assert.match(next.plan.you,/Pharah/);
assert.match(teamFit(allies,[],'lucio').link,/Speed/);
assert.equal(teamFit([],['pharah'],'ashe'),null);
const pick=a=>recommend({state,heroes:catalog.heroes,comp:['pharah'],allies:a}).all.find(p=>p.hero.key==='ashe');
assert(pick(allies).score>pick([]).score);
assert(pick(allies).fitGuide.covered.some(g=>g.ally==='reinhardt'&&g.enemy==='pharah'));
const game={hero:ctx.current,rank:{tier:state.rank},season:seasonId,queue:state.queue,result:'win',allies};
const logs=[game,{...game,swap:'mei'},{...game,season:'old'},{...game,queue:'6v6-open'},{...game,rank:{tier:'gold'}}];
assert.deepEqual(personalPairs(state,ctx.current,allies,logs).map(x=>x.n),[1,1]);
for(const h of catalog.heroes){
 const list=votes({...state,role:h.role},catalog,[h.key]);
 assert(list.length>0&&list.every(r=>r.rate===null),h.key);
}
const measured=votes({...state,queue:'5v5'},catalog,['torbjorn','mei']);
assert(measured.every(r=>Number.isFinite(r.rate)));
assert(measured.length>25);
console.log('Checked team, side, enemy fit, log exclusions and map voting for the full roster.');

const {teamSwitches}=await import('../dist/team-board.mjs');
for(const queue of ['5v5','6v6-role','6v6-open']){
 const suggestions=(changes={},extra={})=>teamSwitches({...ctx,variant:0,allies:['winston'],state:{...state,queue,...changes},...extra});
 const genji=options=>options.find(p=>p.hero.key==='genji')?.score;
 const attack=suggestions();
 assert(attack.every(p=>p.hero.key!=='torbjorn'&&p.hero.role==='damage'));
 assert(Number.isFinite(genji(attack)));
 assert.notEqual(genji(attack),genji(suggestions({side:'defense'})));
 assert.notEqual(genji(attack),genji(suggestions({map:'kings-row'})));
 assert.notEqual(genji(attack),genji(suggestions({rank:'gold'})));
 assert.notEqual(genji(attack),genji(suggestions({},{allies:['orisa']})));
 const limited=suggestions({},{onlyPool:['torbjorn','genji','echo','ashe'],banned:['echo'],allies:['ashe']});
 assert.deepEqual(limited.map(p=>p.hero.key),['genji']);
}

// Confirmed teammates set the comp. A tank counts most; ties keep the map's plans.
{
 const {lineup,mapOptions}=await import('../dist/lineups.mjs');
 const kings={...state,map:'kings-row',queue:'5v5',side:'any'};
 assert.equal(lineup(kings,catalog.heroes,[],0,[],'torbjorn').name,'Brawl');
 const dive=planFor({...ctx,state:kings,variant:0,allies:['winston'],current:'torbjorn'});
 assert.equal(dive.team.name,'Dive');
 assert.equal(dive.team.team,true);
 assert.match(dive.plan.label,/^Dive/);
 const poke=planFor({...ctx,variant:0,allies:['orisa','sigma','widowmaker'],current:'kiriko',state:{...state,role:'support'}});
 assert.equal(poke.team.name,'Poke');
 assert.match(poke.plan.label,/^Poke/);
 // One non-tank teammate is not enough evidence to replace the map plan.
 assert.equal(lineup(kings,catalog.heroes,[],0,['ana'],'torbjorn').name,'Brawl');
 const six={...state,queue:'6v6-role',map:'kings-row'};
 assert.match(mapOptions(six,catalog.heroes,[],null,0,['winston','dva']).find(p=>p.hero.key==='genji').reason,/^Dive|Follow/);
 console.log('Checked that confirmed teammates set the comp in every view.');
}

// The 5v5 draft follows the actual solo tank and preserves the player's hero.
{
 const {lineup}=await import('../dist/lineups.mjs');
 const kings={...state,queue:'5v5',map:'kings-row'};
 const keys=group=>group.members.map(member=>member.hero.key);
 const draft=(tank,other=[],variant=0)=>lineup(kings,catalog.heroes,[],variant,[tank,...other],'torbjorn');
 const dive=draft('winston');
 assert.equal(dive.name,'Dive');
 assert.equal(draft('winston',[],1).name,'Dive');
 assert.equal(dive.canAlternate,false);
 assert.deepEqual(keys(dive.groups[1]),['torbjorn','tracer']);
 assert.deepEqual(keys(dive.groups[2]),['ana','kiriko']);
 const holdingDive=lineup({...kings,side:'defense'},catalog.heroes,[],0,['winston'],'torbjorn');
 assert.deepEqual(keys(holdingDive.groups[2]),['ana','brigitte']);
 const brawl=draft('reinhardt');
 assert.equal(brawl.name,'Brawl');
 assert.deepEqual(keys(brawl.groups[2]),['lucio','baptiste']);
 const attack=lineup(kings,catalog.heroes);
 const defense=lineup({...kings,side:'defense'},catalog.heroes);
 assert(keys(attack.groups[1]).includes('reaper'));
 assert(keys(defense.groups[1]).includes('torbjorn'));
 const lockedDefense=lineup({...kings,side:'defense'},catalog.heroes,[],0,['reinhardt','torbjorn'],'mei',{selfSeat:1,slots:{torbjorn:0}});
 assert.deepEqual(keys(lockedDefense.groups[1]),['torbjorn','mei']);
 assert(lockedDefense.groups[1].members[0].locked);
 const poke=draft('sigma',['widowmaker','zenyatta']);
 assert.equal(poke.name,'Poke');
 assert.deepEqual(new Set(keys(poke.groups[1])),new Set(['torbjorn','widowmaker']));
 assert.deepEqual(new Set(keys(poke.groups[2])),new Set(['baptiste','zenyatta']));
 const ownTank=lineup({...kings,role:'tank'},catalog.heroes,[],0,[],'winston');
 assert.equal(ownTank.name,'Dive');
 assert.deepEqual(keys(ownTank.groups[0]),['winston']);
 const fit=(teammates,key,enemies=[])=>teamFit(teammates,enemies,key,undefined,'5v5');
 assert(fit(['winston'],'ana').edge>fit(['winston'],'mercy').edge);
 assert(fit(['reinhardt'],'lucio').edge>fit(['sigma'],'lucio').edge);
 assert.deepEqual(fit(['reinhardt'],'ashe').gaps,[]);
 assert(fit(['reinhardt'],'ashe',['pharah']).covered.some(pair=>pair.ally==='reinhardt'));
 console.log('Verified 5v5 solo-tank identity, complementary supports, confirmed slots and observed-only threat coverage.');
}
