import {dataForQueue} from './recommend.mjs?v=17';
import {escape} from './recommend-ui.mjs';

const stamp=value=>value?new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'Unavailable';
const version=value=>value?.slice(0,10)??'Unavailable';
const scopes={
 map:'Exact map',tier:'All-map tier'
};

export function createFreshness(root){
 function render(state,live){
  const data=dataForQueue(state.queue);
  const rows=[];
  if(state.queue==='5v5'){
   const official=Object.entries(scopes).map(([scope,label])=>{
    const item=live[scope];
    return `${label} · ${item?.cached?'Saved ':' '}${stamp(item?.fetchedAt)}${item?.failed?' · Refresh failed':''}`;
   }).join('<br>');
   rows.push(['Blizzard via OverFast','Underlying date unavailable',official,
    'Open app, change filters, or Refresh. Open visible tabs check hourly. HTTP cache can apply.']);
   const ow=data.owtics.regions[state.region]?.[state.rank]?.all?.season;
   rows.push(['OWTICS',ow?`Season ID ${escape(ow)} · daily date unavailable`:'Season unavailable',
    `Imported ${stamp(data.owtics.retrievedAt)} · snapshot ${version(data.owtics.retrievedAt)}`,
    state.platform==='pc'?'Published snapshot · manual import':'Published snapshot · PC use only']);
  }
  const community=data.community.ranks[state.rank];
  rows.push(['Counterwatch',`Rolling sample generated ${stamp(community?.generatedAt)}. Teammate pairs ${stamp(community?.synergyDate)}.`,
   `Imported ${stamp(data.community.retrievedAt)} · snapshot ${version(community?.generatedAt)}`, 'Published snapshot · manual import']);
  rows.push(['CounterPickGG','Rating dates unavailable',`Imported ${stamp(data.counterpick.retrievedAt)} · snapshot ${version(data.counterpick.retrievedAt)}`,
   'Published snapshot · manual import']);
  root.innerHTML=`<p>Dates are shown in your local time. Snapshot dates identify the published source bundle. OverFast requests run while this browser tab is open.</p>
   <dl>${rows.map(([name,upstream,fetch,trigger])=>`<dt>${name}</dt><dd>${upstream}<br>${fetch}<br>${trigger}</dd>`).join('')}</dl>`;
 }
 return {render};
}
