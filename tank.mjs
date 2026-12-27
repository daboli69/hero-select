import guide from './counterpick-data.mjs?v=20261227164912';
import {composition,fitsStyle} from './team-fit.mjs?v=20261227164912';
import {mapPlans,styleTanks} from './lineups.mjs?v=20261227164912';

// Pairings that work because of how the kits interact. These are not co-pick or win statistics.
const links={
 reinhardt:{lucio:'Speed Boost carries him across open ground',juno:'Hyper Ring speeds his walk in',brigitte:'Brigitte guards him in close fights',mei:'Ice Wall cuts off the target he charges',baptiste:'Immortality Field covers his shield breaking',kiriko:'Kitsune Rush speeds the engage',zarya:'Bubbles cover him when the shield breaks'},
 winston:{genji:'Genji dives the same backline target',tracer:'Tracer finishes the target he jumps',echo:'Echo follows him onto high ground',ana:'Nano Boost on his jump wins the target',kiriko:'Swift Step lets her follow the dive',dva:'D.Va jumps the same target'},
 'wrecking-ball':{tracer:'Tracer hits the backline he scatters',sombra:'Hack and his rolls split their attention',genji:'Genji cleans up the players he displaces'},
 dva:{winston:'Winston jumps the same target',genji:'Genji dives the same target',tracer:'Tracer finishes what she pins down',echo:'Echo follows her onto high ground',pharah:'Defense Matrix protects Pharah in the air'},
 doomfist:{sombra:'Hack and his punch isolate the same target',tracer:'Tracer finishes the targets he displaces',genji:'Genji follows his dive'},
 hazard:{tracer:'Tracer finishes the targets he pins',genji:'Genji follows his leap',lucio:'Speed Boost carries him through the choke',kiriko:'Kitsune Rush speeds his engage'},
 sigma:{ashe:'His barrier holds the lane while Ashe takes long shots',widowmaker:'His barrier covers Widowmaker’s sightline',hanzo:'His barrier covers Hanzo’s long angle',sojourn:'He holds space while Sojourn charges Railgun',baptiste:'Both hold the same long lane',zenyatta:'Discord makes his rock and Accretion lethal',orisa:'Two tanks can hold two lanes'},
 orisa:{bastion:'She holds the front while Bastion fires',sojourn:'She anchors the lane Sojourn shoots from',ashe:'She holds space while Ashe takes long shots',baptiste:'Baptiste keeps her fortified line healed',sigma:'Two tanks can hold two lanes'},
 ramattra:{mei:'Ice Wall traps targets inside Ravenous Vortex',reaper:'Ravenous Vortex holds targets for Reaper',lucio:'Speed Boost gets Nemesis Form into range',juno:'Hyper Ring gets Nemesis Form into range',reinhardt:'Both brawl the same space'},
 'junker-queen':{lucio:'Speed Boost carries her Rampage engage',kiriko:'Kitsune Rush speeds her engage',reaper:'Reaper brawls the same close range',juno:'Hyper Ring speeds her engage',ramattra:'Both brawl the same space'},
 zarya:{reaper:'Graviton Surge sets up Death Blossom',junkrat:'Graviton Surge sets up RIP-Tire',genji:'Graviton Surge sets up Dragonblade',echo:'Graviton Surge sets up Sticky Bombs',reinhardt:'Bubbles cover Reinhardt when his shield breaks'},
 mauga:{kiriko:'Suzu saves him inside Cage Fight',baptiste:'Immortality Field covers his engage'},
 roadhog:{ana:'Sleep Dart sets up Chain Hook',mei:'Ice Wall cuts off the hooked target'}
};
// What each tank uses to win the matchup. The rating comes from CounterPickGG.
const tools={
 zarya:'Bubbles absorb burst and build charge',sigma:'Kinetic Grasp and his barrier absorb long-range damage',winston:'He jumps past barriers and his cannon arcs through them',
 dva:'Defense Matrix eats projectiles',reinhardt:'Barrier and Fire Strike win close fights',orisa:'Javelin and Fortify stop charges and displacement',
 ramattra:'Nemesis Form punches through barriers and Block cuts damage',roadhog:'Chain Hook and big self-healing punish tanks with no escape',
 mauga:'Constant fire and self-healing outlast tanks that cannot leave',
 'junker-queen':'Wounds cut healing and Commanding Shout wins long brawls',doomfist:'Power Block soaks burst and punches knock tanks out of position',
 'wrecking-ball':'His mobility avoids slow tanks','hazard':'Jagged Wall and Violent Leap pin grounded tanks'
};
const tanksOf=heroes=>heroes.filter(h=>h.role==='tank');
const name=(heroes,key)=>heroes.find(h=>h.key===key)?.name||key;

// Rank tanks by how well they fit the confirmed team and the map plan.
export function tankSynergy(state,heroes,allies=[],{enemyTank=null,ratings=guide.ratings}={}){
 const plans=mapPlans(state);
 const team=[...new Set(allies)].filter(k=>heroes.some(h=>h.key===k));
 // One teammate is too little to call a style.
 const comp=team.length>=2?composition(team,plans[0].name,heroes,plans.map(p=>p.name)):null;
 const style=comp?.count?comp.name:null;
 const picks=tanksOf(heroes).filter(h=>!team.includes(h.key)).map(hero=>{
  const reasons=[];let score=0;
  const pairs=team.filter(k=>links[hero.key]?.[k]||links[k]?.[hero.key]).map(k=>({ally:k,text:links[hero.key]?.[k]||links[k]?.[hero.key]}));
  const core=styleTanks(style,state.queue).indexOf(hero.key);
  if(style&&(fitsStyle(hero.key,style)||core>=0)){score+=3+(core>=0?1-core/6:0);reasons.push(`Leads the ${style} style your team is built for`)}
  const shared=team.filter(k=>['Brawl','Dive','Poke','Rush'].some(s=>fitsStyle(k,s)&&fitsStyle(hero.key,s)));
  if(team.length)score+=2*shared.length/team.length;
  for(const p of pairs.slice(0,2)){score+=1.25;reasons.push(p.text)}
  // Once the team has a style, the map only counts when its plan agrees.
  const plan=plans.findIndex(p=>p.tank.includes(hero.key)&&(!style||p.name===style));
  if(plan===0){score+=1.5+.5*(1-plans[0].tank.indexOf(hero.key)/6);reasons.push(`Suits ${state.mapName||'this map'}’s ${plans[0].name} plan`)}
  else if(plan===1){score+=.75;reasons.push(`Suits ${state.mapName||'this map'}’s backup ${plans[1].name} plan`)}
  if(team.length&&!shared.length&&!pairs.length)reasons.push('Shares no style with your teammates');
  const vs=enemyTank?ratings[enemyTank]?.[hero.key]:undefined;
  return {hero,score,reasons,pairs,shared:shared.length,vs};
 }).sort((a,b)=>b.score-a.score||b.pairs.length-a.pairs.length||a.hero.name.localeCompare(b.hero.name));
 return {style,plans,team,picks};
}

// Answer "what beats their tank" from editorial matchup ratings.
export function tankCounters(enemy,heroes,{ratings=guide.ratings,exclude=[]}={}){
 const row=ratings[enemy];
 if(!row)return {enemy,picks:[],avoid:[]};
 const rated=tanksOf(heroes).filter(h=>h.key!==enemy&&!exclude.includes(h.key)&&Number.isFinite(row[h.key]))
  .map(h=>({hero:h,rating:row[h.key],why:tools[h.key]||`Rated ${row[h.key]}/10 against ${name(heroes,enemy)}`}))
  .sort((a,b)=>b.rating-a.rating||a.hero.name.localeCompare(b.hero.name));
 return {enemy,picks:rated.filter(p=>p.rating>=6).slice(0,3),avoid:rated.filter(p=>p.rating<=3).sort((a,b)=>a.rating-b.rating)};
}

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const face=(h,size)=>`<img src="${h.image}" alt="" width="${size}" height="${size}">`;
const caps={'5v5':{damage:2,support:2},'6v6-role':{tank:1,damage:2,support:2},'6v6-open':{tank:5,damage:5,support:5}};
const KEY='hs-tank';

// The Tank tab: their tank's counter on the left, your team's best tank on the right.
export function createTankView({root,heroes,getState,mapName,seed=()=>({allies:[],enemies:[]}),storage=sessionStorage}){
 let saved={};try{saved=JSON.parse(storage.getItem(KEY))||{}}catch{}
 let team=Array.isArray(saved.team)?saved.team:[],enemy=saved.enemy||null;
 const tanks=tanksOf(heroes),hero=k=>heroes.find(h=>h.key===k);
 const save=()=>storage.setItem(KEY,JSON.stringify({team,enemy}));
 root.innerHTML=`<div class="match-page-heading"><h1 id="tank-title">Tank</h1><p id="tank-context" class="tank-context"></p></div>
 <div class="tank-layout">
  <section class="tank-counter" aria-labelledby="tank-enemy-title">
   <h2 id="tank-enemy-title">Their tank</h2>
   <div id="tank-answer" class="tank-answer" aria-live="polite"></div>
   <div class="tank-enemies" role="group" aria-label="Enemy tank">${tanks.map(h=>`<button type="button" data-tank-enemy="${h.key}" aria-pressed="false">${face(h,40)}<span>${esc(h.name)}</span></button>`).join('')}</div>
  </section>
  <section class="tank-synergy" aria-labelledby="tank-team-title">
   <div class="tank-team-head"><h2 id="tank-team-title">Best tank for your team</h2><button type="button" class="text-button" data-tank-clear disabled>Clear team</button></div>
   <p id="tank-team-line" class="tank-team-line"></p>
   <div id="tank-team-roster" class="tank-roster" role="group" aria-label="Your teammates"></div>
   <ol id="tank-picks" class="tank-picks"></ol>
   <p class="tank-note">Ranked by team style, kit pairings and the map plan. Win rates are not used. Matchup ratings are CounterPickGG’s editorial ratings.</p>
  </section>
 </div>`;
 const $=s=>root.querySelector(s);
 function limits(){return caps[getState().queue]||caps['5v5']}
 function canAdd(key){
  const h=hero(key),cap=limits();
  if(team.includes(key)||team.length>=(getState().queue==='5v5'?4:5))return false;
  return team.filter(k=>hero(k)?.role===h.role).length<(cap[h.role]||0);
 }
 function renderCounter(){
  for(const b of root.querySelectorAll('[data-tank-enemy]'))b.setAttribute('aria-pressed',String(b.dataset.tankEnemy===enemy));
  const box=$('#tank-answer');
  if(!enemy){box.innerHTML='<p class="tank-empty">Click the enemy tank to see what beats it.</p>';return}
  const r=tankCounters(enemy,heroes),them=hero(enemy).name;
  if(!r.picks.length){box.innerHTML=`<p class="tank-empty">No rated counters for ${esc(them)} yet. Pick the tank your team fits best.</p>`;return}
  const [best,...rest]=r.picks;
  box.innerHTML=`<div class="tank-best">${face(best.hero,88)}<div><p class="tank-verdict">Play <strong>${esc(best.hero.name)}</strong> into ${esc(them)}</p><p>${esc(best.why)}</p><p class="tank-rating">${best.rating}/10 matchup</p></div></div>
  ${rest.length?`<ul class="tank-alts">${rest.map(p=>`<li>${face(p.hero,40)}<div><strong>${esc(p.hero.name)}</strong> <span class="tank-rating">${p.rating}/10</span><br>${esc(p.why)}</div></li>`).join('')}</ul>`:''}
  ${r.avoid.length?`<p class="tank-avoid">Avoid: ${r.avoid.slice(0,3).map(p=>`${esc(p.hero.name)} (${p.rating}/10)`).join(', ')}</p>`:''}`;
 }
 function renderTeam(){
  const state=getState(),cap=limits();
  team=team.filter(k=>hero(k)&&(cap[hero(k).role]||0)>0);
  const roles=['tank','damage','support'].filter(r=>cap[r]);
  $('#tank-team-roster').innerHTML=roles.map(role=>`<div class="tank-roster-row"><span>${({tank:'Other tank',damage:'DPS',support:'Support'})[role]}</span><div>${heroes.filter(h=>h.role===role).map(h=>{
   const on=team.includes(h.key);return `<button type="button" data-tank-ally="${h.key}" aria-pressed="${on}" aria-label="${on?'Remove':'Add'} teammate ${esc(h.name)}" ${!on&&!canAdd(h.key)?'disabled':''}>${face(h,44)}</button>`}).join('')}</div></div>`).join('');
  $('[data-tank-clear]').disabled=!team.length;
  const r=tankSynergy({...state,mapName:mapName()},heroes,team,{enemyTank:enemy});
  const names=team.map(k=>hero(k).name).join(', ');
  $('#tank-team-line').textContent=!team.length?`Click your teammates. Until then this ranks tanks for ${mapName()}’s ${r.plans[0].name} plan.`
   :r.style?`${names}: a ${r.style} team.`:`${names}. Add one more teammate to read the team’s style.`;
  $('#tank-picks').innerHTML=r.picks.slice(0,4).map((p,i)=>`<li class="${i?'':'tank-top'}">${face(p.hero,i?44:64)}<div><strong>${esc(p.hero.name)}</strong>${Number.isFinite(p.vs)?` <span class="tank-rating">${p.vs}/10 vs ${esc(hero(enemy).name)}</span>`:''}<ul>${(p.reasons.length?p.reasons:['A safe default while the team is unknown']).slice(0,3).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div></li>`).join('');
 }
 function render(){
  const state=getState();
  $('#tank-context').textContent=`${mapName()} · ${({'5v5':'5v5 Role Queue','6v6-role':'6v6 Role Queue','6v6-open':'6v6 Open Queue'})[state.queue]||state.queue}`;
  renderCounter();renderTeam();
 }
 root.addEventListener('click',e=>{
  const en=e.target.closest('[data-tank-enemy]');
  if(en){enemy=enemy===en.dataset.tankEnemy?null:en.dataset.tankEnemy;save();render();return}
  const al=e.target.closest('[data-tank-ally]');
  if(al){const k=al.dataset.tankAlly;team=team.includes(k)?team.filter(x=>x!==k):canAdd(k)?[...team,k]:team;save();render();
   root.querySelector(`[data-tank-ally="${k}"]`)?.focus();return}
  if(e.target.closest('[data-tank-clear]')){team=[];save();render()}
 });
 return {
  // Opening the tab fills empty slots from the match already entered.
  open(){
   const s=seed();
   if(!team.length)for(const k of s.allies||[])if(hero(k)&&canAdd(k))team.push(k);
   if(!enemy)enemy=(s.enemies||[]).find(k=>hero(k)?.role==='tank')||null;
   save();render();
  },
  render,getTeam:()=>team.slice(),getEnemy:()=>enemy
 };
}
