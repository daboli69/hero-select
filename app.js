import {coverageView} from './coverage.mjs?v=47';
import {eligible,competitiveOrder} from './competition.mjs?v=47';
import {seasonId} from './season-scope.mjs';
import {createProMeta} from './pro-meta.mjs?v=47';
import {teamBoard,sixCards,planFor,votes,switchStrip} from './team-board.mjs?v=47';
import {teamPlan,mapOptions} from './lineups.mjs?v=20261227164912';
import {createTankView} from './tank.mjs?v=20261227164912';
import {fetchProfile,loadProfile,saveProfile,personalPicks,topHeroes,profileRank,displayTag,ProfileError} from './profile.mjs?v=36';
import {queueRules,queues,roleNames} from './queues.mjs';
import {season,renderSeason} from './season.mjs?v=45';
import {createPerkPanel} from './perks.mjs?v=47';
import {renderCarry} from './carry.mjs?v=47';
import {createCounterLookup} from './counter-lookup.mjs?v=47';
import {createBanPanel} from './bans.mjs?v=47';
import {recommend} from './recommend.mjs?v=47';
import {preMatchCard,passButton,passedStatus} from './recommend-ui.mjs?v=47';
import {renderSources} from './sources.mjs?v=33';
import {createCounterPanel} from './counters.mjs?v=48';
import {createFreshness} from './freshness.mjs?v=47';
import {createClimb} from './climb.mjs?v=48';
import {climbTrack} from './climb-model.mjs?v=26';
import {practiceBackups} from './practice-backups.mjs?v=47';
import {torbBackups,torbContext} from './torb.mjs?v=47';
import {evidence} from './recommend-ui.mjs?v=47';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const title=s=>s.charAt(0).toUpperCase()+s.slice(1);
let cat, state={queue:'5v5',role:'damage',side:'any',rank:'gold',map:'kings-row',platform:'pc',region:'americas',...read('hs-settings',{})}, pool=read('hs-pool',[]),notes=read('hs-notes',{}),sessions=read('hs-sessions',{}),recent=read('hs-recent',[]),stats=null,tierStats=null,mode='All',view='pick';
let ballot=[];
let practiceMains=read('hs-practice-mains',{});
let profile=loadProfile();
let counterPanel,banPanel,counterLookup,tankView,perkPanel,freshnessPanel,climb;

const defaultMapPickCount=6;
let showAllMapPicks=false;
const passKey='hs-match-passes';
let passedHeroes=[];
function restorePasses(){
 try{
  const saved=JSON.parse(sessionStorage.getItem(passKey));
  if(Array.isArray(saved))passedHeroes=saved.filter(key=>hero(key));
 }catch{}
}
function savePasses(){
 try{sessionStorage.setItem(passKey,JSON.stringify(passedHeroes))}catch{}
}
let timer;function toast(t){$('#toast').textContent=t;$('#toast').classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>$('#toast').classList.remove('visible'),2200)}
const hero=k=>cat.heroes.find(h=>h.key===k),map=()=>cat.maps.find(m=>m.key===state.map);
const pct=n=>Number(n).toFixed(1)+'%';
function persist(){write('hs-settings',state)}
function restorePreferredRank(){
 const saved=state.rankPreferences?.[climbTrack(state)];
 if(cat.ranks.includes(saved))state.rank=saved;
}
function rememberRank(rank){
 state.rank=rank;
 state.rankPreferences={...state.rankPreferences,[climbTrack(state)]:rank};
 persist();
 loadStats();
}
function setMatchSide(side){
 const next=['offense','defense'].includes(side)?side:'any';
 if(state.side!==next)variant=0;
 state.side=next;
 persist();
 counterPanel?.render();
}
function loadStats(){render()}
function saveButton(k,cls='save-small',labelled=false){
 const saved=pool.includes(k);
 const label=`${saved?'Remove':'Add'} ${esc(hero(k).name)} ${saved?'from':'to'} practice pool`;
 const text=labelled?(saved?'Saved to practice pool':'Save to practice pool'):(saved?'✓':'+');
 return `<button class="${cls}${saved?' saved':''}" data-save="${k}" aria-label="${label}" aria-pressed="${saved}">${text}</button>`;
}
let proMeta;
function render(){
 if(view==='meta')proMeta?.render();
 const m=map();if(view==='tank')tankView?.render();$$('[data-role]').forEach(b=>{b.classList.toggle('selected',b.dataset.role===state.role);b.setAttribute('aria-pressed',b.dataset.role===state.role)});$('#queue').value=state.queue;$('#rank').value=state.rank;
const rules=queueRules(state.queue);
$('#queue-scope').textContent=rules.official&&state.platform==='pc'?'Season 6 only · OWTICS · '+title(state.region):rules.official?'Season 6 rates unavailable · General tactics only':'Season 6 · Ranked 6v6 pooled across Role and Open Queue';
$('#settings-label').textContent=rules.official?(state.platform==='pc'?'PC':'Console')+' · '+title(state.region):'Preferences';
$('#map-label').textContent=m.name;$('#map-card').style.backgroundImage=`url("${m.image}")`;$('#map-name').textContent=m.name;$('#map-mode').textContent=m.gamemodes[0];$('#map-location').textContent=m.location;$('#rank-context').textContent=`${title(state.rank)} · ${roleNames[state.role]}`;$('#refresh').hidden=true;
if(counterPanel)counterPanel.render();else renderPicks();
renderPool();renderPractice();renderSources({catalog:cat,state});freshnessPanel?.render(state);
if(view==='practice')renderBackupPractice();
if(view==='climb')climb?.sync();
if(view==='carry')renderCarryView();
if(view==='season')renderPatch();
if(view==='counters')counterLookup?.refresh();
}
function renderPatch(){renderSeason({catalog:cat,state,query:$('#patch-search').value})}
function renderCarryView(){
 renderCarry({state,catalog:cat,tierStats,difficulty:$('#carry-difficulty').value,saveButton});
}
let variant=0,planKey='',replace=null,styleKey='';
function boardContext(){
 const key=[state.map,state.queue].join('/');
 if(key!==planKey){variant=0;planKey=key;replace=null}
 // A new team style shows its own plan first, even after browsing the alternative.
 // Seats chosen in the editor stay where they are.
 const style=cat?teamPlan(state,cat.heroes,counterPanel?.getAllies()||[],counterPanel?.getCurrent()):'';
 if(style!==styleKey){if(style)variant=0;styleKey=style}
 return {state,catalog:cat,banned:banPanel.getBanned(),allies:counterPanel?.getAllies()||[],
  onlyPool:$('#counter-only-pool').checked?pool:null,current:counterPanel?.getCurrent(),passed:passedHeroes,enemies:counterPanel?.getEnemies()||[],variant,replace};
}
function drawBoard(target){
 const entries=read('hs-climb-v1',{})?.entries;
 target.innerHTML=teamBoard({...boardContext(),entries:Array.isArray(entries)?entries:[]});
}
function renderPicks(){
 if(banPanel)drawBoard($('#team-board'));
 const allies=counterPanel?.getAllies()||[];
 const six=!queueRules(state.queue).official;
 $('#top-picks').classList.toggle('six-grid',six);
 if(six){
  const cards=sixCards(state,cat.heroes,[...allies,...banPanel.getBanned(),...passedHeroes],$('#only-pool').checked?pool:null,showAllMapPicks,saveButton,variant,allies,counterPanel?.getEnemies()||[]);
  $('#data-status').textContent='Tactical map picks · '+title(state.rank)+' · Season 6 ranked 6v6 rates across all maps and both queues';
  $('#top-picks').innerHTML=cards.html;
  const toggle=$('#map-picks-toggle');
  toggle.hidden=cards.count<=6;
  toggle.setAttribute('aria-expanded',String(showAllMapPicks));
  toggle.textContent=showAllMapPicks?'Show top 6':'Show all '+cards.count+' picks';
  $('#ranking').innerHTML='';
  return;
 }
 const blend=recommend({state,heroes:cat.heroes,allies,mapStats:stats,tierStats,pool:$('#only-pool').checked?pool:null,banned:banPanel?.getBanned()||[]});
const filtered=competitiveOrder(blend.picks,null,state).filter(p=>!passedHeroes.includes(p.hero.key));
$('#data-status').textContent=blend.all.some(p=>p.primaryMap)?
 `Season 6 · ${title(state.rank)} · OWTICS map import ${blend.sourceDates.owticsMap.slice(0,10)}`:
 'No verified Season 6 rates for this selection. Choose your hero and add enemies for general counter advice.';
const toggle=$('#map-picks-toggle');
toggle.hidden=filtered.length<=defaultMapPickCount;
toggle.setAttribute('aria-expanded',String(!toggle.hidden&&showAllMapPicks));
toggle.textContent=showAllMapPicks?`Show top ${defaultMapPickCount}`:`Show all ${filtered.length} picks`;
const visible=showAllMapPicks?filtered:filtered.slice(0,defaultMapPickCount);
$('#top-picks').innerHTML=visible.length?visible.map((p,i)=>preMatchCard(p,i,saveButton,blend.sourceDates,state.queue)).join(''):!blend.all.some(p=>p.primaryMap)?'':`<div class="empty-state"><h3>No hero meets the current filters</h3>${$('#only-pool').checked?'Add more heroes to your pool or disable My pool only.':'Check competitive status in Comfort or the tier preference. Missing data is never treated as a winning record.'}</div>`;
$('#ranking').innerHTML=blend.all.map((p,i)=>`<tr class="${p.qualifies?'':'below-threshold'}"><td>${i+1}</td><td><div class="table-hero"><img src="${p.hero.image}" alt="" loading="lazy">${esc(p.hero.name)}</div>${!p.qualifies?'<small>Below minimum or missing evidence</small>':''}</td><td class="table-win">${Number.isFinite(p.primaryMap?.rate)?pct(p.primaryMap.rate):'—'}</td><td>${Number.isFinite(p.primaryTier?.rate)?pct(p.primaryTier.rate):'—'}</td><td>${saveButton(p.hero.key)}</td></tr>`).join('');
}
function toggleMapPicks(){
 showAllMapPicks=!showAllMapPicks;
 renderPicks();
}
function renderPool(){$('#pool-count').textContent=pool.length;$('#pool-preview').innerHTML=pool.length?`<div class="pool-avatars">${pool.slice(0,8).map(k=>`<img src="${hero(k).image}" alt="${esc(hero(k).name)}" title="${esc(hero(k).name)}">`).join('')}</div>`:'<span class="empty-pool">Tap + on a hero to start your pool.</span>'}
const drills={sharpshooter:'Spend 5 minutes tracking and flicking in the practice range. In your next match, choose a covered sightline before each fight.',flanker:'Practice an engage and an escape route. In your next match, wait until your team engages before taking your angle.',specialist:'Explore two useful positions on this map in a custom game. Rehearse moving safely between them.',tactician:'Rehearse your key cooldown in the practice range. In your next match, stay within reach of cover and save a cooldown for pressure.',initiator:'Rehearse an engage from cover and the route you will take back to your team.',stalwart:'Practice holding one corner and backing up before your defensive cooldowns run out.',brawler:'Pick one covered route into close range and practice disengaging before you run out of cooldowns.',survivor:'Practice escaping pressure while keeping an ally in range. Review one death and identify an earlier safe exit.'};
function renderPractice(){const fitted=recommend({state,heroes:cat.heroes,mapStats:stats,tierStats}).all;const ordered=fitted.filter(p=>pool.includes(p.hero.key)).map(p=>p.hero.key);$('#practice-list').innerHTML=ordered.length?ordered.map(k=>{const h=hero(k),s=fitted.find(p=>p.hero.key===k)?.primaryMap;return `<article class="practice-card"><div class="practice-head"><img src="${h.image}" alt=""><div><h3>${esc(h.name)}</h3><p>${roleNames[state.role]} · ${title(h.subrole||'hero')}</p></div><button class="remove" data-save="${k}" aria-label="Remove ${esc(h.name)} from pool">×</button></div><div class="practice-stat">${s?pct(s.rate)+' win rate':'Win rate unavailable'} <span class="fineprint">· ${esc(map().name)}</span></div><p><strong>Next practice goal</strong><br>${esc(drills[h.subrole]||drills.specialist)}</p><label for="note-${k}">Your focus for ${esc(map().name)}</label><textarea id="note-${k}" data-note="${k}" placeholder="e.g. Take high ground before the fight…">${esc(notes[k+':'+state.map]||'')}</textarea><div class="session-row"><span>${sessions[k]||0} practice sessions logged</span><button data-session="${k}">Log a session</button></div></article>`}).join(''):`<div class="empty-state"><h3>Your ${roleNames[state.role]} pool starts here.</h3>Head to Quick pick and tap + beside a hero. Your saved picks and notes will be ready next time.</div>`}
function renderBackupPractice(){
 const panel=$('#practice-backups'),select=$('#practice-main');
 const options=cat.heroes.filter(item=>item.role===state.role);
 const stored=practiceMains?.[state.role];
 const main=options.find(item=>item.key===(stored??counterPanel?.getCurrent()));
 select.innerHTML='<option value="">Choose your main hero</option>'+options.map(item=>
  `<option value="${item.key}">${esc(item.name)}</option>`).join('');
 select.value=main?.key??'';
 if(!main){
  panel.innerHTML='<p class="fineprint">Choose a hero to find backups for the matchups that give you trouble.</p>';
  return;
 }
 const context={state,heroes:cat.heroes,pool,allies:counterPanel?.getAllies(),banned:banPanel?.getBanned(),mapStats:stats,tierStats};
 const backups=main.key==='torbjorn'&&torbContext(state)?torbBackups(context):
  practiceBackups({...context,main,roster:cat.enemyHeroes,spotted:counterPanel?.getEnemies()});
 panel.innerHTML=coverageView(state,cat,main,counterPanel?.getEnemies()||[],pool,context.banned)+`<h2>${esc(main.name)} · matchup drills</h2><p>${title(state.rank)} · ${esc(queueRules(state.queue).label)} · ${esc(map().name)}</p>
  ${backups.length?backups.map(({pick,label,pairs,when,drill,review,sourceDates})=>`<article class="practice-backup"><h3>${esc(pick.hero.name)} · ${label}</h3>
   <p>${esc(when)}</p><p><strong>Drill</strong> ${esc(drill??drills[pick.hero.subrole]??drills.specialist)}</p><p><strong>Replay check</strong> ${esc(review)}</p>
   <p class="fineprint">${pool.includes(pick.hero.key)?'Saved for practice':'Practice candidate'} · Higher matchup rating than ${esc(main.name)} into ${pairs.map(pair=>esc(cat.enemyHeroes.find(enemy=>enemy.key===pair.enemy)?.name??pair.enemy)).join(' and ')}.</p>
   <button class="outline-button" type="button" data-save="${pick.hero.key}">${pool.includes(pick.hero.key)?'Remove from practice':'Save for practice'}</button>${evidence(pick,sourceDates)}</article>`).join(''):'<p>No backup has enough matchup and map evidence for these filters. You can still save any hero from Quick pick.</p>'}`;
}
// Rebuild the pre-match board only when its inputs change.
let previousSetup='',hadEnemies=false;
function syncMatchPanels(focused){
 perkPanel?.render();
 if(view==='counters')counterLookup.refresh();
 const ctx=boardContext(),live=$('#live-plan');
 const passStatus=$('#passed-recommendations');
 passStatus.hidden=!passedHeroes.length;
 const passMarkup=passedHeroes.length?passedStatus(passedHeroes.map(hero)):'';
 if(passStatus.innerHTML!==passMarkup)passStatus.innerHTML=passMarkup;
 if(!ctx.current&&replace?.self)replace.self=null;
 live.hidden=!ctx.current;
 if(ctx.current){
  const {plan}=planFor(ctx);
  live.innerHTML='<b>'+esc(plan.label)+'</b> · '+esc(plan.you)+(ctx.allies.length?'<small>'+esc(plan.warning)+'</small>':'');
 }
 if($('#fast-swaps').dataset.tuned!=='yes'&&ctx.allies.length&&!ctx.enemies.length&&document.body.classList.contains('in-game')){
  const strip=$('#fast-swaps');
  strip.innerHTML=switchStrip(ctx);
  strip.hidden=false;
 }
 renderProfilePicks(ctx);
 if(focused)return;
 const setup=JSON.stringify([state,counterPanel?.getCurrent(),counterPanel?.getAllies(),
  banPanel.getBanned(),banPanel.getProtected(),ctx.enemies,ctx.onlyPool,passedHeroes,pool,read('hs-ready',{}),$('#only-pool').checked]);
 const hasEnemies=!!counterPanel?.getEnemyCount();
 if(previousSetup!==setup)renderPicks();
 if(previousSetup!==setup||hadEnemies!==hasEnemies)banPanel.render();
 previousSetup=setup;
 hadEnemies=hasEnemies;
}
// The app's own order for this context: enemies first, then team and map.
function contextOrder(ctx){
 if(ctx.enemies.length)return recommend({state,heroes:cat.heroes,comp:ctx.enemies,allies:ctx.allies,banned:ctx.banned,mapStats:stats,tierStats}).all;
 if(!queueRules(state.queue).official)return mapOptions(state,cat.heroes,[...ctx.banned,...ctx.allies],null,ctx.variant,ctx.allies);
 return recommend({state,heroes:cat.heroes,allies:ctx.allies,banned:ctx.banned,mapStats:stats,tierStats}).all;
}
const ordinal=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
function renderProfilePicks(ctx=boardContext()){
 const box=$('#profile-picks');
 if(!box)return;
 const picks=profile?personalPicks(profile,contextOrder(ctx).filter(p=>p.hero.key===ctx.current||eligible(p.hero.key)),{exclude:[...ctx.allies,...ctx.banned,...ctx.passed.filter(key=>key!==ctx.current)]}):[];
 box.hidden=!picks.length;
 if(!picks.length){box.innerHTML='';return}
 const scope=ctx.enemies.length?'vs these enemies':ctx.allies.length?'with this team':'on this map';
 box.innerHTML=`<div class="swap-title"><strong>Your heroes</strong><span>${esc(profile.name)} · competitive record</span></div>
  <div class="swap-list">${picks.map(p=>`<div class="pick-actions"><button type="button" data-play="${p.hero.key}" aria-label="${p.hero.key===ctx.current?'Playing':'Switch to'} ${esc(p.hero.name)}">
   <img src="${p.hero.image}" alt=""><strong>${esc(p.hero.name)}</strong>
   <small>${p.hero.key===ctx.current?'Playing · ':''}${Math.round(p.mine.winrate)}% in ${p.mine.games} games<br>${ordinal(p.contextRank)} ${scope}</small></button>${p.hero.key===ctx.current?'':passButton(p.hero)}</div>`).join('')}</div>`;
}
$("#after-game").onclick=()=>{switchView("climb");$("#climb-view").scrollIntoView({block:"start"})};
function resetMatch(){
 ballot=[];
 variant=0;replace=null;previousSetup='';
 passedHeroes=[];savePasses();
 banPanel.reset();
 state.side='any';
 persist();
 counterLookup.loadTeam([]);
 $('#lookup-side').value='any';
 counterLookup.refresh();
 $('#ban-section').open=false;
 $('.match-team').open=false;
 switchView('pick');
 render();
 window.scrollTo(0,0);
 $('#map-open').focus({preventScroll:true});
 toast('Match cleared · Choose your next map');
}
function switchView(next){
 view=next;
 if(next!=='pick')counterPanel?.exitFocus();
 $('#pick-view').hidden=view!=='pick';
 $('#live-match').hidden=view!=='pick';
 $('#practice-view').hidden=view!=='practice';
 $('#climb-view').hidden=view!=='climb';
 $('#counters-view').hidden=view!=='counters';
 $('#tank-view').hidden=view!=='tank';
 $('#carry-view').hidden=view!=='carry';
 document.body.classList.toggle('carry-open',view==='carry');
 $('#season-view').hidden=view!=='season';
 $('#meta-view').hidden=view!=='meta';
 $('#match-setup').hidden=view==='season';
 $('#setup-playing').hidden=view!=='pick';
 document.body.classList.toggle('counters-open',view==='counters');
 for(const button of $$('[data-tab]')){
  const active=button.dataset.tab===view;
  button.classList.toggle('active',active);
  if(active)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 }
 if(view==='pick'&&banPanel){counterPanel?.render();drawBoard($('#team-board'))}
 if(view==='practice'){renderPractice();renderBackupPractice()}
 if(view==='climb')climb?.render();
 if(view==='carry')renderCarryView();
 if(view==='counters')counterLookup?.open();
 if(view==='tank')tankView?.open();
 if(view==='season')renderPatch();
 if(view==='meta')proMeta?.open();
}
function renderMaps(){const q=$('#map-search').value.toLowerCase().replace(/[’']/g,'');const maps=cat.maps.filter(m=>(mode==='All'||m.gamemodes.includes(mode))&&m.name.toLowerCase().replace(/[’']/g,'').includes(q));$('#map-options').innerHTML=maps.length?maps.map(m=>`<button class="map-option ${m.key===state.map?'current':''}" data-map="${m.key}" style="background-image:url('${m.image}')"><span>${esc(m.name)}</span></button>`).join(''):'<p>No maps match your search.</p>';$('#recent-maps').innerHTML=recent.slice(0,4).filter(k=>cat.maps.some(m=>m.key===k)).map(k=>`<button class="recent-chip" data-map="${k}">◷ ${esc(cat.maps.find(m=>m.key===k).name)}</button>`).join('');$$('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode))}
function openMaps(){mode='All';$('#map-search').value='';renderMaps();$('#map-dialog').showModal();$('#map-search').focus()}
async function init(){cat=await (await fetch('catalog.json?v=26')).json();state.role=Object.hasOwn(roleNames,state.role)?state.role:'damage';state.queue=Object.hasOwn(queues,state.queue)?state.queue:'5v5';if(!cat.maps.some(m=>m.key===state.map))state.map='kings-row';if(!cat.ranks.includes(state.rank))state.rank='gold';if(!['pc','console'].includes(state.platform))state.platform='pc';if(!['americas','europe','asia'].includes(state.region))state.region='americas';pool=Array.isArray(pool)?pool.filter(k=>hero(k)):[];restorePasses();tankView=createTankView({root:$('#tank-view'),heroes:cat.heroes,getState:()=>state,mapName:()=>map().name,seed:()=>({allies:counterPanel?.getAllies()||[],enemies:counterPanel?.getEnemies()||[]})});counterLookup=createCounterLookup({roster:cat.enemyHeroes,getRank:()=>state.rank,maps:cat.maps,getContext:()=>state,onSideChange:setMatchSide,getMatch:()=>({current:counterPanel?.getCurrent(),allies:counterPanel?.getAllies(),banned:banPanel?.getBanned(),mapStats:stats,tierStats})});banPanel=createBanPanel({catalog:cat,getState:()=>state,getStats:()=>stats,getTierStats:()=>tierStats,getCurrent:()=>counterPanel?.getCurrent()||null,getEnemyCount:()=>counterPanel?.getEnemyCount()||0,getAllies:()=>counterPanel?.getAllies()||[],getVariant:()=>variant,getReplacement:()=>replace,onChange:()=>render()});counterPanel=createCounterPanel({catalog:cat,getPassed:()=>passedHeroes,getBanned:()=>banPanel.getBanned(),getProtected:()=>banPanel.getProtected(),onContextChange:syncMatchPanels,onNewMatch:resetMatch,getState:()=>state,getStats:()=>stats,getTierStats:()=>tierStats,getPool:()=>pool,onSideChange:setMatchSide,onSave:k=>{if(pool.includes(k)){pool=pool.filter(x=>x!==k);toast(hero(k).name+' removed from pool')}else{pool.push(k);toast(hero(k).name+' added to practice pool')}write('hs-pool',pool);render()}});$('#rank').innerHTML=cat.ranks.map(r=>`<option value="${r}">${title(r)}</option>`).join('');$('#map-filters').innerHTML=['All',...new Set(cat.maps.flatMap(m=>m.gamemodes))].map(m=>`<button data-mode="${m}">${title(m)}</button>`).join('');
climb=createClimb({root:$('#climb-view'),catalog:cat,getContext:()=>({...state,hero:counterPanel.getCurrent(),first:counterPanel.getFirst(),switchLog:counterPanel.getSwitch(),enemies:counterPanel.getEnemies(),allies:counterPanel.getAllies()})});
const pairDialog=$('#pair-dialog');
document.addEventListener('click',event=>{
 const pass=event.target.closest('[data-pass-hero]');
 const undo=event.target.closest('[data-undo-pass]');
 if(!pass&&!undo)return;
 const key=pass?.dataset.passHero;
 if(pass&&(!hero(key)||key===counterPanel.getCurrent()||passedHeroes.includes(key)))return;
 const keyboard=event.detail===0;
 const pairingBoard=event.target.closest('#team-board');
 if(pass)passedHeroes=[...passedHeroes,key];
 else passedHeroes=passedHeroes.slice(0,-1);
 savePasses();
 counterPanel.render();
 if(pairDialog.open)drawBoard($('#pair-dialog .team-board'));
 if(keyboard){
  const scope=pairDialog.open?pairDialog:pairingBoard||$('#passed-recommendations');
  const next=scope.querySelector('[data-undo-pass]')||pairingBoard?.querySelector('[data-pass-hero]');
  (next||(pairDialog.open?$('#pairing-side'):null))?.focus({preventScroll:true});
 }
});
proMeta=createProMeta({root:$('#meta-view'),catalog:cat,getState:()=>state,getCurrent:()=>counterPanel.getCurrent(),saveButton,setMap:selectMap});
const slotDialog=$('#slot-dialog');
function palette(heroes,attribute,selected=[]){
 return heroes.map(h=>`<button type="button" ${attribute}="${h.key}" aria-pressed="${selected.includes(h.key)}"><img src="${h.image}" alt="">${esc(h.name)}</button>`).join('');
}
function editSlot(key,seat,asSelf){
 const slot=hero(key),allies=counterPanel.getAllies(),current=counterPanel.getCurrent();
 const previous=allies.includes(key)?key:null;
 const same=slot.role===state.role;
 const mine=asSelf??(same&&!previous&&(!current||current===key));
 const free=queueRules(state.queue).limits[slot.role]-Number(same)>allies.filter(k=>hero(k).role===slot.role).length;
 const toggle=same&&!previous&&free&&!current;
 $('#slot-title').textContent=(mine?'Playing':'Teammate')+' · '+roleNames[slot.role];
 $('#slot-tools').innerHTML=(toggle?'<button class="outline-button" id="slot-mode">'+(mine?'Set a teammate instead':'Choose my hero')+'</button>':'')+
  (previous||key===current?'<button class="outline-button" id="slot-remove">Clear '+esc(slot.name)+'</button>':'');
 if(toggle)$('#slot-mode').onclick=()=>editSlot(key,seat,!mine);
 const finish=pick=>{
  slotDialog.close();
  if(mine){
   if(!current||key!==current)replace={...replace,self:key,selfSeat:seat};
   counterPanel.setCurrent(pick);
  }else{
   const slots={...replace?.slots};
   delete slots[previous];
   if(pick)slots[pick]=seat;
   replace={...replace,slots};
   counterPanel.setTeammate(previous,pick);
  }
  if(pairDialog.open)drawBoard($('#pair-dialog .team-board'));
 };
 if(previous||key===current)$('#slot-remove').onclick=()=>finish(null);
 const choices=cat.heroes.filter(h=>h.role===slot.role&&!banPanel.getBanned().includes(h.key)&&
  (mine||h.key!==current)&&(!allies.includes(h.key)||h.key===previous));
 $('#slot-options').innerHTML=palette(choices,'data-slot-pick',[key]);
 $('#slot-options').onclick=e=>{
  const pick=e.target.closest('[data-slot-pick]');
  if(pick)finish(pick.dataset.slotPick);
 };
 if(!slotDialog.open)slotDialog.showModal();
}
const voteDialog=$('#vote-dialog');
function renderVotes(){
 const choices=cat.heroes.filter(h=>h.role===state.role);
 const saved=read('hs-favorites',[]);
 const keys=choices.filter(h=>Array.isArray(saved)&&saved.includes(h.key)).map(h=>h.key);
 const measured=state.queue==='5v5'&&state.platform==='pc';
 $('#vote-info').textContent=title(state.rank)+' · '+roleNames[state.role]+' · Select your favorites. Saved on this PC. '+(measured?'Season 6 map WR shown. Ranked by the average of map and tier WR. Sample sizes unavailable.':'Tactical map fit only. No verified map rates for this format. In 6v6, pooled rank results adjust the order.');
 $('#favorites').innerHTML=palette(choices,'data-favorite',keys);
 $('#ballot').innerHTML='<b>Compare up to 3 maps</b> '+ballot.map(k=>'<button data-ballot="'+k+'">'+esc(cat.maps.find(m=>m.key===k).name)+' ×</button>').join('')+(ballot.length<3?'<select aria-label="Add vote map"><option value="">Add map…</option>'+cat.maps.filter(m=>!ballot.includes(m.key)).map(m=>'<option value="'+m.key+'">'+esc(m.name)+'</option>').join('')+'</select>':'');
 const eligible=keys.filter(k=>!banPanel.getBanned().includes(k));
 const skill=read('hs-skill',{});
 const logs=read('hs-climb-v1',{})?.entries;
 const history=Array.isArray(logs)?logs.filter(e=>e.season===seasonId&&e.queue===state.queue&&e.role===state.role):[];
 const ranked=eligible.length?votes(state,cat,eligible,skill).filter(v=>!ballot.length||ballot.includes(v.map.key)):[];
 $('#vote-info').textContent+=' Comfort adjusts order. Banned heroes excluded. Your W–L–D is for context only.';
 for(const v of ranked){
  const games=history.filter(e=>e.map===v.map.key);
  v.record=games.length?' · You '+['win','loss','draw'].map(r=>games.filter(e=>e.result===r).length).join('–'):'';
 }
 $('#vote-results').innerHTML=ranked.length?'<h3>Vote priority · Best favorite on each map</h3><div>'+ranked.map(({map,key,rate,fit,backup,record,imported},i)=>
  `<button type="button" data-vote-map="${map.key}" style="background-image:linear-gradient(90deg,#0b101cf5,#0b101cb8),url('${map.image}')"><img src="${hero(key).image}" alt=""><span>${i+1}. ${esc(map.name)}<small>${esc(hero(key).name)} · ${rate!==null?rate.toFixed(1)+'% map WR':fit.reason.split(' · ')[0]}${backup?' · Alt '+esc(hero(backup).name):''}${record}${imported?' · '+esc(imported):''}</small></span></button>`).join('')+'</div><p>Choose a map to use it in Hero Select. Unrated maps without a tactical match are omitted.</p>':keys.length?'<p>No eligible favorites with coverage here. Check bans or select more heroes.</p>':'<p>Click a hero to see the strongest map votes.</p>';
}
$('#ballot').onchange=e=>{if(e.target.value)ballot.push(e.target.value);renderVotes()};
$('#ballot').onclick=e=>{if(e.target.dataset.ballot){ballot=ballot.filter(k=>k!==e.target.dataset.ballot);renderVotes()}};
$('#vote-open').onclick=()=>{renderVotes();voteDialog.showModal()};
$('#favorites').onclick=e=>{
 const b=e.target.closest('[data-favorite]');
 if(!b)return;
 const k=b.dataset.favorite,saved=read('hs-favorites',[]);
 const list=Array.isArray(saved)?saved:[];
 write('hs-favorites',list.includes(k)?list.filter(x=>x!==k):[...list,k]);
 renderVotes();
 $('#favorites [data-favorite="'+k+'"]').focus({preventScroll:true});
};
$('#vote-results').onclick=e=>{
 const b=e.target.closest('[data-vote-map]');
 if(!b)return;
 voteDialog.close();
 selectMap(b.dataset.voteMap);
};
function selectMap(key){
 state.map=key;
 if(!['hybrid','escort'].includes(map().gamemodes[0]))state.side='any';
 recent=[key,...recent.filter(k=>k!==key)].slice(0,4);
 write('hs-recent',recent);persist();loadStats();
}
const profileDialog=$('#profile-dialog');
function profileStatus(text,error=false){
 $('#profile-status').textContent=text;
 $('#profile-status').classList.toggle('error',error);
}
function renderProfile(){
 const box=$('#profile-result');
 if(!profile){box.innerHTML='';return}
 const role=state.role;
 const rank=profileRank(profile,state);
 const ranks=[['tank','Tank'],['damage','DPS'],['support','Support'],['open','Open Queue']].filter(([k])=>profile.ranks[k])
  .map(([k,label])=>`<li><span>${label}</span><b>${title(profile.ranks[k].division)}${profile.ranks[k].level?' '+profile.ranks[k].level:''}</b></li>`).join('');
 const mains=topHeroes(profile,cat.heroes,role,5);
 const updated=profile.updatedAt?new Date(profile.updatedAt).toLocaleDateString():'date not given';
 box.innerHTML=`<div class="profile-head">${profile.avatar?`<img src="${esc(profile.avatar)}" alt="" width="56" height="56">`:''}<div><h3>${esc(displayTag(profile.id))}</h3>
  <p>Competitive · ${profile.platform==='pc'?'PC':'Console'}${profile.season?' · Blizzard season '+profile.season:''} · Profile updated ${esc(updated)}</p></div></div>
  ${ranks?`<ul class="profile-ranks">${ranks}</ul>`:'<p class="fineprint">No competitive rank is shown on this profile.</p>'}
  ${rank&&rank.tier!==state.rank?`<button id="profile-rank" class="outline-button" type="button">Use ${title(rank.tier)} for ${esc(state.queue==='6v6-open'?'Open Queue':roleNames[state.role])}</button>`:''}
  <h3 class="profile-sub">Most played ${esc(roleNames[role])}</h3>
  ${mains.length?`<ol class="profile-mains">${mains.map(h=>{const r=profile.heroes[h.key];return `<li><img src="${h.image}" alt="" width="36" height="36"><b>${esc(h.name)}</b><span>${r.games} games · ${Math.round(r.winrate)}% won</span></li>`}).join('')}</ol>
  <div class="profile-actions"><button id="profile-pool" class="outline-button" type="button">Save top ${Math.min(3,mains.length)} to practice pool</button><button id="profile-refresh" class="text-button" type="button">Refresh</button><button id="profile-forget" class="text-button" type="button">Forget profile</button></div>`:
  `<p class="fineprint">No competitive ${esc(roleNames[role])} games on this profile. Switch role in setup to see your other heroes.</p><div class="profile-actions"><button id="profile-refresh" class="text-button" type="button">Refresh</button><button id="profile-forget" class="text-button" type="button">Forget profile</button></div>`}
  <p class="fineprint">Win rates are your own competitive results from the profile, so small samples swing a lot. Picks in Match view blend the app's ranking for the map, team and enemies with how often and how well you play each hero. Source rates are unchanged.</p>`;
 const use=$('#profile-rank');
 if(use)use.onclick=()=>{rememberRank(rank.tier);renderProfile();toast('Rank set to '+title(rank.tier))};
 const save=$('#profile-pool');
 if(save)save.onclick=()=>{
  const added=mains.slice(0,3).map(h=>h.key).filter(k=>!pool.includes(k));
  pool=[...pool,...added];write('hs-pool',pool);render();
  toast(added.length?added.length+' added to practice pool':'Already in your practice pool');
 };
 $('#profile-refresh').onclick=()=>lookUp(profile.id);
 $('#profile-forget').onclick=()=>{profile=null;saveProfile(null);$('#profile-tag').value='';renderProfile();renderProfilePicks();profileStatus('Profile removed from this browser.')};
}
async function lookUp(tag){
 const button=$('#profile-load');
 button.disabled=true;
 profileStatus('Looking up '+tag.trim()+'…');
 try{
  profile=await fetchProfile(tag,{platform:state.platform,ranks:cat.ranks,heroes:cat.heroes});
  saveProfile(profile);
  profileStatus('Loaded '+Object.keys(profile.heroes).length+' heroes with competitive games.');
  renderProfile();renderProfilePicks();
 }catch(error){
  profileStatus(error instanceof ProfileError?error.message:'Something went wrong reading that profile. Try again.',true);
 }finally{button.disabled=false}
}
$('#profile-open').onclick=()=>{
 $('#profile-tag').value=profile?displayTag(profile.id):'';
 profileStatus(profile?'Saved '+new Date(profile.fetchedAt).toLocaleDateString()+'. Refresh after you play.':'');
 renderProfile();
 profileDialog.showModal();
 if(!profile)$('#profile-tag').focus();
};
$('#profile-form').onsubmit=event=>{event.preventDefault();lookUp($('#profile-tag').value)};
const pairingSide=$('#pairing-side');
pairingSide.onchange=()=>{
 setMatchSide(pairingSide.value);
 drawBoard($('#pair-dialog .team-board'));
};
$('#pair-open').onclick=$('#pair-open-setup').onclick=()=>{
 pairingSide.value=state.side;

 drawBoard($('#pair-dialog .team-board'));
 pairDialog.showModal();
};
for(const target of [$('#team-board'),$('#pair-dialog .team-board')]){
 target.onclick=e=>{
  const rest=e.target.closest('[data-confirm-team]');
  if(rest){
   for(const key of rest.dataset.confirmTeam.split(','))counterPanel.setTeammate(null,key,false);
   counterPanel.render();
   if(pairDialog.open)drawBoard(target);
   return;
  }
  const lock=e.target.closest('[data-lock]');
  if(lock){
   counterPanel.setTeammate(null,lock.dataset.lock);
   if(pairDialog.open)drawBoard(target);
   return;
  }
  const edit=e.target.closest('[data-edit-slot]');
  if(edit){editSlot(edit.dataset.editSlot,[...edit.closest(".plan-slot").parentElement.children].indexOf(edit.closest(".plan-slot")));return}
  const choice=e.target.closest('[data-variant]');
  if(choice){
   variant=Number(choice.dataset.variant);
   counterPanel.render();
   renderPicks();
   if(pairDialog.open)drawBoard(target);
   banPanel.render();
   target.querySelector('[data-variant]').focus({preventScroll:true});
  }
  if(pairDialog.open&&e.target.closest('[data-play]'))pairDialog.close();
 };
}
$('#practice-main').onchange=event=>{
 practiceMains={...(practiceMains??{}),[state.role]:event.target.value};
 write('hs-practice-mains',practiceMains);
 renderBackupPractice();
};
freshnessPanel=createFreshness($('#source-freshness'));
perkPanel=createPerkPanel({roster:cat.enemyHeroes,getCurrent:()=>counterPanel.getCurrent()});
counterPanel.resumeFocus();
$('#queue').innerHTML=Object.entries(queues).map(([key,rules])=>`<option value="${key}">${rules.label}</option>`).join('');
$('#patch-map').textContent=season.mapUpdate;
$('#patch-search').oninput=renderPatch;
$('#queue').onchange=event=>{
 state.queue=event.target.value;
 restorePreferredRank();
 persist();
 banPanel.restore();
 counterPanel.restore();
 counterLookup.changeQueue();
 loadStats();
};
$('#counter-team').onclick=()=>{
 counterLookup.loadTeam(counterPanel.getEnemies());
 switchView('counters');
 $('#counters-view').scrollIntoView({block:'start'});
};
$$('[data-role]').forEach(button=>button.onclick=()=>{
 const previousRank=state.rank;
 state.role=button.dataset.role;
 restorePreferredRank();
 persist();
 if(previousRank===state.rank)render();
 else loadStats();
});
$('#rank').onchange=event=>rememberRank(event.target.value);$('#map-open').onclick=openMaps;$('#fight-map').onclick=openMaps;$('#enemy-shortcut').onclick=()=>{
 const search=$('#enemy-quick-search');
 search.scrollIntoView({block:'center'});
 search.focus({preventScroll:true});
};$('#map-search').oninput=renderMaps;$('#map-filters').onclick=e=>{if(e.target.dataset.mode){mode=e.target.dataset.mode;renderMaps()}};$('#map-dialog').addEventListener('click',e=>{const b=e.target.closest('[data-map]');if(!b)return;$('#map-dialog').close();selectMap(b.dataset.map)});$('#refresh').onclick=()=>loadStats(true);$('#map-picks-toggle').onclick=toggleMapPicks;$('#only-pool').onchange=()=>render();$('#settings').onclick=()=>{$('#match-shortcuts').checked=state.shortcuts!==false;$('#platform').value=state.platform;$('#region').value=state.region;$('#minimum').value=state.minimum??48;$('#settings-dialog').showModal()};$('#save-settings').onclick=()=>{state.shortcuts=$('#match-shortcuts').checked;state.platform=$('#platform').value;state.region=$('#region').value;state.minimum=Number($('#minimum').value);persist();$('#settings-dialog').close();loadStats()};$('#about').onclick=()=>$('#about-dialog').showModal();$$('[data-close]').forEach(b=>b.onclick=()=>$('#'+b.dataset.close).close());$$('[data-tab]').forEach(b=>b.onclick=()=>{
 switchView(b.dataset.tab);
 if(b.dataset.tab==='pick')counterPanel.showEnemies();
});$('#carry-difficulty').onchange=renderCarryView;$('#open-practice').onclick=()=>switchView('practice');$('#back-pick').onclick=()=>switchView('pick');document.addEventListener('click',e=>{if(e.target.closest('[data-restart]')){counterPanel.newMatch();return}const play=e.target.closest('[data-play]');if(play){
 counterPanel?.setCurrent(play.dataset.play);
 if(counterPanel?.getCurrent()===play.dataset.play){
  $('#fight-check').scrollIntoView({block:'start'});
  toast('Playing '+hero(play.dataset.play).name);
 }
}const b=e.target.closest('[data-save]');if(b){const k=b.dataset.save;if(pool.includes(k)){pool=pool.filter(x=>x!==k);toast(hero(k).name+' removed from pool')}else{pool.push(k);toast(hero(k).name+' added to practice pool')}write('hs-pool',pool);render()}const s=e.target.closest('[data-session]');if(s){const k=s.dataset.session;sessions[k]=(sessions[k]||0)+1;write('hs-sessions',sessions);renderPractice();toast('Practice session logged')}});$('#practice-list').addEventListener('input',e=>{if(e.target.dataset.note){notes[e.target.dataset.note+':'+state.map]=e.target.value;write('hs-notes',notes)}});document.addEventListener('keydown',e=>{if(state.shortcuts!==false&&(view==='pick'||view==='counters')&&e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)&&!document.querySelector('dialog[open]')){e.preventDefault();openMaps()}});render();
loadStats();
}
init().catch(error=>{console.error(error);$('#data-status').textContent='The app could not load its hero catalog. Please reload the page.'});
