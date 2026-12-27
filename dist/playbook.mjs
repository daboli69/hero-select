import {routes} from './lineups.mjs?v=20261227164912';
import {situation,fits} from './fight.mjs?v=49';
import {escape} from './recommend-ui.mjs?v=47';

// Landmarks are callouts for scouting. No exact sightline claims.
const lanes={
 'kings-row':['Statue · Hotel exit','Bookshop bend · side doors','Foundry bend · upper walkway'],
 numbani:['Point balcony · upper walkway','Street bend · bus cover','Final turn · side door'],
 'blizzard-world':['First arch · new upper route','Payload bend · covered crossing','Final turn · upper route'],
 eichenwalde:['Bridge arch · side room','Castle wall · bridge','Throne room · side entrance'],
 hollywood:['Point entrance · café','Western street · rooftops','Studio entrance · side door'],
 midtown:['Train crossing · stairs','Street bend · upper windows','Station entrance · upper walkway'],
 paraiso:['Bridge · point balcony','Uphill bend · rooftops','Club entrance · balcony'],
 'neon-junction':['Point entrance · side lane','Payload bend · flank exit','Last turn · nearest cover'],
 'circuit-royal':['Opening straight · uphill angle','Hairpin · upper rail','Hotel turn · upper level'],
 dorado:['First arch · balcony','Plaza exit · high ground','Power station · side stairs'],
 grimsvotn:['First long corner · flank','Middle bend · upper angle','Final approach · side lane'],
 havana:['Opening street · upper windows','Distillery · catwalk','Fort approach · elevated sightline'],
 junkertown:['Opening field · rooftops','Gate · upper walkway','Rotating platform · side exit'],
 rialto:['First bridge · upper windows','Canal crossing · balcony','Final entrance · side room'],
 'route-66':['Gas station roof · tunnel exit','Main street · upper walkway','Hangar bend · side entrance'],
 'shambali-monastery':['First slope · side stairs','Tunnel exit · high ground','Monastery approach · side room'],
 'watchpoint-gibraltar':['Bridge · upper catwalk','Shuttle · hangar doors','Launch pad · high ground']
};
export function positioning(map,side,own,ctx,enemies){
 const spec=situation(map,side);
 const index=spec.phases.findIndex(p=>p[0]===ctx.phase?.[0]);
 const landmark=lanes[map.key]?.[Math.max(index,0)]||ctx.zone?.[0]||map.name;
 const holding=spec.sided?side==='defense':['Hold','Ahead','Set up','Recover point'].includes(ctx.phase?.[0]);
 const danger=enemies.some(k=>['widowmaker','ashe','hanzo'].includes(k))?'Break the long sightline before crossing. Avoid peeking the same lane twice.':
  enemies.some(k=>['genji','tracer','winston','sombra','doomfist'].includes(k))?'Keep an exit toward your supports. Watch the flank as the tank commits.':
  enemies.some(k=>['echo','pharah'].includes(k))?'Stay under an overhang with an exit. Avoid exposed high ground.':'Keep the nearest side entrance in view and avoid standing in the main lane.';
 const one=spec.sided&&index>0?'Scout '+landmark.toLowerCase()+' before committing.':routes[map.key]?.[3];
 const job=own.key==='torbjorn'?(map.key==='kings-row'&&side==='defense'&&index<=0?'Try the inside edge of Hotel’s point-side doorway. Cover the flank into your supports.':
  holding?'Try a recessed turret facing the flank exit at the named landmark. Fight from the opposite corner.':'Move the turret to the last secured corner. Aim it across the return route behind your team.'):
  own.role==='support'?'Start one corner behind the tank with two allies in view. Keep a doorway between you and their angle.':
  own.role==='tank'?'Stage at the nearest hard corner. Check your supports can see the next step before crossing.':
  fits(own.key,'range')?'Take a long angle with hard cover. Keep one step back to safety.':
  fits(own.key,'rotate')?'Stage at a covered side exit and show as your tank engages. Keep mobility for the return.':
  'Play the short side of the corner and punish the first enemy to cross.';
 const cue=own.key==='torbjorn'?'Move if the turret gets cleared before firing, or if the fight passes its lane.':
 holding?'Fall back one corner when the opponent controls your side exit.':'Advance after your tank secures the next corner. Return if your healing line breaks.';
 return {landmark,job,cue,danger,one,objective:ctx.phase?.[2]||(holding?'Cover the crossing from the safe side.':'Clear the side route before exposing the team.')};
}
export function bookHTML(map,side,own,ctx,enemies){
 const p=positioning(map,side,own,ctx,enemies);
 return `<div class="book-banner" style="background-image:linear-gradient(90deg,#111b2df5,#111b2d66),url('${map.image}')"><b>${escape(map.name)} · ${escape(own.name)}</b>
 <p>${[side==='offense'?'Attack':side==='defense'?'Defense':'',ctx.zone?.[0],ctx.phase?.[0]||'Opening'].filter(Boolean).map(escape).join(' · ')}</p><h2>${escape(p.landmark)}</h2></div>
 <p>${escape(p.one)} ${escape(p.objective)}</p>
 <div class="route-guide">${[['Set up',p.job],['Watch',p.danger],['Rotate',p.cue]].map(([label,text])=>`<div><b>${label}</b><p>${escape(text)}</p></div>`).join('')}</div>
 <p>Placement to test · Tactical guidance only. Check angles and exits in a custom lobby. No verified replay or pro sightline sample. Select a phase on the dashboard for a different plan.</p>`;
}
