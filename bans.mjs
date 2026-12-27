import {lineup,mapBans} from './lineups.mjs?v=20261227164912';
import banRates from './banrate-data.mjs?v=20261227164912';
import {seasonId} from './season-scope.mjs';
import {recommend,dataForQueue} from './recommend.mjs?v=20261227164912';
import {queueRules} from './queues.mjs';
import {escape} from './recommend-ui.mjs?v=20261227164912';
const clamp=n=>Math.min(1,Math.max(-1,n));
export function suggestBans({state,roster,current=null,banned=[],protectedHeroes=[],role='all',sort='priority',mapStats=[],tierStats=[],data=dataForQueue(state.queue),rateData=banRates}){
 const official=queueRules(state.queue).official;
 if(!official||data===dataForQueue(state.queue)){mapStats=[];tierStats=[]}
 const own=roster.find(h=>h.key===current&&h.role===state.role),blocked=new Set([...banned,...protectedHeroes,...(own?[own.key]:[])]);
 const performance=['tank','damage','support'].flatMap(r=>recommend({state:{...state,role:r},heroes:roster,mapStats,tierStats,minimum:0,banned:[...blocked],data}).all);
 return performance.filter(p=>(role==='all'||p.hero.role===role)&&p.qualifies).map(p=>{
  // Pick rate is a prevalence signal, never a chance that this enemy will appear.
  const of=tierStats?.find(r=>r.hero===p.hero.key),ow=state.platform==='pc'?data.owtics.regions[state.region]?.[state.rank]?.all?.rows.find(r=>r[0]===p.hero.key):null;
  const picks=[{v:of?.pickrate,w:.7},{v:ow?.[2],w:.3}].filter(x=>Number.isFinite(x.v));
  const pickRate=picks.length?picks.reduce((s,x)=>s+x.v*x.w,0)/picks.reduce((s,x)=>s+x.w,0):null;
  const prevalence=pickRate===null?null:clamp((pickRate-8)/12);
  const liveRate=Number.isFinite(of?.banrate)&&of.banrate>=0&&of.banrate<=100?of.banrate:null;
  const snapshot=official&&state.platform==='pc'?rateData.regions[state.region]?.[state.rank]:null;
  const rawSnapshotRate=snapshot?.season===seasonId?snapshot.rates[p.hero.key]:null;
  const snapshotRate=Number.isFinite(rawSnapshotRate)&&rawSnapshotRate>=0&&rawSnapshotRate<=100?rawSnapshotRate:null;
  const rateValues=[{v:liveRate,w:.7},{v:snapshotRate,w:.3}].filter(x=>x.v!==null);
  const scoringRate=rateValues.length?rateValues.reduce((n,x)=>n+x.v*x.w,0)/rateValues.reduce((n,x)=>n+x.w,0):null;
  const tierBanRate=liveRate!==null?{rate:liveRate,source:'Blizzard / OverFast',scope:'Selected platform, region and tier · all maps',date:null}:snapshotRate!==null?{rate:snapshotRate,source:'OWTICS',scope:snapshot.tier==='GRANDMASTER_AND_CHAMPION'?'Selected region · Grandmaster & Champion · all maps':'Selected region and tier · all maps',date:rateData.retrievedAt}:null;
  const mapRow=mapStats?.find(r=>r.hero===p.hero.key);
  const mapRateValue=Number.isFinite(mapRow?.banrate)&&mapRow.banrate>=0&&mapRow.banrate<=100?mapRow.banrate:null;
  const mapBanRate=mapRateValue===null?null:{rate:mapRateValue,source:'Blizzard / OverFast',scope:'Selected map, platform, region and tier',date:null};
  const banRate=mapBanRate??tierBanRate;
  const effectiveRate=mapBanRate?.rate??scoringRate;
  const banSignal=effectiveRate===null?null:clamp((effectiveRate-10)/30);
  const match=own?recommend({state,heroes:[own],comp:[p.hero.key],mapStats,tierStats,minimum:0,data}).all[0]?.pairs[0]:null;
  const threat=match?.signal===null||!match?null:-match.signal;
  const terms=[{v:p.preScore,w:own ? .40 : .60},{v:prevalence,w:own ? .10 : .15},{v:banSignal,w:.25},{v:threat,w:.25}].filter(x=>Number.isFinite(x.v));
  const score=terms.reduce((s,x)=>s+x.v*x.w,0)/terms.reduce((s,x)=>s+x.w,0);
  const reasons=[];
  if(banRate&&banRate.rate>=20)reasons.push('Often banned at your tier');
  if(threat!==null&&threat>.08)reasons.push(`Threat to ${own.name}`);
  if(p.mapLift!==null&&p.mapLift>=1)reasons.push(`Stronger on this map (+${p.mapLift.toFixed(1)} pts)`);
  if(p.tierRate>=50)reasons.push('Positive record at your tier');
  if(pickRate!==null&&pickRate>=10)reasons.push('Frequently picked at your tier');
  if(!reasons.length)reasons.push('Best available map and tier evidence');
  return {...p,banScore:score,banRate,mapBanRate,tierBanRate,scoringRate:effectiveRate,pickRate,threat,match,current:own,reasons};
 }).sort((a,b)=>(sort==='banrate'?(b.mapBanRate?.rate??-1)-(a.mapBanRate?.rate??-1):sort==='tierrate'?(b.tierBanRate?.rate??-1)-(a.tierBanRate?.rate??-1):0)||b.banScore-a.banScore||b.mapRate-a.mapRate||a.hero.name.localeCompare(b.hero.name));
}
export function normalizeBans(value,roster){return Array.isArray(value)?[...new Set(value.filter(k=>roster.some(h=>h.key===k)))]:[]}
export function createBanPanel({catalog,getState,getStats,getTierStats,getCurrent=()=>null,getEnemyCount=()=>0,getAllies=()=>[],getVariant=()=>0,getReplacement=()=>null,onChange}){
 const $=s=>document.querySelector(s),roster=catalog.enemyHeroes||catalog.heroes;let blocked=[],protectedHeroes=[],filter='all',sort='priority',lastEnemies=0,searchRole='all',pickerMode='banned';
 const hero=k=>roster.find(h=>h.key===k);
 const storageKey=name=>name+(queueRules(getState().queue).official?'':':'+getState().queue);
 function restore(){
  blocked=[];protectedHeroes=[];lastEnemies=0;
  try{
   blocked=normalizeBans(JSON.parse(sessionStorage.getItem(storageKey('hs-bans'))),roster);
   protectedHeroes=normalizeBans(JSON.parse(sessionStorage.getItem(storageKey('hs-protected'))),roster).filter(k=>!blocked.includes(k));
  }catch{}
 }
 function persist(){
  try{
   sessionStorage.setItem(storageKey('hs-bans'),JSON.stringify(blocked));
   sessionStorage.setItem(storageKey('hs-protected'),JSON.stringify(protectedHeroes));
  }catch{}
 }
 restore();
 function render(){
  document.body.classList.toggle('has-bans',blocked.length>0||protectedHeroes.length>0);const state=getState(),count=getEnemyCount(),map=catalog.maps.find(m=>m.key===state.map);
  if(count>0&&lastEnemies===0)$('#ban-section').open=false;else if(!count&&lastEnemies>0)$('#ban-section').open=true;lastEnemies=count;
  const data=dataForQueue(state.queue),official=queueRules(state.queue).official;
  for(const option of $('#ban-sort').options??[]){option.disabled=option.value==='banrate'||(!official&&option.value!=='priority')}
  if(!official)sort='priority';
  $('#ban-sort').value=sort;
  const allies=getAllies();
  const team=official?[]:lineup(state,roster,blocked,getVariant(),allies,getCurrent(),getReplacement()).groups.flatMap(group=>group.members.map(m=>m.hero.key));
  const excluded=[...protectedHeroes,...allies,...team];
  const suggestions=official?suggestBans({state,roster,current:getCurrent(),banned:blocked,protectedHeroes:excluded,role:filter,sort,mapStats:getStats(),tierStats:getTierStats()}):
   mapBans(state,roster,[...blocked,...excluded,getCurrent()],filter,getVariant(),allies,getCurrent());
  $('#ban-preview').innerHTML=suggestions.slice(0,3).map(({hero})=>`<span><img src="${hero.image}" alt="">${escape(hero.name)}</span>`).join('');
  $('#ban-context').textContent=`${map.name} · ${state.rank} · ${blocked.length} banned · ${protectedHeroes.length} teammate picks`;
  const params=new URLSearchParams({input:state.platform==='pc'?'PC':'Console',map:state.map,region:state.region[0].toUpperCase()+state.region.slice(1),role:'All',rq:'2',tier:state.rank[0].toUpperCase()+state.rank.slice(1)});$('#official-ban-source').href='https://overwatch.blizzard.com/en-us/rates/?'+params;$('#official-ban-source').hidden=!official;$('#ban-rate-note').textContent=official&&state.platform==='pc'?'Season 6 · All-map tier ban rates only. Map bans lack a season tag.':'No verified Season 6 ban rates for this queue or platform.';
  $('#ban-current-note').textContent=getCurrent()?`Protecting ${hero(getCurrent()).name}. Your current hero is excluded.`:'Across all enemy roles. Choose Playing to tailor bans to your pick.';
  $('#ban-chips').innerHTML=blocked.map(k=>`<button class="ban-chip" data-unban="${k}" aria-label="Remove ${escape(hero(k).name)} from banned heroes"><img src="${hero(k).image}" alt="">${escape(hero(k).name)} <span>×</span></button>`).join('');
  $('#protected-chips').innerHTML=protectedHeroes.map(k=>`<button class="protected-chip" data-unprotect="${k}" aria-label="Allow ${escape(hero(k).name)} in ban suggestions again"><img src="${hero(k).image}" alt="">${escape(hero(k).name)} · teammate wants <span>×</span></button>`).join('');
  if(official)$('#ban-list').innerHTML=suggestions.length?suggestions.slice(0,3).map((p,i)=>`<article class="ban-card"><span class="ban-priority">${i===0?(sort==='banrate'?'MAP BAN RATE':sort==='tierrate'?'TIER BAN RATE':'TOP BAN'):'ALTERNATIVE'}</span><div class="ban-card-heading"><img src="${p.hero.image}" alt=""><div><h3>${escape(p.hero.name)}</h3><span>${p.hero.role==='damage'?'DPS':p.hero.role==='support'?'Support':'Tank'}</span></div></div><div class="ban-frequency"><span>${p.tierBanRate?p.tierBanRate.rate.toFixed(1)+'%':'—'} <small>tier · all maps</small></span></div><p class="ban-reason">${escape(p.reasons[0])}</p><div class="ban-stats"><span>${p.primaryMap.rate.toFixed(1)}% <small>map WR</small></span><span>${p.primaryTier.rate.toFixed(1)}% <small>tier WR</small></span></div><button class="mark-ban" data-ban="${p.hero.key}">Mark banned</button><button class="protect-hero" data-protect="${p.hero.key}">Teammate wants this</button><details class="ban-evidence"><summary>Why ban?</summary><p>${p.banRate?`${p.banRate.rate.toFixed(1)}% measured ${p.mapBanRate?'map':'all-map tier'} ban rate · ${escape(p.banRate.source)} · ${escape(p.banRate.scope)}${p.banRate.date?` · snapshot ${new Date(p.banRate.date).toLocaleDateString()}`:' · tier stats may be cached'}`:'No matching measured ban rate; omitted from scoring.'}</p><p>${p.reasons.map(escape).join(' · ')}</p>${p.pickRate===null?'':`<p>${p.pickRate.toFixed(1)}% weighted official tier pick rate.</p>`}${p.match?'<p>Threat advice comes from the general CounterPickGG guide.</p>':''}<p>Map/tier: ${p.sources.map(escape).join(', ')}. Ratings are relative priorities, not predicted win chances. The separately labelled ban rate is a measured source statistic.</p><p>OWTICS ${data.owtics.retrievedAt?new Date(data.owtics.retrievedAt).toLocaleDateString():'—'} · ${p.scopeNotes.map(escape).join(' ')}</p></details></article>`).join(''):'<p class="fineprint">No remaining bans with matching map and tier evidence. Try All roles, undo a teammate exemption or remove a marked ban.</p>';
  if(!official){
   $('#ban-rate-note').textContent='Map threats · Tactical suggestions, not ban rates. Your lineup and protected heroes are excluded.';
   $('#ban-list').innerHTML=suggestions.slice(0,3).map(({hero,reason})=>`<article class="ban-card">
    <div class="ban-card-heading"><img src="${hero.image}" alt=""><h3>${escape(hero.name)}</h3></div>
    <p class="ban-reason">${escape(reason)}</p>
    <button class="mark-ban" data-ban="${hero.key}">Mark banned</button>
    <button class="protect-hero" data-protect="${hero.key}">Teammate wants this</button></article>`).join('')||'<p>No remaining map threats for this filter.</p>';
  }
  if($('#ban-dialog').open)renderPicker();
 }
 function renderPicker(){
 const q=$('#ban-search').value.toLowerCase().replace(/[^a-z0-9]/g,'');$('#ban-picker-mode').value=pickerMode;$('#ban-picker-title').textContent=pickerMode==='protected'?'Keep available for teammates':'Mark banned heroes';
 $('#ban-options').innerHTML=roster.filter(h=>(searchRole==='all'||h.role===searchRole)&&h.name.toLowerCase().replace(/[^a-z0-9]/g,'').includes(q)).map(h=>{const selected=pickerMode==='protected'?protectedHeroes.includes(h.key):blocked.includes(h.key),disabled=pickerMode==='protected'?blocked.includes(h.key):getCurrent()===h.key;return `<button class="enemy-option ${selected?'selected':''}" data-toggle-ban="${h.key}" aria-pressed="${selected}" ${disabled?'disabled':''} aria-label="${disabled?'Unavailable':selected?'Undo':pickerMode==='protected'?'Teammate wants':'Mark banned'} ${escape(h.name)}"><img src="${h.image}" alt="" loading="lazy"><span>${escape(h.name)}${selected?' ✓':''}</span></button>`}).join('')||'<p class="fineprint">No matching heroes.</p>';
 }
 function setProtected(k,active=true){if(!hero(k)||active&&blocked.includes(k))return false;protectedHeroes=active?[...new Set([...protectedHeroes,k])]:protectedHeroes.filter(x=>x!==k);persist();render();onChange();return true}
 function setBan(k,active=true){if(!hero(k)||active&&k===getCurrent())return false;blocked=active?[...new Set([...blocked,k])]:blocked.filter(x=>x!==k);if(active)protectedHeroes=protectedHeroes.filter(x=>x!==k);persist();render();onChange();return true}
 $('#ban-sort').onchange=e=>{sort=e.target.value;render()};$('#ban-picker-mode').onchange=e=>{pickerMode=e.target.value;renderPicker()};$('#protected-chips').onclick=e=>{const b=e.target.closest('[data-unprotect]');if(b)setProtected(b.dataset.unprotect,false)};$('#ban-role').onchange=e=>{filter=e.target.value;render()};$('#ban-list').onclick=e=>{const b=e.target.closest('[data-ban]');if(b)setBan(b.dataset.ban);const p=e.target.closest('[data-protect]');if(p)setProtected(p.dataset.protect)};$('#ban-chips').onclick=e=>{const b=e.target.closest('[data-unban]');if(b)setBan(b.dataset.unban,false)};
 function openPicker(mode){pickerMode=mode;$('#ban-search').value='';renderPicker();$('#ban-dialog').showModal();$('#ban-search').focus()}$('#manage-bans').onclick=()=>openPicker('banned');$('#manage-protected').onclick=()=>openPicker('protected');$('#ban-search').oninput=renderPicker;$('#ban-picker-role').onchange=e=>{searchRole=e.target.value;renderPicker()};$('#ban-options').onclick=e=>{const b=e.target.closest('[data-toggle-ban]');if(b&&!b.disabled){if(pickerMode==='protected')setProtected(b.dataset.toggleBan,!protectedHeroes.includes(b.dataset.toggleBan));else setBan(b.dataset.toggleBan,!blocked.includes(b.dataset.toggleBan))}};
 $('#clear-bans').onclick=()=>{blocked=[];persist();render();onChange()};
 render();return {render,restore,getBanned:()=>blocked.slice(),setBan,setProtected,getProtected:()=>protectedHeroes.slice(),reset:()=>{blocked=[];protectedHeroes=[];persist();render()}};
}
