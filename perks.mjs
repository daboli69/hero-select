import perkData from './perk-data.mjs';
import {escape} from './recommend-ui.mjs';

// Active kit defaults for tiers with no recorded leader.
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
  const choices=perks.filter(perk=>perk.level===level).sort((a,b)=>b.picks-a.picks);
  const [leader,other]=choices;
  const recorded=leader&&leader.picks>(other?.picks??0);
  const name=level===2?'Minor':'Major';
  if(!recorded){
   const fallback=choices.find(perk=>perk.name===kitDefaults[key]?.[level]);
   return {name,perk:fallback,label:fallback?'Kit suggestion':'No clear pick'};
  }
  const total=choices.reduce((sum,perk)=>sum+perk.picks,0);
  const label=total>=20&&other?.picks>0
   ?`${(100*leader.picks/total).toFixed(0)}% OWCS`
   :`${leader.picks} OWCS picks · limited data`;
  return {name,perk:leader,label};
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
