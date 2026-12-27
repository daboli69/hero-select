import {execution} from './competition.mjs?v=47';
import {mapDifference} from './rank-context.mjs?v=20261227164912';
import six from './ranked-six.mjs?v=20261227164912';
import {patchSummary} from './season.mjs?v=45';
export const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=v=>Number.isFinite(v)?v.toFixed(1)+'%':'—';
export function evidence(p,dates={}){
 const map=pct(p.primaryMap?.rate),tier=pct(p.primaryTier?.rate);
 const rates=p.primaryMap||p.primaryTier
  ?`<p>Season 6 · OWTICS · Map imported ${dates.owticsMap?.slice(0,10)??dates.owtics?.slice(0,10)} UTC · Tier imported ${dates.owtics?.slice(0,10)} UTC</p><p>Map WR ${map} · Tier WR ${tier} · ${p.graduated?'Soft adjustment below 48%':'Minimum tier WR '+p.minimum+'%'}</p>`
  :p.six?`<p>Counterwatch · Season 6 · ${pct(p.six.rate)} ranked 6v6 WR since ${six.startsOn} · ≈${Math.round(p.six.sample)} weighted matches across both queues and all maps.</p>`
  :'<p>Season 6 rates unavailable. No earlier rates substituted.</p>';
 const pairs=p.pairs.map(q=>`<li>${escape(q.enemy)} · ${q.signal===null?'No guide':q.signal>.08?'Favorable':q.signal<-.08?'Difficult':'Even'}</li>`).join('');
 const allies=p.allyPairs.map(q=>escape(q.ally)).join(', ');
 return `<details class="blend-evidence"><summary>Why this pick</summary>${rates}
  ${Number.isFinite(p.mapLift)?`<p>Map difference · ${mapDifference(p.mapRate,p.tierRate)} at this rank. Map sample size unavailable.</p>`:''}
  ${p.personal?.n?`<p>Personal · ${p.personal.w} wins in ${p.personal.n} decisive games without swaps. ${p.personal.n<10?'No score adjustment before 10 games.':'Small adjustment toward your recent results.'}</p>`:''}
  ${p.hero?`<p>Execution estimate · ${execution(p.hero.key).level} · ${execution(p.hero.key).task}. ${execution(p.hero.key).drill}</p>`:''}
  ${p.rankContext?`<p>${escape(p.rankContext)}. Comparison only, excluded from ranking.</p>`:''}
  ${p.mapPlan?`<p>Map tactic · ${escape(p.mapPlan)}</p>`:""}
  ${pairs?`<p>General CounterPickGG advice · No seasonal matchup statistics</p><ul>${pairs}</ul>`:''}
  ${allies?`<p>Already on your team · ${allies}. Team fit uses tactical styles and CounterPickGG threat coverage. No measured pair bonus.</p>`:''}
  <p>${p.scopeNotes.map(escape).join('<br>')}</p></details>`;
}
export function metricBoxes(p){return `<div class="blend-metrics"><span title="${escape(p.primaryMap?.source||'Unavailable')}"><strong>${pct(p.primaryMap?.rate)}</strong><small>MAP WR</small></span><span title="${escape(p.primaryTier?.source||'Unavailable')}"><strong>${pct(p.primaryTier?.rate)}</strong><small>TIER WR</small></span></div>`}
export function preMatchCard(p,i,saveButton,dates,queue){const patch=patchSummary(p.hero.key,queue);return `<article class="hero-card ${i===0?'best':''}"><div class="hero-art"><img src="${p.hero.image}" alt="${escape(p.hero.name)}"><span class="card-tag">${i===0?'BEST BALANCE':'ALTERNATIVE'}</span>${saveButton(p.hero.key,'card-save')}</div><div class="hero-info"><h3>${escape(p.hero.name)}</h3>${metricBoxes(p)}${patch?`<p class="patch-highlight">Season 6 · ${escape(patch)}</p>`:''}<button class="play-hero" data-play="${p.hero.key}">Play ${escape(p.hero.name)}</button>${passButton(p.hero)}${evidence(p,dates)}</div></article>`}

export function passButton(hero){
 return `<button type="button" class="pass-hero" data-pass-hero="${hero.key}" aria-label="Pass on ${escape(hero.name)}">Pass</button>`;
}

export function passedStatus(heroes){
 const last=heroes.at(-1);
 if(!last)return '';
 return `<span>Passed ${heroes.length===1?escape(last.name):heroes.length+' heroes'}</span>
  <button type="button" class="pass-hero" data-undo-pass aria-label="Undo pass on ${escape(last.name)}">Undo</button>`;
}
