import {execution,readLocal,seasonGames,issues} from './competition.mjs?v=47';
import {dataForQueue,scoreMatchup} from './recommend.mjs?v=47';
import {fits} from './fight.mjs?v=49';
import {seasonId} from './season-scope.mjs';
import bans from './banrate-data.mjs?v=20261227164912';
import {escape} from './recommend-ui.mjs?v=47';

// Greedy marginal coverage. Each subsequent hero must solve a remaining problem.
export function planPool(state,catalog,main,spotted=[],saved=[],blocked=[]){
 const {heroes,maps}=catalog,source=dataForQueue(state.queue);
 const rates=state.platform==='pc'?source.owtics.regions[state.region]?.[state.rank]:null;
 const tierBans=rates&&bans.regions[state.region]?.[state.rank];
 const ban=k=>tierBans?.season===seasonId?tierBans.rates[k]||0:0;
 const skills=readLocal('hs-skill'),ready=readLocal('hs-ready');
 const games=seasonGames(state).filter(g=>g.hero===main&&!g.swap);
 const goals=[];
 const signal=(e,h)=>scoreMatchup(e,h,source.counterpick.ratings,null,state.queue).signal;
 for(const h of heroes){
  const before=signal(h.key,main);
  if(before<-.12)goals.push({label:'vs '+h.name,weight:spotted.includes(h.key)?4:1.25,
   solves:k=>signal(h.key,k)>.08});
 }
 for(const map of maps){
  const table=new Map(rates?.[map.key]?.rows.map(([k,w])=>[k,w]));
  const before=table.get(main);
  if(before<49)goals.push({label:map.name,weight:state.map===map.key?2:1,
   solves:k=>table.get(k)>=50&&table.get(k)-before>=2});
 }
 for(const key of ['air','reach','peel','break']){
  const losses=games.filter(g=>g.result==='loss'&&g.issues?.includes(key)).length;
  if(losses>=3||!fits(main,key))goals.push({label:issues[key][0]+(losses>=3?' · '+losses+' tagged losses':''),weight:losses>=3?3:.75,solves:k=>fits(k,key)});
 }
 const options=heroes.filter(h=>h.role===state.role&&h.key!==main&&!blocked.includes(h.key));
 const selected=[],left=new Set(goals);
 for(let i=0;i<3;i++){
  const candidates=options.map(hero=>{
   const k=hero.key,adds=[...left].filter(g=>g.solves(k)).sort((a,b)=>b.weight-a.weight);
   const extra=ready.ease&&execution(k).level==='Accessible' ? .12:0;
   const ease=extra+(skills[k]||3)*.025+(saved.includes(k) ? .04:0)+(['Main','Comfortable'].includes(ready[k]) ? .09:0);
   return {hero,adds,ban:ban(k),status:ready[k],score:adds.reduce((n,g)=>n+g.weight,0)*(1+ease)*(1-ban(k)/150)};
  }).sort((a,b)=>b.score-a.score);
  if(!candidates[0]?.adds.length)break;
  selected.push(candidates[0]);
  for(const g of candidates[0].adds)left.delete(g);
 }
 return {selected,total:goals.length,uncovered:left.size};
}
export function coverageView(state,catalog,main,spotted,pool,blocked){
 const {selected,total,uncovered}=planPool(state,catalog,main.key,spotted,pool,blocked);
 return `<section class="coverage-plan"><h2>Practice order · ${escape(main.name)}</h2>
 <p>${total-uncovered} of ${total} gaps covered · Each hero adds a different set of matchups, skills or maps.</p>
 ${selected.map(({hero,adds,ban,status},i)=>`<article><img src="${hero.image}" alt=""><div><b>${i+1}. ${escape(hero.name)} · ${['Main','Comfortable'].includes(status)?status:'Practice'}${ban?' · '+ban.toFixed(1)+'% tier bans':''}</b><p>${adds.slice(0,4).map(g=>escape(g.label)).join(' · ')}${adds.length>4?' +'+(adds.length-4):''}</p><small>${execution(hero.key).drill}</small></div><button class="outline-button" data-save="${hero.key}">${pool.includes(hero.key)?'Remove':'Practice +'}</button></article>`).join('')}
 <details><summary>How this list works</summary>Guide disadvantages, missing capabilities, repeated tagged losses and 5v5 maps below 49% where a backup reaches 50% and improves by at least two points. Spotted threats matter most. Familiarity helps and high tier bans lower priority where known. Coverage is an estimate, not a win prediction.</details></section>`;
}
