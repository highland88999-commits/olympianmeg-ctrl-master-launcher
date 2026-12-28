import assert from 'node:assert';
import {findChainTarget,chainThrowPlan,LAKE_RESPAWN,CHAIN_RANGE_M,CHAIN_WRAP_TURNS,chainUsable,createChainItem} from '../lib/ghost-rider/chain.js';
const p={x:0,z:0,yaw:0,id:'me'};
// target ahead (-Z) 300m exact
let h=findChainTarget(p,[{x:0,z:-300,id:'a'}],[]); assert.equal(h.target.id,'a');
// beyond 300 no
assert.equal(findChainTarget(p,[{x:0,z:-301,id:'a'}],[]),null);
// aim assist ~45deg
h=findChainTarget(p,[{x:70,z:-70,id:'b'}],[]); assert.equal(h.target.id,'b');
// behind no
assert.equal(findChainTarget(p,[{x:0,z:50,id:'c'}],[]),null);
// burned/self skipped, next taken
h=findChainTarget(p,[{x:0,z:-10,id:'me'},{x:0,z:-20,id:'d',burned:true},{x:0,z:-30,id:'e'}],[]); assert.equal(h.target.id,'e');
const plan=chainThrowPlan(300); assert.equal(plan.wrapTurns,3); assert.equal(plan.retracts,true); assert.equal(plan.tipBurns,true);
assert.equal(CHAIN_RANGE_M,300); assert.equal(CHAIN_WRAP_TURNS,3);
assert.ok(chainUsable(createChainItem()).ok);
assert.deepEqual([LAKE_RESPAWN.x,LAKE_RESPAWN.z],[222,-70]);
console.log('chain-repair 9/9');
