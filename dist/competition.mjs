import {seasonId} from './season-scope.mjs';
// Competitive preferences are independent of the practice notebook.
export const readLocal=(key,fallback={})=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
export function eligible(key,settings=readLocal('hs-ready')){
 const value=settings[key];
 return value!=='Learning'&&(!settings.strict||value==='Main'||value==='Comfortable');
}
export function competitiveOrder(options,own,state={},settings=readLocal('hs-ready')){
 const games=seasonGames(state);
 const bonus={Main:.085,Comfortable:.045};
 return options.filter(p=>p.hero.key===own||eligible(p.hero.key,settings)).map(p=>{
  const stats=heroHistory(p.hero.key,games);
  p.personal=stats;
  if(stats.bonus&&Number.isFinite(p.score)){
   p.score+=stats.bonus;
   (p.reasons??=[]).push('You '+stats.w+'–'+(stats.n-stats.w));
  }
  const label=settings[p.hero.key];
  if(settings.ease&&p.hero.key!==own&&Number.isFinite(p.score)){
   const {level}=execution(p.hero.key);
   p.score+=level==='Accessible' ? .04:level==='Moderate'?0:-.04;
  }
  const amount=bonus[label]??0;
  if(amount&&Number.isFinite(p.score)){
   p.score+=amount;
   (p.reasons??=[]).push(label);
  }
  return p;
 }).sort((a,b)=>b.score-a.score);
}

export const issues={
 air:['Flyers','Check who had a clear angle on the flyer.'],
 reach:['High ground','Review your approach to the first contested ledge.'],
 peel:['Backline pressure','Check when you first turned to help a support.'],
 break:['Choke','Find a second entrance before the next push.'],
 late:['Late swap','Review the first fight where your matchup changed.'],
 aim:['Aim','Rehearse the missed shot at the same range.'],
 angle:['Positioning','Find the last piece of cover before your death.'],
 sync:['Coordination','Check how many teammates were ready when you went in.']
};
export function summarize(rows){
 const games=rows.filter(g=>['win','loss'].includes(g.result));
 const n=games.length,w=games.filter(g=>g.result==='win').length;
 if(!n)return {n,w,bonus:0};
 const rate=w/n,z=1.96,den=1+z*z/n;
 const center=(rate+z*z/(2*n))/den,span=z*Math.sqrt(rate*(1-rate)/n+z*z/(4*n*n))/den;
 return {n,w,rate,low:center-span,high:center+span,
  bonus:n<10?0:Math.max(-.055,Math.min(.055,.42*(w-n/2)/(n+24)))};
}
export function seasonGames(state,entries=readLocal('hs-climb-v1').entries){
 return (Array.isArray(entries)?entries:[]).filter(g=>g.season===seasonId&&g.queue===state.queue&&g.role===state.role);
}
export function heroHistory(key,rows){
 return summarize(rows.filter(g=>g.hero===key&&!g.swap).slice(-40));
}
export function execution(key){
 const groups=[
  ['Precision','Scoped flicks','Aim at one head-height angle and reset to cover.','widowmaker ashe ana'],
  ['Precision','First shots','Stop your crosshair before each click.','cassidy illari'],
  ['Demanding','Projectile lead','Lead strafes and use cover between volleys.','hanzo zenyatta kiriko freja'],
  ['Demanding','Mobility','Reacquire a target after every movement ability.','genji tracer doomfist wrecking-ball echo venture vendetta hazard lucio'],
  ['Demanding','Charge timing','Build charge from cover before taking a precision shot.','sojourn'],
  ['Accessible','Tracking','Track a moving target in bursts from cover.','soldier-76 bastion mauga'],
  ['Accessible','Spacing','Hold cover in effective range and keep an exit.','moira mercy brigitte reinhardt winston reaper torbjorn junkrat'],
  ['Moderate','Tracking','Maintain contact as the target changes direction.','zarya symmetra dva orisa sombra juno baptiste emre'],
 ];
 const [level,task,drill]=groups.find(g=>g[3].split(' ').includes(key))||['Moderate','Timing','Use one ability from cover, then rotate before the next push.'];
 return {level,task,drill};
}
