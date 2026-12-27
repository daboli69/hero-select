import {answers,review} from './review.mjs?v=48';
import {seasonGames,issues,summarize,heroHistory} from './competition.mjs?v=47';
import {seasonId} from './season-scope.mjs';
import {climbEstimate,climbTrack,rankLabel,rankPoints,results,tiers,validRank} from './climb-model.mjs?v=26';
import {queues,roleNames} from './queues.mjs';
import {escape} from './recommend-ui.mjs?v=47';

const storageKey='hs-climb-v1';
const queueLabel=queue=>queues[queue??'5v5'].label;
const trackLabel=({queue,role})=>queueLabel(queue)+(queue==='6v6-open'?'':' · '+roleNames[role]);
const capital=value=>value[0].toUpperCase()+value.slice(1);
const date=value=>new Date(value).toLocaleDateString();
const tierOptions=tiers.map(tier=>`<option value="${tier}">${capital(tier)}</option>`).join('');
const divisionOptions=[5,4,3,2,1].map(n=>`<option>${n}</option>`).join('');

export function createClimb({root,catalog,getContext}){
 let data={entries:[],targets:{}};
 try{
  const stored=JSON.parse(localStorage.getItem(storageKey));
  if(Array.isArray(stored?.entries)&&stored.targets)data=stored;
 }catch{}
 let editing=null,renderedContext;
 const contextKey=({queue,role,map,rank,hero,side,enemies})=>[queue,role,map,rank,hero,side,enemies].join(':');
 const roster=catalog.enemyHeroes??catalog.heroes;
 const hero=key=>roster.find(entry=>entry.key===key);
 const map=key=>catalog.maps.find(entry=>entry.key===key)?.name??'Map unavailable';

 root.innerHTML=`<div class="match-page-heading"><h1>Climb tracker</h1><button class="outline-button" data-restart>New match</button></div>
 <p id="climb-track" class="fineprint"></p>
 <div id="climb-summary"></div>
 <form id="climb-target" class="climb-form">
  <label>Target tier <select name="tier">${tierOptions}</select></label>
  <label>Division <select name="division">${divisionOptions}</select></label>
  <button type="submit">Save target</button>
 </form>
 <h2 id="climb-form-title">Log a match</h2><p id="climb-context"></p>
 <form id="climb-form" class="climb-form">
  <label>Result <select name="result" required><option value="">Choose result</option>${results.map(value=>`<option value="${value}">${capital(value)}</option>`).join('')}</select></label>
  <label>Tier after match <select name="tier">${tierOptions}</select></label>
  <label>Division <select name="division">${divisionOptions}</select></label>
  <label>Progress in division (%) <input name="progress" type="number" min="0" max="100" required></label>
  <label>Change shown (± points) <input name="change" type="number" min="-500" max="500" placeholder="Optional"></label>
  <label>Started on <select name="hero"></select></label>
  <label>Switched to <select name="swap"></select></label>
  <div id="switch-review" hidden>
   <label>Last switch from <select name="before"></select></label>
   <label>Against <select name="opponent"></select></label>
   <label>Did the switch solve the problem? <select name="answer"><option value="">Skip</option>${Object.entries(answers).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
  </div>
  <fieldset id="game-issues"><legend>What gave you trouble? · optional</legend>${Object.entries(issues).map(([k,[label]])=>`<label><input type="checkbox" name="issue" value="${k}">${label}</label>`).join('')}</fieldset>
  <button type="submit">Save match</button><button type="button" id="climb-cancel" hidden>Cancel edit</button>
 </form>
 <p id="climb-message" role="status"></p>
 <section id="weekly-review"></section><section id="review-patterns"></section><section aria-labelledby="climb-games-title"><h2 id="climb-games-title">Recent games</h2><div id="climb-games"></div></section>
 <section aria-labelledby="climb-heroes-title"><h2 id="climb-heroes-title">Hero results</h2><div id="climb-heroes"></div></section>`;
 const $=selector=>root.querySelector(selector);
 const form=$('#climb-form'),targetForm=$('#climb-target');
 let snapshot;
 function updateSwitch(){
  const {hero:started,swap,before,opponent,answer}=form.elements;
  $('#switch-review').hidden=!swap.value;
  const valid=snapshot?.to===swap.value;
  before.value=valid?snapshot.from:started.value;
  const targets=valid?snapshot.enemies||[]:[];
  opponent.innerHTML='<option value="">No specific enemy</option>'+[...roster].sort((a,b)=>Number(targets.includes(b.key))-Number(targets.includes(a.key))||a.name.localeCompare(b.name))
   .map(h=>`<option value="${h.key}">${escape(h.name)}${targets.includes(h.key)?' · spotted':''}</option>`).join('');
  opponent.value=valid?snapshot.target??'':'';
  answer.value=valid?snapshot.answer??'':'';
 }
 form.elements.hero.onchange=()=>{snapshot=null;updateSwitch()};
 form.elements.swap.onchange=updateSwitch;
 form.elements.before.onchange=()=>{snapshot=null;form.elements.answer.value='';form.elements.opponent.value=''};
 function save(next){
  try{localStorage.setItem(storageKey,JSON.stringify(next))}
  catch{$('#climb-message').textContent='Could not save this entry in your browser.';return false}
  data=next;
  return true;
 }
 function render(){
  const context=getContext();
  renderedContext=contextKey(context);
  const track=climbTrack(context);
  const previous=data.entries.filter(entry=>climbTrack(entry)===track&&
   (entry.season?entry.season===seasonId:Date.parse(entry.at)>=Date.parse('2026-12-09T00:00:00Z')));
  $('#climb-track').textContent=`${trackLabel(context)} · Season 6 · Saved in this browser`;
  const latest=previous.at(-1);
  const target=data.targets[track]??(context.queue==='5v5'?data.targets[context.role]:undefined)??{tier:'diamond',division:5,progress:0};
  const report=climbEstimate(previous,latest?.rank,target);
  const estimates={
   missing:'Log the signed progress shown after your games to start an estimate.',
   thin:'The estimate needs 20 logged games with a progress change.',
   flat:'Recent progress is flat or declining.',
   uncertain:'Recent gains vary too much to estimate a game count.',
   reached:'Target reached.',
   estimated:`About ${report.low}–${report.high} games at your recent pace.`
  };
  const gap=latest?Math.max(0,rankPoints(target)-rankPoints(latest.rank)):null;
  $('#climb-summary').innerHTML=`<h2>${latest?`${rankLabel(latest.rank)} · ${latest.rank.progress}%`:'Rank pending first entry'}</h2>
   <p><strong>${estimates[report.status]}</strong> Target ${rankLabel(target)}${gap===null?'':` · ${gap} points to target`}.</p>
   ${report.count?`<p class="fineprint">${report.count} matches with a progress change · ${date(report.first)}–${date(report.last)} · ${report.mean>=0?'+':''}${report.mean.toFixed(1)} points/game.</p>`:''}
   <details><summary>How the estimate works</summary><p>Earlier logs stay saved. Untagged logs count from December 9 UTC, the first full day after launch. Uses up to 40 logged changes on this ladder. A division counts as 100 points. The range uses the middle 80% of estimated pace from resampled groups of five games. It assumes your pace and rank modifiers stay similar. Log consecutive games and leave Change blank when Overwatch omits it.</p></details>`;
  targetForm.elements.tier.value=target.tier;
  targetForm.elements.division.value=target.division;
  $('#climb-games').innerHTML=previous.length?previous.slice(-15).reverse().map(entry=>`<div class="climb-row"><span><strong>${capital(entry.result)} · ${rankLabel(entry.rank)} · ${entry.rank.progress}%</strong>
   <small>${date(entry.at)} · ${escape(map(entry.map))}${entry.allies?.length?' · With '+entry.allies.map(k=>escape(hero(k)?.name??'')).join(', '):''} · ${escape(hero(entry.hero)?.name??'Hero unlogged')}${entry.switchLog?.from&&entry.switchLog.from!==entry.hero?' → '+escape(hero(entry.switchLog.from)?.name??''):''}${entry.swap?' → '+escape(hero(entry.swap)?.name??'Hero unlogged'):''}
   ${(entry.issues||[]).map(k=>issues[k]?.[0]).filter(Boolean).join(" · ")} ${Number.isFinite(entry.change)?' · '+(entry.change>=0?'+':'')+entry.change+' points':''}</small></span>
   <button type="button" data-climb-edit="${escape(entry.id)}" aria-label="Edit ${entry.result} on ${escape(map(entry.map))}">Edit</button></div>`).join(''):'<p>No matches logged on this ladder.</p>';
  const recent=seasonGames(context,previous);
  $('#weekly-review').innerHTML=review(recent,context,roster,map);
  const trends=Object.entries(issues).map(([k,[name,tip]])=>({name,tip,...summarize(recent.filter(g=>g.issues?.includes(k)))}));
  for(const side of ['offense','defense']){
   trends.push({name:side==='offense'?'Attacking':'Defending',tip:'Review your opening angle on this side.',...summarize(recent.filter(g=>g.side===side))});
  }
  const format=s=>s.n?`${s.n-s.w} losses in ${s.n} · ${Math.round(100*s.rate)}% wins (95% interval ${Math.floor(100*s.low)}–${Math.ceil(100*s.high)}%)`:'';
  const patterns=trends.filter(s=>s.n>=5).sort((a,b)=>a.rate-b.rate);
  $('#review-patterns').innerHTML='<h2>Review patterns</h2>'+ (patterns.map(s=>`<p><strong>${s.name}</strong> · ${format(s)} ${s.rate<.5?s.tip:''}</p>`).join('')||'<p>Log five decisive games with the same tag or side to see a pattern.</p>')+'<small>Season 6 · same role and queue. These are game results by reported situation, not causes. Side means the last selected side. Intervals use the Wilson method.</small>';
  const counts=new Map();
  for(const entry of previous){
   for(const key of new Set([entry.hero,entry.switchLog?.from,entry.swap].filter(Boolean))){
    const count=counts.get(key)??{win:0,loss:0,draw:0,swaps:0};
    count[entry.result]++;
    if(entry.swap)count.swaps++;
    counts.set(key,count);
   }
  }
  $('#climb-heroes').innerHTML=counts.size?`<p class="fineprint">A swapped game counts for each logged hero in that game.</p>
   ${[...counts].map(([key,count])=>`<p>${escape(hero(key)?.name??key)} · ${count.win}W ${count.loss}L ${count.draw}D · ${count.swaps} with swaps</p>`).join('')}`:'<p>No hero results yet.</p>';

  const records=[...counts.keys()].map(k=>({key:k,...heroHistory(k,recent)})).filter(s=>s.n);
  if(records.length)$('#climb-heroes').innerHTML+='<h3>Personal form · no swaps</h3>'+records.map(s=>`<p>${escape(hero(s.key)?.name||s.key)} · ${format(s)} · ${s.n<10?'Needs '+(10-s.n)+' more for live scoring':'Used in live scoring'}</p>`).join('')+'<small>Last 40 decisive games per hero. From 10 games, results are pulled toward 50% with 24 neutral games and capped at ±0.055 score. Public win rates are unchanged.</small>';
  const entry=editing&&data.entries.find(game=>game.id===editing);
  const match=entry??context;
  const initial=entry?.rank??latest?.rank??{tier:context.rank,division:5,progress:''};
  const options=roster.filter(item=>match.queue==='6v6-open'||item.role===match.role).map(item=>`<option value="${item.key}">${escape(item.name)}</option>`).join('');
  form.elements.hero.innerHTML='<option value="">Unlogged</option>'+options;
  form.elements.swap.innerHTML='<option value="">No swap logged</option>'+options;
  $('#climb-context').textContent=`${map(match.map)} · ${trackLabel(match)}`;
  form.elements.tier.value=tiers.includes(initial.tier)?initial.tier:'gold';
  form.elements.division.value=initial.division;
  form.elements.progress.value=initial.progress;
  form.elements.result.value=entry?.result??'';
  form.elements.change.value=entry?.change??'';
  snapshot=match.switchLog?.map===match.map&&match.switchLog.to===(entry?match.swap:match.hero)?match.switchLog:null;
  const switched=!entry&&match.first&&match.hero&&(match.first!==match.hero||snapshot);
  form.elements.before.innerHTML='<option value="">Unknown</option>'+options;
  form.elements.hero.value=(switched?match.first:match.hero)??'';
  form.elements.swap.value=switched?match.hero:entry?.swap??'';
  updateSwitch();
  if(switched)$('#climb-context').textContent+=' · Check the first and last heroes before saving.';
  for(const box of form.querySelectorAll('[name=issue]'))box.checked=entry?.issues?.includes(box.value)??false;
  $('#climb-form-title').textContent=entry?'Edit match':'Log a match';
  $('#climb-cancel').hidden=!entry;
 }
 targetForm.onsubmit=event=>{
  event.preventDefault();
  const track=climbTrack(getContext());
  const rank={tier:targetForm.elements.tier.value,division:Number(targetForm.elements.division.value),progress:0};
  if(validRank(rank)&&save({...data,targets:{...data.targets,[track]:rank}}))render();
 };
 form.onsubmit=event=>{
  event.preventDefault();
  const match=editing?data.entries.find(game=>game.id===editing):getContext();
  if(!match)return;
  const values=new FormData(form);
  const rank={tier:values.get('tier'),division:Number(values.get('division')),progress:Number(values.get('progress'))};
  if(!validRank(rank)||!results.includes(values.get('result')))return;
  const change=values.get('change')===''?null:Number(values.get('change'));
  const started=values.get('hero')||null,swapped=values.get('swap')||null;
  const from=values.get('before')||null;
  if(swapped&&swapped===from){
   $('#climb-message').textContent='Choose a different hero for the swap.';
   return;
  }
  const entry={season:seasonId,id:editing??crypto.randomUUID(),at:editing?match.at:new Date().toISOString(),queue:match.queue??'5v5',role:match.role,map:match.map,
   result:values.get('result'),rank,change,hero:started,swap:swapped,side:match.side||'any',
   enemies:match.enemies??[],
   switchLog:swapped&&from?{
    ...(snapshot?.to===swapped&&snapshot.from===from?snapshot:{}),from,to:swapped,map:match.map,
    target:values.get('opponent')||null,answer:values.get('answer')||null
   }:null,
   issues:values.getAll('issue').filter(k=>Object.hasOwn(issues,k)),
   allies:started===match.hero&&!swapped?(match.allies??[]).filter(k=>k!==started):[]};
  const entries=editing?data.entries.map(game=>game.id===editing?entry:game):[...data.entries,entry];
  if(!save({...data,entries}))return;
  editing=null;
  render();
  $('#climb-message').textContent='Match saved.';
 };
 root.onclick=event=>{
  const button=event.target.closest('[data-climb-edit]');
  if(button){
   editing=button.dataset.climbEdit;
   render();
   form.elements.result.focus();
  }
  if(event.target.id==='climb-cancel'){editing=null;render()}
 };
 return {render,sync(){
  if(renderedContext!==contextKey(getContext()))render();
 }};
}
