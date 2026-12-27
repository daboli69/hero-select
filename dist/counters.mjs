import {pastSwitches,personalNote} from './review.mjs?v=49';
import {stableChoice,fightRead} from './fight-read.mjs?v=49';
import {bookHTML} from "./playbook.mjs?v=49";
import {competitiveOrder,execution,seasonGames,readLocal} from './competition.mjs?v=47';
import {renderPairs,signalCheck} from './pair-view.mjs?v=47';
import {createFight,tune,capabilities} from './fight.mjs?v=49';
import {sixRecord,mapOptions} from './lineups.mjs?v=20261227164912';
import {recommend} from './recommend.mjs?v=47';
import {findLookupHeroes,getSidePlan,lineupNames} from './counter-lookup.mjs?v=47';
import {metricBoxes,evidence,passButton} from './recommend-ui.mjs?v=47';
import {hudsonTactic} from './season.mjs?v=45';
import {queueRules,slotLabel} from './queues.mjs';
import {torbContext,turretTip} from './torb.mjs?v=47';
import counterpickData from './counterpick-data.mjs?v=20261227164912';
// Curated ability interactions. These weights express tactical judgment, not measured odds.
export const SLOT_ROLES=['tank','damage','damage','support','support'];
export const SLOT_NAMES=['Tank','DPS 1','DPS 2','Support 1','Support 2'];
const groups={
 air:['pharah','echo','mercy','jetpack-cat'],
 dive:['doomfist','dva','winston','wrecking-ball','genji','tracer','reaper','venture','vendetta','hudson'],
 close:['reinhardt','ramattra','zarya','junker-queen','mei','symmetra','reaper','venture','vendetta','winston'],
 barrier:['reinhardt','sigma','ramattra','winston'],
 sustain:['roadhog','mauga','mercy','moira','lifeweaver'],
 debuff:['ana','junker-queen','ashe','mei'],
 burst:['roadhog','junkrat','hanzo','widowmaker','bastion'],
 backline:['ana','zenyatta','widowmaker','hanzo','baptiste','illari'],
 absorb:['dva','sigma'], reflect:['genji'], turrets:['torbjorn','symmetra','illari'],
 rifle:['soldier-76','sojourn','cassidy','ashe','bastion','baptiste','orisa'],
 sniper:['widowmaker','hanzo','ashe'], beam:['symmetra','mei','moira','zarya']
};
const rule=(keys,weight,text)=>({keys:Array.isArray(keys)?keys:groups[keys],weight,text});
const models={
 'soldier-76':{good:[rule('air',3,'Use sustained rifle fire to pressure airborne targets.'),rule('close',1,'Sprint between covered angles to keep close-range enemies at a distance.'),rule('turrets',1,'Clear exposed deployables from a safe firing angle.')],bad:[rule('absorb',2,'Matrix or Grasp can deny your firing window; wait for it to end.'),rule('sniper',2,'Avoid a stationary long-range duel with their snipers.')]},
 ashe:{good:[rule('air',3,'Use scoped rifle shots to contest exposed airborne targets.'),rule('close',1,'Keep range and use Coach Gun to create space.')],bad:[rule('dive',2,'Divers can force you off your angle; save Coach Gun for escape.'),rule('absorb',1,'Dynamite and rifle shots can be denied by defensive cooldowns.')]},
 cassidy:{good:[rule('dive',3,'Hold Flashbang for an enemy committing into close range.'),rule('air',2,'Use accurate revolver fire when airborne targets enter effective range.')],bad:[rule('sniper',2,'Long sightlines favor their snipers; use cover and shorter angles.'),rule('barrier',1,'A barrier can deny your direct damage; find a safe side angle.')]},
 widowmaker:{good:[rule('air',3,'Use a covered sniper angle to threaten exposed airborne targets.'),rule('backline',2,'Pressure exposed backline sightlines without walking into their team.')],bad:[rule('dive',3,'Dive pressure can collapse your angle; plan a grapple exit.'),rule('barrier',1,'Barriers can block your sightline; reposition instead of shooting the shield.')]},
 mei:{good:[rule('close',3,'Use Ice Wall to separate a committed frontliner from their team.'),rule('absorb',2,'Your primary spray offers pressure through projectile-denial windows.'),rule('reflect',2,'Primary spray avoids feeding Deflect with projectiles.')],bad:[rule('air',2,'Your strongest close-range tools struggle to reach airborne targets.'),rule('sniper',1,'Cross open sightlines behind cover; avoid long-range duels.')]},
 symmetra:{good:[rule('barrier',3,'Use beam pressure on barriers when you can do so safely.'),rule('absorb',2,'Your primary beam is not a projectile for Matrix or Grasp to absorb.'),rule('reflect',2,'Your primary beam can pressure Genji through Deflect.')],bad:[rule('air',3,'Airborne targets can stay outside your primary beam range.'),rule('sniper',2,'Closing distance through a long sightline is risky.')]},
 torbjorn:{good:[rule('dive',3,'Place your turret to cover your backline and split a diver’s attention.')],bad:[rule('air',1,'An exposed turret is easy to pressure from the air.'),rule('sniper',1,'Keep your turret out of free long-range sightlines.')]},
 reaper:{good:[rule(['winston','roadhog','mauga'],3,'Use close-range shotgun pressure when the tank commits into your space.'),rule('backline',1,'Approach from cover and keep Wraith Form for your exit.')],bad:[rule('air',3,'Your shotguns offer little pressure against distant airborne targets.'),rule('sniper',2,'Do not cross a long open angle to reach their backline.')]},
 bastion:{good:[rule('barrier',3,'Use Assault form to force a barrier down during your team’s push.'),rule(['roadhog','mauga'],2,'Punish a large tank caught in the open during your Assault window.')],bad:[rule('absorb',3,'Matrix or Grasp can consume much of your Assault window.'),rule('reflect',2,'Stop firing into Deflect.'),rule('sniper',1,'Use hard cover between firing windows.')]},
 hanzo:{good:[rule('barrier',2,'Use Storm Arrows to help break a barrier during a coordinated push.'),rule('turrets',2,'Clear exposed deployables from range.')],bad:[rule('dive',2,'Keep a climb or lunge route ready for dive pressure.')]},
 tracer:{good:[rule('backline',3,'Pressure their backline from a side angle after your team engages.')],bad:[rule('turrets',2,'Turrets reveal and pressure your approach; clear them first.'),rule(['cassidy','brigitte'],3,'Respect close-range control and knockback; bait those cooldowns first.')]},
 genji:{good:[rule('rifle',2,'Use Deflect to cover an approach against their primary fire, then leave before it expires.'),rule('backline',3,'Use vertical angles to pressure the backline after defensive cooldowns are spent.')],bad:[rule('beam',3,'Their beams or spray bypass your projectile Deflect.'),rule(['brigitte','cassidy'],2,'Close-range control makes a direct engage dangerous.')]},
 ana:{good:[rule(['orisa','hazard'],2,'Use Biotic Grenade to deny healing when your team is focusing their tank.'),rule('sustain',3,'Use Biotic Grenade to deny healing during a coordinated focus fire.'),rule(['roadhog','mauga','doomfist','wrecking-ball'],2,'Keep Sleep Dart ready for a committed tank or a channelled threat.')],bad:[rule('dive',2,'You have no movement escape; position near cover and a teammate.'),rule(['kiriko'],2,'Suzu can cleanse anti-heal; track it before using Grenade.')]},
 kiriko:{good:[rule('debuff',3,'Save Protection Suzu to cleanse anti-heal, burning or slows.'),rule('dive',1,'Keep an ally in Swift Step range to escape a committed dive.')],bad:[rule('burst',1,'Suzu timing matters: it cannot rescue an ally after they have already died.')]},
 brigitte:{good:[rule('dive',3,'Stay near your other support and use Whip Shot to disrupt a diving enemy.')],bad:[rule('air',3,'Your melee tools cannot reliably contest airborne pressure.'),rule('sniper',2,'Avoid exposing your small shield to a long-range firing lane.')]},
 baptiste:{good:[rule('air',2,'Use burst rifle fire to help your DPS contest airborne targets.'),rule('burst',3,'Place Immortality Field behind cover before lethal burst lands.')],bad:[rule('dive',1,'Exo Boots create space, but do not leave your escape route open.'),rule('debuff',1,'Immortality Field prevents death but does not cleanse anti-heal or restore blocked healing.')]},
 lucio:{good:[rule('close',3,'Use speed to move your team out of a close-range engagement.'),rule('dive',2,'Use Soundwave to peel a diver and wall ride toward cover.')],bad:[rule('air',1,'Your projectiles are unreliable at contesting distant flying targets.')]},
 moira:{good:[rule('dive',2,'Save Fade for an escape when a diver commits to you.'),rule('reflect',2,'Biotic Grasp offers damage pressure without firing projectiles into Deflect.')],bad:[rule('air',2,'Your kit offers limited pressure on distant airborne targets.'),rule('debuff',2,'Anti-heal can deny your healing; Fade saves you, not affected teammates.')]},
 lifeweaver:{good:[rule('burst',2,'Use Life Grip to pull a threatened ally to a safe position before lethal damage.'),rule('close',2,'Use Petal Platform and Life Grip to create distance from a committed front line.')],bad:[rule('dive',1,'Protect your own escape route while you help an ally reposition.')]},
 juno:{good:[rule('close',2,'Use Hyper Ring to help your team move out of short-range pressure.')],bad:[rule('sniper',2,'Hovering in an open sightline makes you an exposed target.')]},
 mercy:{good:[rule('air',1,'Damage boost a teammate who can contest the air; this needs an appropriate ally pick.')],bad:[rule('dive',2,'You need safe Guardian Angel targets when divers reach your backline.'),rule('sniper',2,'Keep your flight path out of enemy sniper sightlines.')]}
};
const known=new Set(Object.values(groups).flat().concat(...Object.values(models).flatMap(m=>[...m.good,...m.bad].flatMap(r=>r.keys))));
export function normalizeComp(value,roster,queue){
 const rules=queueRules(queue);
 const comp=rules.roles.map(()=>null);
 if(Array.isArray(value)){
  value.slice(0,rules.size).forEach((key,index)=>{
   if(key)comp[index]=selectEnemy(comp,index,key,roster,queue)[index];
  });
 }
 return comp;
}
export function selectEnemy(comp,slot,key,roster,queue){
 const {roles,limits,size}=queueRules(queue);
 const next=comp.slice();
 if(!Number.isInteger(slot)||slot<0||slot>=size)return next;
 if(key===null){next[slot]=null;return next}
 const hero=roster.find(h=>h.key===key);
 if(!hero||roles[slot]&&hero.role!==roles[slot])return next;
 const other=comp.filter((_,index)=>index!==slot);
 if(other.includes(key)||other.filter(k=>roster.find(h=>h.key===k)?.role===hero.role).length>=limits[hero.role])return next;
 next[slot]=key;
 return next;
}
export function getCounters({comp,heroes,role,stats=[],pool=null}){const enemies=[...new Set(comp.filter(Boolean))],uncovered=enemies.filter(k=>!known.has(k));const picks=heroes.filter(h=>h.role===role&&models[h.key]&&(!pool||pool.includes(h.key))).map(h=>{const model=models[h.key];const benefits=model.good.map(r=>({...r,enemies:enemies.filter(k=>r.keys.includes(k))})).filter(r=>r.enemies.length);const risks=model.bad.map(r=>({...r,enemies:enemies.filter(k=>r.keys.includes(k))})).filter(r=>r.enemies.length);const score=benefits.reduce((n,r)=>n+r.weight*r.enemies.length,0)-risks.reduce((n,r)=>n+r.weight*r.enemies.length,0);return {hero:h,benefits,risks,score,coverage:new Set(benefits.flatMap(r=>r.enemies)).size,stat:stats?.find(x=>x.hero===h.key)}}).filter(p=>p.benefits.length&&p.score>0).sort((a,b)=>b.score-a.score||b.coverage-a.coverage||(b.stat?.winrate??-1)-(a.stat?.winrate??-1)||a.hero.name.localeCompare(b.hero.name));return {picks,uncovered,knownCount:enemies.length-uncovered.length}}
export function getSourcedCounters({comp,heroes,role,stats=[],pool=null,data=counterpickData}) {
 const enemies=[...new Set(comp.filter(Boolean))];
 const eligible=heroes.filter(h=>h.role===role&&(!pool||pool.includes(h.key)));
 const uncovered=enemies.filter(k=>!eligible.some(h=>Number.isFinite(data.ratings[k]?.[h.key])));
 const picks=eligible.map(h=>{
  const pairs=enemies.map(k=>({enemy:k,rating:k===h.key?5:data.ratings[k]?.[h.key]}));
  const rated=pairs.filter(p=>Number.isFinite(p.rating));
  const benefits=rated.filter(p=>p.rating>5).sort((a,b)=>b.rating-a.rating).map(p=>({enemies:[p.enemy],rating:p.rating,text:models[h.key]?.good.find(r=>r.keys.includes(p.enemy))?.text||'Listed as a favorable matchup by CounterPickGG. Use the source link for the matchup explanation.'}));
  const risks=rated.filter(p=>p.rating<5).sort((a,b)=>a.rating-b.rating).map(p=>({enemies:[p.enemy],rating:p.rating,text:models[h.key]?.bad.find(r=>r.keys.includes(p.enemy))?.text||'CounterPickGG rates this enemy matchup as unfavorable. Avoid a direct duel without a team advantage.'}));
  return {hero:h,score:rated.reduce((n,p)=>n+p.rating-5,0),benefits,risks,coverage:benefits.length,ratedCount:rated.length,missing:pairs.filter(p=>!Number.isFinite(p.rating)).map(p=>p.enemy),stat:stats?.find(x=>x.hero===h.key)};
 }).filter(p=>p.benefits.length&&p.score>0).sort((a,b)=>b.score-a.score||b.coverage-a.coverage||b.ratedCount-a.ratedCount||(b.stat?.winrate??-1)-(a.stat?.winrate??-1)||a.hero.name.localeCompare(b.hero.name));
 return {picks,uncovered,knownCount:enemies.length-uncovered.length};
}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function createCounterPanel({
 catalog,getState,getStats,getTierStats=()=>[],getPool,onSave,getBanned=()=>[],
 getPassed=()=>[],getProtected=()=>[],onContextChange=()=>{},onNewMatch=()=>{},onSideChange=()=>{}
}){
 const roster=catalog.enemyHeroes||catalog.heroes;
 const $=s=>document.querySelector(s);
 const byKey=new Map(roster.map(h=>[h.key,h]));
 const hero=key=>byKey.get(key);
 const normalizeName=name=>name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
 const roleName=role=>({tank:'Tank',damage:'DPS',support:'Support'})[role];
 const read=(key,fallback)=>{try{return JSON.parse(sessionStorage.getItem(key))??fallback}catch{return fallback}};
 const rules=()=>queueRules(getState().queue);
 const storageKey=(field)=>'hs-'+field+(rules().official?'':':'+getState().queue);
 const quickSearch=$('#enemy-quick-search');
 quickSearch.setAttribute('role','combobox');
 quickSearch.setAttribute('aria-autocomplete','list');
 $('#quick-enemy-options').setAttribute('role','listbox');
 $('#quick-enemy-options').setAttribute('aria-label','Available enemy heroes');
 let previousEnemies=null,current,comp,allies,quickSlot=null,quickMatches=[],activeQuickMatch=-1;
 function clearQuickSearch(){
  quickSlot=null;
  quickSearch.value='';
 }
 function changeEnemies(next){
  previousEnemies=comp.slice();
  comp=next;
 }
 function restore(){
  previousEnemies=null;
  clearQuickSearch();
  current=read(storageKey('current'),{});
  comp=normalizeComp(read(storageKey('enemies'),[]),roster,getState().queue);
  const stored=read(storageKey('allies'),[]);
  allies=Array.isArray(stored)?[...new Set(stored.filter(key=>hero(key)))].slice(0,rules().size-1):[];
 }
 restore();
 let picker='enemy',active=null,compact=true,focusedMatch=false,fitMarkup='',lastMenu='';
 const getAllies=()=>{
  const capacity={...rules().limits};
  capacity[getState().role]--;
  return allies.filter(key=>{
   const role=hero(key).role;
   if(getBanned().includes(key)||key===getCurrent()||capacity[role]<=0)return false;
   capacity[role]--;
   return true;
  });
 };
 function getCurrent(){
  const key=current[getState().role];
  return catalog.heroes.some(h=>h.key===key&&h.role===getState().role)&&!getBanned().includes(key)?key:null;
 }
 function save(){
  try{
   sessionStorage.setItem(storageKey('enemies'),JSON.stringify(comp));
   sessionStorage.setItem(storageKey('allies'),JSON.stringify(allies));
   sessionStorage.setItem(storageKey('current'),JSON.stringify(current));
  }catch{}
 }
 function slots(){
  return comp.map((key,index)=>`<button class="enemy-slot ${key?'filled':''}" data-enemy-slot="${index}" aria-label="${escape(slotLabel(getState().queue,index))} · ${key?escape(hero(key).name)+', change hero':'choose hero'}">${key?`<img src="${hero(key).image}" alt=""><strong>${escape(hero(key).name)}</strong>`:`<span class="slot-plus">+</span><strong>${escape(slotLabel(getState().queue,index))}</strong>`}</button>`).join('');
 }
 function allyChips(teammates){
  return teammates.map(key=>`<button class="match-chip" data-ally-key="${key}" aria-label="Change teammate ${escape(hero(key).name)}"><img src="${hero(key).image}" alt="">${escape(hero(key).name)}</button>`).join('');
 }
 function allyNotes(p){
  const good=p.allyKnown.filter(pair=>pair.lift>=.5).sort((a,b)=>b.lift-a.lift)[0];
  const weak=p.allyKnown.filter(pair=>pair.lift<=-.5).sort((a,b)=>a.lift-b.lift)[0];
  if(!p.allyPairs.length)return 'Add a teammate to check pair fit.';
  const gap=p.fitGuide?.covered[0];
  if(gap)return 'Covers '+hero(gap.ally).name+' against '+hero(gap.enemy).name+' · Guide';
  if(p.fitGuide?.link)return p.fitGuide.link+' · Tactical fit';
  if(!p.allyKnown.length)return 'Limited pair data for these teammates.';
  const notes=[good&&`Pairs well with ${hero(good.ally).name}`,weak&&`Weaker pairing with ${hero(weak.ally).name}`].filter(Boolean);
  return notes.join(' · ')||'No clear edge with these teammates.';
 }
 function teamReason(pick){
  const fit=pick?.fitGuide;
  const gap=fit?.covered[0];
  if(gap)return 'Covers '+hero(gap.ally).name+' against '+hero(gap.enemy).name;
  return fit?.link||'';
 }
 function ratedPairs(pick){
  return pick.pairs.filter(pair=>pair.enemy!==pick.hero.key&&pair.signal!==null);
 }
 function enemyNotes(pick){
  const favorable=pick.good[0],risk=pick.bad[0];
  if(favorable&&risk)return `Good into ${hero(favorable.enemy).name} · Watch ${hero(risk.enemy).name}`;
  if(favorable)return `Good into ${hero(favorable.enemy).name}`;
  if(risk)return `Watch ${hero(risk.enemy).name}`;
  return ratedPairs(pick).length?'Even in the rated matchups':'Ranked by map and tier fit';
 }
 function nextFightTip(pick,enemies){
  const key=pick.hero.key;
  const model=models[key];
  const threats=[...pick.bad.map(pair=>pair.enemy),...enemies];
  if(enemies.includes('hudson')&&!ratedPairs(pick).some(pair=>pair.enemy==='hudson')){
   return hudsonTactic;
  }
  const tactic=threats.map(enemy=>model?.bad.find(rule=>rule.keys.includes(enemy))).find(Boolean)
   ??model?.good.find(rule=>enemies.some(enemy=>rule.keys.includes(enemy)));
  if(key==='torbjorn'&&torbContext(getState())){
   if(enemies.some(enemy=>groups.air.includes(enemy)))return 'Hold a covered corner. Let the turret catch their landing or doorway approach.';
   if(enemies.includes('sigma'))return 'Play a covered side angle. Save Overload for when Sigma pushes past cover.';
   return 'Set the turret on the route into your supports and fight from a different angle.';
  }
  return tactic?.text??pick.sidePlan?.objective??'Start the next fight near cover and keep a route back to your team.';
 }
 function renderFit(result,own,comparison,enemies,usingPool){
  const fit=$('#current-fit');
  const pick=comparison.current;
  if(pick&&!enemies.length&&pick.allyPairs.length)pick.six=sixRecord(getState(),pick.hero.key);
  fit.hidden=!own||!pick;
  if(fit.hidden){
   if(fitMarkup){
    fitMarkup='';
    fit.innerHTML='';
    $('#match-verdict').textContent='';
   }
   return;
  }

  const rated=ratedPairs(pick);
  const alternative=comparison.best;
  const shared=alternative? ratedPairs(alternative).flatMap(pair=>{
   const current=rated.find(ownPair=>ownPair.enemy===pair.enemy);
   return current?[{enemy:pair.enemy,gain:pair.signal-current.signal}]:[];
  }):[];
  const action=enemies.length&&!shared.length?'limited':comparison.action;
  let headline=!enemies.length?`Playing ${own.name}`
   :action==='consider'?`Consider ${alternative.hero.name}`:`Stay on ${own.name}`;
  let reason=pick.allyPairs.length?'Team and side fit are tactical. Add enemies to check counters.':'Add a spotted enemy for a stay or swap check.';
  if(enemies.length&&action==='consider'){
   const edge=shared.find(p=>p.enemy===context.priority&&p.gain>.08)||shared.sort((a,b)=>b.gain-a.gain)[0];
   reason=edge.gain>.08?`Better rated against ${hero(edge.enemy).name}.`
    :`Better overall fit with ${hero(edge.enemy).name} spotted.`;
  }else if(enemies.length){
   reason=nextFightTip(pick,enemies);
  }
  if(enemies.length&&action==='consider'&&context.problem&&alternative.reasons.includes(context.problem[1])&&!pick.reasons.includes(context.problem[1])){
   reason='Helps with '+context.problem[1].toLowerCase()+' against this lineup.';
  }
  const target=action==='consider'?alternative:pick;
  const check=signalCheck(target,context.priority);
  const cover=capabilities(getAllies(),enemies,context).find(j=>j.relevant&&j.providers.length&&j.key==='air');
  if(action!=='consider'&&cover&&enemies.some(k=>k==='pharah'||k==='echo')&&own.key==='torbjorn')reason=hero(cover.providers[0]).name+' can contest air. Cover your supports and watch the flank.';
  const last=context.phase?.[1]==='touch'||context.problem?.[0]==='touch';
  const charge=context.ultimate==='near'?'Ult 80–99%':'Ult ready';
  const later=comparison.later;
  if(enemies.length&&context.ultimate){
   if(action==='consider')reason=(last?'Swap only if you can get back. ':charge+' · ')+reason;
   else if(later&&!last)reason=charge+' · Look for value, then reassess '+later.name+'.';
   else if(last)reason='Keep a touch available. '+(context.ultimate==='ready'?'Use ult if it secures the fight.':'Don’t wait for ult.');
  }else if(last&&action==='consider')reason='Only if you can get back. '+reason;
  const grade=action==='limited'||action==='unknown'||check.label!=='Signals agree'?'Uncertain':
   action!=='consider'?'Stay':comparison.close||comparison.delta<.26||shared.length<2||check.count<2||context.ultimate||last?'Close alternatives':'Clear upgrade';
  if(enemies.length&&action!=='consider'&&(pick.bad.length||context.problem))headline='Stay on '+own.name+' · Adjust';

  const factors=[action==='consider'?execution(target.hero.key).level+' · '+execution(target.hero.key).task:'',context.priority?'Focus '+hero(context.priority).name:'',...(target.reasons||[]),context.ultimate?charge:''].filter(Boolean);
  if(!enemies.length&&(context.problem||context.phase||context.zone))reason='Tactical options below · add an enemy for a matchup check.';
  const poolNote=(usingPool&&enemies.length?' · Practice pool':'')+(pick.six?' · Pooled 6v6':pick.tactical?' · Guide only':'');
  const marked=context.priority||(enemies.length===1?enemies[0]:null);
  const note=marked&&action==='consider'?personalNote(seasonGames(getState()),own.key,alternative.hero.key,marked):'';
  const coverage=enemies.length?`<p>${rated.length} of ${enemies.length} enemies rated for ${escape(own.name)}${poolNote}${note?' · '+escape(note)+' vs '+escape(hero(marked).name):''}</p>`:'';
  const badge=enemies.length?`<button class="check-badge" data-check type="button">${grade} · ${check.label}${check.conflict?' · '+escape(hero(check.conflict).name):''} ↗</button>`:'';
  const message=`${action==="consider"?"Playing "+own.name+". ":""}${headline}. ${enemies.length?grade+'. ':''}${reason}${enemies.length?' Spotted '+enemies.map(key=>hero(key).name).join(', ')+'.':''}`;
  const status=$('#match-verdict');
  if(status.textContent!==message)status.textContent=message;
  const swap=enemies.length&&action==='consider'?alternative.hero:null;
  const team=swap?teamReason(alternative):'';
  const decision=!enemies.length?'ready':swap?'swap':'stay';
  const nextMarkup=`<div class="fit-hero" data-decision="${decision}"><img src="${(swap||own).image}" alt=""><div><strong>${escape(headline)}</strong><p>${escape(reason)}</p>${team?`<p class="verdict-team">${escape(team)}</p>`:''}${coverage}${badge}${factors.length?`<p class="factors">${escape(factors.join(' · '))}</p>`:''}</div></div>
   ${swap?`<div class="verdict-actions"><button class="accept-swap" type="button" data-play="${swap.key}">I switched to ${escape(swap.name)}</button>${passButton(swap)}</div>`:''}
   ${metricBoxes(action==='consider'?alternative:pick)}${!context.phase||context.phase[0]==='A · Hotel'?turretTip(getState(),own.key):''}${evidence(action==='consider'?alternative:pick,result.sourceDates)}`;
  if(fitMarkup===nextMarkup)return;
  fitMarkup=nextMarkup;

  const opened=new Set([...fit.querySelectorAll('details[open]')].map(detail=>detail.className));
  const focused=document.activeElement;
  const focusedDetail=fit.contains(focused)?focused.closest('details')?.className:null;
  fit.innerHTML=fitMarkup;
  for(const detail of fit.querySelectorAll('details')){
   detail.open=opened.has(detail.className);
   if(detail.className===focusedDetail)detail.querySelector('summary').focus({preventScroll:true});
  }
 }
 function quickCandidate(candidate,slot=quickSlot,team=comp){
  const next=team.slice();
  if(slot!==null)next[slot]=null;
  const role=slot===null?null:rules().roles[slot];
  const index=slot!==null&&(!role||role===candidate.role)?slot:openSlot(candidate.role,next);
  const updated=selectEnemy(next,index,candidate.key,roster,getState().queue);
  return updated[index]===candidate.key&&!getBanned().includes(candidate.key)?updated:null;
 }
 function highlightQuickMatch(index){
  const total=Math.min(6,quickMatches.length);
  const before=quickMatches[activeQuickMatch];
  if(before)$('#quick-option-'+before.key).setAttribute('aria-selected','false');
  activeQuickMatch=index;
  if(index<0||index>=total){
   quickSearch.removeAttribute('aria-activedescendant');
   return;
  }
  const id='quick-option-'+quickMatches[index].key;
  const option=$('#'+id);
  option.setAttribute('aria-selected','true');
  quickSearch.setAttribute('aria-activedescendant',id);
  option.scrollIntoView({block:'nearest'});
 }
 function batchEnemies(){
  if(quickSlot!==null)return [];
  return lineupNames(roster,quickSearch.value);
 }
 function submitGroup(group){
  let next=comp;
  for(const h of group){
   if(next.includes(h.key))continue;
   next=quickCandidate(h,null,next);
   if(!next){
    const status=$('#quick-enemy-status');
    status.hidden=false;
    status.textContent='Cannot add '+h.name+'. Check bans and open slots. No changes made.';
    return;
   }
  }
  if(next!==comp)changeEnemies(next);
  clearQuickSearch();save();render();revealVerdict();
 }
 const desk=$('#desk-roster');
 const deskHeroes=['tank','damage','support'].map(role=>({
  role,heroes:roster.filter(h=>h.role===role).sort((a,b)=>a.name.localeCompare(b.name))
 }));
 // One portrait grid serves both teams. The mode decides which side a click edits.
 let deskMode='enemy';
 desk.innerHTML=`<div class="desk-mode"><button class="outline-button" id="pair-stats" hidden>Compare matchups ↗</button><strong id="desk-hint">Click the enemy causing trouble</strong>
  <div class="desk-switch" role="group" aria-label="Portrait clicks edit">
   <button type="button" data-desk-mode="enemy" aria-pressed="true">Enemies</button>
   <button type="button" data-desk-mode="ally" aria-pressed="false">Teammates <span id="desk-ally-count"></span><kbd class="team-key">T</kbd></button>
  </div></div>`+deskHeroes.map(({role,heroes})=>`
  <div class="desk-role"><span>${roleName(role)}</span><div>${heroes.map(h=>`
   <button type="button" data-desk-hero="${h.key}" aria-label="${escape(h.name)}">
    <img src="${h.image}" alt=""><span class="portrait-name" aria-hidden="true">${escape(h.name)}</span>
   </button>`).join('')}</div></div>`).join('');
 const desktop=globalThis.matchMedia?.('(min-width: 920px)');
 function placeDeskControls(){
  const controls=$('#live-controls');
  if(desktop?.matches&&$('#fight-check').prepend){
   $('#fight-check').prepend(controls);
  }else if(controls.parentElement!==$('.decision-desk')){
   $('#perk-panel').before?.(controls);
  }
 }
 placeDeskControls();
 desktop?.addEventListener?.('change',placeDeskControls);
 // With one tank slot the outgoing enemy is unambiguous. Never guess between two.
 function directTankSlot(key){
  return quickSlot===null&&getState().queue==='5v5'&&hero(key)?.role==='tank'&&comp[0]&&!comp.includes(key)?0:quickSlot;
 }
 const portraits=[...(desk.querySelectorAll?.('[data-desk-hero]')??[])];
 // A single Tab stop keeps the verdict and swap actions within keyboard reach.
 let cursor;
 function moveCursor(button){
  if(cursor===button)return;
  if(cursor)cursor.tabIndex=-1;
  cursor=button;
  if(cursor)cursor.tabIndex=0;
 }
 for(const button of portraits)button.tabIndex=-1;
 desk.addEventListener?.('focusin',event=>moveCursor(event.target.closest('[data-desk-hero]')));
 desk.onkeydown=event=>{
  if(!cursor||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
  event.preventDefault();
  const enabled=portraits.filter(button=>!button.disabled);
  const i=enabled.indexOf(cursor);
  const direction=event.key==='ArrowUp'?-1:1;
  let target;
  if(event.key==='Home')target=enabled[0];
  else if(event.key==='End')target=enabled.at(-1);
  else if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
   target=enabled[(i+(event.key==='ArrowLeft'?-1:1)+enabled.length)%enabled.length];
  }else{
   const origin=cursor.getBoundingClientRect();
   let nearest=Infinity;
   for(const button of enabled){
    const box=button.getBoundingClientRect(),dy=direction*(box.top-origin.top);
    if(dy<1)continue;
    const distance=dy*1000+Math.abs(box.left-origin.left);
    if(distance<nearest){nearest=distance;target=button}
   }
  }
  target?.focus();
 };
 function syncPortraits(){
  for(const button of portraits){
   const key=button.dataset.deskHero;
   const picked=comp.includes(key);
   const slot=directTankSlot(key);
   const disabled=quickSlot===null&&picked?false:!quickCandidate(hero(key),slot);
   if(button.getAttribute('aria-pressed')!==String(picked))button.setAttribute('aria-pressed',String(picked));
   if(button.disabled!==disabled)button.disabled=disabled;
   const label=slot!==null&&comp[slot]&&!disabled?'Replace '+hero(comp[slot]).name+' with '+hero(key).name:hero(key).name;
   if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
  }
  if(!cursor||cursor.disabled)moveCursor(portraits.find(b=>!b.disabled));
 }
 function canAddAlly(key){
  const h=hero(key),teammates=getAllies();
  if(!h||getBanned().includes(key)||key===getCurrent()||teammates.length>=rules().size-1)return false;
  const limit=rules().limits[h.role]-(h.role===getState().role?1:0);
  return teammates.filter(k=>hero(k).role===h.role).length<limit;
 }
 function syncAllyPortraits(){
  const teammates=getAllies();
  for(const button of portraits){
   const key=button.dataset.deskHero,picked=teammates.includes(key);
   const disabled=!picked&&!canAddAlly(key);
   button.setAttribute('aria-pressed',String(picked));
   if(button.disabled!==disabled)button.disabled=disabled;
   const label=(picked?'Remove teammate ':'Add teammate ')+hero(key).name;
   if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
  }
  if(!cursor||cursor.disabled)moveCursor(portraits.find(b=>!b.disabled));
 }
 function setDeskMode(mode){
  deskMode=mode==='ally'?'ally':'enemy';
  desk.classList?.toggle('ally-mode',deskMode==='ally');
  for(const b of desk.querySelectorAll?.('[data-desk-mode]')??[])b.setAttribute('aria-pressed',String(b.dataset.deskMode===deskMode));
  const hint=$('#desk-hint');
  if(hint)hint.textContent=deskMode==='ally'?'Click your teammates':'Click the enemy causing trouble';
  desk.setAttribute?.('aria-label',deskMode==='ally'?'Click portraits to add or remove teammates':'Click portraits to add or remove enemies');
  render();
 }
 $('#current-fit').addEventListener?.('click',e=>{
  if(e.target.closest('[data-check]'))$('#pair-stats').click();
 });
 $('#pair-stats').onclick=()=>{
  const candidates=[...document.querySelectorAll('#current-fit [data-play], #fast-swaps:not([hidden]) [data-play]')].map(b=>b.dataset.play);
  $('#pair-table').innerHTML=renderPairs({hero,own:getCurrent(),candidates,enemies:comp.filter(Boolean),allies:getAllies(),focus:context.priority});
  $('#pair-table').insertAdjacentHTML('beforeend',pastSwitches(seasonGames(getState()),getCurrent(),candidates,comp.filter(Boolean),k=>hero(k).name)+
   '<p>Clear upgrade requires agreement, at least two shared ratings and a large score gap. Close alternatives means the lead is narrow or provisional. Uncertain means missing or conflicting evidence. Next fight cues are tactical suggestions. Your solved count uses Yes answers out of all ratings for this switch against the focused or only enemy, across maps. Reports do not affect scores. Ultimate charge is a manual estimate. In a last-touch phase, partial charge adds no stay bonus. Need to stall removes the bonus entirely.</p>');
  $('#matchup-dialog').showModal();
 };
 desk.onclick=event=>{
  const mode=event.target.closest('[data-desk-mode]');
  if(mode){setDeskMode(mode.dataset.deskMode);return}
  const button=event.target.closest('[data-desk-hero]');
  if(!button||button.disabled)return;
  const key=button.dataset.deskHero;
  if(deskMode==='ally'){
   if(getAllies().includes(key))setTeammate(key,null);else setTeammate(null,key);
   button.focus({preventScroll:true});
   return;
  }
  if(quickSlot===null&&comp.includes(key)){
   changeEnemies(selectEnemy(comp,comp.indexOf(key),null,roster,getState().queue));
   clearQuickSearch();save();render();
  }else chooseQuickEnemy(key,directTankSlot(key));
  if(!button.disabled)button.focus({preventScroll:true});
 };
 function renderQuickSearch(event){
  if(!event)(deskMode==='ally'?syncAllyPortraits:syncPortraits)();
  highlightQuickMatch(-1);
  const term=normalizeName(quickSearch.value);
  const old=quickSlot===null?null:hero(comp[quickSlot]);
  const editing=quickSlot!==null;
  const label=old?`Replace ${old.name}`:editing?`Choose ${slotLabel(getState().queue,quickSlot)}`:'Add spotted enemy';
  $('#enemy-quick-label').textContent=label;
  $('#quick-edit-actions').hidden=!editing;
  $('#quick-remove').hidden=!old;
  $('#quick-remove').textContent=old?`Remove ${old.name}`:'Remove enemy';
  quickMatches=term?findLookupHeroes(roster,term).filter(candidate=>quickCandidate(candidate)):[];
  const options=$('#quick-enemy-options'),status=$('#quick-enemy-status');
  options.hidden=!quickMatches.length;
  quickSearch.setAttribute('aria-expanded',String(!options.hidden));
  options.innerHTML=quickMatches.slice(0,6).map(candidate=>`<button class="quick-enemy-choice" type="button" role="option" tabindex="-1" aria-selected="false" id="quick-option-${candidate.key}" data-quick-enemy="${candidate.key}">
   <img src="${candidate.image}" alt=""><span>${escape(candidate.name)}</span></button>`).join('');
  const group=batchEnemies();
  if(group.length){
   quickMatches=[];
   options.hidden=false;
   quickSearch.setAttribute('aria-expanded','true');
   options.innerHTML=`<button role="option" aria-selected="false" class="quick-enemy-choice" type="button" data-group>Add ${group.map(h=>escape(h.name)).join(' + ')}</button>`;
   status.hidden=true;
   return;
  }
  status.hidden=!term||!!quickMatches.length;
  status.textContent=status.hidden?'':'No available hero matches. Check the name, bans, or open team slots.';
 }
 function editQuickSlot(slot,focusSearch=true){
  quickSlot=slot;
  quickSearch.value='';
  renderQuickSearch();
  if(focusSearch)quickSearch.focus();
 }
 function rememberEnemy(key){
  const recent=read('hs-recent-enemies',[]);
  try{sessionStorage.setItem('hs-recent-enemies',JSON.stringify([key,...recent.filter(k=>k!==key)].slice(0,3)))}catch{}
 }
 function revealVerdict(){
  const target=$('#live-match .fit-hero')||$('#live-match #fast-swaps');
  if(target)target.scrollIntoView?.({block:'nearest'});
 }
 function chooseQuickEnemy(key,slot=quickSlot){
  const candidate=hero(key);
  const next=candidate&&quickCandidate(candidate,slot);
  if(!next)return;
  changeEnemies(next);
  rememberEnemy(key);
  clearQuickSearch();
  save();
  render();
  if(matchMedia('(pointer: fine)').matches)quickSearch.focus({preventScroll:true});
  revealVerdict();
 }
 function resumeFocus(){
  if(!desktop?.matches||!compact||!getCurrent()||$('#pick-view').hidden)return;
  try{if(localStorage.getItem('hs-auto-match')==='on')setMatchFocus(true)}catch{}
 }
 function setMatchFocus(enabled){
  focusedMatch=enabled;
  if(!enabled)respawn(false);
  document.body.classList.toggle('match-focused',enabled);
  const toggle=$('#match-focus-toggle');
  toggle.setAttribute('aria-pressed',String(enabled));
  toggle.textContent=enabled?'Exit match view':'Match view';
  const team=$('.match-team');
  const home=enabled?$('#focus-team-place'):$('#match-team-place');
  if(team.parentElement!==home)home.append(team);
  // Teammates stay in sight during a match; the comp depends on them.
  if(enabled)team.open=true;
 }
 function placeFightCheck(own){
  const check=$('#fight-check');
  const inMatch=own&&compact;
  const live=$('#live-match'),setup=$('#match-setup');
  if(desktop?.matches&&compact&&live.previousElementSibling!==setup&&!own&&!comp.some(Boolean))setup.after?.(live);
  if(desktop?.matches&&compact&&(own||comp.some(Boolean))&&setup.previousElementSibling!==live)setup.before?.(live);
  if(!inMatch&&focusedMatch)setMatchFocus(false);
  $('#match-focus-toggle').hidden=!inMatch;
  $('#pair-open-setup').hidden=!!inMatch;
  const destination=compact?$('#live-match'):$('.match-inputs');
  if(check.parentElement!==destination)destination.append(check);

  const controls=$('#match-playing');
  const controlsDestination=inMatch?$('#live-controls'):$('#setup-playing');
  if(controls.parentElement!==controlsDestination){
   const focused=controls.contains(document.activeElement)?document.activeElement:null;
   controlsDestination.append(controls);
   focused?.focus({preventScroll:true});
  }
  const mapButton=$('#fight-map');
  mapButton.hidden=!inMatch;
  if(inMatch){
   const name=catalog.maps.find(map=>map.key===getState().map)?.name??'Map';
   const state=getState();
   const context=[state.queue==='5v5'?'5v5':state.queue==='6v6-role'?'6v6 Role':'6v6 Open',state.rank,roleName(state.role)].join(' · ');
   if($('#desk-context').textContent!==context)$('#desk-context').textContent=context;
   mapButton.textContent=name;
   mapButton.setAttribute('aria-label',`Change map, current map ${name}`);
  }
  const restart=$('#clear-enemies');
  const restartPlace=$('#restart-place');
  if(restart.parentElement!==restartPlace)restartPlace.append(restart);
 }
 let context={},lastChoice;
 function guide(){
  const state=getState(),own=getCurrent(),enemies=comp.filter(Boolean);
  const map=catalog.maps.find(m=>m.key===state.map);
  const blocked=[...getBanned(),...getAllies(),...getPassed()];
  const rolePool=getPool().filter(k=>hero(k)?.role===state.role);
  const list=[...enemies.map(hero),...roster.filter(h=>!enemies.includes(h.key))];
  $('#guide-note').textContent=map.name+' · '+roleName(state.role)+' · Spotted first. Favorable guide matchups ranked for this map. Click an enemy to toggle it.';
  $('#guide-list').innerHTML=list.map(h=>{
   const r=recommend({state,heroes:roster,comp:[h.key],banned:blocked,pool:$('#counter-only-pool').checked?[...rolePool,own]:null,sidePlan:c=>getSidePlan(c,context.sided?state.side:'any',map.gamemodes[0])});
   r.picks=competitiveOrder(r.picks,own,state);
   tune(r,{...context,problem:null,ultimate:false});
   const picks=r.picks.filter(p=>p.good.length).slice(0,3);
   return `<div><button data-scout="${h.key}" aria-pressed="${enemies.includes(h.key)}" ${enemies.includes(h.key)||quickCandidate(h,directTankSlot(h.key))?'':'disabled'}><img src="${h.image}" alt="">${escape(h.name)}</button>${picks.map(p=>`<span><img src="${p.hero.image}" alt="">${escape(p.hero.name)}</span>`).join('')||'No rated edge'}</div>`;
  }).join('');
  $('#guide-dialog').showModal();
 }
 $('#guide-list').onclick=e=>{
  const b=e.target.closest('[data-scout]');
  if(!b)return;
  $('#guide-dialog').close();
  if(deskMode==='ally')setDeskMode('enemy');
  desk.querySelector('[data-desk-hero="'+b.dataset.scout+'"]').click();
 };
 const fight=createFight({catalog,hero,render,choose:guide,quickSearch,resetEnemies(){
  changeEnemies(comp.map(()=>null));clearQuickSearch();save();render();
 }});
 desk.oncontextmenu=e=>{
  const key=e.target.closest('[data-desk-hero]')?.dataset.deskHero;
  if(deskMode==='enemy'&&key){
   e.preventDefault();
   if(!comp.includes(key))chooseQuickEnemy(key,directTankSlot(key));
   if(comp.includes(key))fight.focus(key);
  }
 };
 function render(){
  const state=getState(),banned=getBanned();
  for(const [control,shortcut] of [[quickSearch,'E'],[$('#ally-start'),'A'],[$('#map-open'),'/'],[$('#fight-map'),'/']]){
   if(state.shortcuts===false)control.removeAttribute('aria-keyshortcuts');
   else control.setAttribute('aria-keyshortcuts',shortcut);
  }
  document.body.classList.toggle('match-shortcuts-off',state.shortcuts===false);
  if(comp.some(key=>key&&banned.includes(key))){comp=comp.map(key=>banned.includes(key)?null:key);save()}
  if(allies.some(key=>banned.includes(key))){allies=allies.filter(key=>!banned.includes(key));save()}
  if(banned.includes(current[state.role])){current[state.role]=null;save()}
  const enemies=comp.filter(Boolean),teammates=getAllies(),own=hero(getCurrent());
  $('#pair-stats').hidden=!(enemies.length||teammates.length);
  $('#desk-ally-count').textContent=teammates.length?'('+teammates.length+')':'';
  $('#desk-team-line').textContent=teammates.length?'With '+teammates.map(key=>hero(key).name).join(', '):'';
  $('#desk-team-line').hidden=!teammates.length;
  placeFightCheck(own);
  $('#train-hero').href='trainer.html'+(own?'?hero='+encodeURIComponent(own.key):'');
  const recent=read('hs-recent-enemies',[]).map(hero).filter(h=>h&&quickCandidate(h));
  $('#recent-enemies').innerHTML=recent.length?'Recent '+recent.map(h=>`<button type="button" data-repeat="${h.key}">${escape(h.name)}</button>`).join(' '):'';
  document.body.classList.toggle('has-enemies',enemies.length>0);
  document.body.classList.toggle('has-current',!!own);
  if(previousEnemies?.some(key=>banned.includes(key)))previousEnemies=null;
  $('#undo-enemy').hidden=!previousEnemies;
  $('#enemy-slots').hidden=!enemies.length;
  $('#enemy-slots').innerHTML=slots();
  $('#ally-chips').innerHTML=allyChips(teammates);
  $('#ally-context').textContent=teammates.length?`· ${teammates.length} added`:'';
  $('#match-side').value=state.side||'any';
  $('#enemy-context').textContent=enemies.length?`${enemies.length}/${rules().size} spotted`:`0/${rules().size} spotted`;
  $('#counter-team').disabled=!enemies.length;
  $('#clear-enemies').disabled=false;
  const heroMenu='<option value="">Choose hero</option>'+catalog.heroes.filter(h=>h.role===state.role&&!banned.includes(h.key)&&!teammates.includes(h.key)).map(h=>`<option value="${h.key}">${escape(h.name)}</option>`).join('');
  if(lastMenu!==heroMenu){
   $('#current-hero').innerHTML=heroMenu;
   lastMenu=heroMenu;
  }
  $('#current-hero').value=own?.key||'';
  renderQuickSearch();
  const mapType=catalog.maps.find(map=>map.key===state.map)?.gamemodes[0];
  context=fight.update(state,enemies,own?.key);
  context.allies=teammates;
  const lineup=[...teammates,...(own?[own.key]:[])];
  const jobs=capabilities(lineup,enemies,context);
  const caps=$('#capabilities');
  caps.hidden=!teammates.length;
  caps.innerHTML='<b>Team · '+lineup.length+'/'+rules().size+'</b>'+jobs.map(j=>{
   const n=j.providers.length;
   const info=n?j.providers.map(k=>hero(k).name).join(', '):'No known provider';
   return `<span title="${escape(info)}" class="${n?'covered':j.relevant?'needed':''}">${j.label} ${n||'–'}</span>`;
  }).join('');
  const last=read(storageKey('last-round'),{});
  const ghosts=last.map===state.map?(last.enemies||[]).filter(k=>hero(k)&&!comp.includes(k)&&!banned.includes(k)):[];
  $('#previous-round').hidden=!ghosts.length||deskMode==='ally';
  $('#previous-round').innerHTML='Last round · confirm '+ghosts.map(k=>`<button data-last="${k}" ${quickCandidate(hero(k),null)?'':'disabled'}>${escape(hero(k).name)}</button>`).join('');
  $('#break-tools').hidden=!own;
  const opening=!own&&!enemies.length&&!teammates.length&&desktop?.matches;
  const sideBox=$('#match-side').parentElement;
  if(sideBox)sideBox.hidden=!context.sided;
  const active=context.problem||context.phase||context.zone;
  const result=recommend({
   priority:context.priority,
   state,heroes:catalog.heroes,comp,allies:teammates,mapStats:getStats(),tierStats:getTierStats(),banned,
   sidePlan:context.sided&&(enemies.length||active||opening)?candidate=>getSidePlan(candidate,state.side,mapType):undefined,
   pool:$('#counter-only-pool').checked?[...getPool(),own?.key]:null
  });
  if(!enemies.length&&(active||opening)&&state.queue!=='5v5'){
   const options=mapOptions(state,catalog.heroes,[...banned,...teammates],null,0,teammates);
   for(const p of result.all){
    const fit=options.find(o=>o.hero.key===p.hero.key);
    if(fit){p.score=fit.score*.25;p.tactical=true;result.picks.push(p)}
   }
  }
  result.picks=competitiveOrder(result.picks,own?.key,state);
  tune(result,context);
  const saved=getPool();
  const usingPool=$('#counter-only-pool').checked;
  const currentPick=result.all.find(p=>p.hero.key===own?.key);
  const availablePicks=result.picks.filter(p=>p.hero.key===own?.key||!getPassed().includes(p.hero.key));
  const picksForVerdict=availablePicks.filter(p=>p.hero.key===own?.key||!own||!enemies.length||
   p.pairs.some(next=>currentPick?.pairs.some(old=>old.enemy===next.enemy&&old.enemy!==own.key&&
    next.enemy!==p.hero.key&&Number.isFinite(next.signal)&&Number.isFinite(old.signal)&&next.signal-old.signal>=.12)));
  const scope=JSON.stringify([state.queue,state.role,state.map,state.side,state.rank,state.region,state.platform,context,teammates,banned,getPassed(),usingPool,saved,state.minimum,readLocal('hs-ready')]);
  const {verdict:comparison,close,memory}=stableChoice({...result,picks:picksForVerdict},own?.key,enemies,scope,lastChoice);
  lastChoice=memory;
  comparison.close=close;
  renderFit(result,own,comparison,enemies,usingPool);
  $('#counter-context').textContent=enemies.length?'Swap options':'';
  $('#switch-verdict').hidden=!!own||!enemies.length;
  $('#switch-verdict').textContent='Choose your hero above to compare it with these options.';
  const picks=availablePicks.filter(p=>p.hero.key!==own?.key);
  if(usingPool)picks.sort((a,b)=>Number(saved.includes(b.hero.key))-Number(saved.includes(a.hero.key)));
  const opener=$('#opening');
  opener.hidden=!opening||!!active;
  if(!opener.hidden){
   const options=picks.slice(0,4);
   opener.innerHTML='<h2>Opening picks</h2><p>'+escape(roleName(state.role))+' · '+(context.sided&&state.side!=='any'?(state.side==='defense'?'Defense':'Attack'):'Map fit')+' · Select your hero</p>'+options.map(p=>
    `<div><button data-play="${p.hero.key}"><img src="${p.hero.image}" alt=""><strong>${escape(p.hero.name)}</strong><small>${escape([p.mapRate!=null?p.mapRate.toFixed(1)+'% map WR'+(result.sourceDates.owticsMap!==result.sourceDates.owtics?' · '+result.sourceDates.owticsMap.slice(0,10):''):'Tactical fit',p.sidePlan?.label,...p.reasons].filter(Boolean).join(' · '))}</small></button>${passButton(p.hero)}</div>`).join('')+(options.length?'':'No eligible picks. Check filters and bans.');
  }
  const strip=$('#fast-swaps');
  if(strip.dataset)strip.dataset.tuned=active?'yes':'no';
  strip.hidden=(!enemies.length&&!active)||!compact;
  if(!strip.hidden){
   const primary=$('#current-fit .accept-swap')?.dataset?.play;
   const available=picks.filter(p=>p.hero.key!==primary);
   const edges=available.filter(p=>p.good.length&&p.matchScore>0);
   const options=available.slice(0,3);
   const title=active?'Tactical options':usingPool?'Practice pool':edges.length?'Counter picks':'Alternatives · no clear edge';
   strip.innerHTML=options.length?`<div class="swap-title"><strong>${title}</strong><span>${roleName(state.role)} · General guide</span></div>
    <div class="swap-list">${options.map(p=>`<div class="pick-actions"><button type="button" data-play="${p.hero.key}">
     <img src="${p.hero.image}" alt=""><strong>${escape(p.hero.name)}</strong>
     <small>${usingPool?(saved.includes(p.hero.key)?'Pool · ':'Outside pool · '):''}${escape([...(p.reasons||[]),enemies.length?enemyNotes(p):'',execution(p.hero.key).task].filter(Boolean).join(' · ')||'Map fit')}${teamReason(p)?`<span class="swap-team">${escape(teamReason(p))}</span>`:''}</small>
    </button>${passButton(p.hero)}</div>`).join('')}</div>`:
    '<small>No eligible alternatives. Check Comfort, Pass or rank filters.</small>';
  }
  if(!focusedMatch)$('#counter-results').innerHTML=!enemies.length?'':picks.length?picks.slice(0,3).map((p,i)=>`
   <article class="counter-card ${i===0?'best':''}">
    <div class="counter-card-top"><img src="${p.hero.image}" alt=""><div><h3>${escape(p.hero.name)}</h3></div><button class="save-small" data-counter-save="${p.hero.key}" aria-label="Toggle ${escape(p.hero.name)} in practice pool">${getPool().includes(p.hero.key)?'✓':'+'}</button></div>
    ${metricBoxes(p)}<p class="counter-coverage">${escape(enemyNotes(p))}</p>
    ${teammates.length?`<p class="counter-caution">${escape(allyNotes(p))}</p>`:''}
    ${p.sidePlan?.label?`<p class="counter-caution">${escape(p.sidePlan.label)} on ${escape(state.side)}</p>`:''}
    <button class="play-hero" data-play="${p.hero.key}">Use ${escape(p.hero.name)}</button>${passButton(p.hero)}
    ${evidence(p,result.sourceDates)}
   </article>`).join(''):'<div class="counter-empty"><strong>No qualifying swap with these filters.</strong></div>';
  if($('#enemy-dialog').open)renderPicker();
  onContextChange(focusedMatch);
  const tactic=fightRead(enemies,context,state.role,k=>hero(k).name);
  if(tactic&&own){
   $('#live-plan').innerHTML='<b>Next fight</b> · '+escape(tactic);
  }
 }
 function open(mode,index=null){
  picker=mode;active=index;
  $('#enemy-role-filter').value='all';
  $('#multi-add').checked=false;
  $('#enemy-search').value='';
  renderPicker();
  if(!$('#enemy-dialog').open)$('#enemy-dialog').showModal();
  if(globalThis.matchMedia?.('(pointer: coarse)').matches)$('#enemy-picker-title').focus();
  else $('#enemy-search').focus();
 }
 function eligible(h){
  if(getBanned().includes(h.key))return false;
  if(picker==='enemy')return !!quickCandidate(h,active);
  const teammates=getAllies().filter(key=>key!==active);
  const limit=rules().limits[h.role]-(h.role===getState().role?1:0);
  return teammates.length<rules().size-1&&h.key!==getCurrent()&&!teammates.includes(h.key)&&teammates.filter(k=>hero(k).role===h.role).length<limit;
 }
 function openSlot(role,team=comp){return team.findIndex((key,index)=>!key&&(!rules().roles[index]||rules().roles[index]===role))}
 function renderPicker(){
  const q=$('#enemy-search').value;
  const multi=picker==='enemy'&&active===null;
  $('#multi-label').hidden=!multi;
  $('#multi-done').hidden=!multi||!$('#multi-add').checked;
  $('#multi-done').textContent='Done · '+comp.filter(Boolean).length+'/'+rules().size;
  $('#enemy-picker-hint').hidden=multi;
  const editing=active!==null&&(picker==='ally'||!!comp[active]);
  $('#enemy-picker-title').textContent=picker==='ally'?(editing?'Change teammate':'Add teammate'):active===null?'Add a spotted enemy':editing?`Replace ${hero(comp[active]).name}`:`Choose enemy ${slotLabel(getState().queue,active)}`;
  $('#remove-enemy').hidden=!editing;
  $('#remove-enemy').disabled=!editing;
  $('#remove-enemy').textContent=picker==='ally'?'Remove teammate':'Clear this slot';
  const filter=$('#enemy-role-filter').value;
  const options=findLookupHeroes(roster,q).filter(h=>filter==='all'||h.role===filter);
  const title=picker==='ally'?'teammate':'enemy';
  const hasOptions=options.some(eligible);
  const selected=picker==='ally'?getAllies():comp.filter(Boolean);
  $('#enemy-picker-slots').hidden=hasOptions||editing||!selected.length;
  $('#enemy-picker-slots').innerHTML=picker==='ally'?allyChips(selected):slots();
  $('#enemy-picker-hint').textContent=hasOptions?'Type a name or tap a portrait.':selected.length?`Choose an existing ${title} above to replace them.`:'No available heroes match.';

  $('#enemy-options').innerHTML=options.map(h=>`<button class="enemy-option" data-enemy-hero="${h.key}" ${eligible(h)?'':'disabled'} ${multi&&comp.includes(h.key)?'aria-pressed="true"':''}><img src="${h.image}" alt=""><span>${escape(h.name)}</span><small>${roleName(h.role)}</small></button>`).join('')||'<p class="fineprint">No heroes match that search.</p>';
 }
 function choose(key){
  const selected=hero(key);
  if(!selected||!eligible(selected))return;
  if(picker==='ally'){
   allies=[...getAllies().filter(k=>k!==active),key];
  }else{
   changeEnemies(quickCandidate(selected,active));
   rememberEnemy(key);
  }
  clearQuickSearch();
  save();
  if(picker==='enemy'&&active===null&&$('#multi-add').checked&&comp.includes(null)){
   $('#enemy-search').value='';
   render();
   if(!globalThis.matchMedia?.('(pointer: coarse)').matches)$('#enemy-search').focus();
   return;
  }
  $('#enemy-dialog').close();
  render();
  if(picker==='enemy')revealVerdict();
 }
 function setCurrent(key){
  const role=getState().role;
  if(key&&(getBanned().includes(key)||getAllies().includes(key)||!catalog.heroes.some(h=>h.key===key&&h.role===role)))return;
  const previous=getCurrent();
  const field=storageKey('first-'+role);
  const log=storageKey('switch-'+role);
  try{
   if(!key||!previous)sessionStorage.removeItem(log);
   else if(previous!==key)sessionStorage.setItem(log,JSON.stringify({from:previous,to:key,
    map:getState().map,side:getState().side,enemies:comp.filter(Boolean),focus:context.priority||null,issue:context.problem?.[0]}));
  }catch{}
  try{
   if(!key)sessionStorage.removeItem(field);
   else if(!previous||(!comp.some(Boolean)&&!read(field,null)))sessionStorage.setItem(field,JSON.stringify(key));
   else if(!read(field,null))sessionStorage.setItem(field,JSON.stringify(previous));
  }catch{}
  current[role]=key||null;save();resumeFocus();render();
 }
 $('#enemy-start').onclick=()=>open('enemy',quickSlot);
 $('#ally-start').onclick=()=>open('ally');
 $('#ally-chips').onclick=e=>{const b=e.target.closest('[data-ally-key]');if(b)open('ally',b.dataset.allyKey)};
 $('#enemy-slots').onclick=e=>{
  const button=e.target.closest('[data-enemy-slot]');
  if(button)editQuickSlot(Number(button.dataset.enemySlot),e.pointerType!=='touch');
 };
 $('#match-focus-toggle').onclick=()=>{
  setMatchFocus(!focusedMatch);
  if(desktop?.matches){
   try{localStorage.setItem('hs-auto-match',focusedMatch?'on':'off')}catch{}
  }
  if(!focusedMatch)render();
  $('#fight-check').scrollIntoView({block:'start'});
 };
 $('#recent-enemies').onclick=e=>{const b=e.target.closest('[data-repeat]');if(b)chooseQuickEnemy(b.dataset.repeat)};
 quickSearch.oninput=renderQuickSearch;
 quickSearch.addEventListener?.('blur',()=>document.body.classList.remove('typing-hero'));
 quickSearch.onkeydown=event=>{
  if(event.isComposing)return;
  const total=Math.min(6,quickMatches.length);
  if(total&&(event.key==='ArrowDown'||event.key==='ArrowUp')){
   event.preventDefault();
   const direction=event.key==='ArrowDown'?1:-1;
   const next=activeQuickMatch<0?(direction>0?0:total-1):(activeQuickMatch+direction+total)%total;
   highlightQuickMatch(next);
   return;
  }
  if(event.key==='Escape'){
   event.preventDefault();clearQuickSearch();renderQuickSearch();
  }
  if(event.key!=='Enter')return;
  event.preventDefault();
  const term=normalizeName(quickSearch.value);
  if(!term)return;
  const group=batchEnemies();
  if(group.length){submitGroup(group);return}
  const names=hero=>[normalizeName(hero.name),normalizeName(hero.key)];
  const exact=quickMatches.find(candidate=>names(candidate).includes(term));
  const prefixes=quickMatches.filter(candidate=>names(candidate).some(name=>name.startsWith(term)));
  const match=quickMatches[activeQuickMatch]??exact??(prefixes.length===1?prefixes[0]:quickMatches.length===1?quickMatches[0]:null);
  if(match){chooseQuickEnemy(match.key);return}
  if(quickMatches.length){
   $('#quick-enemy-status').hidden=false;
   $('#quick-enemy-status').textContent='Choose a result or keep typing.';
  }
 };
 $('#quick-enemy-options').onclick=event=>{
  if(event.target.closest('[data-group]')){submitGroup(batchEnemies());return}
  const button=event.target.closest('[data-quick-enemy]');
  if(button)chooseQuickEnemy(button.dataset.quickEnemy);
 };
 $('#quick-cancel').onclick=()=>{clearQuickSearch();renderQuickSearch();quickSearch.focus()};
 $('#quick-remove').onclick=()=>{
  if(quickSlot===null||!comp[quickSlot])return;
  changeEnemies(selectEnemy(comp,quickSlot,null,roster,getState().queue));
  clearQuickSearch();
  save();
  render();
  quickSearch.focus();
  revealVerdict();
 };
 $('#match-side').onchange=event=>onSideChange(event.target.value);
 $('#enemy-picker-slots').onclick=e=>{
  const ally=e.target.closest('[data-ally-key]');
  const enemy=e.target.closest('[data-enemy-slot]');
  if(ally)open('ally',ally.dataset.allyKey);
  else if(enemy)open('enemy',Number(enemy.dataset.enemySlot));
 };
 $('#enemy-options').onclick=e=>{const b=e.target.closest('[data-enemy-hero]');if(b&&!b.disabled)choose(b.dataset.enemyHero)};
 $('#multi-add').onchange=renderPicker;
 $('#multi-done').onclick=()=>{$('#enemy-dialog').close();revealVerdict()};
 $('#enemy-search').oninput=renderPicker;
 $('#enemy-role-filter').onchange=renderPicker;
 $('#enemy-search').onkeydown=e=>{if(e.key==='Enter'){const b=$('#enemy-options button:not(:disabled)');if(b){e.preventDefault();choose(b.dataset.enemyHero)}}};
 $('#remove-enemy').onclick=()=>{
  if(active===null)return;
  if(picker==='ally')allies=allies.filter(key=>key!==active);
  else changeEnemies(selectEnemy(comp,active,null,roster,getState().queue));
  clearQuickSearch();save();$('#enemy-dialog').close();render();
  if(picker==='enemy')revealVerdict();
 };
 $('#undo-enemy').onclick=()=>{
  if(!previousEnemies)return;
  comp=previousEnemies;
  previousEnemies=null;
  clearQuickSearch();
  save();
  render();
  $('#enemy-start').focus({preventScroll:true});
  revealVerdict();
 };
 function respawn(enabled){
  document.body.classList.toggle('respawning',enabled);
  $('#respawn').setAttribute('aria-pressed',String(enabled));
  $('#respawn').textContent=enabled?'Exit respawn':'Respawn';
 }
 $('#respawn').onclick=()=>{
  const enter=!document.body.classList.contains('respawning');
  if(enter&&!focusedMatch)setMatchFocus(true);
  respawn(enter);
  if(!enter){setMatchFocus(false);render()}
  window.scrollTo(0,0);
 };
 $('#fullscreen').onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else await document.documentElement.requestFullscreen();
  }catch{$('#fullscreen').textContent='Use F11'}
 };
 document.addEventListener('fullscreenchange',()=>{$('#fullscreen').textContent=document.fullscreenElement?'Exit full screen':'Full screen'});
 $('#playbook').onclick=()=>{
  const state=getState(),own=hero(getCurrent());
  if(!own)return;
  $('#book-content').innerHTML=bookHTML(catalog.maps.find(m=>m.key===state.map),state.side,own,context,comp.filter(Boolean));
  $('#book-dialog').showModal();
 };
 $('#new-fight').onclick=()=>{lastChoice=null;fight.newFight()};
 $('#previous-round').onclick=e=>{
  const k=e.target.closest('[data-last]')?.dataset.last;
  if(k)chooseQuickEnemy(k,null);
 };
 $('#new-round').onclick=()=>{
  const {side,map}=getState();
  try{sessionStorage.setItem(storageKey('last-round'),JSON.stringify({map,enemies:comp.filter(Boolean)}))}catch{}
  comp=rules().roles.map(()=>null);previousEnemies=null;clearQuickSearch();
  fight.reset();save();
  if(context.sided&&side!=='any')onSideChange(side==='defense'?'offense':'defense');
  setDeskMode('enemy');
 };
 function newMatch(){
  try{for(const role of ['damage','support','tank']){sessionStorage.removeItem(storageKey('first-'+role));sessionStorage.removeItem(storageKey('switch-'+role))}}catch{}
  try{sessionStorage.removeItem(storageKey('last-round'))}catch{}
  fight.reset();
  compact=true;
  document.body.classList.toggle('in-game',true);
  $('#game-view').textContent='More stats';
  $('#game-view').setAttribute('aria-pressed','true');
  $('#counter-only-pool').checked=false;
  try{sessionStorage.removeItem('hs-recent-enemies')}catch{}
  previousEnemies=null;
  comp=rules().roles.map(()=>null);current={};allies=[];clearQuickSearch();
  if(deskMode!=='enemy'){deskMode='enemy';desk.classList?.remove('ally-mode');for(const b of desk.querySelectorAll?.('[data-desk-mode]')??[])b.setAttribute('aria-pressed',String(b.dataset.deskMode==='enemy'));const hint=$('#desk-hint');if(hint)hint.textContent='Click the enemy causing trouble'}
  save();
  try{sessionStorage.removeItem(storageKey('current'));sessionStorage.removeItem(storageKey('allies'))}catch{}
  render();onNewMatch();
 }
 $('#clear-enemies').onclick=newMatch;
 $('#counter-only-pool').onchange=render;
 $('#current-hero').onchange=e=>setCurrent(e.target.value);
 $('#counter-results').onclick=e=>{const b=e.target.closest('[data-counter-save]');if(b)onSave(b.dataset.counterSave)};
 $('#game-view').onclick=()=>{compact=!compact;document.body.classList.toggle('in-game',compact);$('#game-view').textContent=compact?'More stats':'Quick view';$('#game-view').setAttribute('aria-pressed',compact);placeFightCheck(getCurrent())};
 $('#counter-method').onclick=()=>$('#about-dialog').showModal();
 document.addEventListener('keydown',e=>{
  if(getState().shortcuts===false||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)||e.ctrlKey||e.altKey||e.metaKey||e.repeat||document.querySelector('dialog[open]')||$('#pick-view').hidden)return;
  if(e.shiftKey&&e.key==='R'){e.preventDefault();newMatch();return}
  if(e.shiftKey&&['A','D'].includes(e.key)&&context.sided){e.preventDefault();onSideChange(e.key==='A'?'offense':'defense');return}
  if(e.key==='Backspace'&&previousEnemies){e.preventDefault();$('#undo-enemy').click();return}
  if(e.shiftKey&&/^Digit[123]$/.test(e.code)){
   const choice=[...document.querySelectorAll('#current-fit [data-play], #fast-swaps [data-play]')].filter(b=>b.offsetWidth)[Number(e.code.slice(5))-1];
   if(choice){e.preventDefault();choice.click()}return;
  }
  if(e.key.toLowerCase()==='h'){e.preventDefault();$('#current-hero').focus();return}
  if(e.key.toLowerCase()==='e'){e.preventDefault();if(deskMode!=='enemy')setDeskMode('enemy');document.body.classList.add('typing-hero');quickSearch.focus()}
  else if(e.key.toLowerCase()==='t'&&getCurrent()&&desktop?.matches){e.preventDefault();setDeskMode(deskMode==='ally'?'enemy':'ally');(cursor??portraits[0])?.focus({preventScroll:true})}
  else if(e.key.toLowerCase()==='a'){e.preventDefault();open('ally')}
  else if(/^[1-6]$/.test(e.key)&&Number(e.key)<=rules().size){e.preventDefault();editQuickSlot(Number(e.key)-1)}
 });
 render();
 function setTeammate(previous,key,refresh=true){
  const next=getAllies().filter(k=>k!==previous);
  if(key){
   const h=hero(key);
   if(!h||key===getCurrent()||next.includes(key)||getBanned().includes(key)||next.length>=rules().size-1)return;
   const limit=rules().limits[h.role]-(h.role===getState().role?1:0);
   if(next.filter(k=>hero(k).role===h.role).length>=limit)return;
   next.push(key);
  }
  allies=next;save();if(refresh)render();
 }
 return {render,resumeFocus,newMatch,showEnemies:()=>{
  if(deskMode!=='enemy')setDeskMode('enemy');
  if(desktop?.matches)$('#fight-check').scrollIntoView({block:'nearest'});
 },setTeammate,setCurrent,getCurrent,getSwitch:()=>read(storageKey("switch-"+getState().role),null),getFirst:()=>read(storageKey('first-'+getState().role),null),getAllies,restore,exitFocus:()=>{if(focusedMatch)setMatchFocus(false)},getEnemyCount:()=>comp.filter(Boolean).length,getEnemies:()=>comp.filter(Boolean)};
}
