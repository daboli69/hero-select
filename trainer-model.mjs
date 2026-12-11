export const drills={
 tracer:'Track the close strafing target. Reacquire it after each simulated Blink.',
 cassidy:'Flick to each new target and click once you are lined up. Watch your first-shot accuracy.',
 'soldier-76':'Track the moving target. Recover after reversals and switch when the target changes lane.',
 ana:'Transfer healing shots between moving allies. Unscoped shots have a simulated travel time.'
};
export const tracking=hero=>hero==='tracer'||hero==='soldier-76';
export const cm360=(dpi,sens,ratio=1)=>360*2.54/(dpi*sens*.0066*ratio);
export function order(block,index,offset){return (block+index+offset)%3}
export function decide(rows){
 const baseline=rows.filter(r=>r.factor===1);
 if(baseline.length!==3)return 1;
 const gain=f=>{
  const trials=rows.filter(r=>r.factor===f);
  if(trials.length!==3)return 0;
  const gains=trials.map((r,i)=>r.accuracy<baseline[i].accuracy||r.shotAccuracy<baseline[i].shotAccuracy||r.overshoot>baseline[i].overshoot+.01?-1:
   (baseline[i].time-r.time)/Math.max(1,baseline[i].time));
  // Require repeatable speed gains with accuracy and overshoot preserved in every block.
  if(gains.some(g=>g<0)||gains.filter(g=>g>=.05).length<2)return 0;
  return gains.reduce((a,b)=>a+b)/3;
 };
 const lower=gain(.95),higher=gain(1.05);
 if(Math.max(lower,higher)<.05||lower===higher)return 1;
 return lower>higher?.95:1.05;
}
