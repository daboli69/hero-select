import data from './pair-data.mjs?v=20261227164912';
import {seasonId} from './season-scope.mjs';
import {escape} from './recommend-ui.mjs?v=47';

export function observation(key,field,other){
 if(data.season!==seasonId||key===other)return null;
 const entry=data.heroes[key];
 const [n,rate]=entry?.[field]?.[other]||[];
 if(!(n>=200&&rate>=0&&rate<=100))return null;
 return {n,rate,change:Number((rate-entry.baseline).toFixed(1))};
}
export function renderPairs({hero,own,candidates,enemies,allies,focus}){
 const keys=[...new Set([own,...candidates].filter(Boolean))].slice(0,5);
 const portrait=k=>`<img src="${escape(hero(k).image)}" alt="">${escape(hero(k).name)}`;
 const heading=keys.map(k=>`<th scope="col">${portrait(k)}<small>${own===k?'Playing · ':''}${data.heroes[k]?.baseline.toFixed(1)??'—'}% base</small></th>`).join('');
 function rows(field,list){
  return list.map(other=>{
   const cells=keys.map(k=>{
    const x=observation(k,field,other);
    if(!x)return '<td>—</td>';
    return `<td><b class="${x.change>0?'plus':x.change<0?'minus':''}">${x.change>0?'+':''}${x.change.toFixed(1)} pp</b><small>${x.rate.toFixed(1)}% · ≈${Math.round(x.n).toLocaleString('en-US')}</small></td>`;
   }).join('');
   return `<tr><th scope="row"><small>${field==='opponents'?'Against':'With'}${focus===other?' · Focus':''}</small>${portrait(other)}</th>${cells}</tr>`;
  }).join('');
 }
 if(!keys.length)return '<p>Choose a hero or allow more recommendations to compare.</p>';
 return `<table><thead><tr><th>Season 6</th>${heading}</tr></thead><tbody>${rows('opponents',[...enemies].sort((a,b)=>Number(b===focus)-Number(a===focus)))}${rows('teammates',allies)}</tbody></table>
 <p>Each cell shows the change from that hero’s own baseline in percentage points, then win rate and approximate weighted games. A dash means no qualifying record.</p>
 <p>The verdict badge compares its named hero’s CounterPickGG guide with observed pair differences of at least 2 points and 200 weighted games. Mixed means at least one conflict. Agreement is directional and may cover only part of the lineup. Limited means insufficient overlap, including a missing focus matchup.</p><p>OWTICS publishes selected pairs. Rank, map, side, region and queue are unspecified. These comparisons don’t change the verdict or predict the effect of swapping.</p>`;
}

// Directional cross-check only. No score changes or inferred swap benefit.
export function signalCheck(pick,focus=null){
 const usable=pick.pairs.filter(p=>p.enemy!==pick.hero.key&&Number.isFinite(p.signal));
 const checks=usable.flatMap(p=>{
  const x=observation(pick.hero.key,'opponents',p.enemy);
  if(!x||Math.abs(x.change)<2||Math.abs(p.signal)<.12)return [];
  return [{key:p.enemy,agree:Math.sign(x.change)===Math.sign(p.signal)}];
 });
 const conflict=checks.find(x=>!x.agree);
 const enough=checks.length>0&&(!focus||checks.some(x=>x.key===focus));
 return {label:conflict?'Mixed evidence':enough?'Signals agree':'Limited evidence',
  conflict:conflict?.key,count:checks.length,total:pick.pairs.length};
}
