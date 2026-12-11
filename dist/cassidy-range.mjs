const targetCount=6;
const timeout=1500;
const dayOrders=[['baseline','candidate','candidate','baseline'],['candidate','baseline','baseline','candidate']];

export function readRangeBlocks(entries){
 return entries.map(({times,hits}, index)=>{
  const values=times.trim().split(/[\s,]+/).map(value=>value.toLowerCase()==='miss'?timeout:Number(value));
  if(!times.trim()||values.length!==targetCount||values.some(value=>!Number.isFinite(value)||value<1||value>timeout)){
   throw new Error(`Block ${index+1} needs six times from 1 to 1500 ms, using “miss” for a timeout.`);
  }
  if(!Number.isInteger(hits)||hits<0||hits>targetCount){
   throw new Error(`Enter the number of first-shot hits (0–6) for block ${index+1}.`);
  }
  if(hits>times.trim().split(/[\s,]+/).filter(value=>value.toLowerCase()!=='miss').length){
   throw new Error(`Block ${index+1} has more first-shot hits than targets hit.`);
  }
  return {times:values,hits};
 });
}

export function rangeOutcome(sessions){
 const reports=sessions.map(({blocks},day)=>{
  const averages=blocks.map(({times})=>times.reduce((sum,time)=>sum+time,0)/targetCount);
  const order=dayOrders[day];
  const subtract=(start,end)=>order[start]==='baseline'?averages[start]-averages[end]:averages[end]-averages[start];
  const differences=[subtract(0,1),subtract(2,3)];
  const baseline=averages.reduce((sum,time,i)=>sum+(order[i]==='baseline'?time/2:0),0);
  const hits=condition=>blocks.reduce((sum,block,i)=>sum+(order[i]===condition?block.hits:0),0);
  const gain=(differences[0]+differences[1])/2;
  return {gain,percent:gain/baseline*100,differences,baselineHits:hits('baseline'),candidateHits:hits('candidate'),
   fasterPairs:differences.filter(value=>value>0).length};
 });
 const fasterPairs=reports.reduce((sum,report)=>sum+report.fasterPairs,0);
 const passes=reports.length===2&&fasterPairs>=3&&reports.every(report=>
  report.gain>=50&&report.percent>=5&&report.candidateHits>=report.baselineHits);
 return {reports,fasterPairs,passes};
}

function isoToday(){
 const now=new Date();
 return new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
}

export function renderCassidyRange(panel,result,save){
 panel.hidden=!Number.isFinite(result?.baseline)||!Number.isFinite(result?.setting)||!Number.isFinite(result?.dpi)||result.baseline===result.setting;
 panel.replaceChildren();
 if(panel.hidden)return;

 const sessions=result.range??[];
 const {reports,fasterPairs,passes}=rangeOutcome(sessions);
 const form=document.createElement('form');
 const day=sessions.length;
 const done=day===2;
 panel.innerHTML=`<h2>Test Cassidy in Overwatch</h2>
  <p>Baseline <strong>${result.baseline}</strong> · Browser finalist <strong>${result.setting}</strong> · ${result.dpi} DPI</p>
  ${done?'':`<p>Keep ${result.baseline} while the check is pending. Use the finalist only during test blocks.</p>`}
  <details><summary>Practice Range drill and scoring</summary>
   <ol>
    <li>Play Cassidy in the Practice Range. Use the same spot and six turns from a fixed center mark to stationary targets. Pick both left and right targets at a mix of distances. Plan a different sequence for day 2. Use the same sequence for all four blocks on each day.</li>
    <li>Before each block, spend 20 seconds warming up at that block’s setting. Keep DPI and other settings fixed. Use primary fire and return to the center mark between targets. Record at 60 fps or faster with a cue every few seconds.</li>
    <li>From the recording, measure from each cue to the first landed shot (frames ÷ recording fps × 1,000). Enter <code>miss</code> when no shot lands within 1,500 ms. Count how many targets you hit on the first shot.</li>
   </ol>
   <p>Use the finalist only after it averages at least 5% and 50 ms faster on both days, wins at least three of the four paired comparisons, and matches or improves first-shot hits each day.</p>
  </details>
  <div id="range-results" role="status"></div>`;
 const results=panel.querySelector('#range-results');
 const format=new Intl.NumberFormat(undefined,{maximumFractionDigits:1,signDisplay:'always'});
 for(const [index,report] of reports.entries()){
  const line=document.createElement('p');
  line.textContent=`Day ${index+1} (${sessions[index].date}) · ${format.format(report.gain)} ms faster (${format.format(report.percent)}%) · first-shot hits ${report.candidateHits}/12 finalist, ${report.baselineHits}/12 baseline · gains by pair ${report.differences.map(value=>format.format(value)).join(' / ')} ms`;
  results.append(line);
 }
 if(done){
  const verdict=document.createElement('strong');
  verdict.textContent=passes
   ?`Practice Range check passed. Try ${result.setting}. It was faster in ${fasterPairs}/4 pairs and held first-shot accuracy on both days.`
   :`Keep ${result.baseline}. The finalist did not clear the speed and accuracy requirements across both days.`;
  results.append(verdict);
  return;
 }
 const dateFloor=sessions[0]?.date;
 form.innerHTML=`<h3>Day ${day+1} · ${day===1?'Fresh target pattern':'First target pattern'}</h3>
  <label>Date <input name="date" type="date" max="${isoToday()}" required></label>
  <p>Follow the order below. Enter six times for each block and the number of first-shot hits.</p>`;
 dayOrders[day].forEach((condition,index)=>{
  const fields=document.createElement('fieldset');
  fields.innerHTML=`<legend>Block ${index+1} · ${condition==='baseline'?`Baseline ${result.baseline}`:`Finalist ${result.setting}`}</legend>
   <label>Time to first hit (ms) <input name="times${index}" placeholder="620, 710, miss, 540, 780, 630" required></label>
   <label>First-shot hits out of 6 <input name="hits${index}" type="number" min="0" max="6" step="1" required></label>`;
  form.append(fields);
 });
 const error=document.createElement('p');
 error.setAttribute('role','alert');
 const submit=document.createElement('button');
 submit.textContent=`Save Day ${day+1}`;
 form.append(error,submit);
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const inputs=new FormData(form);
  const date=inputs.get('date');
  if(dateFloor&&date<=dateFloor){
   error.textContent='Use a later date for Day 2.';
   return;
  }
  try{
   const blocks=readRangeBlocks(dayOrders[day].map((_,i)=>({times:inputs.get('times'+i),hits:Number(inputs.get('hits'+i))})));
   save({...result,range:[...sessions,{date,blocks}]});
  }catch(problem){
   error.textContent=problem.message;
  }
 });
 panel.append(form);
}
