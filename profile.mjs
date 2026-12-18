// Public Overwatch career profiles, read through the unofficial OverFast API.
// Personal results are descriptive. They never change displayed source win rates.
export const PROFILE_API='https://overfast-api.tekrop.fr';
const KEY='hs-profile';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

export function parseBattleTag(input){
 const text=String(input??'').trim().replace(/\s+/g,'');
 const match=/^([^#\-\s]{2,32})[#-](\d{3,8})$/.exec(text);
 return match?match[1]+'-'+match[2]:null;
}
export const displayTag=id=>id?.replace(/-(\d+)$/,'#$1')??'';

function rankOf(entry,ranks){
 if(!entry?.division)return null;
 const tier=entry.division==='champion'?'grandmaster':entry.division;
 return ranks.includes(tier)?{tier,division:entry.division,level:entry.tier??null}:null;
}
export function normalizeProfile(id,summary,stats,{platform='pc',ranks=[],heroes=[],now=Date.now()}={}){
 const known=new Set(heroes.map(h=>h.key));
 const competitive=summary?.competitive?.[platform]??null;
 const rows={};
 for(const [key,row] of Object.entries(stats?.heroes??{})){
  if(!known.has(key)||!row)continue;
  const games=Number(row.games_played)||0,wins=Number(row.games_won)||0;
  if(games<=0)continue;
  rows[key]={games,wins,losses:Number(row.games_lost)||0,time:Number(row.time_played)||0,
   winrate:Number.isFinite(row.winrate)?row.winrate:100*wins/games};
 }
 return {
  id,name:summary?.username||id.replace(/-\d+$/,''),avatar:summary?.avatar??null,platform,
  season:competitive?.season??null,fetchedAt:now,
  updatedAt:Number.isFinite(summary?.last_updated_at)?summary.last_updated_at*1000:null,
  ranks:Object.fromEntries(['tank','damage','support','open'].map(r=>[r,rankOf(competitive?.[r],ranks)])),
  heroes:rows
 };
}
export class ProfileError extends Error{}
async function getJson(url,fetcher){
 let response;
 try{response=await fetcher(url,{headers:{accept:'application/json'}})}
 catch{throw new ProfileError('The profile service could not be reached. Check your connection and try again.')}
 if(response.status===404)throw new ProfileError('No public profile was found for that BattleTag. Check the name, number and capital letters.');
 if(response.status===429)throw new ProfileError('The profile service is busy. Wait a minute and try again.');
 if(!response.ok)throw new ProfileError('The profile service returned an error ('+response.status+'). Try again later.');
 return response.json();
}
export async function fetchProfile(input,{platform='pc',ranks,heroes,fetcher=globalThis.fetch?.bind(globalThis)}={}){
 const id=parseBattleTag(input);
 if(!id)throw new ProfileError('Enter your BattleTag with its number, like Name#1234.');
 const path=PROFILE_API+'/players/'+encodeURIComponent(id);
 const [summary,stats]=await Promise.all([
  getJson(path+'/summary',fetcher),
  getJson(path+'/stats/summary?gamemode=competitive&platform='+platform,fetcher)
 ]);
 const profile=normalizeProfile(id,summary,stats,{platform,ranks,heroes});
 if(!Object.keys(profile.heroes).length&&!Object.values(profile.ranks).some(Boolean))
  throw new ProfileError('This profile shows no competitive stats. In Overwatch, set Options › Social › Career Profile Visibility to Public, play a match, then try again.');
 return profile;
}

export function loadProfile(){
 try{
  const saved=JSON.parse(localStorage.getItem(KEY));
  return saved&&typeof saved.id==='string'&&saved.heroes&&typeof saved.heroes==='object'?saved:null;
 }catch{return null}
}
export function saveProfile(profile){
 try{profile?localStorage.setItem(KEY,JSON.stringify(profile)):localStorage.removeItem(KEY)}catch{}
}

// Shrink small samples toward an even record before treating them as a signal.
export function personal(profile,key){
 const row=profile?.heroes?.[key];
 if(!row)return null;
 const steady=100*(row.wins+10)/(row.games+20);
 return {...row,steady,experience:clamp(row.games/15,0,1),form:clamp((steady-50)/10,-1,1)};
}
export function topHeroes(profile,heroes,role,limit=3){
 return heroes.filter(h=>h.role===role&&profile?.heroes?.[h.key])
  .sort((a,b)=>profile.heroes[b.key].games-profile.heroes[a.key].games||profile.heroes[b.key].time-profile.heroes[a.key].time)
  .slice(0,limit);
}
export function profileRank(profile,state){
 if(!profile)return null;
 return state.queue==='6v6-open'?profile.ranks.open:profile.ranks[state.role];
}
// Blend the app's current order (map, team, enemies) with how often and how well you play each hero.
export function personalPicks(profile,ordered,{exclude=[],limit=3,minGames=3}={}){
 if(!profile)return [];
 const list=ordered.filter(p=>!exclude.includes(p.hero.key));
 const n=list.length;
 return list.map((p,i)=>{
  const mine=personal(profile,p.hero.key);
  if(!mine||mine.games<minGames)return null;
  const context=n>1?1-i/(n-1):1;
  return {...p,mine,contextRank:i+1,blend:.55*context+.25*mine.experience+.2*mine.form};
 }).filter(Boolean).sort((a,b)=>b.blend-a.blend).slice(0,limit);
}
