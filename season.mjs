import changes from './patch-data.mjs?v=45';
import {queueRules,roleNames} from './queues.mjs';

export const season = {
 name:'Season 6 · Chasing Shadows',
 date:'2026-12-08',
 latestBalance:'December 23, 2026 · Includes Dec 8 addendum',
 roleQueueTestEnd:'January 4, 2027',
 source:'https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/12/',
 mapUpdate:'Blizzard World has new routes and high ground on A, shorter sightlines and more cover on B, and a new high-ground route on C.'
};
export const hudsonTactic='Against Hudson, split your angles and save crowd control for after Weatherproof. His umbrella blocks frontal fire. Keep cover or an exit close when Lights Out limits vision.';

export function patchSummary(hero,queue){
 return changes[queueRules(queue).official?'5v5':'6v6'][hero]?.[0];
}

const escape=value=>value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

export function renderSeason({catalog,state,query=''}){
 const format=queueRules(state.queue).official?'5v5':'6v6';
 const search=query.trim().toLowerCase();
 const heroes=catalog.enemyHeroes.filter(hero=>changes[format][hero.key]&&hero.name.toLowerCase().includes(search));
 document.querySelector('#patch-context').textContent=queueRules(state.queue).label+' · Balance notes through '+season.latestBalance;
 document.querySelector('#patch-general').textContent=format==='6v6'
  ?'Combat healing reduction dropped from 30% to 10%. Quick Melee fell from 40 to 30 damage and lost knockback.'
  :'Quick Melee lost knockback. Several perk movement bonuses and minor knockback effects were reduced.';
 document.querySelector('#patch-results').innerHTML=heroes.map(hero=>`
  <details class="patch-hero">
   <summary><img src="${hero.image}" alt="" loading="lazy"><span>${escape(hero.name)}</span><small>${roleNames[hero.role]}</small></summary>
   <ul>${changes[format][hero.key].map(note=>`<li>${escape(note)}</li>`).join('')}</ul>
  </details>`).join('')||'<p class="fineprint">No changed heroes match this search.</p>';
}
