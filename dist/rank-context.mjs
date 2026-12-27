import five from './ranked-five.mjs?v=20261227164912';
export function rankedContext(state,key){
 if(state.queue!=='5v5'||state.platform!=='pc'||five.statCategory!=='5V5'||five.gameType!=='Ranked'||
    five.season.seasonYear!==2026||five.season.seasonNumber!==6||five.endsOn!==null)return '';
 const [n,w]=five.ranks[state.rank]?.[key]||[];
 if(!(n>=80&&w>=0&&w<=n))return '';
 return 'Counterwatch · '+(100*w/n).toFixed(1)+'% ranked 5v5 since '+five.startsOn+
  ' · ≈'+Math.round(n).toLocaleString('en-US')+' weighted matches at this rank · All maps, no region or platform filter';
}
export function mapDifference(map,tier){
 if(!Number.isFinite(map)||!Number.isFinite(tier))return '';
 const diff=Number((map-tier).toFixed(1));
 return (diff>0?'+':'')+diff.toFixed(1)+' pp vs all maps';
}
