export function renderSources({state}){
 const panel=document.querySelector('#community-comparison');
 panel.innerHTML='<h3>Season 6 only</h3><p class="community-scope">'+
  (state.queue!=='5v5'?'Counterwatch · Ranked 6v6 by tier, pooled across both queues and all maps. Map picks and bans use tactical plans.':state.platform==='pc'?'OWTICS · Map and tier rates by region. Platform split unavailable.':'Verified rates unavailable for this selection.')+
  ' Older and rolling samples are excluded.</p>';
}
