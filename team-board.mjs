import {competitiveOrder} from './competition.mjs?v=47';
import {lineup,mapOptions} from './lineups.mjs?v=20261227164912';
import {roleNames} from './queues.mjs';
import {escape,passButton,passedStatus} from './recommend-ui.mjs?v=47';
import {recommend,DATA_SOURCES} from './recommend.mjs?v=47';
import {getSidePlan} from './counter-lookup.mjs?v=47';
import {coach,personalPairs,fitsStyle} from './team-fit.mjs?v=20261227164912';

export function planFor({state,catalog,banned,allies,variant,current,replace,enemies,passed=[]}){
 const skipped=passed.filter(key=>key!==current&&!allies.includes(key));
 const team=lineup(state,catalog.heroes,[...banned,...skipped],variant,allies,current,replace);
 const plan=coach(state,catalog.heroes,allies,current,enemies,team.name);
 return {team,plan};
}
export function teamBoard(context){
 const {state,catalog,banned,allies,variant,current,replace,enemies,entries,passed=[]}=context;
 const map=catalog.maps.find(m=>m.key===state.map);
 const {team,plan}=planFor(context);
 const format=state.queue==='5v5'?'5v5':state.queue==='6v6-role'?'6v6 Role':'6v6 Open';
 const name=k=>escape(catalog.heroes.find(h=>h.key===k)?.name||k);
 let picks=[];
 if(enemies.length){
  const results=recommend({state,heroes:catalog.heroes,allies,banned,comp:enemies,
   pool:context.onlyPool,sidePlan:h=>getSidePlan(h,state.side,map.gamemodes[0])});
  picks=competitiveOrder(results.picks,current,state).filter(p=>p.hero.key!==current&&!passed.includes(p.hero.key)).slice(0,3);
 }else if(allies.length)picks=teamSwitches(context);
 const pairs=key=>personalPairs(state,key,allies,entries).map(x=>name(x.ally)+' · '+x.wins+' wins in '+x.n+' games').join(' / ');
 const actual=current&&pairs(current);
 const remaining=team.groups.flatMap(g=>g.members.filter(m=>!m.locked&&m.hero.key!==current).map(m=>m.hero.key));
 const advice=plan.known||enemies.length?`<div class="coach">
 <div><b>${plan.label} · ${plan.known} confirmed</b><p>${plan.play}</p></div>
 <div><b>Team fit</b><p>${plan.warning}</p></div>
 <div><b>${current?name(current):roleNames[state.role]} · Your job</b><p>${plan.you}</p></div>
 </div>
 ${picks.length?`<div class="fit-options"><strong>${current?'Alternatives':'Team picks'}<small>${escape(state.rank)} · ${roleNames[state.role]}</small></strong>${picks.map(p=>{
  const row=p.six||p.record,rate=row?.rate??p.primaryMap?.rate;
  const fit=p.fitGuide||p.fit;
  const gap=fit?.covered[0];
  const reason=!enemies.length?p.reason:gap?(enemies.length?'Cover ':'If ')+name(gap.enemy)+(enemies.length?' for ':' pressures ')+name(gap.ally):
   p.good?.length?'Into '+name(p.good[0].enemy):p.reason||'Map and rank fit';
  return `<div class="pick-actions"><button data-play="${p.hero.key}"><img src="${p.hero.image}" alt=""><span><b>${name(p.hero.key)}</b> ${Number.isFinite(rate)?rate.toFixed(1)+'% '+(row?'pooled 6v6':'map'):'Guide'}<small>${reason}</small></span></button>${passButton(p.hero)}</div>`;
 }).join('')}</div>`:''}
 <details class="fit-source"><summary>Why these picks · ${actual||'Team fit is a tactical estimate'}</summary>
 <p>Season 6 · ${format} · ${escape(state.rank)}. ${state.queue==='5v5'?'OWTICS map and tier results where available.':'Counterwatch tier results pool both queues and all maps.'} Side and team adjustments are tactical. Win rates describe individual heroes and do not predict the benefit of switching. CounterPickGG rates threats at 3/10 or lower for a teammate and replies at 7/10 or higher. ${state.queue==='5v5'?'5v5 uses those matchups after you enter opponents. Before that, ally fit comes from complementary hero abilities.':'Before enemies are known, these are possible threats.'} Only confirmed teammates affect scores. No verified season-specific pro lineups or rank pair rates.</p>
 ${picks.map(p=>`<p>${name(p.hero.key)} · ${pairs(p.hero.key)||'No matching Climb pairs'}${p.six||p.record?' · ≈'+Math.round((p.six||p.record).sample)+' weighted tier matches':''}</p>`).join('')}
 <p>Personal records use Climb games at this rank and queue across maps without a logged swap. One match can count for several allies. These records do not change rankings.</p></details>`:'';
 return `<div class="plan-intro" style="background-image:linear-gradient(90deg,#0c1320ef,#101928ad),url('${map.image}')">
  <small>${escape(map.name)} · ${map.gamemodes[0]}</small>
  <h3>${plan.known>=2?plan.label:team.name} <span>${team.shape}</span></h3>
  ${state.side==='any'?'':`<small>${state.side==='offense'?'Attack':'Defense'}</small>`}
  <p>${team.team?"Set by your teammates · ":plan.known>=2?team.name+" template · ":""}${team.tip}</p>
  ${team.canAlternate===false?'':`<button type="button" data-variant="${1-variant}">Show ${team.other} ↔</button>`}
 </div><div class="plan-body">
 <div class="plan-title"><strong>Team pairings · ${format}${current&&remaining.length?" · Click to add allies":""}</strong><span>${current&&remaining.length?`<button class="confirm-rest" data-confirm-team="${remaining.join(',')}">Confirm all ${remaining.length} remaining</button>`:team.cue||"Click portraits to edit"}</span></div>
 <div class="plan-roles">${team.groups.filter(g=>g.members.length).map(g=>`<div class="plan-role ${g.role}" style="flex-grow:${g.members.length}">
 <small>${roleNames[g.role]}</small><div>${g.members.map(({hero,job,locked})=>{
  const own=hero.key===current;
  const canPlay=!current&&state.role===hero.role&&!locked;
  const quickAdd=current&&!own&&!locked;
  const confirm=!current&&!canPlay&&!locked;
  return `<div class="plan-slot ${locked||own?'confirmed':''}"><button class="plan-hero" type="button" ${canPlay?'data-play':quickAdd?'data-lock':'data-edit-slot'}="${hero.key}" aria-label="${canPlay?'Play':quickAdd?'Add teammate':'Edit'} ${escape(hero.name)}">
   <img src="${hero.image}" alt=""><b>${escape(hero.name)}</b>
   <span>${locked?'Teammate':own?'You':job}</span>
  </button><div class="slot-actions"><button class="edit-slot" ${confirm?"data-lock":"data-edit-slot"}="${hero.key}" aria-label="${confirm?"Confirm teammate":"Change"} ${escape(hero.name)}">${quickAdd?'Change hero':own||locked?'Change':confirm?'✓ Confirm':'Replace'}</button>
   ${own||locked?'':passButton(hero)}</div></div>`;
 }).join('')}</div></div>`).join('')}</div></div>${advice}${passed.length?`<div class="passed-recommendations">${passedStatus(passed.map(key=>catalog.heroes.find(hero=>hero.key===key)))}</div>`:''}`;
}

export function votes(state,catalog,keys,comfort={}){
 const tier=state.queue==='5v5'&&state.platform==='pc'?DATA_SOURCES.owtics.regions[state.region]?.[state.rank]:null;
 return catalog.maps.map(map=>{
  const setup={...state,map:map.key,side:'any'};
  const options=mapOptions(setup,catalog.heroes);
  const template=lineup(setup,catalog.heroes);
  const ranked=keys.map(key=>{
   const style=[template.name,template.other].find(s=>fitsStyle(key,s));
   const fit=options.find(p=>p.hero.key===key)??(style?{score:style===template.name ? .35 : .2,reason:style}:null);
   const rate=tier?.[map.key]?.rows.find(r=>r[0]===key)?.[1];
   const base=tier?.all?.rows.find(r=>r[0]===key)?.[1];
   // Blend toward the all-map rate because the public map samples have no counts.
   const measured=Number.isFinite(rate)&&Number.isFinite(base);
   const baseScore=measured ? .5*rate+.5*base:(tier?-1:fit?.score??-1);
   const adjustment=comfort[key]>=1&&comfort[key]<=5?(comfort[key]-3)*(measured ? .6 : .04):0;
   return {key,rate:measured?rate:null,fit,score:baseScore<0?-1:Math.max(0,baseScore+adjustment)};
  }).sort((a,b)=>b.score-a.score);
  return {map,...ranked[0],imported:tier?.[map.key]?.retrievedAt?.slice(0,10),backup:ranked[1]?.score>=0?ranked[1].key:null};
 }).filter(v=>v.score>=0).sort((a,b)=>b.score-a.score);
}
export function sixCards(state,roster,blocked,pool,all,saveButton,variant,allies,enemies){
 const picks=competitiveOrder(mapOptions(state,roster,blocked,pool,variant,allies,enemies),null,state);
 return {count:picks.length,html:picks.slice(0,all?picks.length:6).map(({hero,record,reason})=>`
  <article class="six-card">
   <img src="${hero.image}" alt="">
   <div><strong>${escape(hero.name)}</strong><p>${reason}</p>
   <small>${record?`${record.rate.toFixed(1)}% pooled 6v6 WR · ≈${Math.round(record.sample)} weighted matches`:'Tactical pick · Limited rank sample'}</small></div>
   <div>${saveButton(hero.key)}<button type="button" class="play-hero" data-play="${hero.key}" aria-label="Play ${escape(hero.name)}">Play</button>${passButton(hero)}</div>
  </article>`).join('')||'<p>No eligible heroes. Check your pool and bans.</p>'};
}

// Before opponents are known, compare legal picks against the confirmed team.
// The side adjustment is a tactical weight. It never changes displayed rates.
export function teamSwitches({state,catalog,banned,allies,current,variant=0,onlyPool=null,passed=[]}){
 const map=catalog.maps.find(m=>m.key===state.map);
 const sidePlan=h=>getSidePlan(h,state.side,map.gamemodes[0]);
 const pool=onlyPool?[...onlyPool,current]:null;
 let options;
 if(state.queue==='5v5'){
  options=recommend({state,heroes:catalog.heroes,allies,banned,pool,sidePlan}).picks;
 }else{
  options=mapOptions(state,catalog.heroes,[...banned,...allies],pool,variant,allies)
   .map(p=>{
    const side=sidePlan(p.hero);
    return {...p,sidePlan:side,score:side ? .9*p.score+.1*side.fit : p.score};
   }).sort((a,b)=>b.score-a.score);
 }
 return competitiveOrder(options,current,state).filter(p=>p.hero.key!==current&&!passed.includes(p.hero.key)).slice(0,3).map(p=>{
  const fit=p.fitGuide||p.fit;
  const gap=fit?.covered[0];
  const ally=catalog.heroes.find(h=>h.key===gap?.ally);
  const enemy=catalog.heroes.find(h=>h.key===gap?.enemy);
  const reason=fit?.link||p.sidePlan?.label||(ally&&enemy?'If '+enemy.name+' pressures '+ally.name:p.reason||'Map and rank fit');
  const rate=p.record?.rate??p.primaryMap?.rate;
  const stat=Number.isFinite(rate)?rate.toFixed(1)+'% '+(p.record?'pooled 6v6':'map')+' WR':'Tactics only';
  return {...p,reason,stat};
 });
}

export function switchStrip(context){
 const {state,catalog}=context;
 const picks=teamSwitches(context);
 const map=catalog.maps.find(m=>m.key===state.map);
 const side={offense:'Attack',defense:'Defense',any:'Any side'}[state.side]||'Any side';
 const rank=state.rank[0].toUpperCase()+state.rank.slice(1);
 return `<div class="swap-title"><strong>Team switches</strong><span>${escape(map.name)} · ${side} · ${rank}</span></div>
  ${picks.length?`<div class="swap-list">${picks.map(p=>`<div class="pick-actions"><button type="button" data-play="${p.hero.key}" aria-label="Switch to ${escape(p.hero.name)}">
   <img src="${p.hero.image}" alt=""><strong>${escape(p.hero.name)}</strong>
   <small>${escape(p.reason)} · ${p.stat}</small></button>${passButton(p.hero)}</div>`).join('')}</div>`:
  '<small>No eligible alternatives. Check the pool, bans and rank filters.</small>'}`;
}
