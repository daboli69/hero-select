import data from './pair-data.mjs?v=20261227164912';
import {seasonId} from './season-scope.mjs';
import {escape} from './recommend-ui.mjs?v=20261227164912';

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
 <p>OWTICS publishes selected pairs. Rank, map, side, region and queue are unspecified. These comparisons don’t change the verdict or predict the effect of swapping.</p>`;
}
