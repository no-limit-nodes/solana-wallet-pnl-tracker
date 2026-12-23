import test from 'node:test'
import assert from 'node:assert/strict'
import {trade,report} from './pnl.js'
const buy = {mint:'a',qty:2,sol:-2}
const sell = {mint:'a',qty:-1,sol:3}
test('weighted average, partial sale and mark',()=>{
  const result = report([buy,{...buy,sol:-6},sell],{a:4})
  assert.equal(result.positions[0].realized,1)
  assert.equal(result.positions[0].unrealized,6)
  assert.equal(result.winRatePct,100)
})
test('unknown basis and missing marks',()=>{
  assert.equal(report([sell]).positions[0].incomplete,true)
  assert.equal(report([buy]).positions[0].unrealized,null)
  assert.equal(report([buy,sell,{...sell,sol:0.5}]).winRatePct,50)
})
test('parse owner deltas and exclude multi-mint transactions',()=>{
  const token = {owner:'w',mint:'a',uiTokenAmount:{amount:'200',decimals:2}}
  const tx = {transaction:{message:{accountKeys:[{pubkey:'w',signer:true}]},signatures:['s']},
    meta:{preBalances:[3e9],postBalances:[1e9],postTokenBalances:[token]}}
  assert.deepEqual(trade(tx,'w'),{...buy,signature:'s',time:undefined})
  tx.meta.postTokenBalances.push({...token,mint:'b'})
  assert.equal(trade(tx,'w'),undefined)
})
