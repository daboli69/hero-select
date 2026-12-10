import {dataForQueue} from './recommend.mjs';
import {queueRules,roleNames} from './queues.mjs';
import {season} from './season.mjs';
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function communityPicks(state,heroes,community){
 const map=community.ranks[state.rank]?.maps[state.map]||{};
 return heroes.filter(hero=>hero.role===state.role&&map[hero.key])
  .map(hero=>({hero:hero.key,...map[hero.key]}))
  .sort((a,b)=>b.rate-a.rate||b.sample-a.sample||a.hero.localeCompare(b.hero))
  .slice(0,3);
}
export function renderSources({catalog,state}){
 const {community}=dataForQueue(state.queue);
 const rules=queueRules(state.queue);
 const m=catalog.maps.find(m=>m.key===state.map),slice=community.ranks[state.rank],rows=communityPicks(state,catalog.heroes,community),hero=k=>catalog.heroes.find(h=>h.key===k);
 document.querySelector('#community-comparison').innerHTML=`<div class="eyebrow muted">CONTRIBUTES TO YOUR PICKS</div><h3>Community evidence</h3><p class="community-context">${escape(m.name)} · ${escape(state.rank)} · ${roleNames[state.role]}</p><p class="community-scope">Counterwatch · ${rules.official?'5v5':'pooled 6v6'} · all game types<br>No platform or region split</p>${rows.length?`<ol class="community-picks">${rows.map(r=>`<li><img src="${hero(r.hero).image}" alt=""><span>${escape(hero(r.hero).name)}</span><strong>${r.rate.toFixed(1)}%</strong></li>`).join('')}</ol><p class="fineprint">Adjusted win rates · samples ≥80<br>Snapshot generated ${new Date(slice.generatedAt).toLocaleDateString()}</p>`:'<p class="fineprint">No qualifying data for this exact map, role and rank. No other rank is substituted.</p>'}${m.key==='blizzard-world'?`<p class="community-scope">${season.mapUpdate} Rolling community stats may include the previous layout.</p>`:''}<div class="source-links"><a href="https://www.counterwatch.gg/stats/overwatch/maps?division=${encodeURIComponent(state.rank[0].toUpperCase()+state.rank.slice(1))}" target="_blank" rel="noopener">Counterwatch map tables</a><a href="https://owtics.gg/en-US/map/${encodeURIComponent(m.key)}" target="_blank" rel="noopener">${escape(m.name)} on OWTICS</a></div><p class="community-scope">External pages may use different filters. Check rank, region and season after opening.</p>`;
}
