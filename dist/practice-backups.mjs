import {dataForQueue,recommend,scoreMatchup} from './recommend.mjs?v=20261227164912';

export function practiceBackups({main,roster,spotted=[],pool=[],...options}){
 const {state,banned=[]}=options;
 const data=dataForQueue(state.queue);
 const matchups=data.community.ranks[state.rank]?.matchups;
 const threats=roster.filter(hero=>hero.key!==main.key&&!banned.includes(hero.key))
  .map(hero=>({hero,signal:scoreMatchup(hero.key,main.key,data.counterpick.ratings,matchups,state.queue).signal}))
  .filter(threat=>Number.isFinite(threat.signal)&&threat.signal<-.12)
  .sort((a,b)=>Number(spotted.includes(b.hero.key))-Number(spotted.includes(a.hero.key))||a.signal-b.signal);

 const selected=[];
 for(const threat of threats){
  const analysis=recommend({...options,comp:[threat.hero.key]});
  const baseline=analysis.all.find(pick=>pick.hero.key===main.key);
  if(!Number.isFinite(baseline?.score))continue;
  const candidates=analysis.picks.filter(pick=>pick.hero.key!==main.key&&
   !selected.some(option=>option.pick.hero.key===pick.hero.key)&&
   pick.pairs[0]?.signal>=.08&&pick.pairs[0].signal-threat.signal>=.16&&pick.score>baseline.score);
  const pick=candidates.sort((a,b)=>(b.score+Number(pool.includes(b.hero.key))*.04)-
   (a.score+Number(pool.includes(a.hero.key))*.04))[0];
  if(!pick)continue;
  selected.push({pick,label:`Into ${threat.hero.name}`,pairs:pick.pairs,sourceDates:analysis.sourceDates,
   when:`Practice this swap for fights where ${threat.hero.name} repeatedly stops your ${main.name} game plan.`,
   review:`Check the first fight after a swap. Did ${threat.hero.name} still stop you from doing your job?`});
  if(selected.length===2)break;
 }
 return selected;
}
