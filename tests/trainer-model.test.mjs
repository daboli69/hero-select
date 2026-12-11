import assert from 'node:assert/strict';
import {decide,cm360,order} from '../dist/trainer-model.mjs';
const rows=[.95,1,1.05].flatMap(factor=>Array.from({length:3},()=>({factor,time:factor===.95?850:1000,accuracy:.8,shotAccuracy:.85,overshoot:.2})));
assert.equal(decide(rows),.95);
rows[0].shotAccuracy=.5;
assert.equal(decide(rows),1);
assert.equal(new Set([0,1,2].map(block=>order(block,0,2))).size,3);
assert(Math.abs(cm360(800,4)-43.295)<.01);
