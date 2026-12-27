import {fits} from './fight.mjs?v=49';
import {issues,eligible,readLocal} from './competition.mjs?v=47';
import {dataForQueue} from './recommend.mjs?v=47';
import {escape} from './recommend-ui.mjs?v=47';

export const answers={yes:'Yes',partial:'Partially',no:'No',late:'Too late to tell'};
function groups(rows,keys){
 const result=new Map();
 for(const row of rows)for(const key of new Set(keys(row))){
  if(!result.has(key))result.set(key,[]);
  result.get(key).push(row);
 }
 return [...result].sort((a,b)=>b[1].length-a[1].length);
}
const loss=rows=>rows.filter(g=>g.result==='loss').length;
const record=rows=>loss(rows)+(loss(rows)===1?' loss':' losses')+' / '+rows.length+(rows.length===1?' game':' games');
const signed=n=>(n>0?'+':'')+n;

export function weekly(games,now=Date.now()){
 const week=games.filter(g=>Date.parse(g.at)>=now-7*86400000&&Date.parse(g.at)<=now&&g.result!=='draw');
 const recurring=keys=>groups(week,keys).filter(([,rows])=>rows.length>=5&&loss(rows)>rows.length/2)
  .sort((a,b)=>loss(b[1])-loss(a[1]))[0];
 return {n:week.length,tag:recurring(g=>g.issues||[]),enemy:recurring(g=>g.enemies||[])};
}

export function review(games,state,roster,map){
 const name=k=>escape(roster.find(h=>h.key===k)?.name||k);
 const swaps=games.filter(g=>g.swap);
 const logged=swaps.filter(g=>g.switchLog?.from&&Object.hasOwn(answers,g.switchLog.answer));
 const history=groups(logged,g=>[JSON.stringify([g.switchLog.from,g.swap,g.switchLog.target])]);
 const results=history.map(([,rows])=>{
  const {from,to,target}=rows[0].switchLog;
  const count=k=>rows.filter(g=>g.switchLog.answer===k).length;
  return '<p><b>'+name(from)+' → '+name(to)+(target?' vs '+name(target):' · No target')+'</b> · '+count('yes')+'/'+rows.length+' solved · '+count('partial')+' partial · '+count('no')+' no · '+count('late')+' too late</p>';
 });
 const week=weekly(games);
 let priority='No recurring pattern yet. Look for five decisive games with the same tag or enemy and a majority of losses.';
 if(week.tag){
  const [key,rows]=week.tag;
  if(Object.hasOwn(issues,key))priority=issues[key][0]+' · '+record(rows)+'. '+issues[key][1];
 }
 if(week.tag&&['air','reach','peel','break'].includes(week.tag[0])){
  const [trait,rows]=week.tag;
  const main=groups(rows.filter(g=>g.result==='loss'),g=>[g.hero])[0]?.[0];
  const ready=readLocal('hs-ready');
  const threats=groups(rows.filter(g=>g.result==='loss'),g=>g.enemies||[]).filter(([,seen])=>seen.length>=2);
  const ratings=dataForQueue(state.queue).counterpick.ratings;
  const score=h=>threats.reduce((sum,[key,seen])=>sum+((ratings[key]?.[h.key]??5)-5)*seen.length,0);
  const backup=roster.filter(h=>h.role===state.role&&h.key!==main&&fits(h.key,trait)&&eligible(h.key,ready))
   .sort((a,b)=>score(b)-score(a))[0];
  if(backup&&score(backup)>0)priority+=' Practice '+name(backup.key)+' (role fit and guide ratings against recurring opponents).';
 }
 if(week.enemy&&!week.tag){
  const [enemy,rows]=week.enemy;
  const ratings=dataForQueue(state.queue).counterpick.ratings[enemy]||{};
  const ready=readLocal('hs-ready');
  const main=groups(rows.filter(g=>g.result==='loss'),g=>[g.hero])[0]?.[0];
  const options=roster.filter(h=>h.role===state.role&&h.key!==main&&h.key!==enemy&&ratings[h.key]>5&&eligible(h.key,ready));
  const backup=options.sort((a,b)=>ratings[b.key]-ratings[a.key])[0];
  priority='Review your first death against '+name(enemy)+' · '+record(rows)+'.';
  if(backup)priority+=' Practice '+name(backup.key)+' vs '+name(enemy)+' (CounterPickGG guide).';
 }
 const maps=groups(games.filter(g=>Number.isFinite(g.change)),g=>[g.map])
  .map(([key,rows])=>({key,n:rows.length,net:rows.reduce((a,g)=>a+g.change,0)})).sort((a,b)=>a.net-b.net);
 const opponents=groups(games,g=>g.enemies||[]).filter(([,rows])=>loss(rows)>=2).sort((a,b)=>loss(b[1])-loss(a[1]));
 const sessions=[[],[],[]];
 let prev=0,i=0;
 for(const game of games){
  const time=Date.parse(game.at);
  if(time-prev>=3600000)i=0;
  sessions[Math.min(i++,2)].push(game);
  prev=time;
 }
 return '<h2>Last 7 days · '+week.n+' decisive games</h2><p>'+priority+'</p>'+
  '<h3>Did switching help?</h3><p>'+swaps.length+' games with a switch out of '+games.length+' games · '+swaps.filter(g=>g.issues?.includes('late')).length+' tagged late. Answers are your own assessment, separate from wins.</p>'+
  (results.slice(0,2).join('')||'<p>Rate a switch when saving a match to start comparing.</p>')+
  '<details><summary>Season review · maps, enemies, sessions and all switches</summary>'+
  '<p>Same role and queue. Last recorded lineup only. Associations can reflect incomplete entries and do not establish cause.</p>'+
  '<h3>Map progress · signed changes only</h3>'+(maps.map(m=>escape(map(m.key))+' '+signed(m.net)+' points ('+m.n+' games)').join(' · ')||'No signed changes yet.')+
  '<h3>Seen in at least two losses</h3>'+(opponents.map(([key,rows])=>name(key)+' · '+record(rows)).join('<br>')||'No repeat opponents yet.')+
  '<h3>Game order</h3>'+sessions.map((rows,j)=>['First','Second','Third or later'][j]+' · '+record(rows)).join('<br>')+
  '<p>Estimated from save times, split after an hour without a log on this track. Games include draws.</p>'+results.slice(2).join('')+'</details>';
}

export function pastSwitches(games,own,candidates,enemies,name){
 const rows=games.map(g=>g.switchLog).filter(s=>s?.from===own&&candidates.includes(s.to)&&enemies.includes(s.target)&&Object.hasOwn(answers,s.answer));
 const lines=groups(rows,s=>[s.to+':'+s.target]).map(([,group])=>{
  const {to,target}=group[0];
  return escape(name(own))+' → '+escape(name(to))+' vs '+escape(name(target))+': '+group.filter(s=>s.answer==='yes').length+'/'+group.length+' solved';
 });
 return lines.length?'<p>Your switch reports · same season, role and queue · all maps<br>'+lines.join('<br>')+'</p>':'';
}

// Show descriptive evidence only for the exact switch and one unambiguous enemy.
export function personalNote(games,from,to,enemy){
 if(!enemy||!to)return '';
 const rows=games.map(g=>g.switchLog).filter(s=>s?.from===from&&s.to===to&&s.target===enemy&&Object.hasOwn(answers,s.answer));
 if(rows.length<5)return '';
 return 'You solved '+rows.filter(s=>s.answer==='yes').length+'/'+rows.length;
}
