import {readLocal} from './competition.mjs?v=47';
// Tactical capabilities only. No measured phase or checkpoint win rates.
const traits={
 reach:'dva winston doomfist wrecking-ball hazard genji echo pharah venture widowmaker sojourn freja hanzo kiriko juno lucio baptiste jetpack-cat',
 hold:'sigma orisa ramattra reinhardt torbjorn symmetra junkrat mei bastion ashe hanzo ana baptiste illari brigitte zenyatta',
 rotate:'dva winston doomfist wrecking-ball junker-queen tracer genji sombra soldier-76 sojourn echo venture lucio juno kiriko moira jetpack-cat',
 corner:'reinhardt zarya junker-queen ramattra orisa reaper mei symmetra venture junkrat cassidy lucio moira brigitte baptiste',
 range:'sigma orisa ramattra ashe widowmaker sojourn hanzo soldier-76 freja ana illari zenyatta baptiste',
 touch:'wrecking-ball dva doomfist winston tracer mei venture reaper lucio kiriko moira',
 air:'dva mauga soldier-76 ashe widowmaker cassidy echo sojourn ana baptiste illari',
 dive:'zarya dva roadhog cassidy torbjorn mei reaper symmetra brigitte moira kiriko',
 peel:'dva zarya sigma torbjorn cassidy mei sombra brigitte lifeweaver kiriko ana',
 burst:'sigma roadhog junker-queen hanzo ashe sojourn echo cassidy ana zenyatta illari',
 tank:'zarya sigma orisa bastion reaper mei symmetra echo ana zenyatta baptiste',
 break:'winston dva hazard ramattra echo pharah symmetra mei tracer lucio kiriko juno'
};
export const fits=(key,trait)=>traits[trait]?.split(' ').includes(key);
export const problems=[
 ['air','Flyers','Take covered angles and pressure the flyer when it leaves cover.'],
 ['range','Sniped','Cross out of sight, then pressure the sniper from a second angle.','reach'],
 ['dive','Dived','Play within peel range. Save one cooldown for the dive.'],
 ['peel','Losing supports','Watch the flank and turn back on the first dive.'],
 ['tank','Tank pressure','Force a defensive cooldown, then pressure the exposed support.'],
 ['break','Stuck at choke','Group behind cover and take a second entrance together.'],
 ['reach','High ground','Clear the ledge with your tank before crossing open ground.'],
 ['burst','Nothing dies','Ping one exposed target and time damage with your team.'],
 ['corner','Rushed','Give ground early and punish the first enemy around the corner.','hold'],
 ['touch','Need to stall','Send the fastest player to touch. Stagger survival cooldowns.']
];
const stages={
 push:[['Opening','rotate','Take the next corner together before committing to robot.'],['Ahead','hold','Hold the next bend and leave one escort.'],['Recover','rotate','Regroup at the next bend before challenging robot.'],['Behind','break','Clear the route first, then escort through the checkpoint.'],['Overtime','touch','Assign a robot escort and rotate touches.']],
 control:[['Opening','rotate','Take the strongest entrance before point unlocks.'],['Hold','hold','Watch their return route from cover near point.'],['Retake','break','Time a second angle with the main entrance.'],['99–99','touch','Keep one touch available while clearing the edge.']],
 flashpoint:[['Rotate','rotate','Leave together and take the short route to next point.'],['Set up','hold','Hold the forward entrance with an exit to point.'],['Retake','break','Regroup at one entrance before splitting angles.'],['Last touch','touch','Choose a toucher and cover their approach.']],
 clash:[['Neutral','rotate','Take the nearest safe corner.'],['Advance','break','Wait for regroup before pushing up.'],['Recover','hold','Hold the next entrance.'],['Final','touch','Rotate touches.']]
};
// Named landmarks and rotation cues are tactical, not checkpoint statistics.
const landmarks={
 'kings-row':[
  ['Hotel','Clear Hotel before crossing statue.','Watch Hotel exit from statue cover.'],
  ['Streets','Clear the pub corner before escorting.','Fall back through streets one bend at a time.'],
  ['Foundry','Clear the catwalk before the final turn.','Hold the catwalk with a drop to cart.']],
 numbani:[
  ['Plaza','Clear the balcony before stepping on A.','Cover the upper entrance from the balcony.'],
  ['Streets','Check the upper windows before rounding the bus.','Hold above the street and watch the side stairs.'],
  ['Final','Clear the ledge before the last bend.','Keep a drop route to cart from the ledge.']],
 'watchpoint-gibraltar':[
  ['Bridge','Clear the bridge before escorting under it.','Hold bridge and watch the upper flank.'],
  ['Hangar','Contest the shuttle before pushing through.','Watch the shuttle access route from above.'],
  ['Launch','Clear the last balcony before the turn.','Hold the balcony with a route to cart.']],
 hollywood:[
  ['Café','Clear café before crossing onto A.','Watch café exit from point cover.'],
  ['Westerns','Take the lift to contest the rooftops.','Hold the roofs and watch the lift.'],
  ['Studio','Clear the catwalk on entry.','Hold above the studio entrance.']],
 dorado:[
  ['Market','Clear the arch before entering market.','Watch the flank above market.'],
  ['Courtyard','Contest the balcony before escorting.','Deny the stairs up to the balcony.'],
  ['Plant','Clear high ground inside the plant.','Hold the catwalk with a drop to cart.']]
};
const zones={
 'lijiang-tower':[['Garden','rotate'],['Control Center','corner'],['Night Market','corner']],
 ilios:[['Ruins','range'],['Well','rotate'],['Lighthouse','corner']],
 busan:[['Downtown','range'],['Sanctuary','rotate'],['MEKA Base','corner']],
 nepal:[['Sanctum','range'],['Village','corner'],['Shrine','rotate']],
 oasis:[['City Center','rotate'],['University','corner'],['Gardens','reach']],
 samoa:[['Beach','range'],['Volcano','corner'],['Downtown','reach']],
 'antarctic-peninsula':[['Icebreaker','corner'],['Labs','rotate'],['Sublevel','corner']]
};
export function situation(map,side){
 const mode=map?.gamemodes[0],def=side==='defense',attack=side==='offense';
 const names=map?.key==='kings-row'?['A · Hotel','B · Streets','C · Foundry']:['First','Second','Final'];
 const phases=stages[mode]??[
  [names[0],def?'hold':attack?'break':null,def?'Cover the first crossing and plan a fallback.':attack?'Clear the first choke from two angles.':'Scout the main crossing before committing.'],
  [names[1],map?.key==='kings-row'?'corner':def?'range':attack?'reach':null,def?'Set the next crossfire before cart rounds the corner.':attack?'Clear the next corner before moving cart.':'Check the next corner for a crossfire.'],
  [names[2],def?'hold':attack?'corner':null,def?'Deny the last turn and keep a path to touch.':attack?'Stage close to the last turn and push together.':'Save a cooldown for the last turn.'],
  ['Overtime','touch',def?'Deny access to cart from cover.':'Rotate cart touches and keep cover close.']
 ];
 if((def||attack)&&!stages[mode])landmarks[map?.key]?.forEach(([label,atk,defend],i)=>{
  phases[i][0]='ABC'[i]+' · '+label;
  phases[i][2]=def?defend:atk;
  phases[i][3]=label;
 });
 return {mode,phases,zones:zones[map?.key]||[],sided:!stages[mode]};
}
const jobs=[
 ['air','Anti-air',['pharah','echo','jetpack-cat']],
 ['peel','Peel',['tracer','sombra','genji','doomfist','winston','wrecking-ball','venture']],
 ['range','Range',['widowmaker','ashe','hanzo']],
 ['reach','Height',[]],['corner','Close',[]],['rotate','Mobility',[]]
];
export function capabilities(team,enemies,ctx={}){
 return jobs.map(([key,label,threats])=>({
  key,label,providers:team.filter(h=>fits(h,key)),
  relevant:enemies.some(h=>threats.includes(h))||[ctx.phase?.[1],ctx.zone?.[1],ctx.problem?.[0]].includes(key)
 }));
}
export function teamAdjustment(others,enemies,candidate,ctx={}){
 if(!others.length)return {bonus:0};
 const needs=capabilities(others,enemies,ctx).filter(x=>x.relevant&&fits(candidate,x.key));
 const gap=needs.find(x=>!x.providers.length);
 return gap?{bonus:Math.min(.09,.035*others.length),reason:'Adds '+gap.label.toLowerCase()}:{bonus:0};
}
export function ultCost(ctx){
 if(!ctx.ultimate)return 0;
 const ready=ctx.ultimate!=='near';
 if(ctx.problem?.[0]==='touch')return 0;
 if(ctx.phase?.[1]==='touch')return ready ? .18 : 0;
 return ready ? .14 : .08;
}
export function tune(result,ctx){
 const {problem,phase,zone,comfort,priority,ultimate}=ctx;
 for(const p of result.all){
  const k=p.hero.key;
  p.reasons??=[];
  if(!Number.isFinite(p.score))continue;
  for(const [trait,label,weight] of [[problem?.[3]||problem?.[0],problem?.[1],.19],[phase?.[1],phase?.[0],.08],[zone?.[1],zone?.[0],.07]]){
   if(trait&&fits(k,trait)){p.score+=weight;p.reasons.push(label)}
  }
  const gap=teamAdjustment(ctx.allies||[],result.enemies||[],k,ctx);
  if(gap.reason){p.score+=gap.bonus;p.reasons.push(gap.reason)}
  const skill=Number(comfort?.[k]);
  if(skill>=1&&skill<=5){p.score+=(skill-3)*.05;p.reasons.push('Comfort '+skill+'/5')}
  const pair=p.pairs.find(x=>x.enemy===priority);
  if(pair?.signal>0)p.good.sort((a,b)=>Number(b===pair)-Number(a===pair));
  if(k===ctx.own&&ultimate){
   p.ultCost=ultCost(ctx);
   p.score+=p.ultCost;
  }
 }
 result.picks.sort((a,b)=>b.score-a.score);
}

const $=s=>document.querySelector(s);
export function preferences(){
 try{return JSON.parse(localStorage.getItem('hs-skill'))||{}}catch{return {}}
}
export function createFight({render,catalog,hero,choose,resetEnemies,quickSearch}){
 const root=$('#situation');
 let memory={};
 try{memory=JSON.parse(sessionStorage.getItem('hs-fight'))||{}}catch{}
 const reset=()=>{memory={};try{sessionStorage.removeItem('hs-fight')}catch{}};
 const press=(key,value,label,active)=>`<button type="button" data-tune="${key}" data-value="${value}" aria-pressed="${active}">${label}</button>`;
 function update(state,enemies,own){
  const map=catalog.maps.find(m=>m.key===state.map);
  const spec=situation(map,state.side);
  const id=[state.queue,state.map].join('/');
  if(memory.id!==id)memory={id};
  if(memory.side!==state.side){memory={id,side:state.side}}
  if(!enemies.includes(memory.priority))delete memory.priority;
  if(memory.own!==own){memory.own=own;delete memory.ultimate}
  try{sessionStorage.setItem('hs-fight',JSON.stringify(memory))}catch{}
  const phase=spec.phases[memory.phase],zone=spec.zones[memory.zone],problem=problems[memory.problem];
  const controls=(items,key)=>items.map(([label],i)=>press(key,i,label,memory[key]===String(i))).join('');
  const select=(items,key,title)=>`<select aria-label="${title}" data-choice="${key}"><option value="">${title}</option>${items.map(([label],i)=>`<option value="${i}" ${memory[key]===String(i)?'selected':''}>${label}</option>`).join('')}</select>`;
  const markup=`<div class="phase-row"><b>${spec.mode||'Map'}</b>${spec.zones.length?select(spec.zones,'zone','Submap'):''}${controls(spec.phases,'phase')}</div>
   <div class="problems">${controls(problems.map(p=>[p[1]]),'problem')}</div>
   <div class="phase-row">${own?press('near','near','Ult 80–99%',memory.ultimate==='near')+press('ultimate','ready','Ult ready',memory.ultimate==='ready'):''}<button id="quick-guide">Counter sheet</button><button id="comfort-open">Comfort</button><button id="voice-open">Voice</button><button id="fight-help">Keys & tips</button></div>`;
  const keep=document.activeElement;
  if(root._html!==markup){
   root.innerHTML=root._html=markup;
   if(keep?.dataset?.tune)root.querySelector(`[data-tune="${keep.dataset.tune}"][data-value="${keep.dataset.value}"]`)?.focus({preventScroll:true});
  }
  const box=$('#priority');
  box.hidden=!enemies.length;
  const priority=enemies.map(k=>press('priority',k,hero(k).name,memory.priority===k)).join('');
  const html='<b>Focus</b>'+priority+'<button id="clear-line">Clear</button>';
  if(box._html!==html)box.innerHTML=box._html=html;
  return {phase,zone,problem,priority:memory.priority,ultimate:memory.ultimate,own,comfort:preferences(),sided:spec.sided};
 }
 function focus(k){memory.priority=memory.priority===k?null:k;render()}
 function click(e){
  const b=e.target.closest('button');
  if(!b)return;
  const {tune:key,value}=b.dataset;
  if(key==='near'){memory.ultimate=memory.ultimate==='near'?null:'near';render()}
  else if(key){memory[key]=memory[key]===value?null:value;render()}
  if(b.id==='clear-line')resetEnemies();
  if(b.id==='quick-guide')choose();
  if(b.id==='fight-help')$('#key-dialog').showModal();
  if(b.id==='voice-open')$('#voice-dialog').showModal();
  if(b.id==='comfort-open'){
   const ready=readLocal('hs-ready');
   $('#ready-only').checked=!!ready.strict;
   $('#easy-swaps').checked=!!ready.ease;
   const skills=preferences();
   $('#skill-list').innerHTML=catalog.heroes.map(h=>`<div class="skill-row"><img alt="" src="${h.image}"><b>${h.name}</b><select aria-label="Comfort ${h.name}" data-skill="${h.key}">${['—',1,2,3,4,5].map((v,i)=>`<option value="${i}" ${+skills[h.key]===i?'selected':''}>${v}</option>`).join('')}</select><select aria-label="Competitive status ${h.name}" data-ready="${h.key}">${['Unrated','Main','Comfortable','Learning'].map(v=>`<option ${ready[h.key]===v?'selected':''}>${v}</option>`).join('')}</select></div>`).join('');
   $('#skill-dialog').showModal();
  }
 }
 function saveReady(k,v){
  const ready=readLocal('hs-ready');
  ready[k]=v;
  try{localStorage.setItem('hs-ready',JSON.stringify(ready))}catch{}
  render();
 }
 $('#easy-swaps').onchange=e=>saveReady('ease',e.target.checked);
 $('#ready-only').onchange=e=>saveReady('strict',e.target.checked);
 $('#skill-list').onchange=e=>{
  if(e.target.dataset.ready)return saveReady(e.target.dataset.ready,e.target.value);
  const skill=preferences();
  skill[e.target.dataset.skill]=Number(e.target.value);
  try{localStorage.setItem('hs-skill',JSON.stringify(skill))}catch{}
  render();
 };
 root.onclick=$('#priority').onclick=click;
 root.onchange=e=>{memory[e.target.dataset.choice]=e.target.value;render()};
 const Speech=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
 const start=$('#voice-start'),status=$('#voice-status');
 if(!Speech){start.disabled=true;status.textContent='Speech input unavailable here. Use portraits or type names.'}
 let mic;
 $('#voice-dialog').onclose=()=>{mic?.abort()};
 start.onclick=()=>{
  mic=new Speech();mic.lang='en-US';
  mic.onresult=e=>{
   if(!$('#voice-dialog').open)return;
   quickSearch.value=e.results[0][0].transcript.replace(/^enemy\s+/i,'').replace(/[.?!]$/,'');
   quickSearch.dispatchEvent(new Event('input'));
   $('#voice-dialog').close();quickSearch.focus();
  };
  mic.onerror=()=>status.textContent='Could not hear names. Check microphone access or type instead.';
  mic.onend=()=>{start.disabled=false;if(status.textContent==='Listening…')status.textContent='Ready'};
  start.disabled=true;status.textContent='Listening…';
  try{mic.start()}catch{start.disabled=false;status.textContent='Microphone unavailable.'}
 };
 return {update,focus,reset,newFight(){
  delete memory.problem;delete memory.priority;delete memory.ultimate;
  render();
 }};
}
