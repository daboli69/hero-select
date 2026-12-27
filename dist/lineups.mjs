import {teamFit,teamStyle,soloTankPlans,fivePair} from './team-fit.mjs?v=20261227164912';
import ranked from './ranked-six.mjs?v=20261227164912';
import {queueRules} from './queues.mjs';

// Map plans are editorial, never measured pair or map win rates.
// Each entry lists a default plan, alternative plan, key threat and objective.
export const routes={
 'aatlis':['rush','dive','juno','Rotate through cover before the next point opens.'],
 'antarctic-peninsula':['brawl','rush','mei','Take the indoor corners together and deny the short flank.'],
 'blizzard-world':['dive','poke','ashe','Clear the first high ground before escorting through the bend.'],
 busan:['rush','poke','lucio','Cross the open lanes quickly and contest the objective from two doors.'],
 'circuit-royal':['poke','dive','widowmaker','Own the uphill sightline before crossing the hairpin.'],
 colosseo:['rush','brawl','ana','Stage behind the bridge before pushing through the long lane.'],
 dorado:['dive','poke','winston','Clear the balconies above the first arch together.'],
 eichenwalde:['brawl','dive','mei','Cross the first arch as a group, then clear the castle wall.'],
 esperanca:['rush','dive','tracer','Take the bridge and guard the shortcut behind the bot.'],
 grimsvotn:['poke','rush','sigma','Hold the next long corner ahead of the payload.'],
 havana:['poke','brawl','widowmaker','Use cover on the opening street and fight closer inside the distillery.'],
 hollywood:['dive','brawl','dva','Contest the rooftops overlooking the western streets.'],
 ilios:['dive','rush','lucio','Control the side routes and stay away from exposed ledges.'],
 junkertown:['poke','dive','widowmaker','Split the first long lane between two covered angles.'],
 'lijiang-tower':['brawl','rush','symmetra','Reach the control room together and hold the exits.'],
 'kings-row':['brawl','rush','mei','Turn the statue corner together and watch Hotel.'],
 midtown:['brawl','dive','ramattra','Use the train for cover and check the upper platform.'],
 nepal:['brawl','dive','reinhardt','Hold the nearest doorway and keep a safe path off point.'],
 'neon-junction':['rush','poke','juno','Move early to the next choke and cover both approaches.'],
 'new-junk-city':['rush','brawl','lucio','Take the inside route and stage at the next point early.'],
 'new-queen-street':['rush','dive','tracer','Check the side streets before committing to the bot.'],
 numbani:['dive','poke','winston','Secure the first upper walkway and pressure the opposite balcony.'],
 oasis:['dive','rush','dva','Use the upper lanes to pinch the point from two sides.'],
 paraiso:['dive','rush','ashe','Clear the balcony over the first choke before moving through.'],
 rialto:['poke','brawl','sigma','Pressure the bridge from cover and clear the canal flank.'],
 'route-66':['poke','dive','ashe','Control the gas station roof and the bend below it.'],
 runasapi:['rush','poke','juno','Use the side streets to rotate ahead of the robot.'],
 samoa:['rush','dive','lucio','Take a short approach and hold the safe side of the point.'],
 'shambali-monastery':['poke','brawl','sigma','Clear the uphill corner before committing to the switchback.'],
 suravasa:['rush','dive','juno','Move as a unit between points and deny the closest doorway.'],
 'watchpoint-gibraltar':['dive','poke','winston','Take the catwalks and clear the shuttle before dropping.']
};
const profiles={
 brawl:{
  name:'Brawl',tank:'reinhardt zarya ramattra dva orisa sigma',damage:'mei cassidy reaper torbjorn symmetra junkrat bastion venture',support:'baptiste lucio kiriko moira juno ana',
  bans:'mei ana reaper ramattra baptiste zarya junkrat roadhog kiriko',
  jobs:['Lead through the choke','Protect the entry','Split their front line','Cover the close angle','Sustain the push','Speed or peel']},
 dive:{
  name:'Dive',tank:'winston dva wrecking-ball hazard doomfist zarya',damage:'tracer genji echo sojourn freja pharah soldier-76',support:'ana brigitte kiriko juno lucio zenyatta',
  bans:'brigitte cassidy dva ana torbjorn winston ashe reaper kiriko',
  jobs:['Start the dive','Cover the jump','Find the backline','Finish the focus target','Heal across levels','Guard the backline']},
 poke:{
  name:'Poke',tank:'sigma dva orisa zarya ramattra winston',damage:'widowmaker ashe hanzo sojourn soldier-76 freja echo torbjorn',support:'baptiste zenyatta ana mercy illari kiriko',
  bans:'widowmaker sigma ashe winston ana hanzo zenyatta dva mercy',
  jobs:['Hold the main angle','Deny the flank','Watch the long lane','Crossfire from cover','Hold the backline','Pressure at range']},
 rush:{
  name:'Rush',tank:'junker-queen zarya reinhardt dva ramattra hazard',damage:'reaper sojourn tracer cassidy mei venture genji soldier-76',support:'juno kiriko lucio moira baptiste brigitte',
  bans:'lucio juno mei ana tracer junker-queen kiriko reaper ramattra',
  jobs:['Call the push','Protect the push','Close the gap','Cover the rotation','Enable the entry','Keep the group alive']}
};
const threats={
 mei:'Walls off the front line',ana:'Anti-heal can stop the push',reaper:'Punishes stacked tanks',ramattra:'Pressures through shields',
 baptiste:'Can save a trapped team',zarya:'Protects a focused target',junkrat:'Controls narrow doors',roadhog:'Pulls players out of cover',
 kiriko:'Can cleanse the engage',brigitte:'Peels against dives',cassidy:'Stops mobile flankers',dva:'Denies shots and dives high ground',
 torbjorn:'Turret watches flank routes',winston:'Jumps isolated backlines',ashe:'Controls raised sightlines',widowmaker:'Locks down long lanes',
 sigma:'Holds open lanes behind cover',hanzo:'Threatens long sightlines',zenyatta:'Discord punishes exposed tanks',
 mercy:'Can undo a ranged pick',lucio:'Speeds rotations and displaces tanks',juno:'Speeds the whole rotation',
 tracer:'Pressures isolated supports', 'junker-queen':'Shout enables fast pushes',symmetra:'Teleports through chokes',reinhardt:'Controls tight corners'
};
for(const p of Object.values(profiles))for(const k of ['tank','damage','support','bans'])p[k]=p[k].split(' ');
const roles=['tank','damage','support'];
export function sixRecord(state,key){
 if(!['6v6-role','6v6-open'].includes(state.queue)||ranked.season.seasonNumber!==6||
   ranked.season.seasonYear!==2026||ranked.gameType!=='Ranked'||ranked.statCategory!=='6V6')return null;
 const [n,w]=ranked.ranks[state.rank]?.[key]||[];
 if(!(n>=80&&w>=0&&w<=n))return null;
 return {sample:n,rate:100*w/n,edge:Math.max(-1,Math.min(1,(w-.5*n)/(n+200)*10))};
}
const styleKey=name=>name?.toLowerCase();
// Confirmed teammates replace the map template once they show a clear style.
function route(state,roster=[],allies=[],current=null){
 const [first,second,threat,tip]=routes[state.map]||routes['kings-row'];
 const reverse=state.side==='defense'&&second==='poke';
 const base=reverse?[second,first]:[first,second];
 const preferred=base.map(key=>profiles[key].name);
 const tank=state.queue==='5v5'&&[...allies,current].find(key=>roster.some(hero=>hero.key===key&&hero.role==='tank'));
 const tankPlans=soloTankPlans(tank,preferred).map(styleKey);
 const style=tankPlans[0]||styleKey(teamStyle(roster,allies,current,preferred));
 const plans=tankPlans.length?[tankPlans[0],tankPlans[1]??tankPlans[0]]:
  style?[style,...base.filter(k=>k!==style)].slice(0,2):base.slice();
 return {plans,base,styled:!!style,team:!!style&&style!==base[0],threat,tip};
}
// Tanks a style is built around, in order of fit.
export function styleTanks(style,queue){
 return queue==='5v5'?fivePlans[style]?.tank.split(' ')||[]:profiles[styleKey(style)]?.tank||[];
}
// The map's own plans in order, before teammates change them.
export function mapPlans(state){return route(state).base.map(key=>({key,name:profiles[key].name,tank:styleTanks(profiles[key].name,state.queue)}))}
export function teamPlan(state,roster,allies=[],current=null){
 const {plans,team}=route(state,roster,allies,current);
 return team?plans[0]:'';
}
export function mapOptions(state,roster,exclude=[],pool=null,variant=0,allies=[],enemies=[]){
 const {plans,base,styled}=route(state,roster,allies);
 if(variant)plans.reverse();
 return roster.filter(h=>h.role===state.role&&!exclude.includes(h.key)&&(!pool||pool.includes(h.key))).map(hero=>{
  const record=sixRecord(state,hero.key);
  const choices=plans.map((key,i)=>{
   const plan=profiles[key],index=plan[hero.role].indexOf(hero.key);
   return {score:index<0?-1:1-.22*i-.065*index,plan,index};
  }).sort((a,b)=>b.score-a.score);
  const {score,plan,index}=choices[0];
  // Once the team sets the style, heroes that also suit the map's main plan keep a small edge.
  const mapEdge=styled&&profiles[base[0]][hero.role].includes(hero.key)?.08:0;
  const fit=teamFit(allies,enemies,hero.key);
  const bonus=fit?.edge??0;
  if(index<0)return pool||fit?{hero,record,fit,score:.23*(record?.edge??0)+.55*bonus+(fit?.link ? .5 : 0),
   reason:fit?.link||(fit?'Outside map plan':'Practice pool · No specific map tactic')}:null;
  const job=roles.indexOf(hero.role)*2+index%2;
  // A single front line in the flexible setup needs a lead tank.
  const solo=state.queue==='6v6-open'&&variant&&hero.role==='tank';
  const priority=solo&&index%2===1?-.28:0;
  return {hero,record,fit,score:score+mapEdge+.55*bonus+priority+.23*(record?.edge??0),reason:fit?.link||plan.name+' · '+(solo?'Hold the front line':plan.jobs[job])};
 }).filter(Boolean).sort((a,b)=>b.score-a.score);
}
export function mapBans(state,roster,exclude=[],role='all',variant=0,allies=[],current=null){
 const {plans,threat}=route(state,roster,allies,current);
 if(variant)plans.reverse();
 const keys=[threat,...profiles[plans[0]].bans,...profiles[plans[1]].bans];
 if(state.queue==='6v6-open')keys.splice(1,0,'ana','reaper');
 return [...new Set(keys)].map((key,i)=>{
  const hero=roster.find(h=>h.key===key);
  return {hero,reason:threats[key],score:-i+2*(sixRecord(state,key)?.edge??0)};
 }).filter(p=>p.hero&&!exclude.includes(p.hero.key)&&(role==='all'||role===p.hero.role))
 .sort((a,b)=>b.score-a.score);
}
// Five-player teams have a solo tank and complementary jobs in the two other roles.
const fivePlans={
 Brawl:{tank:'reinhardt ramattra orisa zarya mauga roadhog',damage:'mei cassidy reaper symmetra torbjorn bastion venture junkrat',support:'baptiste lucio kiriko moira juno ana brigitte'},
 Rush:{tank:'junker-queen reinhardt zarya ramattra',damage:'reaper mei symmetra sojourn cassidy venture tracer',support:'juno kiriko lucio moira baptiste brigitte'},
 Dive:{tank:'winston dva doomfist wrecking-ball hazard dmon',damage:'tracer genji echo sombra anran venture sojourn pharah',support:'ana brigitte kiriko juno lucio wuyang'},
 Poke:{tank:'sigma domina orisa ramattra roadhog',damage:'ashe sojourn widowmaker torbjorn hanzo soldier-76 freja cassidy echo',support:'baptiste zenyatta brigitte illari ana mercy kiriko'}
};

// Side choices change how a style takes space or holds it. The base list
// supplies substitutes if preferred heroes are occupied or banned.
const fiveSidePicks={
 offense:{
  Brawl:{tank:'reinhardt ramattra',damage:'mei reaper symmetra',support:'lucio baptiste kiriko'},
  Rush:{tank:'junker-queen reinhardt',damage:'reaper sojourn venture',support:'juno kiriko lucio'},
  Dive:{tank:'winston dva doomfist',damage:'tracer genji echo',support:'ana kiriko juno'},
  Poke:{tank:'sigma ramattra',damage:'sojourn ashe hanzo',support:'baptiste ana zenyatta'}
 },
 defense:{
  Brawl:{tank:'reinhardt orisa',damage:'torbjorn cassidy mei',support:'baptiste brigitte lucio'},
  Rush:{tank:'reinhardt junker-queen',damage:'mei cassidy torbjorn',support:'baptiste juno brigitte'},
  Dive:{tank:'dva winston',damage:'tracer sojourn genji',support:'ana brigitte kiriko'},
  Poke:{tank:'sigma domina',damage:'ashe widowmaker torbjorn',support:'baptiste zenyatta illari'}
 }
};

const fiveSideJobs={
 offense:{
  Brawl:['Break the choke','Speed the crossing'],
  Rush:['Pressure during the speed boost','Enable a fast rotation'],
  Dive:['Follow the tank onto high ground','Support the engage from cover'],
  Poke:['Clear the next sightline','Sustain the push from a safe angle']
 },
 defense:{
  Brawl:['Hold the choke and watch the flank','Protect the backline'],
  Rush:['Punish enemies who cross the corner','Keep an exit open for the team'],
  Dive:['Contest high ground and punish overextends','Cover the backline between engages'],
  Poke:['Hold a long sightline','Keep the firing angles covered']
 }
};

function fiveLineup({state,roster,banned,variant,replace,current,confirmed,rosterPicks,plan,plans,tip,team}){
 const selected=new Set(rosterPicks);
 const eligible=roster.filter(hero=>!banned.includes(hero.key));
 const groups=roles.map((role,index)=>{
  const order=fivePlans[plan.name][role].split(' ');
  const sideOrder=fiveSidePicks[state.side]?.[plan.name][role].split(' ')||[];
  const sideJob=fiveSideJobs[state.side]?.[plan.name][index-1];
  const seats=Array(index===0?1:2).fill(null);
  const fixed=eligible.filter(hero=>hero.role===role&&selected.has(hero.key)&&rosterPicks.includes(hero.key));
  for(const hero of fixed){
   let seat=replace?.slots?.[hero.key];
   if(hero.key===current){
    const replaced=replace?.self??replace;
    seat=order.indexOf(replaced);
    if(seat<0&&replaced)seat=plan[role].indexOf(replaced);
    if(seat>=0)seat%=seats.length;
    seat=replace?.selfSeat??seat;
   }
   if(!Number.isInteger(seat)||seat<0||seat>=seats.length||seats[seat])seat=seats.indexOf(null);
   if(seat>=0)seats[seat]={hero,locked:confirmed.includes(hero.key)};
  }
  for(let seat=0;seat<seats.length;seat++){
   if(seats[seat])continue;
   const options=eligible.filter(hero=>hero.role===role&&!selected.has(hero.key)).map(hero=>{
    const at=order.indexOf(hero.key);
    const fit=fivePair([...selected],hero.key);
    const mapFit=at<0?0:1-.06*at;
    const priority=sideOrder.indexOf(hero.key);
    const sideFit=priority<0?0:.68-.20*priority;
    return {hero,fit,sideFit,score:mapFit+.55*fit.value+sideFit};
   }).sort((a,b)=>b.score-a.score);
   const pick=options[0];
   if(pick){
    selected.add(pick.hero.key);
    seats[seat]={hero:pick.hero,locked:false,job:(pick.sideFit&&sideJob)||pick.fit.link||plan.jobs[index*2+seat]};
   }
  }
  return {role,members:seats.filter(Boolean).map(member=>({...member,job:index===0?'Solo tank':member.job||'Team pick'}))};
 });
 const tank=groups[0].members[0]?.hero.key;
 const draft=groups.flatMap(group=>group.members.map(member=>member.hero.key));
 const cue=groups[2].members.map(member=>fivePair(draft.filter(key=>key!==member.hero.key),member.hero.key))
  .find(pair=>pair.partner===tank)?.link;
 return {cue,name:plan.name,other:profiles[plans[1-variant]].name,
  canAlternate:plans[0]!==plans[1],tip,groups,shape:'1–2–2',team:team&&!variant};
}

export function lineup(state,roster,banned=[],variant=0,allies=[],current=null,replace=null){
 const confirmed=allies.filter(k=>!banned.includes(k));
 const rosterPicks=[...confirmed,current].filter(key=>key&&!banned.includes(key));
 const {plans,tip,team}=route(state,roster,confirmed,current);
 const key=plans[variant],plan=profiles[key];
 if(state.queue==='5v5')return fiveLineup({state,roster,banned,variant,replace,current,confirmed,rosterPicks,plan,plans,tip,team});
 const rules=queueRules(state.queue);
 const open=state.queue==='6v6-open';
 const counts=rules.size===5?[1,2,2]:open&&variant?[1,3,2]:[2,2,2];
 const locked=roster.filter(h=>allies.includes(h.key)&&!banned.includes(h.key));
 const needs=roles.map(r=>locked.filter(h=>h.role===r).length+(r===state.role?1:0));
 if(open)for(let i=0;i<3;i++)while(counts[i]<needs[i]){
  const donor=counts.findIndex((n,j)=>n>needs[j]&&n>1);
  const slot=donor<0?counts.findIndex((n,j)=>n>needs[j]):donor;
  if(slot<0)break;
  counts[slot]--;counts[i]++;
 }
 const groups=roles.map((role,i)=>{
  const eligible=roster.filter(h=>h.role===role&&!banned.includes(h.key));
  const members=locked.filter(h=>h.role===role);
  // Preserve the seat clicked in the portrait board, including off-plan heroes.
  const order=plan[role].slice();
  for(const h of members){
   const seat=replace?.slots?.[h.key];
   if(!Number.isInteger(seat)||seat>=counts[i])continue;
   const old=order.indexOf(h.key);
   if(old>=0)order[old]=order[seat];
   order[seat]=h.key;
  }
  const preferred=order.map(k=>eligible.find(h=>h.key===k)).filter(Boolean);
  for(let slot=0;slot<counts[i]&&members.length<counts[i];slot++){
   const fits=h=>order.includes(h.key)&&order.indexOf(h.key)%2===slot%2;
   if(slot<2&&members.some(fits))continue;
   const pick=preferred.find(h=>fits(h)&&!members.includes(h))??
    [...preferred,...eligible].find(h=>!members.includes(h));
   if(pick)members.push(pick);
  }
  for(const h of [...preferred,...eligible]){
   if(members.length>=counts[i])break;
   if(!members.includes(h))members.push(h);
  }
  const assigned=[];
  for(let j=0;j<counts[i];j++){
   const candidates=members.filter(h=>!assigned.includes(h));
   const pick=candidates.find(h=>order.indexOf(h.key)>=0&&order.indexOf(h.key)%2===j%2)??candidates[0];
   if(pick)assigned.push(pick);
  }
  // A current pick replaces exactly one unconfirmed slot. Never count a suggestion as an ally.
  const own=eligible.find(h=>h.key===current);
  if(own&&!assigned.includes(own)){
   const target=assigned.find(h=>h.key===(replace?.self??replace)&&!locked.includes(h))??assigned.find(h=>!locked.includes(h));
   if(target)assigned[assigned.indexOf(target)]=own;
  }
  return {role,members:assigned.map((hero,j)=>({hero,locked:locked.includes(hero),
   job:i===0?(counts[0]===1?'Solo tank':j?'Off tank':'Main tank'):j>1?'Flex':plan.jobs[2*i+j]}))};
 });
 const combo=groups[0].members.map(m=>m.hero.key).join('+');
 const cue={
  'reinhardt+zarya':'Bubble Reinhardt as he swings.',
  'winston+dva':'Matrix Winston as he lands.',
  'sigma+dva':'Sigma holds main while D.Va peels.',
  'junker-queen+zarya':'Bubble Queen as she closes the gap.'
 }[combo];
 return {cue,name:plan.name,other:profiles[plans[1-variant]].name,tip,groups,shape:counts.join('–'),team:team&&!variant};
}
