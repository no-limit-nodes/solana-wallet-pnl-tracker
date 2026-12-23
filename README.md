<h1 align="center">Solana Wallet PnL Tracker for Native SOL Swaps</h1>

<p align="center">
  <b>Estimate realized PnL, mark open positions and review each sale from a public address.</b><br>
  <sub>The CLI reads finalized transactions, estimates trades from balance changes and reports results in SOL. Use <a href="https://app.nolimitnodes.com/dashboard">NoLimitNodes Solana RPC</a> or supply your own endpoint.</sub>
</p>

<p align="center">
  <a href="#quickstart"><img alt="Node.js 22+" src="https://img.shields.io/badge/Node.js-22%2B-338844?style=flat-square"></a>
  <a href="#how-it-works"><img alt="Solana mainnet" src="https://img.shields.io/badge/Solana-mainnet-9945FF?style=flat-square"></a>
  <a href="https://nolimitnodes.com"><img alt="Powered by NoLimitNodes" src="https://img.shields.io/badge/powered%20by-NoLimitNodes-FBDE00?style=flat-square&amp;labelColor=000000"></a>
</p>

<p align="center">
  <a href="#quickstart">Quickstart</a> · <a href="#live-data">Live data</a> · <a href="#how-it-works">How it works</a> · <a href="#limits">Limits</a>
</p>

## Quickstart

Use Node.js 22 or later. The demo runs locally without credentials.

```sh
git clone https://github.com/no-limit-nodes/solana-wallet-pnl-tracker.git
cd solana-wallet-pnl-tracker
npm ci
npm run demo
npm test
```

The demo buys 10 tokens for 2 SOL, then sells 4 for 1.2 SOL. The sale realizes 0.4 SOL. At 0.25 SOL per token, the remaining 6 have an unrealized gain of 0.3 SOL.

## Live data

Set `NLN_API_KEY` in your environment or set `RPC_URL` to a complete authenticated Solana HTTP endpoint. Replace the address below with a public wallet. Never supply a seed phrase.

```sh
export WALLET='YOUR_PUBLIC_ADDRESS'
node index.js "$WALLET"
```

For unrealized PnL, supply a JSON object mapping token mint addresses to current SOL prices per whole token. Replace the sample mint and price with your own.

```sh
echo '{"YOUR_MINT_ADDRESS":0.0025}' > prices.json
LIMIT=100 node index.js "$WALLET" prices.json
```

## How it works

The CLI requests the latest 50 signatures by default (`LIMIT` accepts 1–1000), fetches each successful transaction and processes them oldest first. It looks for a wallet signer with a change in one token mint and an opposite change in native SOL. Review the signatures in `history` before relying on the estimates.

- Buys add to the position cost. Sales subtract the weighted average cost of units sold.
- `winRatePct` counts profitable sales divided by all sales with usable basis, including break-even sales in the denominator.
- A sale exceeding tracked inventory flags that entire mint as incomplete and excludes it from win rate. Missing prices produce null unrealized PnL for open positions.
- `missing` counts unavailable transaction responses. The RPC provider may rate-limit larger windows.

## Limits

This is a windowed estimate. Earlier holdings, transfers, fees, rent and missing transactions can distort results even when no position is flagged. Native SOL changes include fees and rent. A transfer with a fee can resemble a purchase. The heuristic does not verify DEX instructions or reconstruct token-to-token swaps. It uses floating-point arithmetic. Use a reconciled ledger for accounting.
