// Estimate simple native SOL swaps from net owner balance changes.
export function trade(tx, wallet) {
  const meta = tx?.meta
  if (!meta || meta.err) return
  const i = tx.transaction.message.accountKeys.findIndex(k => k.pubkey === wallet && k.signer)
  if (i < 0) return
  const sol = (meta.postBalances[i] - meta.preBalances[i]) / 1e9
  const changes = new Map()
  for (const [rows, sign] of [[meta.preTokenBalances,-1],[meta.postTokenBalances,1]]) {
    for (const row of rows || []) {
      if (row.owner !== wallet) continue
      const {amount, decimals} = row.uiTokenAmount
      const item = changes.get(row.mint) || {raw:0n,decimals}
      item.raw += BigInt(sign)*BigInt(amount)
      changes.set(row.mint,item)
    }
  }
  const tokens = [...changes].filter(([,v])=>v.raw !== 0n)
  if (tokens.length !== 1) return
  const [[mint,{raw,decimals}]] = tokens
  const qty = Number(raw)/10**decimals
  if (qty*sol < 0) return {mint,qty,sol,signature:tx.transaction.signatures[0],time:tx.blockTime}
}

export function report(history, prices={}) {
  const positions = new Map()
  let sells = 0, wins = 0
  for (const {mint,qty,sol} of history) {
    const p = positions.get(mint) || {mint,units:0,cost:0,realized:0}
    positions.set(mint,p)
    if (p.incomplete) continue
    if (qty > 0) {
      p.cost -= sol
    } else {
      if (!p.units || -qty > p.units*(1+1e-12)) {
        p.incomplete = true
        continue
      }
      const basis = p.cost*Math.min(1,-qty/p.units)
      p.cost -= basis
      p.realized += sol-basis
      p.sells = (p.sells || 0)+1
      p.wins = (p.wins || 0)+Number(sol > basis)
    }
    p.units += qty
    if (Math.abs(p.units) < Math.abs(qty)*1e-12) p.units = p.cost = 0
  }
  const rows = [...positions.values()].map(p=>{
    if (p.incomplete) return {mint:p.mint,incomplete:true}
    sells += p.sells || 0
    wins += p.wins || 0
    const price = prices[p.mint]
    return {...p,unrealized:!p.units ? 0 : Number.isFinite(price) && price >= 0 ? p.units*price-p.cost : null}
  })
  return {positions:rows,sells,winRatePct:sells ? wins*100/sells : null,history}
}
