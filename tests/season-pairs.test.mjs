import assert from 'node:assert/strict';
import data from '../dist/pair-data.mjs';
import {observation} from '../dist/pair-view.mjs';
import {seasonId} from '../dist/season-scope.mjs';
assert.equal(data.season,seasonId);
for(const [key,hero] of Object.entries(data.heroes)){
 for(const field of ['opponents','teammates']){
  assert.equal(observation(key,field,key),null);
  assert.equal(observation(key,field,'missing'),null);
  for(const [other,[n,rate]] of Object.entries(hero[field])){
   const entry=observation(key,field,other);
   if(n<200||key===other)assert.equal(entry,null);
   else {
    assert.equal(entry.n,n);
    assert.equal(entry.rate,rate);
    assert.ok(Math.abs(entry.change-(rate-hero.baseline))<=.051);
   }
  }
 }
}
