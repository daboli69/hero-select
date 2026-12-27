import perkData from './perk-data.mjs?v=20261227164912';
import {escape} from './recommend-ui.mjs?v=20261227164912';

// Practical defaults by active kit. Never read unscoped tournament pick counts.
const preferred={
 ana:[1,0],anran:[1,1],ashe:[1,0],bastion:[1,1],brigitte:[0,1],cassidy:[0,1],
 dmon:[1,1],dva:[1,0],doctrine:[0,0],echo:[0,1],emre:[1,0],freja:[1,0],
 genji:[0,1],hanzo:[0,0],hazard:[0,0],'jetpack-cat':[1,0],'junker-queen':[1,1],
 junkrat:[1,1],juno:[1,0],kiriko:[0,0],lifeweaver:[1,1],lucio:[0,1],mauga:[1,1],
 mei:[0,0],orisa:[1,1],pharah:[1,0],ramattra:[1,1],reaper:[0,0],reinhardt:[1,0],
 roadhog:[0,0],shion:[0,0],sierra:[0,0],sigma:[0,1],sojourn:[0,1],sombra:[1,0],
 symmetra:[0,1],torbjorn:[0,1],tracer:[0,1],vendetta:[0,0],venture:[1,1],
 widowmaker:[1,0],winston:[0,1],wuyang:[1,0],zarya:[0,1],zenyatta:[0,1]
};
const kitDefaults={
 baptiste:{2:'Expanded Field',3:'Rocket Boots'},
 domina:{2:'Efficient Design',3:'Disruptive Detonation'},
 doomfist:{2:'One-Two',3:'Aftershock'},
 hanzo:{3:'Frost Arrow'},
 hudson:{2:'Storm Protection',3:'Static Recharge'},
 illari:{2:'Rapid Construction',3:'Solar Flare'},
 junkrat:{3:'Frag Cannon'},
 lifeweaver:{3:'Superbloom'},
 mercy:{2:'Winged Reach',3:'Chain Boost'},
 mizuki:{2:'Wellspring',3:'Resonant Return'},
 moira:{2:'Ethical Nourishment',3:'Phantom Step'},
 pharah:{3:'Fuel Stores'},
 reinhardt:{3:'Shield Slam'},
 roadhog:{3:'Hogdrogen Exposure'},
 'soldier-76':{2:'Helix Propulsion',3:'Stim Pack'},
 vendetta:{2:'Extra Edge'},
 venture:{3:'Covered In Dirt'},
 'wrecking-ball':{2:'Pack Rat'}
};

export function suggestedPerks(key){
 const perks=perkData.heroes[key]?.perks??[];
 return [2,3].map(level=>{
  const choices=perks.filter(perk=>perk.level===level);
  const name=level===2?'Minor':'Major';
  const fallback=choices.find(perk=>perk.name===kitDefaults[key]?.[level])??choices[preferred[key]?.[level-2]];
  if(fallback)return {name,perk:fallback,label:'Kit suggestion'};
  const alternatives=choices.map(x=>x.name).join(' / ');
  return {name,perk:alternatives?{name:alternatives,effect:'No verified Season 6 pick rates'}:null,label:'Options · no S6 rates'};
 });
}

export function createPerkPanel({roster,getCurrent}){
 const panel=document.querySelector('#perk-panel');
 const heading=document.querySelector('#perk-context');
 const options=document.querySelector('#perk-options');
 const source=document.querySelector('#perk-source');
 let renderedKey;
 function render(){
  const key=getCurrent()||null;
  if(key===renderedKey)return;
  renderedKey=key;
  const hero=roster.find(hero=>hero.key===key);
  const data=hero&&perkData.heroes[key];
  panel.hidden=!data;
  if(!data)return;
  heading.textContent=`Suggested perks · ${hero.name}`;
  source.href='https://owtics.gg/en-US/hero/'+encodeURIComponent(data.slug);
  options.innerHTML=suggestedPerks(key).map(({name,perk,label})=>`
   <div class="perk-tier"${perk?` title="${escape(perk.effect)}"`:''}>
    <span class="perk-level">${name}</span>
    <strong>${perk?escape(perk.name):'—'}</strong>
    <small>${label}</small>
   </div>`).join('');
 }
 render();
 return {render};
}
