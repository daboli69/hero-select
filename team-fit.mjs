import {seasonId} from './season-scope.mjs';
import guide from './counterpick-data.mjs?v=20261227164912';

// Tactical tags describe jobs, never observed co-pick or win probabilities.
const styles={
 Brawl:'reinhardt orisa zarya mauga mizuki shion ramattra roadhog junker-queen mei reaper cassidy symmetra bastion venture torbjorn junkrat baptiste moira lucio juno kiriko brigitte',
 Dive:'winston dva wrecking-ball doomfist hazard dmon genji tracer echo pharah anran venture vendetta sombra kiriko ana brigitte jetpack-cat juno',
 Poke:'sigma domina doctrine orisa dva ramattra ashe widowmaker hanzo freja torbjorn sojourn soldier-76 bastion echo junkrat hudson sierra emre baptiste zenyatta ana illari mercy wuyang lifeweaver',
 Rush:'junker-queen reinhardt ramattra zarya hazard reaper mei sojourn symmetra tracer genji vendetta lucio juno kiriko moira'
};
for(const k in styles)styles[k]=new Set(styles[k].split(' '));
export function fitsStyle(key,style){return !!styles[style]?.has(key)}
// The solo tank sets the engage pattern. Flexible tanks keep the map's
// preferred style when it is one they can actually play.
const soloStyles={
 reinhardt:['Brawl','Rush'], ramattra:['Brawl','Poke'], 'junker-queen':['Rush','Brawl'],
 winston:['Dive'], dva:['Dive'], doomfist:['Dive'], 'wrecking-ball':['Dive'], hazard:['Dive','Brawl'],
 sigma:['Poke'], domina:['Poke'], orisa:['Brawl','Poke'],
 zarya:['Brawl','Rush'], mauga:['Brawl','Poke'], roadhog:['Poke','Brawl'], dmon:['Dive','Brawl']
};

export function soloTankPlans(tank,preferred){
 const choices=soloStyles[tank]||[];
 return [...new Set([...preferred.filter(style=>choices.includes(style)),...choices])];
}
export function soloStyle(tank,preferred){
 return soloTankPlans(tank,preferred)[0];
}

const diveDps=['tracer','genji','echo','sombra','anran','venture','vendetta'];
const rangedDps=['ashe','widowmaker','hanzo','sojourn','soldier-76','freja','cassidy','emre','sierra'];
const rangedHeals=['ana','kiriko','juno','lifeweaver','wuyang'];
const sustain=['ana','baptiste','kiriko','moira','juno','wuyang','lifeweaver'];
const speed=['lucio','juno'];
const peel=['brigitte','lucio','kiriko','baptiste'];
const closeDps=['mei','reaper','symmetra','cassidy','torbjorn','bastion','venture'];

// Pair rules describe the job the two heroes can do together.
const pairRules=[
 [['winston','dva','doomfist','wrecking-ball','hazard','dmon'],diveDps,'Follow the tank’s first jump',.8],
 [['winston','dva','doomfist','wrecking-ball','hazard','dmon'],rangedHeals,'Heal across the tank’s engage',.95],
 [['reinhardt','ramattra','junker-queen','zarya'],speed,'Speed the frontline through the choke',1],
 [['reinhardt','ramattra','junker-queen','orisa','zarya','mauga'],closeDps,'Pressure the same close angle as your tank',.65],
 [['sigma','domina','orisa','roadhog'],rangedDps,'Crossfire while the tank holds the main lane',.8],
 [['sigma','domina'],['baptiste','zenyatta','illari'],'Sustain or pressure from the tank’s sightline',.85],
 [['ana','zenyatta'],peel,'Protect the backline when the tank commits',.95],
 [['mercy'],['ashe','echo','pharah','sojourn'],'Pocket a DPS on a separate angle',.85],
 [['lucio'],sustain,'Pair speed with a support who can sustain the push',.85],
 [['zenyatta','mercy','brigitte'],sustain,'Cover sustained healing while the other support uses utility',.65],
 [['mei'],['cassidy','reaper','bastion'],'Focus the target cut off by Mei’s wall',.55]
];

export function fivePair(allies,candidate){
 let best={value:0,link:''};
 for(const [left,right,link,value] of pairRules){
  if(value<=best.value)continue;
  const partner=allies.find(ally=>(left.includes(ally)&&right.includes(candidate))||
   (right.includes(ally)&&left.includes(candidate)));
  if(partner)best={value,link,partner};
 }
 return best;
}

const tactics={
 Brawl:['Stage at cover, then focus the first enemy through the choke.','Hold the near corner. Let them walk into your range.','Take one corner at a time and focus the same target.'],
 Poke:['Clear the high angle before crossing. Move up after a pick.','Hold two sightlines and give ground before they close.','Split sightlines and focus whoever crosses first.'],
 Dive:['Stage above the lane and jump one isolated target together.','Let them cross, then collapse on the last player through.','Call one target and save a route back to heals.'],
 Rush:['Group out of sight and speed through the exposed lane.','Wait behind cover and speed onto the first isolated target.','Rotate together and commit on the speed cue.']
};
// With a roster, tanks count three times: the tank decides how a team can engage.
export function composition(keys,fallback='Brawl',heroes=null,preferred=[fallback]){
 const weight=k=>heroes?.find(h=>h.key===k)?.role==='tank'?3:1;
 const total=keys.reduce((n,k)=>n+weight(k),0);
 const order=name=>{const i=preferred.indexOf(name);return i<0?9:i};
 const scores=Object.keys(styles).map(name=>({name,count:keys.filter(k=>styles[name].has(k)).reduce((n,k)=>n+weight(k),0)}))
 .sort((a,b)=>b.count-a.count||order(a.name)-order(b.name));
 const [best,second]=scores;
 const mixed=keys.length>=3&&best.count<total*.67;
 return {...best,label:mixed?best.name+' / '+second.name:best.name, mixed};
}
// The confirmed team sets the style once it has a tank or three known heroes.
// Ties keep the map's plans in order. Returns null while the map template should lead.
export function teamStyle(heroes,allies,current,preferred=[]){
 if(!allies.length)return null;
 const keys=[...new Set([...allies,...(current?[current]:[])])];
 const tank=keys.some(k=>heroes.find(h=>h.key===k)?.role==='tank');
 if(!tank&&keys.length<3)return null;
 const comp=composition(keys,preferred[0],heroes,preferred);
 return comp.count?comp.name:null;
}
export function teamFit(allies,enemies,candidate,ratings=guide.ratings,queue){
 if(!allies.length)return null;
 const threats=enemies.length||queue==='5v5'?enemies:Object.keys(ratings);
 const gaps=[];
 for(const enemy of threats){
  const row=ratings[enemy];
  if(!row)continue;
  const exposed=allies.filter(k=>row[k]<=3);
  if(exposed.length)gaps.push({enemy,ally:exposed[0],weight:exposed.length,reply:row[candidate]??5});
 }
 const covered=gaps.filter(g=>g.reply>=7).sort((a,b)=>b.weight-a.weight||b.reply-a.reply);
 const sum=list=>list.reduce((n,g)=>n+g.weight,0);
 const coverage=sum(covered)/(sum(gaps)||1);
 if(queue==='5v5'){
  const pair=fivePair(allies,candidate);
  return {edge:.65*pair.value+.55*coverage,link:pair.link,partner:pair.partner,covered,gaps};
 }
 const ground=allies.some(k=>['reinhardt','junker-queen','ramattra','orisa','roadhog'].includes(k));
 const jump=allies.some(k=>['winston','wrecking-ball','doomfist'].includes(k));
 const speed=['lucio','juno'];
 let link='';
 if(ground&&!allies.some(k=>speed.includes(k))&&speed.includes(candidate))link='Speed tanks across open ground';
 else if(ground&&candidate==='mei')link='Wall off the tank’s target';
 else if(ground&&candidate==='baptiste')link='Sustain the grouped front line';
 else if(ground&&['ashe','cassidy','soldier-76','sojourn'].includes(candidate))link='Cover high ground for ground tanks';
 else if(jump&&['genji','tracer','echo','dva'].includes(candidate))link='Follow the dive target';
 else if(jump&&['ana','kiriko','juno'].includes(candidate))link='Heal across the jump';
 else if(allies.includes('sigma')&&['torbjorn','brigitte','cassidy'].includes(candidate))link='Protect the inside flank';
 const shared=allies.filter(a=>Object.values(styles).some(s=>s.has(a)&&s.has(candidate))).length/allies.length;
 return {edge:.55*coverage+.25*shared+(link ? .45 : 0),link,covered,gaps,shared};
}
export function personalPairs(state,key,allies,entries){
 return allies.map(ally=>{
  const games=entries.filter(g=>g.season===seasonId&&g.queue===state.queue&&g.rank?.tier===state.rank&&
   g.hero===key&&!g.swap&&g.allies?.includes(ally));
  return {ally,n:games.length,wins:games.filter(g=>g.result==='win').length};
 }).filter(x=>x.n);
}
export function coach(state,heroes,allies,current,enemies,plan){
 const keys=[...allies,...(current?[current]:[])];
 const name=k=>heroes.find(h=>h.key===k)?.name;
 const comp=composition(keys,plan,heroes);
 const tank=keys.find(key=>heroes.find(hero=>hero.key===key)?.role==='tank');
 const solo=state.queue==='5v5'&&soloStyle(tank,[plan]);
 const style=solo||(keys.length<2||!comp.count?plan:comp.name);
 const suited=keys.filter(k=>styles[style]?.has(k)).length;
 const tanks=allies.filter(k=>heroes.find(h=>h.key===k)?.role==='tank');
 const double=tanks.includes('reinhardt')&&tanks.includes('orisa');
 const fast=keys.some(k=>['lucio','juno'].includes(k));
 const air=enemies.find(k=>['pharah','echo','jetpack-cat'].includes(k));
 const flank=enemies.find(k=>['tracer','genji','winston','wrecking-ball','doomfist'].includes(k));
 const lane=state.map==='numbani'?'the upper walkway':'the side lane';
 const play=double?'Reinhardt leads past cover. Orisa watches the side door and saves Fortify for the next push.':
  tactics[style][state.side==='offense'?0:state.side==='defense'?1:2];
 const fit=teamFit(allies,enemies,current,undefined,state.queue);
 const gap=fit?.gaps.find(g=>g.reply<=3);
 const cover=fit?.covered[0];
 const warning=enemies.length&&current&&gap?name(gap.enemy)+' pressures both you and '+name(gap.ally)+'.':
  enemies.length&&current&&cover?name(cover.enemy)+' threatens '+name(cover.ally)+'. Help them first.':
  double&&!fast?'Two ground tanks. Cross in short steps until you have speed.':
  current==='torbjorn'&&style==='Poke'?'Less long-range pressure. Keep a second sightline covered while you protect the flank.':
  comp.mixed?'Split ranges. Agree on one target before committing.':
  keys.length<2?'Add teammates to check the fit.':suited+'/'+keys.length+' entered heroes suit '+style+'.';
 const job={
  tank:['Hold the next corner in sight of your supports.','Call the dive and return before your team loses sight.','Anchor the long lane and let DPS take a second angle.','Lead only when your team can follow.'],
  damage:['Wait for the tank to draw focus, then crossfire at the corner.','Follow the first jump and finish the same target.','Take a short off-angle with a retreat to your supports.','Follow the speed cue and close on one target.'],
  support:['Keep the lead tank in sight and save one cooldown for the turn.','Stage a sightline to the landing spot before the jump.','Cover both angles from safety and watch the flank.','Rotate with the group and save a defensive cooldown for contact.']
 };
 let you=job[state.role][['Brawl','Dive','Poke','Rush'].indexOf(style)];
 if(current==='torbjorn'){
  const place=state.side==='offense'?'Move your turret up behind each cleared corner.':'Set a sheltered turret watching '+lane+'.';
  you=place+' '+(flank?'Keep Overload for '+name(flank)+' on your supports.':air?'Play under cover and ping '+name(air)+' for ranged help.':
   style==='Dive'?'Guard the launch point instead of chasing the jump.':style==='Poke'?'Protect the ranged angle and spam the crossing. Skip the sniper duel.':'Crossfire beside your tanks and save Overload for the close fight.');
 }else if(current){
  if(['lucio','juno'].includes(current))you='Signal speed as your front line leaves cover. Hold it until everyone is in range.';
  else if(current==='mei')you='Wait for the lead enemy to cross, then wall off their support line.';
  else if(['ashe','cassidy','soldier-76','widowmaker'].includes(current)&&air)you='Watch '+name(air)+' from cover before helping your tanks.';
  else if(current==='ana'&&style==='Dive')you='Keep the landing spot in sight. Save Sleep Dart for the return dive.';
  else if(current==='baptiste')you='Take a raised angle on your tanks. Save Immortality Field until they run out of cover.';
  else if(current==='zenyatta')you='Call Discord on the target your tank can reach. Stay within peel distance.';
  else if(current==='kiriko')you='Follow a short off-angle and keep Swift Step available to return to your team.';
  else if(current==='sigma')you='Control the long angle. Recall your barrier before it breaks and keep a route back to cover.';
  else if(current==='dva')you=style==='Dive'?'Follow the jump with Matrix and boost back to your supports.':'Deny high ground, then return to cover your backline.';
  else if(current==='reinhardt')you='Stage at the next corner and call the crossing before using your barrier.';
  else if(current==='tracer'||current==='genji')you='Stage on the side. Wait for your tank to draw attention before committing.';
  else if(flank&&state.role!=='tank')you='Keep a clear angle back to your supports against '+name(flank)+'. '+you;
 }
 if(!current&&double)you=state.role==='support'?'Bring speed for the crossing or sustain both tanks from one angle.':'Take high ground your tanks cannot reach. Pressure the same corner as Reinhardt.';
 return {label:solo||(keys.length<2?plan+' plan':comp.label+(keys.length<3?' lean':'')),play,warning,you,style,known:keys.length};
}
