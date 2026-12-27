import assert from 'node:assert/strict';
import {ultCost,tune,situation} from '../dist/fight.mjs';
import {stableChoice,fightRead} from '../dist/fight-read.mjs';
import {personalNote} from '../dist/review.mjs';
for(const key of ['kings-row','hollywood','numbani','dorado','watchpoint-gibraltar']){
 const map={key,gamemodes:['escort']};
 for(const i of [0,1,2]){
  const attack=situation(map,'offense').phases[i],defense=situation(map,'defense').phases[i];
  assert.notEqual(attack[2],defense[2]);
  assert.equal(fightRead(['genji'],{phase:attack},'damage',x=>x),'genji · '+attack[2]);
 }
}
const phase=['Overtime','touch','Touch now'];
assert.equal(ultCost({ultimate:'near',phase}),0);
assert.equal(ultCost({ultimate:'ready',problem:['touch']}),0);
assert.equal(fightRead(['genji','ana'],{phase},'tank',x=>x),'Touch now');
for(const ultimate of [null,'near','ready']){
 const own={hero:{key:'torbjorn'},score:0,qualifies:true,pairs:[]};
 const swap={hero:{key:'ashe'},score:.13,pairs:[]};
 const result={all:[own,swap],picks:[own,swap]};
 tune(result,{own:'torbjorn',ultimate});
 const {verdict}=stableChoice(result,'torbjorn',['pharah'],'one');
 assert.equal(verdict.action,ultimate?'stay':'consider');
 assert.equal(verdict.later?.key,ultimate?'ashe':undefined);
}
const games=['yes','partial','yes','late','no'].map(answer=>({switchLog:{from:'ana',to:'moira',target:'genji',answer}}));
assert.equal(personalNote(games,'ana','moira','genji'),'You solved 2/5');
assert.equal(personalNote(games.slice(1),'ana','moira','genji'),'');
assert.equal(personalNote(games,'ana','moira','winston'),'');
