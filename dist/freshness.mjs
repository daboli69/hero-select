import five from './ranked-five.mjs?v=45';
import six from './ranked-six.mjs?v=45';
import {dataForQueue} from './recommend.mjs?v=45';
import banRates from './banrate-data.mjs?v=45';
import {seasonId} from './season-scope.mjs';
const stamp=iso=>new Date(iso).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
export function createFreshness(root){
 return {render(state){
  const data=dataForQueue(state.queue);
  const rank=state.platform==='pc'&&data.owtics.regions[state.region]?.[state.rank];
  const bans=rank&&banRates.regions[state.region]?.[state.rank]?.season===seasonId;
  root.innerHTML=`<p>Season 6 · Chasing Shadows · Published snapshots, manual import. Times shown in your time zone.</p>
   <dl><dt>OWTICS win and pick rates</dt><dd>${rank?stamp(data.owtics.retrievedAt):'Unavailable for this selection'}<br>
   Exact map · ${rank?.[state.map]?stamp(rank[state.map].retrievedAt??data.owtics.retrievedAt):'Unavailable'}<br>All-map tier · ${rank?.all?stamp(data.owtics.retrievedAt):'Unavailable'}</dd>
   <dt>OWTICS tier ban rates</dt><dd>${bans?stamp(banRates.retrievedAt):'Unavailable'}</dd>
   <dt>Counterwatch · Season 6 ranked 5v5</dt><dd>Since ${five.startsOn} · Generated ${stamp(five.generatedAt)} · All-map comparison only. Map difference uses OWTICS map WR minus all-map WR in percentage points (pp).</dd>
   <dt>Counterwatch · Season 6 ranked 6v6</dt><dd>${six.startsOn} through snapshot generated ${stamp(six.generatedAt)} · Both queues, all maps. No pair or ban frequencies.</dd><dt>Excluded</dt><dd>OverFast has no season tag. Rolling Counterwatch tables are excluded. OWCS perk counts lack a verified season.</dd>
   <dt>CounterPickGG</dt><dd>General matchup guide only · Imported ${stamp(data.counterpick.retrievedAt)}</dd></dl>`;
 }};
}
