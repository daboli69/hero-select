import {rankedContext,mapDifference} from './rank-context.mjs?v=20261227164912';
import {dataForQueue} from './recommend.mjs?v=20261227164912';
import {mapOptions} from './lineups.mjs?v=20261227164912';
import {queueRules,roleNames} from './queues.mjs';
import {escape} from './recommend-ui.mjs?v=20261227164912';
import {suggestedPerks} from './perks.mjs?v=20261227164912';

export const seriesSource='https://esports.overwatch.com/en-us/schedule';

export function proStats(series, observations, map, hero){
 const ids=new Set(series.filter(row=>row.season6).map(row=>row.id));
 const maps=observations.filter(row=>ids.has(row.series)&&(!map||row.map===map));
 const complete=maps.filter(row=>row.complete&&row.teams.length===2);
 const teamMaps=complete.flatMap(row=>row.teams);
 const appearances=teamMaps.filter(team=>team.heroes.includes(hero)).length;
 const perks=maps.flatMap(row=>row.teams.flatMap(team=>team.perks||[])).filter(row=>row.hero===hero);
 return {
  teamMaps:teamMaps.length,appearances,perkSplits:[2,3].map(tier=>{
   const choices=perks.filter(row=>row.tier===tier);
   const counts=new Map();
   for(const {name} of choices)counts.set(name,(counts.get(name)||0)+1);
   return {tier,total:choices.length,counts:[...counts].sort((a,b)=>b[1]-a[1])};
  })
 };
}

export function practicePicks(state,catalog){
 const rules=queueRules(state.queue);
 const pool=dataForQueue(state.queue).owtics.regions[state.region]?.[state.rank];
 const mapSlice=rules.official&&state.platform==='pc'?pool?.[state.map]:null;
 const tierSlice=mapSlice&&pool?.all;
 const tactics=mapOptions(state,catalog.heroes);
 if(!mapSlice)return tactics.slice(0,6).map(p=>({...p,ranked:null}));
 const picks=new Map(tactics.map(p=>[p.hero.key,p]));
 const mapRates=new Map(mapSlice.rows.map(row=>[row[0],row]));
 const tierRates=new Map(tierSlice?.rows.map(row=>[row[0],row])||[]);
 return catalog.heroes.filter(hero=>hero.role===state.role&&mapRates.has(hero.key))
  .map(hero=>{
   const [,rate,pick]=mapRates.get(hero.key);
   const tier=tierRates.get(hero.key)?.[1];
   return {hero,ranked:{rate,pick,tier,date:mapSlice.retrievedAt||dataForQueue(state.queue).owtics.retrievedAt},
    reason:picks.get(hero.key)?.reason, score: (rate+(tier??50))/2};
  })
  .sort((a,b)=>b.score-a.score||b.ranked.pick-a.ranked.pick)
  .slice(0,6);
}

const percent=(count,total)=>total?100*count/total:null;
const date=value=>value?.slice(0,10);
const pct=value=>Number.isFinite(value)?value.toFixed(1)+'%':'—';
const title=value=>value[0].toUpperCase()+value.slice(1).replaceAll('-',' ');
const options=(rows,key)=>rows.map(row=>`<option value="${row.key}"${row.key===key?' selected':''}>${escape(row.name)}</option>`).join('');

function picksMethod(state){
 if(state.queue==='5v5'&&state.platform==='pc'){
  return '5v5 ranks heroes by the average of map and all-map rank win rates. Map sample sizes are unavailable. Map fit notes give a tactic to practice.';
 }
 return 'Start with the map plan and use pooled rank results where available. These are practice ideas for the selected map.';
}

function renderSeries(row,observations,catalog){
 const name=key=>catalog.maps.find(map=>map.key===key)?.name||key;
 const maps=observations.filter(map=>map.series===row.id);
 const label=`<time datetime="${escape(row.date)}">${date(row.date)}</time> <strong>${escape(row.teams.join(' vs '))}</strong> <b>${escape(row.score.join('–'))}</b> <span>${escape(row.event)}</span>`;
 if(!maps.length)return `<li>${label}</li>`;
 return `<li><details><summary>${label}</summary>${maps.map(map=>`<p><b>${escape(name(map.map))}</b> ·
  ${map.teams.map((team,index)=>escape(row.teams[index])+': '+team.heroes.map(key=>escape(catalog.heroes.find(h=>h.key===key)?.name||key)).join(', ')).join(' / ')}
  ${map.complete?'':' · Partial observation'}</p>`).join('')}</details></li>`;
}

function renderPerks(hero,stats){
 const defaults=suggestedPerks(hero);
 return stats.perkSplits.map(({tier,total,counts},index)=>{
  const label=tier===2?'Minor':'Major';
  const fallback=defaults[index]?.perk;
  return `<div><h3>${label} <small>${total?total+' observed selections':'No verified selections'}</small></h3>
   ${total?counts.map(([name,count])=>`<label class="meta-meter"><span>${escape(name)} <b>${pct(percent(count,total))} · ${count}/${total}</b></span>
    <progress value="${count}" max="${total}"></progress></label>`).join(''):
    fallback?`<p><b>${escape(fallback.name)}</b> <small>· Kit guidance</small></p><p>${escape(fallback.effect)}</p>`:'<p>Perk guidance unavailable.</p>'}</div>`;
 }).join('');
}

export function createProMeta({root,catalog,getState,getCurrent,saveButton,setMap}){
 const mapSelect=root.querySelector('#meta-map');
 const heroSelect=root.querySelector('#meta-hero');
 const archive=root.querySelector('#meta-archive');
 let snapshot=null,pending=null,selectedHero=null,previousRole=null;
 function load(){
  const get=async path=>{
   const response=await fetch(path);
   if(!response.ok)throw new Error('Public snapshot unavailable');
   return response.json();
  };
  pending=Promise.all([get('owcs-series.json?v=20261227164912'),get('owcs-observations.json?v=38')]).then(([schedule,observations])=>{
   snapshot={...schedule,observations:observations.maps};
  }).catch(()=>{snapshot=false}).finally(()=>{pending=null;render()});
 }
 function render(){
  if(root.hidden)return;
  const state=getState();
  const heroes=catalog.heroes.filter(h=>h.role===state.role);
  if(previousRole!==state.role)selectedHero=null;
  previousRole=state.role;
  selectedHero ||= heroes.find(h=>h.key===getCurrent())?.key||heroes[0].key;
  mapSelect.innerHTML=options(catalog.maps,state.map);
  heroSelect.innerHTML=options(heroes,selectedHero);
  const map=catalog.maps.find(m=>m.key===state.map);
  const series=snapshot?.series||[];
  const current=series.filter(row=>row.season6);
  const observations=snapshot?.observations||[];
  const observed=proStats(series,observations,state.map,selectedHero);
  root.querySelector('#meta-scope').textContent=`${title(state.rank)} · ${roleNames[state.role]} · ${queueRules(state.queue).label}`;
  root.querySelector('#meta-coverage').textContent=snapshot?
   `${current.length} completed OWCS series on the public schedule since Season 6 began · ${observed.teamMaps} fully tracked team-maps on ${map.name}`:
   snapshot===false?'OWCS schedule temporarily unavailable.':'Loading OWCS schedule…';
  root.querySelector('#meta-practice-method').textContent=picksMethod(state);
  root.querySelector('#meta-pro-rate').textContent=observed.teamMaps?
   `${pct(percent(observed.appearances,observed.teamMaps))} pro team-map appearance rate · ${observed.appearances}/${observed.teamMaps}`:
   'No verified pro pick rate for this map.';
  root.querySelector('#meta-perks').innerHTML=renderPerks(selectedHero,observed);
  const picks=practicePicks(state,catalog);
  root.querySelector('#meta-pick-scope').textContent=picks[0]?.ranked?
   `OWTICS · Season 6 · ${title(state.region)} · Map data imported ${date(picks[0].ranked.date)} UTC`:
   state.queue==='5v5'?'Tactical map fit · Ranked map rates unavailable for this selection.':
   'Tactical map fit · Counterwatch rank rates pool all maps and both 6v6 queues.';
  root.querySelector('#meta-picks').innerHTML=picks.map(p=>`<article class="meta-pick">
   <button type="button" data-meta-hero="${p.hero.key}"><img src="${p.hero.image}" alt=""><b>${escape(p.hero.name)}</b></button>
   <div><strong>${p.ranked?`${pct(p.ranked.rate)} map WR · ${pct(p.ranked.pick)} pick rate`:p.record?`${pct(p.record.rate)} pooled rank WR`:'Tactical pick'}</strong>
   <small>${p.ranked?`${pct(p.ranked.tier)} all-map rank WR · ${mapDifference(p.ranked.rate,p.ranked.tier)}`:p.record?`≈${Math.round(p.record.sample)} weighted matches`:''}</small>
   ${p.ranked&&rankedContext(state,p.hero.key)?`<small>${rankedContext(state,p.hero.key)} · comparison only</small>`:''}
   <p>${escape(p.reason||'Review a replay for repeatable angles and exits.')}</p></div>
   ${saveButton(p.hero.key)}</article>`).join('')||'<p>No eligible picks for these filters.</p>';
  const matches=archive.checked?series.filter(row=>!row.season6):current;
  root.querySelector('#meta-series').innerHTML=matches.length?
   `<ul>${matches.map(row=>renderSeries(row,observations,catalog)).join('')}</ul>`:
   '<p>No completed series in this snapshot for this period.</p>';
  root.querySelector('#meta-imported').textContent=snapshot?`Schedule imported ${date(snapshot.retrievedAt)} UTC`:'';
 }
 mapSelect.onchange=()=>setMap(mapSelect.value);
 heroSelect.onchange=()=>{selectedHero=heroSelect.value;render()};
 archive.onchange=render;
 root.querySelector('#meta-picks').onclick=event=>{
  const button=event.target.closest('[data-meta-hero]');
  if(button){selectedHero=button.dataset.metaHero;render();heroSelect.focus()}
 };
 return {render,open(){render();if(snapshot===null&&!pending)load()}};
}
