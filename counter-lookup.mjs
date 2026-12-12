import {dataForQueue,scoreMatchup,blendMapWinRate,recommend} from './recommend.mjs?v=17';
import {queueRules} from './queues.mjs';
import {patchSummary,hudsonTactic} from './season.mjs';
import {escape} from './recommend-ui.mjs';

const roleNames={tank:'Tank',damage:'DPS',support:'Support'};
const normalize=value=>value.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');

const aliases=new Map(Object.entries({
 monkey:'winston',ball:'wrecking-ball',hammond:'wrecking-ball',hog:'roadhog',
 queen:'junker-queen',jq:'junker-queen',kiri:'kiriko',brig:'brigitte',
 rein:'reinhardt',torb:'torbjorn',cass:'cassidy',cree:'cassidy',bap:'baptiste',
 widow:'widowmaker',soldier:'soldier-76',zen:'zenyatta',rat:'junkrat',sig:'sigma',
 sym:'symmetra',doom:'doomfist',ram:'ramattra',zar:'zarya',weaver:'lifeweaver'
}));

// Parse the whole line before committing it. Ambiguous prefixes need a tap.
export function lineupNames(roster,query){
 const words=query.trim().split(/[\s,;]+/).filter(Boolean);
 if(words.length<2||words.length>18)return [];
 const heroes=[];
 for(let i=0;i<words.length;){
  let found;
  for(let n=Math.min(3,words.length-i);n>0;n--){
   const term=normalize(words.slice(i,i+n).join(''));
   if(!term)return [];
   const exact=roster.find(h=>[normalize(h.name),normalize(h.key)].includes(term));
   found=exact||(n===1&&roster.find(h=>h.key===aliases.get(term)));
   if(!found&&n===1&&term.length>=2){
    const options=roster.filter(h=>normalize(h.name).startsWith(term)||normalize(h.key).startsWith(term));
    if(options.length===1)found=options[0];
   }
   if(found){heroes.push(found);i+=n;break}
  }
  if(!found)return [];
 }
 return heroes.length>1?heroes:[];
}

export function findLookupHeroes(roster,query){
 const term=normalize(query);
 if(aliases.has(term))return roster.filter(h=>h.key===aliases.get(term));
 const matches=roster.filter(h=>normalize(h.name).includes(term)||normalize(h.key).includes(term));
 const relevance=h=>[normalize(h.name),normalize(h.key)].some(label=>label===term)?2:
  [normalize(h.name),normalize(h.key)].some(label=>label.startsWith(term))?1:0;
 return matches.sort((a,b)=>relevance(b)-relevance(a)||a.name.localeCompare(b.name));
}

const sideNames={any:'Any side',offense:'Offense',defense:'Defense'};
const sidePlans={
 offense:[
  {style:'angle',label:'Open a second angle',heroes:['tracer','genji','echo','pharah','venture','reaper','vendetta','anran','hudson','winston','dva','doomfist','hazard','wrecking-ball'],
   tip:'Take a second angle as your team engages. Split the enemy’s attention.'},
  {style:'engage',label:'Start a team push',heroes:['lucio','juno','kiriko','reinhardt','junker-queen','ramattra','zarya'],
   tip:'Use your engage tools when teammates are close enough to push through the opening.'},
  {style:'clear',label:'Clear enemy positions',heroes:['bastion','symmetra','mei','junkrat','ana'],
   tip:'Pressure the defender out of position, then move with your team while they reset.'}
 ],
 defense:[
  {style:'sightline',label:'Hold a sightline',heroes:['ashe','widowmaker','hanzo','illari','zenyatta','sigma','domina'],
   tip:'Start on a covered sightline and fall back before the attackers close it.'},
  {style:'hold',label:'Hold a choke or objective',heroes:['torbjorn','junkrat','symmetra','mei','bastion','orisa','roadhog'],
   tip:'Set up near a choke or objective and hold your key cooldown until the attackers commit.'},
  {style:'peel',label:'Protect teammates',heroes:['brigitte','cassidy','baptiste','ana','lifeweaver'],
   tip:'Stay within reach of a teammate and save your defensive cooldown for the enemy engage.'}
 ]
};
// These are coaching profiles for objectives, based on hero tools and typical fight
// patterns. They are deliberately separate from the measured map win rates.
const mapTactics={
 escort:{
  offense:{styles:['angle','clear'],objective:'Clear high ground before the payload reaches the next corner.'},
  defense:{styles:['sightline','hold'],objective:'Hold the next payload corner from cover with a fallback route.'}
 },
 hybrid:{
  offense:{styles:['clear','engage'],objective:'Clear point entrances first, then move up to the next payload corner.'},
  defense:{styles:['hold','sightline'],objective:'Hold a point entrance or payload corner with your team in reach.'}
 },
 control:{
  offense:{styles:['engage','clear'],objective:'Take space around the point together so you can contest from cover.'},
  defense:{styles:['hold','peel'],objective:'Protect the entrances to the point and keep a teammate within reach.'}
 },
 push:{
  offense:{styles:['angle','engage'],objective:'Take the next corner before the robot arrives.'},
  defense:{styles:['sightline','peel'],objective:'Regroup at the next defensible corner and deny the enemy’s angles.'}
 },
 flashpoint:{
  offense:{styles:['engage','angle'],objective:'Rotate with your team and take the next point’s entrances early.'},
  defense:{styles:['hold','peel'],objective:'Cover the routes into the point and regroup early for the next rotation.'}
 }
};

export function getSidePlan(hero,side,mapType){
 if(!Object.hasOwn(sidePlans,side))return null;
 const plan=sidePlans[side].find(group=>group.heroes.includes(hero.key));
 const tactics=mapTactics[mapType]?.[side];
 return {
  fit:plan?(tactics&&!tactics.styles.includes(plan.style) ? .5 : 1):0,
  label:plan?.label,
  tip:plan?.tip??(side==='offense'
   ?'Move with your team when an opening appears.'
   :'Start from cover and leave yourself a fallback route.'),
  objective:tactics?.objective
 };
}

function combinedCounterScore(matchup,mapFit,sidePlan,tierRate){
 let score=matchup*.65;
 let weight=.65;
 const useMatchContext=Number.isFinite(tierRate)||Number.isFinite(mapFit?.exact);
 const performance=[
  {rate:mapFit?.exact,weight:.15},{rate:mapFit?.winRate,weight:useMatchContext ? .05 : .25},
  {rate:tierRate,weight:.05}
 ]
  .filter(part=>Number.isFinite(part.rate));
 for(const {rate,weight:partWeight} of performance){
  score+=Math.max(-1,Math.min(1,(rate-50)/8))*partWeight;
  weight+=partWeight;
 }
 if(sidePlan){
  score+=sidePlan.fit*.10;
  weight+=.10;
 }
 return score/weight;
}

const clearEdge=.08;

const hudsonCounters={
 cassidy:'Hold Flashbang for Roughhouse after the umbrella closes.',
 ashe:'Keep a covered rifle angle and use Coach Gun to reopen distance after a dive.',
 brigitte:'Stay near your other support and use Whip Shot as Hudson commits.',
 ana:'Use cover to track his approach and save Sleep Dart for an open angle after Weatherproof.',
 dva:'Peel with Boosters. Use Defense Matrix on handgun fire when he lowers the umbrella.',
 sigma:'Hold a covered lane with your barrier. Save Accretion for an exposed approach.'
};

function mapTypeEvidence({maps,mapType,rank,region,platform,data}){
 const selectedMaps=maps.filter(map=>map.gamemodes.includes(mapType));
 const official=platform==='pc'?data.owtics?.regions?.[region]?.[rank]:null;
 const community=data.community.ranks[rank]?.maps;
 const totals=new Map();
 if(selectedMaps.length<2)return totals;

 for(const {key} of selectedMaps){
  const officialRates=new Map((official?.[key]?.rows??[]).map(([hero,rate])=>[hero,rate]));
  const communityRates=community?.[key]??{};
  const heroes=new Set([...officialRates.keys(),...Object.keys(communityRates)]);
  for(const hero of heroes){
   const rate=blendMapWinRate(officialRates.get(hero),communityRates[hero]?.rate);
   if(rate===null)continue;
   const result=totals.get(hero)??{sum:0,count:0};
   result.sum+=rate;
   result.count++;
   totals.set(hero,result);
  }
 }
 return totals;
}

const labelMapType=type=>type.charAt(0).toUpperCase()+type.slice(1);

export function lookupCounters({
 roster,target,targets=target?[target]:[],rank,role='all',side='any',
 maps=[],mapType='any',map,platform,region,queue,mapStats,tierStats,allies=[],banned=[],data=dataForQueue(queue)
}){
 const names=new Map(roster.map(hero=>[hero.key,hero.name]));
 const selected=[...new Set(targets)].filter(key=>names.has(key)).slice(0,queueRules(queue).size);
 if(!selected.length)return [];
 if(!Object.hasOwn(sideNames,side))side='any';
 const matchups=data.community.ranks[rank]?.matchups;
 const mapEvidence=mapType==='any'?new Map():mapTypeEvidence({maps,mapType,rank,platform,region,data});
 const visibleRoles=role==='all'?Object.keys(roleNames):[role];
 const performance=new Map(map||tierStats?visibleRoles.flatMap(currentRole=>recommend({
  state:{role:currentRole,rank,platform,region,queue,map},heroes:roster,mapStats,tierStats,data
 }).all.map(pick=>[pick.hero.key,pick])):[]);
 const blocked=new Set([...allies,...banned]);
 const candidates=roster.filter(hero=>!blocked.has(hero.key)&&!selected.includes(hero.key)&&visibleRoles.includes(hero.role))
  .map(hero=>{
   const pairs=selected.map(enemy=>({
    name:names.get(enemy),
    ...scoreMatchup(enemy,hero.key,data.counterpick.ratings,matchups,queue)
   }));
   const rated=pairs.filter(pair=>pair.signal!==null);
   const favorable=rated.filter(pair=>pair.signal>clearEdge);
   const unfavorable=rated.filter(pair=>pair.signal<-clearEdge);
   // Unknown pairings add no points. Divide by every selected enemy so sparse data
   // cannot make a hero with one rated matchup look strong against an entire team.
   const signal=rated.reduce((sum,pair)=>sum+pair.signal,0)/selected.length;
   const sidePlan=getSidePlan(hero,side,mapType);
   const rate=mapEvidence.get(hero.key);
   const fit=performance.get(hero.key);
   const average=rate?.count>=2?rate.sum/rate.count:null;
   const mapFit=average!==null||Number.isFinite(fit?.mapRate)?{winRate:average,maps:rate?.count,exact:fit?.mapRate}:null;
   return {
    hero,pairs,favorable,unfavorable,coverage:rated.length,signal,
    priority:combinedCounterScore(signal,mapFit,sidePlan,fit?.tierRate),sidePlan,mapFit,tierRate:fit?.tierRate
   };
  })
  .filter(candidate=>candidate.coverage>0);

 const favorableOverall=candidates.filter(candidate=>candidate.signal>clearEdge);
 if(!favorableOverall.length&&selected.length===1)return [];
 return (favorableOverall.length?favorableOverall:candidates)
  .sort((a,b)=>b.priority-a.priority||b.signal-a.signal||
   b.favorable.length-a.favorable.length||b.coverage-a.coverage||a.hero.name.localeCompare(b.hero.name));
}

function printEvidence({cp,cwScore}){
 const ratings=[];
 if(cp!==null)ratings.push(`CounterPickGG ${cp}/10`);
 if(Number.isFinite(cwScore))ratings.push(`Counterwatch ${cwScore>=0?'+':''}${cwScore.toFixed(1)} index`);
 return ratings.join(' · ')||'No matchup data';
}

function matchupSummary(pick){
 const good=pick.favorable.map(pair=>escape(pair.name)).join(', ');
 const risk=pick.unfavorable.map(pair=>escape(pair.name)).join(', ');
 const notes=[
  good&&`<span><b>Good into</b> ${good}</span>`,
  risk&&`<span><b>Watch out for</b> ${risk}</span>`,
  pick.coverage<pick.pairs.length&&`<span>Data for ${pick.coverage} of ${pick.pairs.length} enemies</span>`
 ].filter(Boolean).join('');
 return `<div class="lookup-breakdown">${notes||'<span>Even matchups in the available data</span>'}</div>
  <details class="lookup-evidence">
   <summary>Matchup ratings</summary>
   ${pick.pairs.map(pair=>`<p><b>${escape(pair.name)}</b> · ${printEvidence(pair)}</p>`).join('')}
  </details>`;
}

export function createCounterLookup({roster,getRank,maps=[],getContext=()=>({}),getMatch=()=>({}),onSideChange=()=>{}}){
 const $=s=>document.querySelector(s);
 const search=$('#lookup-search'),grid=$('#lookup-roster'),role=$('#lookup-role'),side=$('#lookup-side');
 const selection=$('#lookup-selection'),clear=$('#lookup-clear'),mapType=$('#lookup-map-type');
 const types=[...new Set(maps.flatMap(map=>map.gamemodes))].sort();
 mapType.innerHTML='<option id="lookup-map-current" value="auto">Follow selected map</option><option value="any">Any type</option>'+
  types.map(type=>`<option value="${escape(type)}">${escape(labelMapType(type))}</option>`).join('');
 const selected=new Set();
 let matches=[];
 function renderRoster(){
  matches=findLookupHeroes(roster,search.value);
  grid.innerHTML=matches.length?matches.map(hero=>`
   <button class="lookup-hero" type="button" data-lookup-hero="${hero.key}" aria-pressed="${selected.has(hero.key)}">
    <img src="${hero.image}" alt="" loading="lazy"><span>${escape(hero.name)}</span>
   </button>`).join(''):'<p>No matching heroes.</p>';
 }
 function renderResults(){
  const count=selected.size,heading=$('#lookup-target'),note=$('#lookup-side-note');
  const status=$('#lookup-status'),results=$('#lookup-results'),mapNote=$('#lookup-map-note');
  const context=getContext(), match=getMatch();
  const currentMap=maps.find(map=>map.key===context.map);
  const currentType=currentMap?.gamemodes[0];
  const limit=queueRules(context.queue).size;
  $('#lookup-map-current').textContent=currentType?`Selected map type · ${labelMapType(currentType)}`:'Follow selected map';
  const type=mapType.value==='auto'?(currentType??'any'):mapType.value||'any';
  $('#lookup-filters').hidden=!count;
  clear.disabled=!count;
  $('#lookup-count').textContent=`${count} of ${limit} selected`;
  selection.innerHTML=roster.filter(hero=>selected.has(hero.key)).map(hero=>`
   <button type="button" class="lookup-chip" data-lookup-remove="${hero.key}" aria-label="Remove ${escape(hero.name)}">
    <img src="${hero.image}" alt="">${escape(hero.name)} <span aria-hidden="true">×</span>
   </button>`).join('');
  $('#lookup-current').hidden=true;
  $('#lookup-patch-tip').hidden=!selected.has('hudson');
  $('#lookup-patch-tip').textContent=hudsonTactic;
  if(!count){
   heading.textContent='Overall counters';
   note.hidden=true;
   mapNote.hidden=true;
   status.textContent='Select an enemy to see your best options.';
   results.innerHTML='';
   return;
  }
  const rank=getRank();
  const rankName=rank.charAt(0).toUpperCase()+rank.slice(1);
  const sideKey=Object.hasOwn(sideNames,side.value)?side.value:'any';
  const exactMap=mapType.value==='auto'?currentMap:null;
  const counters=lookupCounters({roster,targets:[...selected],rank,role:role.value,side:sideKey,maps,mapType:type,
   platform:context.platform,region:context.region,queue:context.queue,map:exactMap?.key,
   mapStats:match.mapStats,tierStats:match.tierStats,allies:match.allies,banned:match.banned});
  const own=roster.find(hero=>hero.key===match.current);
  if(own){
   const data=dataForQueue(context.queue);
   const pairs=[...selected].map(key=>scoreMatchup(key,own.key,data.counterpick.ratings,data.community.ranks[rank]?.matchups,context.queue));
   const good=pairs.filter(pair=>pair.signal>clearEdge).map(pair=>roster.find(hero=>hero.key===pair.enemy).name);
   const bad=pairs.filter(pair=>pair.signal<-clearEdge).map(pair=>roster.find(hero=>hero.key===pair.enemy).name);
   const backup=counters.find(pick=>pick.hero.role===own.role&&pick.hero.key!==own.key&&pick.signal>clearEdge);
   const known=pairs.filter(pair=>pair.signal!==null).length;
   const average=pairs.reduce((sum,pair)=>sum+(pair.signal??0),0)/pairs.length;
   $('#lookup-current').textContent=[
    `Playing ${own.name} · ${known}/${pairs.length} matchups rated`,
    good.length?`Good into ${good.join(', ')}`:'',
    bad.length?`Watch out for ${bad.join(', ')}`:'',
    backup&&backup.signal-average>.08?`Consider ${backup.hero.name}`:''
   ].filter(Boolean).join(' · ');
   $('#lookup-current').hidden=false;
  }
  const mapLabel=type==='any'?'':labelMapType(type);
  mapNote.hidden=!mapLabel;
  mapNote.textContent=counters.some(pick=>Number.isFinite(pick.mapFit?.exact))
   ?`Map fit uses ${exactMap.name}, ${mapLabel} history and ${rankName} performance.`
   :counters.some(pick=>pick.mapFit)?`Map fit uses average ${mapLabel} win rates at ${rankName}.`
   :`Limited ${mapLabel} data for these picks at ${rankName}. Showing matchup results.`;
  const strong=counters.some(pick=>pick.signal>clearEdge);
  const single=count===1?roster.find(hero=>selected.has(hero.key)):null;
  heading.textContent=single?`Counters to ${single.name}`:`${strong?'Best overall counters':'Closest options'} vs ${count} enemies`;
  note.hidden=sideKey==='any';
  const sideLabel=sideKey==='any'?'':sideNames[sideKey];
  const sideContext=[mapLabel,sideLabel].filter(Boolean).join(' · ');
  note.textContent=sideKey==='any'?'':`${sideContext}. Side fit is based on hero abilities and how you play the objective.`;
  status.textContent=counters.length
   ?`${strong?'':'No clear overall advantage. '}${rankName} · ${queueRules(context.queue).official?'5v5':'pooled 6v6'} Counterwatch and general CounterPickGG ratings.`
   :`No clear ${role.value==='all'?'counter':roleNames[role.value]+' counter'} in the available matchup data.`;
  if(!counters.length&&selected.has('hudson')){
   const available=roster.filter(hero=>hudsonCounters[hero.key]&&(role.value==='all'||hero.role===role.value)&&
    !selected.has(hero.key)&&!match.allies?.includes(hero.key)&&!match.banned?.includes(hero.key));
   const fits=Object.keys(roleNames).flatMap(role=>recommend({
    state:{...context,role},heroes:available,mapStats:match.mapStats,tierStats:match.tierStats
   }).all);
   fits.sort((a,b)=>(b.preScore??-Infinity)-(a.preScore??-Infinity));
   status.textContent='Hudson’s matchup sample is still small. These options use ability interactions and available map and tier performance.';
   results.innerHTML=fits.slice(0,6).map(({hero,primaryMap})=>`
    <li><img src="${hero.image}" alt=""><div class="lookup-pick"><strong>${escape(hero.name)}</strong>
     <small>${hudsonCounters[hero.key]}</small>
     ${primaryMap?`<small>${primaryMap.rate.toFixed(1)}% map WR · ${escape(primaryMap.source)}</small>`:''}
    </div><span class="lookup-role">${roleNames[hero.role]}</span></li>`).join('');
   return;
  }
  results.innerHTML=counters.slice(0,6).map(pick=>{
   const {hero,sidePlan,mapFit}=pick;
   const patch=patchSummary(hero.key,context.queue);
   const breakdown=single?`<small>${printEvidence(pick.pairs[0])}</small>`:matchupSummary(pick);
   return `<li>
    <img src="${hero.image}" alt="">
    <div class="lookup-pick"><strong>${escape(hero.name)}</strong>${breakdown}
    ${Number.isFinite(mapFit?.exact)?`<small class="lookup-map-rate">${mapFit.exact.toFixed(1)}% blended WR · ${escape(exactMap.name)}${Number.isFinite(pick.tierRate)?` · ${pick.tierRate.toFixed(1)}% tier`:''}</small>`:Number.isFinite(mapFit?.winRate)?`<small class="lookup-map-rate">${mapFit.winRate.toFixed(1)}% avg. on ${escape(mapLabel)} · ${mapFit.maps} maps</small>`:''}
    ${selected.has('hudson')&&hudsonCounters[hero.key]?`<small>Vs Hudson · ${hudsonCounters[hero.key]}</small>`:''}
    ${patch?`<small>Season 6 · ${escape(patch)}</small>`:''}
    ${sidePlan?`<p class="lookup-side-tip">${sidePlan.label?`<b>${escape(sidePlan.label)}.</b> `:''}${escape(sidePlan.tip)} ${escape(sidePlan.objective??'')}</p>`:''}</div>
    <span class="lookup-role">${roleNames[hero.role]}</span>
   </li>`;
  }).join('');
 }
 function updateSelection(){
  for(const button of grid.querySelectorAll('[data-lookup-hero]')){
   button.setAttribute('aria-pressed',String(selected.has(button.dataset.lookupHero)));
  }
  renderResults();
 }
 function toggle(key,remove=true){
  if(!roster.some(hero=>hero.key===key))return false;
  if(selected.has(key)){
   if(!remove)return false;
   selected.delete(key);
  }else{
   const limit=queueRules(getContext().queue).size;
   if(selected.size>=limit){
    $('#lookup-status').textContent=`${limit} enemies selected. Remove one to add another.`;
    return false;
   }
   selected.add(key);
  }
  updateSelection();
  return true;
 }
 search.addEventListener('input',renderRoster);
 search.addEventListener('keydown',event=>{
  if(event.isComposing||event.key!=='Enter')return;
  const group=lineupNames(roster,search.value);
  if(group.length){
   event.preventDefault();
   const next=new Set([...selected,...group.map(h=>h.key)]);
   if(next.size>queueRules(getContext().queue).size){
    $('#lookup-status').textContent='Too many enemies. Remove one first.';
    return;
   }
   next.forEach(key=>selected.add(key));
   search.value='';
   renderRoster();renderResults();
   return;
  }
  if(search.value.trim()&&matches.length){
   event.preventDefault();
   if(toggle(matches[0].key,false)){
    search.value='';
    renderRoster();
   }
  }
 });
 grid.addEventListener('click',event=>{
  const button=event.target.closest('[data-lookup-hero]');
  if(button)toggle(button.dataset.lookupHero);
 });
 selection.addEventListener('click',event=>{
  const chip=event.target.closest('[data-lookup-remove]');
  if(!chip)return;
  selected.delete(chip.dataset.lookupRemove);
  updateSelection();
  if(matchMedia('(pointer: fine)').matches)search.focus();
 });
 clear.addEventListener('click',()=>{
  selected.clear();
  search.value='';
  renderRoster();
  renderResults();
  if(matchMedia('(pointer: fine)').matches)search.focus();
 });
 role.addEventListener('change',renderResults);
 side.addEventListener('change',()=>{onSideChange(side.value);renderResults()});
 mapType.addEventListener('change',renderResults);
 return {
  open(){
   const matchSide=getContext().side;
   if(matchSide)side.value=matchSide;
   renderRoster();renderResults();
   if(matchMedia('(pointer: fine)').matches)search.focus();
  },
  refresh(){updateSelection()},
  loadTeam(keys){
   selected.clear();
   keys.forEach(key=>selected.add(key));
   role.value=getContext().role;
   mapType.value='auto';
   search.value='';
  },
  changeQueue(){
   const limit=queueRules(getContext().queue).size;
   [...selected].slice(limit).forEach(key=>selected.delete(key));
   updateSelection();
  }
 };
}
