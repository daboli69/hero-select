import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tankSynergy,tankCounters,createTankView} from '../dist/tank.mjs';
const {heroes}=JSON.parse(readFileSync(new URL('../dist/catalog.json',import.meta.url)));
const kings={map:'kings-row',queue:'5v5',side:'any'};
const top=(allies,state=kings)=>tankSynergy(state,heroes,allies).picks[0].hero.key;
// Synergy follows the team's style and kit pairings, not win rates.
assert.equal(top(['tracer','genji','ana','kiriko']),'winston');
assert.equal(top(['ashe','widowmaker','baptiste','zenyatta']),'sigma');
assert.equal(top(['reaper','mei','lucio','moira']),'reinhardt');
const dive=tankSynergy(kings,heroes,['tracer','genji','ana','kiriko']);
assert.equal(dive.style,'Dive');
assert.ok(dive.picks[0].reasons.some(r=>/Tracer finishes/.test(r)));
// One teammate does not set a style; the map plan leads until then.
assert.equal(tankSynergy(kings,heroes,['soldier-76']).style,null);
assert.equal(tankSynergy(kings,heroes,[]).picks[0].hero.key,'reinhardt');
// In 6v6 the partner tank is an input, never a suggestion.
const six=tankSynergy({...kings,queue:'6v6-role'},heroes,['sigma','ashe','widowmaker']);
assert.ok(!six.picks.some(p=>p.hero.key==='sigma'));
assert.ok(['orisa','dva'].includes(six.picks[0].hero.key));
// Counters come from the matchup ratings, best first, with tanks to avoid.
const ratings={sigma:{zarya:9,winston:8,reinhardt:7,mauga:2,orisa:3,dva:5}};
const c=tankCounters('sigma',heroes,{ratings});
assert.deepEqual(c.picks.map(p=>p.hero.key),['zarya','winston','reinhardt']);
assert.deepEqual(c.avoid.map(p=>p.hero.key),['mauga','orisa']);
assert.equal(tankCounters('ana',heroes,{ratings}).picks.length,0);
assert.equal(tankCounters('winston',heroes).picks[0].rating>=7,true);
assert.equal(typeof createTankView,'function');
console.log('Checked tank synergy ranking, partner tanks and enemy tank counters.');
