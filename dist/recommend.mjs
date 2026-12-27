import {rankedContext} from './rank-context.mjs?v=20261227164912';
import {teamFit} from './team-fit.mjs?v=20261227164912';
import {mapOptions,sixRecord} from './lineups.mjs?v=20261227164912';
import raw from './owtics-data.mjs?v=20261227164912';
import {verifiedRegions} from './season-scope.mjs';
const owtics={...raw,regions:verifiedRegions(raw.regions)};
const community={ranks:{},scope:'Season 6 only · Rolling Counterwatch samples excluded.'};
import {queueRules} from './queues.mjs';
import counterpick from './counterpick-data.mjs?v=20261227164912';
const clamp=(x,a=-1,b=1)=>Math.min(b,Math.max(a,x));
const weighted=items=>{const present=items.filter(x=>Number.isFinite(x.value)&&x.weight>0);return present.length?present.reduce((s,x)=>s+x.value*x.weight,0)/present.reduce((s,x)=>s+x.weight,0):null};
export function blendMapWinRate(official,community){
 return weighted([{value:official,weight:.75},{value:community,weight:.25}]);
}
const rateSignal=r=>Number.isFinite(r)?clamp((r-50)/12, -1,1):0;
const row=(rows,k)=>rows?.find(v=>(v.hero??v[0])===k);
const record=(r,source)=>r?{source,rate:r.winrate??r[1],pick:r.pickrate??r[2]}:null;
export const DATA_SOURCES={owtics,community,counterpick};
const SIX_PLAYER_SOURCES={owtics:{regions:{}},community,counterpick};
export const dataForQueue=queue=>queueRules(queue).official?DATA_SOURCES:SIX_PLAYER_SOURCES;
// Positive scores favor the candidate against the selected enemy.
export function scoreMatchup(enemy,candidate,ratings,matchups,queue) {
 const mirror=enemy===candidate;
 const cp=mirror?5:ratings[enemy]?.[candidate];
 const communityPair=mirror?{score:0,users:Infinity}:matchups?.[enemy]?.[candidate];
 const cwScore=communityPair&&communityPair.users>=50?communityPair.score:null;
 const official=queueRules(queue).official;
 const signal=weighted([
  {value:Number.isFinite(cp)?clamp((cp-5)/4):null,weight:official ? .6 : .3},
  {value:Number.isFinite(cwScore)?Math.tanh(cwScore/12):null,weight:official ? .4 : .7}
 ]);
 return {enemy,cp:Number.isFinite(cp)?cp:null,cwScore,cwUsers:communityPair?.users??null,signal};
}
export function recommend({state,heroes,comp=[],priority=null,allies=[],mapStats=[],tierStats=[],pool=null,banned=[],minimum=state.minimum??48,data=dataForQueue(state.queue),sidePlan=()=>null}) {
 // Untagged API records and previous browser caches are never season evidence.
 if(data===DATA_SOURCES||!queueRules(state.queue).official){mapStats=[];tierStats=[]}
 const selected=[...new Set(comp.filter(Boolean))];
 const teammates=[...new Set(allies.filter(Boolean))];
 const ow=state.platform==='pc'?data.owtics.regions[state.region]?.[state.rank]:null;
 const cw=data.community.ranks[state.rank];
 const blocked=new Set([...banned,...teammates]);
 const sixFit=data===SIX_PLAYER_SOURCES&&selected.length?
  new Map(mapOptions(state,heroes,[],null,0,teammates).map(p=>[p.hero.key,p])):null;
 const result=heroes.filter(h=>h.role===state.role&&!blocked.has(h.key)&&(!pool||pool.includes(h.key))).map(hero=>{
  const k=hero.key,ofMap=record(row(mapStats,k),'Blizzard / OverFast'),owMap=record(row(ow?.[state.map]?.rows,k),'OWTICS'),ofTier=record(row(tierStats,k),'Blizzard / OverFast'),owTier=record(row(ow?.all?.rows,k),'OWTICS');
  const cwMap=cw?.maps[state.map]?.[k],cwTier=cw?.baseline[k];
  // These two official mirrors share one fixed evidence budget, preventing double votes.
  const officialMap=weighted([{value:ofMap?.rate,weight:.7},{value:owMap?.rate,weight:.3}]);
  const officialTier=weighted([{value:ofTier?.rate,weight:.7},{value:owTier?.rate,weight:.3}]);
  // Blizzard World was rebuilt. Downweight the rolling sample when newer official evidence exists.
  const mapRate=state.map==='blizzard-world'
   ?weighted([{value:officialMap,weight:.95},{value:cwMap?.rate,weight:.05}])
   :blendMapWinRate(officialMap,cwMap?.rate);
  const tierRate=weighted([{value:officialTier,weight:.85},{value:cwTier?.rate,weight:.15}]);
  const mapPart=rateSignal(mapRate),tierPart=rateSignal(tierRate),preScore=weighted([{value:Number.isFinite(tierRate)?tierPart:null,weight:.55},{value:Number.isFinite(mapRate)?mapPart:null,weight:.45}]);
  const pairs=selected.map(enemy=>scoreMatchup(enemy,k,data.counterpick.ratings,cw?.matchups,state.queue));
  const known=pairs.filter(p=>p.signal!==null),focus=known.find(p=>p.enemy===priority);
  const matchScore=selected.length?(pairs.reduce((s,p)=>s+(p.signal??0),0)+(focus?.signal??0))/(selected.length+Number(!!focus)):0;
  const allyPairs=teammates.map(ally=>{
   const pair=cw?.synergies?.[k]?.[ally];
   return {ally,lift:pair?.[0]??null,sample:pair?.[1]??null};
  });
  const allyKnown=allyPairs.filter(pair=>Number.isFinite(pair.lift));
  const allyScore=teammates.length?allyKnown.reduce((sum,pair)=>sum+Math.tanh(pair.lift/5),0)/teammates.length:0;
  const hasEnemy=known.length>0,hasAlly=allyKnown.length>0;
  const contextScore=preScore===null?null:preScore*(1-(hasEnemy ? .4 : 0)-(hasAlly ? .2 : 0))+(hasEnemy ? .4*matchScore : 0)+(hasAlly ? .2*allyScore : 0);
  const plan=sidePlan(hero);
  const tactical=contextScore===null&&hasEnemy&&(data===SIX_PLAYER_SOURCES||state.platform==='console');
  const fit=sixFit?.get(k);
  const six=sixFit?sixRecord(state,k):null;
  const guide=sixFit ? .75*matchScore+.25*(fit?.score??.23*(six?.edge??0)) : matchScore;
  const individual=tactical?guide:contextScore;
  const fitGuide=(data===DATA_SOURCES||data===SIX_PLAYER_SOURCES)?teamFit(teammates,selected,k,undefined,state.queue):null;
  const teamWeight=selected.length ? .14 : state.queue==='5v5' ? .45 : .24;
  const base=individual===null?null:individual+(fitGuide?.edge??0)*teamWeight;
  const rawScore=plan&&base!==null ? .9*base+.1*plan.fit : base;
  const graduated=minimum===48&&data===DATA_SOURCES;
  const penalty=graduated&&Number.isFinite(tierRate)?Math.min(.12,Math.max(0,48-tierRate)*.014):0;
  const score=rawScore===null?null:rawScore-penalty;
  const mapEvidence=[ofMap,owMap,cwMap?{source:'Counterwatch',rate:cwMap.rate,sample:cwMap.sample}:null].filter(Boolean);
  const tierEvidence=[ofTier,owTier,cwTier?{source:'Counterwatch',rate:cwTier.rate,sample:cwTier.sample}:null].filter(Boolean);
  const sources=[...new Set([...mapEvidence,...tierEvidence].map(x=>x.source).concat(pairs.some(p=>p.cp!==null)?['CounterPickGG']:[],pairs.some(p=>p.cwScore!==null)?['Counterwatch']:[]))];
  const qualifies=Number.isFinite(tierRate)&&(graduated||tierRate>=minimum)&&Number.isFinite(mapRate);
  return {hero,penalty,graduated,rankContext:rankedContext(state,k),fitGuide,six,mapPlan:fit?.reason,tactical,qualifies,minimum,tierRate,mapRate,officialTier,officialMap,preScore,score,sidePlan:plan,matchScore,pairs,allyPairs,allyKnown,allyScore,knownCount:known.length,good:pairs.filter(p=>p.signal>.08).sort((a,b)=>b.signal-a.signal),bad:pairs.filter(p=>p.signal<-.08).sort((a,b)=>a.signal-b.signal),mapEvidence,tierEvidence,sources,mapLift:Number.isFinite(mapRate)&&Number.isFinite(tierRate)?mapRate-tierRate:null,primaryMap:ofMap??owMap??mapEvidence[0]??null,primaryTier:ofTier??owTier??tierEvidence[0]??null,scopeNotes:[queueRules(state.queue).official&&state.platform!=='pc'?'OWTICS excluded: platform scope not published.':null,ow?.all?.tier==='GRANDMASTER_AND_CHAMPION'?'OWTICS groups Grandmaster with Champion.':null,data.community.scope].filter(Boolean)};
 });
 result.sort((a,b)=>(b.score??-Infinity)-(a.score??-Infinity)||(b.tierRate??-Infinity)-(a.tierRate??-Infinity)||a.hero.name.localeCompare(b.hero.name));
 return {picks:result.filter(p=>p.qualifies||p.tactical),all:result,enemies:selected,missing:result.every(p=>p.preScore===null),sourceDates:{owtics:data.owtics.retrievedAt,owticsMap:ow?.[state.map]?.retrievedAt??data.owtics.retrievedAt,community:cw?.generatedAt,counterpick:data.counterpick.retrievedAt,synergy:cw?.synergyDate}};
}
export function compareHero(result,current){const own=result.all.find(p=>p.hero.key===current),best=result.picks[0];if(!own||!best||!Number.isFinite(own.score))return {action:'unknown',current:own,best};if(best.hero.key===current||(own.qualifies||own.tactical)&&best.score-own.score<.08)return {action:'stay',current:own,best:own};return {action:'consider',current:own,best,delta:best.score-own.score};}
