export const tiers=['bronze','silver','gold','platinum','emerald','diamond','master','grandmaster','champion'];
export function climbTrack({queue='5v5',role}){
 return queue==='6v6-open'?queue:`${queue}:${role}`;
}
export const results=['win','loss','draw'];
export const rankLabel=rank=>rank.tier[0].toUpperCase()+rank.tier.slice(1)+' '+rank.division;
export const rankPoints=({tier,division,progress})=>tiers.indexOf(tier)*500+(5-division)*100+progress;

export function validRank(rank){
 return !!rank&&tiers.includes(rank.tier)&&Number.isInteger(rank.division)&&rank.division>=1&&rank.division<=5&&
  Number.isFinite(rank.progress)&&rank.progress>=0&&rank.progress<=100;
}

export function climbEstimate(entries,current,target){
 const sample=entries.filter(entry=>Number.isFinite(entry.change)).slice(-40);
 const count=sample.length;
 const currentKnown=validRank(current)&&validRank(target);
 if(currentKnown&&rankPoints(current)>=rankPoints(target)&&!count)return {count,status:'reached',gap:0};
 if(!count)return {count,status:'missing'};
 const mean=sample.reduce((sum,entry)=>sum+entry.change,0)/count;
 const details={count,mean,first:sample[0].at,last:sample.at(-1).at};
 if(!validRank(current)||!validRank(target))return {...details,status:'missing'};
 const gap=rankPoints(target)-rankPoints(current);
 if(gap<=0)return {...details,status:'reached',gap};
 if(count<20)return {...details,status:'thin',gap};
 if(mean<=0)return {...details,status:'flat',gap};

 // Resample consecutive blocks to retain some variation between runs of games.
 const blockSize=5;
 let seed=51;
 const rates=Array.from({length:1200},()=>{
  let sum=0;
  for(let i=0;i<count;i+=blockSize){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const start=Math.floor(seed/2**32*(count-blockSize+1));
   for(let j=0;j<Math.min(blockSize,count-i);j++)sum+=sample[start+j].change;
  }
  return sum/count;
 }).sort((a,b)=>a-b);
 const slow=rates[120],fast=rates[1079];
 if(slow<=0)return {...details,status:'uncertain',gap};
 return {...details,status:'estimated',gap,low:Math.ceil(gap/fast),high:Math.ceil(gap/slow)};
}
