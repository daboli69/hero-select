import {cm360,decide,drills,order,tracking} from './trainer-model.mjs';
import {renderCassidyRange} from './cassidy-range.mjs?v=22';
const $=id=>document.getElementById(id);
const canvas=$('arena'),ctx=canvas.getContext('2d');
const factors=[.95,1,1.05],period=1500,targets=6;
const requested=new URLSearchParams(location.search).get('hero');
if(Object.hasOwn(drills,requested))$('hero').value=requested;
else if(requested){
 const notice=document.createElement('p');
 notice.textContent='Choose one of the four supported training profiles below.';
 document.querySelector('.settings').before(notice);
}
let reversal=null,rawInput=true;
let stage='setup',counts=0,net=0,rows=[],offset=0,start=0,trial=0,aimX=0,aimY=0,frame=0,metrics,last=0,segment=-1,origin,first,shots,hit,passed,expectedUnlock=false;
const hero=()=>$('hero').value;
const scoped=()=>hero()==='ana'&&$('mode').value==='Scoped';
const ratio=()=>scoped()?Number($('scope').value)/100:1;
const base=()=>Number($(scoped()?'scope':'sens').value);
const key=()=>'hs-training-v1:'+hero()+':'+(scoped()?'scoped':'unscoped');
const exact=f=>Math.round(Math.min(scoped()?100:500,base()*f)*100)/100;
const roundFactor=()=>stage==='warmup'?1:factors[order(Math.floor(trial/3),trial%3,offset)];
const shown=n=>Number(n.toFixed(2));
function status(text){$('status').textContent=text}
function displaySaved(){
 let result;try{result=JSON.parse(localStorage.getItem(key()))}catch{}
 if(hero()==='cassidy'){
  $('confirm').hidden=true;
  $('answer').textContent=result?.message?(result.baseline===result.setting?'Browser result. ':result.range?.length===2?'Browser result and Practice Range check below. ':'Browser result · Pending Practice Range check. ')+result.message:'';
  if(result?.message&&!Number.isFinite(result.baseline)){
   $('answer').textContent+=' Run the browser drill again to start a two-day check.';
  }
  renderCassidyRange($('cassidy-range'),result,updated=>{
   localStorage.setItem(key(),JSON.stringify(updated));displaySaved();
  });
  return;
 }
 $('cassidy-range').hidden=true;
 $('answer').textContent=result?.message?(result.confirmed?'Confirmed in Practice Range. ':'Pending Practice Range confirmation. ')+result.message:'';
 $('confirm').hidden=!result?.message||result.confirmed;
}
function reset(){
 cancelAnimationFrame(frame);rawInput=true;stage='setup';counts=0;rows=[];trial=0;
 if(document.pointerLockElement===canvas)document.exitPointerLock();
 for(const control of document.querySelectorAll('.settings input,.settings select'))control.disabled=false;
 $('modefield').hidden=hero()!=='ana';$('scopefield').hidden=!scoped();
 $('drill').textContent=drills[hero()];
 const dpi=+$('dpi').value,sens=+$('sens').value;
 $('units').textContent=dpi>0&&sens>0&&ratio()>0?`${shown(dpi*sens)} eDPI · ${cm360(dpi,sens,ratio()).toFixed(1)} cm/360 at your entered settings`:'Enter positive settings.';
 $('go').disabled=false;$('go').textContent='Calibrate mouse';
 status('Use a desktop mouse. Mark 10 cm on your pad. Click Calibrate, move exactly 10 cm right, then click to finish.');
 ctx.clearRect(0,0,900,420);displaySaved();
}
function target(i,t){
 const block=stage==='warmup'?3:Math.floor(trial/3);
 const sign=(i+block)%2===0?1:-1;
 const lane=[-4,5,-2,3,0,-5][(i+block)%6];
 switch(hero()){
 case 'tracer':return [sign*21+8*Math.sin(t/210),lane,3.6];
 case 'soldier-76':return [sign*10+9*(1-2*Math.abs(t/period*2-1)),lane,2.2];
 case 'ana':return [sign*(scoped()?7:13)+2.5*Math.sin(t/450),lane,scoped()?1.35:2.4];
 default:return [sign*[9,18,13,22,7,17][(i+block)%6],lane,[1.1,2,1.6][i%3]];
 }
}
function closeSegment(){
 if(segment<0)return;
 metrics.times.push(first??period);
 if(hero()==='soldier-76')metrics.times.push(reversal??period/2);metrics.firstHits+=hit?1:0;metrics.overshoots+=passed?1:0;
}
function tick(now){
 const elapsed=Math.max(0,now-start),i=Math.floor(elapsed/period);
 if(i!==segment){
  closeSegment();
  if(i>=targets){finish();return}
  origin=[aimX,aimY];first=null;reversal=null;shots=0;hit=false;passed=false;segment=i;
 }
 const t=elapsed%period,[x,y,r]=target(i,t),dx=x-aimX,dy=y-aimY;
 const dt=Math.max(0,Math.min(now-last,60));last=now;metrics.duration+=dt;
 if(Math.hypot(dx,dy)<=r){
  metrics.on+=dt;
  if(hero()==='soldier-76'&&t>=period/2&&reversal===null)reversal=t-period/2;
  if(tracking(hero())&&first===null)first=t;
 }
 const vx=x-origin[0],vy=y-origin[1];
 if(!tracking(hero())&&first===null&&(-dx*vx-dy*vy)>r*Math.hypot(vx,vy))passed=true;
 const scale=450/Math.tan((scoped()?51.8:103)*Math.PI/360);
 const project=a=>scale*Math.tan(Math.max(-80,Math.min(80,a))*Math.PI/180);
 ctx.clearRect(0,0,900,420);ctx.fillStyle=hero()==='ana'?'#90e4b1':'#ffab71';
 ctx.beginPath();ctx.arc(450+project(dx),210-project(dy),Math.max(4,project(r)),0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='white';ctx.beginPath();ctx.moveTo(443,210);ctx.lineTo(457,210);ctx.moveTo(450,203);ctx.lineTo(450,217);ctx.stroke();
 ctx.fillStyle='white';ctx.fillText(`${i+1} / ${targets}`,15,23);
 frame=requestAnimationFrame(tick);
}
function finish(){
 const warm=stage==='warmup',factor=roundFactor();
 if(!warm){
  rows.push({factor,time:metrics.times.reduce((a,b)=>a+b,0)/metrics.times.length,
   accuracy:tracking(hero())?metrics.on/Math.max(metrics.duration,1):metrics.firstHits/targets,
   shotAccuracy:metrics.hits/Math.max(1,metrics.shots),overshoot:metrics.overshoots/targets});
  trial++;
 }
 stage='ready';expectedUnlock=true;document.exitPointerLock();$('go').disabled=false;
 if(trial<9){$('go').textContent='Start trial '+(trial+1)+' of 9';status('Take a breath. Start when ready.');return}
 const chosen=decide(rows),setting=exact(chosen);
 const summary=f=>{
  const subset=rows.filter(row=>row.factor===f);
  const mean=k=>subset.reduce((n,r)=>n+r[k],0)/subset.length;
  return `${Math.round(mean('time'))} ms ${tracking(hero())?'to acquire':'to hit'}, ${Math.round(mean('accuracy')*100)}% ${tracking(hero())?'on target':'first-shot hits'}${hero()==='cassidy'?', '+Math.round(mean('overshoot')*100)+'% overshot':''}`;
 };
 const message=`${chosen===1?'Keep':hero()==='cassidy'?'Finalist':'Try'} ${setting}${scoped()?'% relative scoped sensitivity':' sensitivity'} at ${$('dpi').value} DPI${scoped()?' and '+$('sens').value+' base sensitivity':''}. Baseline averaged ${summary(1)}. ${chosen===1?'Neither adjustment consistently improved speed while preserving accuracy.':'Suggested setting averaged '+summary(chosen)+'.'} ${hero()==='cassidy'?'':`Practice Range: ${drills[hero()]} Repeat at baseline and the suggested value on another day.`}`;
 localStorage.setItem(key(),JSON.stringify({message,confirmed:false,baseline:exact(1),dpi:Number($('dpi').value),setting,rows,date:new Date().toISOString()}));displaySaved();
 $('go').disabled=true;stage='done';status('Session complete.');
}
$('go').onclick=async()=>{
 if(![+$('dpi').value,+$('sens').value,ratio()].every(v=>Number.isFinite(v)&&v>0)||ratio()>1||[.95,1.05].some(f=>exact(f)===exact(1))){
  status('Enter valid settings with room for two distinct ±5% adjustments.');return;
 }
 try{
  if(rawInput){
   try{await canvas.requestPointerLock({unadjustedMovement:true})}
   catch(error){
    if(stage!=='setup'||error.name!=='NotSupportedError')throw error;
    rawInput=false;
    await canvas.requestPointerLock();
   }
  }else await canvas.requestPointerLock();
 }catch{status('Pointer capture failed. Try again with a desktop mouse.');return}
 if(document.pointerLockElement!==canvas)return;
 for(const control of document.querySelectorAll('.settings input,.settings select'))control.disabled=true;
 $('go').disabled=true;
 if(stage==='setup'){stage='calibrating';net=0;status((rawInput?'':'Standard pointer input. Disable pointer acceleration before measuring. ')+'Move 10 cm right in one sweep, then click.');return}
 stage=stage==='calibrated'?'warmup':'trial';aimX=0;aimY=0;segment=-1;
 metrics={times:[],firstHits:0,shots:0,hits:0,overshoots:0,on:0,duration:0};last=start=performance.now();status(drills[hero()]+' · Esc pauses and restarts this trial.');frame=requestAnimationFrame(tick);
};
document.addEventListener('mousemove',e=>{
 if(document.pointerLockElement!==canvas)return;
 if(stage==='calibrating'){net+=e.movementX;return}
 if(!['trial','warmup'].includes(stage))return;
 const gain=360/(counts*cm360(+$('dpi').value,+$('sens').value,ratio()))*exact(roundFactor())/base();
 aimX=Math.max(-75,Math.min(75,aimX+e.movementX*gain));aimY=Math.max(-65,Math.min(65,aimY-e.movementY*gain));
});
canvas.onmousedown=()=>{
 if(stage==='calibrating'){
  if(net<10){net=0;status('Repeat the 10 cm sweep to the right.');return}
  counts=net/10;offset=Math.floor(Math.random()*3);stage='calibrated';expectedUnlock=true;document.exitPointerLock();
  $('units').textContent+=` · calibrated to ${shown(counts)} browser counts/cm`;
  status('Calibration recorded. Warm up with the same drill.');$('go').disabled=false;$('go').textContent='Start warm-up';return;
 }
 if(!['warmup','trial'].includes(stage)||tracking(hero())||segment<0||first!==null)return;
 const t=performance.now()-start-segment*period;
 const [x,y,r]=target(segment,t+(hero()==='ana'&&!scoped()?120:0));
 shots++;metrics.shots++;
 if(Math.hypot(x-aimX,y-aimY)<=r){first=t;hit=shots===1;metrics.hits++}
};
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement===canvas)return;
 if(expectedUnlock){expectedUnlock=false;return}
 if(stage==='calibrating'){reset();return}
 if(['trial','warmup'].includes(stage)){
  cancelAnimationFrame(frame);stage=stage==='warmup'?'calibrated':'ready';$('go').disabled=false;status('Paused. Click to repeat this block.');
 }
});
$('reset').onclick=reset;
for(const control of document.querySelectorAll('.settings input,.settings select'))control.onchange=reset;
$('confirm').onclick=()=>{const r=JSON.parse(localStorage.getItem(key()));if(r){r.confirmed=true;localStorage.setItem(key(),JSON.stringify(r));displaySaved()}};
reset();
