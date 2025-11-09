# P2P Escrow Marketplace

A decentralized marketplace for buying and selling stablecoins with smart contract escrow, multi-chain support, and built-in dispute resolution.

## What It Does

This is a peer-to-peer trading platform where users can:
- Post offers to buy or sell stablecoins (USDT, USDC, DAI)
- Match with traders and execute deals through trustless escrow
- Handle fiat payments off-chain while crypto stays locked on-chain
- Resolve disputes through an appeals system when things go wrong

The escrow lives entirely on EVM-compatible chains. No central authority can touch the funds.

## Why This Exists

Most P2P platforms either custody your funds. This project combines:
- Non-custodial escrow (you always control your keys)
- Clean, modern interface built with Next.js
- Multi-network support (Ethereum, Base, Binance Smart Chain , etc.)
- Proper state management for order lifecycle

## How It Works

**Creating an Offer:**
1. Connect your wallet
2. Choose whether you're buying or selling
3. Select your stablecoin and amount
4. Set your fiat payment method and limits
5. Publish to the marketplace

**Taking an Offer:**
1. Browse the marketplace (filter by network, currency, payment method)
2. Accept an offer that matches your needs
3. Deposit crypto into escrow (if you're the seller)
4. Complete fiat payment off-chain
5. Merchant releases escrow once fiat is confirmed

**If Something Goes Wrong:**
- Either party can open an appeal
- Escrow freezes until an admin reviews
- Resolution happens on-chain

## Tech Stack

- **Frontend**: Next.js 14 with App Router, TypeScript, Tailwind CSS, Wagmi + Viem for wallet interactions
- **Backend**: Prisma ORM with PostgreSQL
- **Smart Contracts**: Solidity escrow contract with ERC20 support
- **Auth**: Web3 wallet-based authentication

## Smart Contract Features

The escrow contract handles:
- Creating ERC20 escrows with whitelisted tokens
- Marking payments as sent (buyer action)
- Releasing funds (merchant action)
- Refunding when needed
- Freezing escrow during appeals
- Admin resolution for disputes

Only whitelisted stablecoins can be used to keep things simple and safe.

