import assert from 'node:assert/strict';
import {decide,cm360,order} from '../dist/trainer-model.mjs';
const rows=[.95,1,1.05].flatMap(factor=>Array.from({length:3},()=>({factor,time:factor===.95?850:1000,accuracy:.8,shotAccuracy:.85,overshoot:.2})));
assert.equal(decide(rows),.95);
rows[0].shotAccuracy=.5;
assert.equal(decide(rows),1);
assert.equal(new Set([0,1,2].map(block=>order(block,0,2))).size,3);
assert(Math.abs(cm360(800,4)-43.295)<.01);

import {rangeOutcome,readRangeBlocks} from '../dist/cassidy-range.mjs';
const block=(ms,hits=5)=>({times:Array(6).fill(ms),hits});
const pairDays=[
 {blocks:[block(700),block(625),block(630),block(710)]},
 {blocks:[block(670),block(750),block(745),block(675)]}
];
assert.equal(rangeOutcome(pairDays.slice(0,1)).passes,false);
const passed=rangeOutcome(pairDays);
assert.equal(passed.fasterPairs,4);
assert.deepEqual(passed.reports.map(day=>day.gain),[77.5,75]);
assert.equal(passed.passes,true);
const accuracyLoss=structuredClone(pairDays);
accuracyLoss[1].blocks[0].hits=4;
assert.equal(rangeOutcome(accuracyLoss).passes,false);
const small=structuredClone(pairDays);
small[1].blocks[0]=block(740);
small[1].blocks[3]=block(740);
assert.equal(rangeOutcome(small).passes,false);
assert.deepEqual(readRangeBlocks([{times:'650 660, miss 770 500 400',hits:5}])[0].times,[650,660,1500,770,500,400]);
assert.throws(()=>readRangeBlocks([{times:'650 660, miss 770 500 400',hits:6}]),/more first-shot hits/);
assert.throws(()=>readRangeBlocks([{times:'650 660, miss 770 500',hits:5}]),/six times/);
