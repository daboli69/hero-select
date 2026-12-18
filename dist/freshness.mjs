import six from './ranked-six.mjs?v=33';
import {dataForQueue} from './recommend.mjs?v=36';
import banRates from './banrate-data.mjs?v=30';
import {seasonId} from './season-scope.mjs';
const stamp=iso=>new Date(iso).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
export function createFreshness(root){
 return {render(state){
  const data=dataForQueue(state.queue);
  const rank=state.platform==='pc'&&data.owtics.regions[state.region]?.[state.rank];
  const bans=rank&&banRates.regions[state.region]?.[state.rank]?.season===seasonId;
  root.innerHTML=`<p>Season 6 · Chasing Shadows · Published snapshots, manual import. Times shown in your time zone.</p>
   <dl><dt>OWTICS win and pick rates</dt><dd>${rank?stamp(data.owtics.retrievedAt):'Unavailable for this selection'}<br>
   Exact map · ${rank?.[state.map]?'Verified':'Unavailable'} · All-map tier · ${rank?.all?'Verified':'Unavailable'}</dd>
   <dt>OWTICS tier ban rates</dt><dd>${bans?stamp(banRates.retrievedAt):'Unavailable'}</dd>
   <dt>Counterwatch · Season 6 ranked 6v6</dt><dd>${six.startsOn} through snapshot generated ${stamp(six.generatedAt)} · Both queues, all maps. No pair or ban frequencies.</dd><dt>Excluded</dt><dd>OverFast has no season tag. Rolling Counterwatch tables are excluded. OWCS perk counts lack a verified season.</dd>
   <dt>CounterPickGG</dt><dd>General matchup guide only · Imported ${stamp(data.counterpick.retrievedAt)}</dd></dl>`;
 }};
}
