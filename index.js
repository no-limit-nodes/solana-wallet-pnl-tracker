import {readFileSync} from 'node:fs'
import {trade,report} from './pnl.js'
const {RPC_URL,NLN_API_KEY} = process.env
const [wallet,file] = process.argv.slice(2)

async function rpc(method,params) {
  const res = await fetch(RPC_URL || 'https://rpc.mainnet.solana.nolimitnodes.com',{
    method:'POST',signal:AbortSignal.timeout(20000),redirect:'error',
    headers:{'content-type':'application/json',...(!RPC_URL && {'x-api-key':NLN_API_KEY})},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})
  })
  if (!res.ok) throw Error(method+' HTTP '+res.status)
  const data = await res.json()
  if (data.error) throw Error(method+' RPC error '+data.error.code)
  return data.result
}

async function run() {
  if (wallet === '--demo') return report([
    {mint:'DEMO',qty:10,sol:-2},{mint:'DEMO',qty:-4,sol:1.2}
  ],{DEMO:0.25})
  if (!wallet || (!RPC_URL && !NLN_API_KEY)) throw Error('Supply a wallet and set NLN_API_KEY or RPC_URL')
  const prices = file ? JSON.parse(readFileSync(file,'utf8')) : {}
  const limit = Number(process.env.LIMIT || 50)
  if (!Number.isInteger(limit) || limit<1 || limit>1000) throw Error('LIMIT must be 1 to 1000')
  const signatures = await rpc('getSignaturesForAddress',[wallet,{limit,commitment:'finalized'}])
  const history = []
  let missing = 0
  for (const {signature,err} of signatures.reverse()) {
    if (err) continue
    const tx = await rpc('getTransaction',[signature,{encoding:'jsonParsed',maxSupportedTransactionVersion:0,commitment:'finalized'}])
    if (!tx) missing++
    const row = trade(tx,wallet)
    if (row) history.push(row)
  }
  return {wallet,scanned:signatures.length,missing,estimated:true, ...report(history,prices)}
}
run().then(data=>console.log(JSON.stringify(data,(_,v)=>typeof v==='number'?Number(v.toPrecision(14)):v,2)))
  .catch(error=>{ console.error(error.message); process.exitCode=1 })
