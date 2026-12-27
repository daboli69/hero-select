import assert from 'node:assert/strict';
import {fightRead,stableChoice} from '../dist/fight-read.mjs';
import {weekly,review,pastSwitches} from '../dist/review.mjs';
const own={hero:{key:'torbjorn'},score:0,qualifies:true};
const pick=(key,score)=>({hero:{key},score});
const choose=(a,b,enemies,scope,last)=>stableChoice({all:[own],picks:[pick('ashe',a),pick('cassidy',b),own].sort((a,b)=>b.score-a.score)},'torbjorn',enemies,scope,last);
const first=choose(.3,.2,['pharah'],'attack').memory;
for(const [a,b,keys,scope,expected] of [
 [.3,.32,['pharah','mercy'],'attack','ashe'],
 [.3,.36,['pharah','mercy'],'attack','cassidy'],
 [.3,.32,['genji'],'attack','cassidy'],
 [.3,.32,['pharah'],'defense','cassidy'],
 [.07,.09,['pharah','mercy'],'attack','cassidy'],
 [.01,.04,['pharah','mercy'],'attack','torbjorn']
])assert.equal(choose(a,b,keys,scope,first).verdict.best.hero.key,expected);
const cue=(keys,ctx={})=>fightRead(keys.split(' '),{own:'torbjorn',...ctx},'damage',k=>k);
for(const [keys,label] of Object.entries({'pharah mercy':'Air pocket','winston genji':'Dive','ana genji':'Nano Blade','reinhardt lucio':'Speed rush','sigma widowmaker':'Sniper cover','zarya reaper':'Bubble push'}))assert.ok(cue(keys).includes(label));
assert.match(cue('pharah mercy winston genji',{priority:'genji',allies:['ana']}),/Peel for Ana/);
assert.doesNotMatch(cue('pharah ana'),/Air pocket/);
const games=Array.from({length:5},(_,i)=>({at:new Date(Date.now()-i*60000).toISOString(),result:i<3?'loss':'win',change:i<3?-20:10,map:'map',hero:'torbjorn',enemies:['pharah'],issues:['air']}));
assert.equal(weekly(games).tag[0],'air');
assert.equal(weekly(games.slice(1)).tag,undefined);
assert.equal(weekly(games,Date.now()+8*86400000).n,0);
games[0].swap='ashe';
games[0].switchLog={from:'torbjorn',to:'ashe',target:'pharah',answer:'yes'};
const html=review(games,{queue:'5v5',role:'damage'},[],k=>k);
for(const term of ['1/1 solved','-40 points','3 losses / 5 games','Third or later · 1 loss / 3 games'])assert.ok(html.includes(term),term);
assert.match(pastSwitches(games,'torbjorn',['ashe'],['pharah'],k=>k),/1\/1 solved/);
assert.equal(pastSwitches(games,'torbjorn',['ashe'],['mercy'],k=>k),'');
