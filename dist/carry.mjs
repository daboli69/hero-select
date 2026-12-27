import {sixRecord} from './lineups.mjs?v=20261227164912';
import {queueRules,roleNames} from './queues.mjs';
import {recommend} from './recommend.mjs?v=20261227164912';
import {escape} from './recommend-ui.mjs?v=20261227164912';

const carryGuides={
 hudson:{
  difficulty:'advanced',
  impact:'Swing onto a second angle with High Line, then use the umbrella to cover your exit.',
  practice:'Rehearse one grapple route and one retreat on each map. Time Lights Out with a teammate’s engage.'
 },
 winston:{
  difficulty:'starter',
  impact:'Take high ground and split the enemy’s attention when your team can follow up.',
  practice:'Land near cover and place your barrier where it cuts off support to your target.'
 },
 sigma:{
  difficulty:'advanced',
  impact:'Hold covered lanes and rotate with your team when the enemy closes the distance.',
  practice:'Cycle Barrier and Kinetic Grasp so you have an answer to the next burst window.'
 },
 'soldier-76':{
  difficulty:'starter',
  impact:'Sprint to a side angle and use Biotic Field to hold it long enough to pressure a vulnerable target.',
  practice:'Before each fight, find a second angle with cover. Leave as soon as two enemies turn toward you.'
 },
 'ashe':{
  difficulty:'advanced',
  impact:'Pressure from high ground with scoped shots and use Dynamite when enemies group up.',
  practice:'Save Coach Gun as an escape when a diver can reach you. Look for one clean scoped shot after each Dynamite.'
 },
 'cassidy':{
  difficulty:'advanced',
  impact:'Hold a midrange angle and punish enemies who commit to your backline with Flashbang.',
  practice:'Play near cover and save Flashbang for the enemy movement ability you need to stop.'
 },
 'tracer':{
  difficulty:'advanced',
  impact:'Attack the backline from a second angle as your tank engages. Recall lets you reset and apply pressure again.',
  practice:'Plan a route with a health pack and end each engagement with either Recall or a Blink available.'
 },
 'genji':{
  difficulty:'advanced',
  impact:'Use vertical routes to reach vulnerable targets and turn an elimination into another Dash or a safe exit.',
  practice:'Dash into a fight only when you can name the target and your escape route.'
 },
 'echo':{
  difficulty:'advanced',
  impact:'Use flight to change angles and finish weakened enemies with Focusing Beam.',
  practice:'Begin fights near a ledge you can return to. Save Beam until the target is below half health.'
 },
 'pharah':{
  difficulty:'advanced',
  impact:'Use aerial angles and splash damage to force enemies off positions and pressure clustered targets.',
  practice:'Work around roofs and corners so you can drop out of sight when ranged enemies focus you.'
 },
 'torbjorn':{
  difficulty:'starter',
  impact:'Cover an enemy flank with Turret while using your rivet gun to pressure a different angle.',
  practice:'Move your Turret after each fight. Place it where a flanker has to expose themselves to shoot it.'
 },
 'reaper':{
  difficulty:'starter',
  impact:'Take a short side route, threaten close-range targets, and use Wraith Form to exit and reset.',
  practice:'Enter from cover when your tank engages. Save Wraith for leaving the fight.'
 },
 'mei':{
  difficulty:'starter',
  impact:'Use Ice Wall to isolate an exposed target or block enemy support sightlines.',
  practice:'Look for the first enemy crossing a choke. Wall behind them only if your team can follow up.'
 },
 'junkrat':{
  difficulty:'starter',
  impact:'Pressure tight routes with grenades and use mines to create burst damage or reposition.',
  practice:'Protect a flank with Steel Trap and keep one mine ready to escape after taking an angle.'
 },
 'sojourn':{
  difficulty:'advanced',
  impact:'Build Railgun charge from a safe angle, then threaten a vulnerable target with the charged shot.',
  practice:'Use cover to charge Railgun and look for a squishy target before spending the shot.'
 },
 'venture':{
  difficulty:'advanced',
  impact:'Use terrain to set up a close-range burst on an exposed target, then disengage behind cover.',
  practice:'Track Drill Dash and Burrow together. Keep one available to get out after committing.'
 },
 'ana':{
  difficulty:'advanced',
  impact:'Create an opening with an anti-heal grenade, or stop a committed dive with Sleep Dart.',
  practice:'Start each fight near cover and wait to use the grenade until a teammate can pressure the affected target.'
 },
 'baptiste':{
  difficulty:'advanced',
  impact:'Weave rifle damage between healing shots, use high ground, and save allies with Immortality Field.',
  practice:'Work one burst into safe healing gaps. Use Immortality Field from cover when an ally is about to go down.'
 },
 'kiriko':{
  difficulty:'advanced',
  impact:'Threaten headshots from a side angle, escape with Swift Step, and save Protection Suzu for a critical moment.',
  practice:'Identify a safe Swift Step target before taking an angle, and track one enemy ability to answer with Suzu.'
 },
 'moira':{
  difficulty:'starter',
  impact:'Stabilize fights with close-range healing, pressure weakened enemies, and use Fade to survive.',
  practice:'Save Fade to escape. Apply damage from near your team when teammates are safe and healing resources need replenishing.'
 },
 'brigitte':{
  difficulty:'starter',
  impact:'Protect a teammate from divers and use Whip Shot to create space and trigger Inspire.',
  practice:'Start near the teammate most likely to get jumped. Save Whip Shot for the enemy’s approach.'
 },
 'zenyatta':{
  difficulty:'advanced',
  impact:'Mark an exposed enemy with Discord Orb and combine that pressure with your own ranged damage.',
  practice:'Call your Discord target when teammates can see them, and keep a retreat path ready for a dive.'
 },
 'illari':{
  difficulty:'advanced',
  impact:'Use a sheltered Healing Pylon to support your team while you take deliberate rifle shots from cover.',
  practice:'Place Pylon before the fight where allies can use it and enemies can’t shoot it from their first angle.'
 },
 'lucio':{
  difficulty:'advanced',
  impact:'Use speed to help teammates commit together or leave a lost fight, and knock threats away from vulnerable allies.',
  practice:'Use Amp It Up with speed when your tank is ready to engage. Call the timing so teammates can follow.'
 },
 'juno':{
  difficulty:'advanced',
  impact:'Use Hyper Ring to help your team move together, and pressure enemies while keeping allies in healing range.',
  practice:'Place the ring along your team’s path before a push, then take an angle from which you can still see your tank.'
 }
};

export function getCarryPicks({state,heroes,tierStats,difficulty='all',data}){
 const candidates=heroes.filter(hero=>{
  const guide=carryGuides[hero.key];
  return guide&&(difficulty==='all'||difficulty===guide.difficulty);
 });
 // Reuse the tier evidence weights. A single map, lineup, or ban should not steer a practice plan.
 const {all}=recommend({state,heroes:candidates,tierStats,data});
 const picks=all.map(pick=>{
  const record=sixRecord(state,pick.hero.key);
  return record?{...pick,tierRate:record.rate,tierEvidence:[{...record,source:'Counterwatch · Ranked 6v6, both queues'}]}:pick;
 }).filter(pick=>Number.isFinite(pick.tierRate))
  .map(pick=>({...pick,guide:carryGuides[pick.hero.key]}))
  .sort((a,b)=>b.tierRate-a.tierRate||a.hero.name.localeCompare(b.hero.name));
 return picks;
}

const pct=value=>value.toFixed(1)+'%';
function carryCard(pick,saveButton){
 const {hero,guide,tierRate,tierEvidence}=pick;
 return `<article class="carry-card">
  <div class="carry-hero">
   <img src="${hero.image}" alt="" loading="lazy">
   <div><h3>${escape(hero.name)}</h3><span>${guide.difficulty==='starter'?'Easier to start':'More practice'}</span></div>
   <div class="carry-rate"><strong>${pct(tierRate)}</strong><span>Season 6 tier win rate</span></div>
  </div>
  <p>${escape(guide.impact)}</p>
  <p><strong>Practice:</strong> ${escape(guide.practice)}</p>
  <div class="carry-actions">
   ${saveButton(hero.key,'carry-save',true)}
   <details><summary>Win rate sources</summary>
    <ul>${tierEvidence.filter(e=>Number.isFinite(e.rate)).map(e=>`<li>${escape(e.source)} · ${pct(e.rate)}${e.sample?` · ~${Math.round(e.sample).toLocaleString()} weighted samples`:''}</li>`).join('')}</ul>
   </details>
  </div>
 </article>`;
}

export function renderCarry({state,catalog,tierStats,difficulty,saveButton}){
 const picks=getCarryPicks({state,heroes:catalog.heroes,tierStats,difficulty});
 document.querySelector('#carry-context').textContent=
  `${state.rank.charAt(0).toUpperCase()+state.rank.slice(1)} · ${roleNames[state.role]} · ${queueRules(state.queue).label} · Across maps${state.queue==="5v5"?"":" · Both 6v6 queues pooled"}`;
 document.querySelector('#carry-list').innerHTML=picks.length
  ?picks.slice(0,6).map(pick=>carryCard(pick,saveButton)).join('')
  :'<p class="empty-state">No matching Season 6 rates for these settings.</p>';
}
