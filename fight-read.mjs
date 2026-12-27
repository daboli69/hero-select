import {fits} from './fight.mjs?v=47';
import {compareHero} from './recommend.mjs?v=47';

// Plans describe opportunities, never assume abilities are available.
const duos=[
 ['pharah','mercy','air','Air pocket',k=>fits(k,'air')?'Pressure Mercy when she crosses to Pharah.':'Break Pharah’s angle. Catch Mercy on landing.'],
 ['winston','genji','dive peel','Dive',(k,r)=>r==='support'?'Keep cover by your partner. Peel when Genji dashes in.':'Turn on Genji as he follows Winston in.'],
 ['reinhardt','lucio','corner tank','Speed rush',(k,r)=>r==='tank'?'Kite the speed push. Cut off Lúcio at the corner.':'Back up on speed. Punish Lúcio if he crosses first.'],
 ['sigma','widowmaker','range reach','Sniper cover',k=>fits(k,'reach')?'Take a covered angle on Widow when Sigma shields main.':'Avoid main. Ping Widow when Sigma moves his shield.'],
 ['ana','genji','burst peel dive','Nano Blade risk',(k,r)=>r==='support'?'Spread out. Save a defensive cooldown for Genji’s dash.':'Mark Genji before Blade. Break Ana’s sightline.'],
 ['zarya','reaper','tank corner','Bubble push',()=> 'Kite the bubble. Focus Reaper as it fades.']
];
const solo={
 pharah:k=>fits(k,'air')?'Pressure Pharah when she rises above cover.':'Deny Pharah a direct angle. Ping her landing.',
 genji:()=> 'Turn on Genji after dash. Wait out Deflect.',
 winston:()=> 'Peel for the jump target. Catch Winston outside bubble.',
 mercy:()=> 'Watch the last elimination for Mercy’s revive.',
 widowmaker:k=>fits(k,'reach')?'Pressure Widow from cover after she fires.':'Ping Widow. Rotate out of her lane before crossing.',
 reaper:()=> 'Keep distance. Focus Reaper as Wraith ends.',
 zarya:()=> 'Call the last bubble. Pressure Zarya after it fades.',
 ana:()=> 'Pressure Ana from a side angle after Sleep Dart.',
 reinhardt:()=> 'Back up on the swing. Punish Rein if he outruns heals.',
 sigma:()=> 'Take a second angle when Sigma commits his barrier.',
 lucio:()=> 'Give ground on speed. Punish Lúcio if he overextends.'
};
export function fightRead(enemies,ctx,role,name){
 const {priority,problem,own,allies=[]}=ctx;
 const need=problem?.[0];
 const matches=duos.filter(([a,b,needs])=>enemies.includes(a)&&enemies.includes(b)&&
  (priority?[a,b].includes(priority):!need||needs.split(' ').includes(need)));
 const coveredAir=!priority&&!need&&allies.some(k=>fits(k,'air'))&&fits(own,'peel');
 const pair=(coveredAir&&matches.find(x=>x[0]==='winston'))||matches.find(x=>x[2].split(' ').includes(need))||matches[0];
 if(pair){
  const [a,b,,label,tip]=pair;
  const peel=a==='winston'&&allies.includes('ana')&&fits(own,'peel');
  return name(a)+' + '+name(b)+' · '+label+' · '+(peel?'Peel for Ana when Genji dashes in.':tip(own,role));
 }
 if(!priority&&problem)return problem[2];
 const key=priority||enemies.find(k=>solo[k])||enemies[0];
 if(!key)return ctx.phase?.[2];
 return solo[key]?.(own)??(name(key)+' · '+(role==='support'?'Keep cover and help the teammate they push.':role==='tank'?'Deny their angle when your team crosses.':'Ping and pressure them when they leave cover.'));
}

// Retain a near-tied option only across additive reveals in an unchanged context.
export function stableChoice(result,own,enemies,scope,last){
 let verdict=compareHero(result,own);
 const swap=verdict.action==='consider';
 const same=last?.scope===scope&&last.enemies.every(k=>enemies.includes(k));
 const prior=same&&swap&&result.picks.find(p=>p.hero.key===last.key);
 if(prior&&verdict.best.score-prior.score<=.04){
  const kept=compareHero({...result,picks:[prior]},own);
  if(kept.action==='consider')verdict=kept;
 }
 const close=swap&&(verdict.delta<.16||result.picks.some(p=>p!==verdict.best&&p.hero.key!==own&&Math.abs(p.score-verdict.best.score)<=.04));
 return {verdict,close,memory:swap&&enemies.length?{scope,enemies:[...enemies],key:verdict.best.hero.key}:null};
}
