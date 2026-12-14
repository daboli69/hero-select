import {lineup,mapOptions} from './lineups.mjs?v=32';
import {roleNames} from './queues.mjs';
import {escape} from './recommend-ui.mjs?v=32';

export function teamBoard({state,catalog,banned,allies,variant,current}){
 const map=catalog.maps.find(m=>m.key===state.map);
 const team=lineup(state,catalog.heroes,banned,variant,allies);
 const format=state.queue==='5v5'?'5v5':state.queue==='6v6-role'?'6v6 Role':'6v6 Open';
 return `<div class="plan-intro" style="background-image:linear-gradient(90deg,#0c1320ef,#101928ad),url('${map.image}')">
  <small>${escape(map.name)} · ${map.gamemodes[0]}</small>
  <h3>${team.name} <span>${team.shape}</span></h3>
  <p>${team.tip}</p>
  <button type="button" data-variant="${1-variant}">Show ${team.other} ↔</button>
 </div><div class="plan-body">
 <div class="plan-title"><strong>Team pairings · ${format}</strong><span>${team.cue||"Suggested lineup"} · Tactical guide</span></div>
 <div class="plan-roles">${team.groups.filter(g=>g.members.length).map(g=>`<div class="plan-role ${g.role}" style="flex-grow:${g.members.length}">
 <small>${roleNames[g.role]}</small><div>${g.members.map(({hero,job,locked})=>{
  const canPlay=state.role===hero.role&&!locked&&hero.key!==current;
  return `<${canPlay?'button':'div'} class="plan-hero" ${canPlay?`type="button" data-play="${hero.key}" aria-label="Play ${escape(hero.name)}"`:''}>
   <img src="${hero.image}" alt=""><b>${escape(hero.name)}</b>
   <span>${locked?'Teammate':hero.key===current?'You':job}</span>
  </${canPlay?'button':'div'}>`;
 }).join('')}</div></div>`).join('')}</div></div>`;
}
export function sixCards(state,roster,blocked,pool,all,saveButton,variant){
 const picks=mapOptions(state,roster,blocked,pool,variant);
 return {count:picks.length,html:picks.slice(0,all?picks.length:6).map(({hero,record,reason})=>`
  <article class="six-card">
   <img src="${hero.image}" alt="">
   <div><strong>${escape(hero.name)}</strong><p>${reason}</p>
   <small>${record?`${record.rate.toFixed(1)}% pooled 6v6 WR · ≈${Math.round(record.sample)} weighted matches`:'Tactical pick · Limited rank sample'}</small></div>
   <div>${saveButton(hero.key)}<button type="button" class="play-hero" data-play="${hero.key}" aria-label="Play ${escape(hero.name)}">Play</button></div>
  </article>`).join('')||'<p>No eligible heroes. Check your pool and bans.</p>'};
}
