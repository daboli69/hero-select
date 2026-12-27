import {recommend} from './recommend.mjs?v=20261227164912';

export function torbContext(state){
 return state.queue==='5v5'&&state.rank==='platinum'&&state.role==='damage';
}

const jobs=[
 {label:'Contest flyers',enemies:['pharah','echo'],heroes:{
  ashe:['Swap when Pharah or Echo can fire over your setup from open air.','Practice scoped shots from the edge of hard cover.','Check whether you forced the flyer to break line of sight without standing in the open.'],
  'soldier-76':['Swap when the flyers need sustained pressure from range.','Track a moving target across short bursts from cover.','Check whether the flyer gave up an angle while you stayed in healing range.'],
  cassidy:['Swap when flyers are committing inside revolver range.','Practice short flicks from cover to elevated targets.','Check whether you hit the first shot when the flyer committed.'],
  sojourn:['Swap when you can build rail charge from cover and threaten air space.','Practice charging rail on one target, then transferring to a higher target.','Check whether you had charge when the flyer took an exposed angle.']
 }},
 {label:'Pressure Sigma’s choke',enemies:['sigma'],heroes:{
  symmetra:['Swap when Grasp and the barrier stall your ranged pressure and you have cover to reach beam range.','Practice entering beam range through cover and backing out along the same route.','Check whether you pressured Sigma during Grasp without spending your escape.'],
  mei:['Swap when Sigma pushes a tight corner without immediate support.','Practice walling behind a tank as it crosses a doorway.','Check whether the wall separated Sigma from healing while your team could follow up.']
 }}
];

export function torbBackups({state,heroes,pool=[],banned=[],allies=[],mapStats,tierStats}){
 if(!torbContext(state))return [];
 return jobs.flatMap(job=>{
  const result=recommend({state,heroes,comp:job.enemies,banned,allies,mapStats,tierStats});
  const torb=result.all.find(pick=>pick.hero.key==='torbjorn');
  if(!torb?.bad.length)return [];
  const ranked=result.picks.flatMap(pick=>{
   const key=pick.hero.key;
   if(!Object.hasOwn(job.heroes,key))return [];
   const pairs=pick.pairs.filter(pair=>{
    const before=torb.pairs.find(previous=>previous.enemy===pair.enemy);
    return Number.isFinite(pair.signal)&&Number.isFinite(before?.signal)&&before.signal<-.08&&pair.signal-before.signal>=.12;
   });
   if(pick.score<=torb.score||!pairs.length)return [];
   return [{pick,pairs,score:pick.score+(pool.includes(key) ? .04 : 0)}];
  }).sort((a,b)=>b.score-a.score);
  const best=ranked[0];
  if(!best)return [];
  const [when,drill,review]=job.heroes[best.pick.hero.key];
  return [{...best,label:job.label,when,drill,review,sourceDates:result.sourceDates}];
 });
}

export function torbSwapAllowed(own,alt){
 return own?.pairs.some(pair=>Number.isFinite(pair.signal)&&pair.signal<-.12&&
  alt.pairs.some(next=>next.enemy===pair.enemy&&Number.isFinite(next.signal)&&next.signal-pair.signal>=.16));
}

export function turretTip(state,hero){
 if(!torbContext(state)||hero!=='torbjorn'||state.map!=='kings-row'||state.side!=='defense')return '';
 return `<details class="torb-turret"><summary><strong>Point A turret · Try Hotel</strong>
  <span>Just inside Hotel’s point-side doorway. Covers the Hotel flank.</span><span>Move if they prefire Hotel or take another route.</span></summary>
  <p>Compare the inside corner with a turret outside the same exit, along the point-side wall. In a custom lobby, walk the Hotel route from the attack side and check where each turret first sees you and where you can clear it from cover.</p>
  <p>Provisional placement test · 0 verified fights · current sightlines pending a lobby check.</p>
  <p><a href="https://overwatch.blizzard.com/en-us/heroes/torbjorn/" target="_blank" rel="noopener">Blizzard ability reference</a></p></details>`;
}
