import perkData from './perk-data.mjs';
import {escape} from './recommend-ui.mjs';

const minimumPicks=20;
const defaultShare=.55;

function perkTier(perks,level){
 const choices=perks.filter(perk=>perk.level===level).sort((a,b)=>b.picks-a.picks);
 const count=choices.reduce((sum,perk)=>sum+perk.picks,0);
 const leader=choices[0];
 const mostPicked=leader?.picks>0&&leader.picks>choices[1]?.picks;
 const credible=count>=minimumPicks&&choices.every(perk=>perk.picks>0);
 const suggested=credible&&mostPicked&&leader.picks/count>=defaultShare;
 const name=level===2?'Minor':'Major';
 const scope=count?`${count} recorded picks`:'No recorded pro picks';
 const note=suggested?`Default · ${escape(leader.name)}`
  :credible?'Close split · choose for the fight'
  :count?'Limited evidence · choose by effect':'Choose by effect';
 return `<section class="perk-tier" aria-label="${name} perks">
  <h3>${name} <small>${scope}</small></h3>
  <p class="perk-note">${note}</p>
  <ul>${choices.map((perk,index)=>`
   <li><div><strong>${escape(perk.name)}</strong>
    ${perk.picks>0?`<small>${(100*perk.picks/count).toFixed(0)}% picked${index===0&&mostPicked?' · Most picked':''}</small>`:'<small>No recorded picks</small>'}</div>
    <p>${escape(perk.effect)}</p>
   </li>`).join('')}</ul>
 </section>`;
}

export function createPerkPanel({roster,getCurrent}){
 const $=selector=>document.querySelector(selector);
 const selector=$('#perk-hero');
 selector.innerHTML='<option value="">Follow playing hero</option>'+roster.map(hero=>
  `<option value="${hero.key}">${escape(hero.name)}</option>`).join('');
 let renderedKey;
 function render(){
  const key=selector.value||getCurrent()||null;
  if(key===renderedKey)return;
  renderedKey=key;
  const hero=roster.find(hero=>hero.key===key);
  const data=hero&&perkData.heroes[hero.key];
  $('#perk-context').textContent=hero?`· ${hero.name}`:'';
  $('#perk-options').innerHTML=data?perkTier(data.perks,2)+perkTier(data.perks,3)
   :'<p class="fineprint">Choose a hero to see their perks.</p>';
  const source=$('#perk-source');
  source.hidden=!data;
  if(data)source.href='https://owtics.gg/en-US/hero/'+encodeURIComponent(data.slug);
 }
 selector.onchange=render;
 render();
 return {render};
}
