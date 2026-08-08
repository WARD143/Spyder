# Aether Registry: Gated AI Microservices & Payments Registry

Aether Registry is an enterprise-grade service lookup and gatekeeper gateway that enables secure, on-chain micro-payments for autonomous AI agents using the Algorand blockchain and the `x402` payment challenge protocol.

---

## 1. Project Overview & Motivation

### The Problem
Autonomous AI agents need to discover and invoke web APIs autonomously. However, traditional API monetization models (e.g., credit card subscriptions, SaaS API keys) are designed for humans, require complex contract agreements, and introduce massive friction. There is no lightweight, low-friction, micro-billing standard for machine-to-machine (M2M) web service commerce.

### The Motivation
We believe the future economy will be driven by millions of specialized AI agents buying and selling capabilities. To enable this, we need a billing protocol where payment occurs at the exact time of utility, with zero signup requirements, low fees, and cryptographically verifiable proofs of transaction.

### The Solution
Aether Registry couples a service marketplace catalog with a gated API Gateway implementing the `x402` protocol:
1. **Challenge**: An agent calls a registered gated API without sending a payment token. The proxy intercepts the request, returning an `HTTP 402 Payment Required` challenge detailing the fee in ALGO and the provider's wallet.
2. **On-Chain Payment**: The agent executes a native ALGO transfer on the Algorand blockchain to the provider's wallet address.
3. **Validation & Proxy**: The agent resubmits the request, attaching the confirmed transaction hash inside the headers. The gateway validates this against the Algorand ledger, verifies it isn't a duplicate (replay protection), logs the invocation, allocates provider revenue, and proxies the call to the underlying service.

---

## 2. Technology Stack

- **Core Framework**: Node.js, Express, TypeScript
- **Database**: SQLite & Prisma ORM
- **Frontend App**: Next.js (App Router), Tailwind CSS, Lucide React
- **Blockchain Integration**: Algorand Testnet (via `algosdk` and Algonode node pools)
- **Security & Headers**: Helmet, CORS, Express-rate-limit, JWT auth tokens
- **Logging & Audits**: Winston centralized logging

---

## 3. Folder Structure

```text
├── backend/
│   ├── prisma/             # Schema, SQLite database files, seeds
│   ├── src/
│   │   ├── config/         # Database bindings, environment settings, Winston logger
│   │   ├── controllers/    # API handlers (wallet, export, demo, agents)
│   │   ├── middleware/     # Gateway proxies, JWT auth, x402 check gates
│   │   ├── routes/         # Router mounts (api.ts)
│   │   └── services/       # Algorand blockchain and trust score calculations
│   └── Dockerfile          # Multi-stage production build configuration
├── frontend/
│   ├── app/                # Next.js App Router (dashboard, health, sandbox, notifications)
│   ├── components/         # Navbar, ErrorStates alerts, PaymentModal
│   ├── contexts/           # Auth and notification polling providers
│   └── Dockerfile          # Production next.js builder
└── docker-compose.yml      # Orchestration config for backend & frontend
```

---

## 4. Local Development & Installation

### Step 1: Install dependencies
Run in the workspace root:
```bash
npm install
```

### Step 2: Database Sync and Seed
Run in `/backend` to sync database schemas and initialize mock seeds:
```bash
npx prisma db push
npx prisma db seed
```

### Step 3: Run the servers
Launch the developer servers:
```bash
# In backend/
npm run dev

# In frontend/
npm run dev
```
Navigate to:
- Frontend Dashboard: `http://localhost:3000`
- Interactive Demo Sandbox: `http://localhost:3000/dashboard/sandbox`
- API docs (Swagger): `http://localhost:5000/api/docs`

---

## 5. Docker Orchestration

Run the complete multi-container production build with health checks and restart policies:
```bash
docker-compose up --build
```
This builds and launches:
- `backend` on port `5000`
- `frontend` on port `3000`

---

## 6. Algorand & x402 Payment Architecture

Aether Registry enforces pay-per-call API access without centralized subscriptions.
- **Challenge Headers**:
  `HTTP/1.1 402 Payment Required`
  `X-402-Price: 10000000` (Price in microAlgos)
  `X-402-Receiver: PROVIDER_ALGO_ADDRESS`
  `X-402-Note: AETHER_CHALLENGE_xxxx` (Challenge nonce)
- **On-chain Transfer**:
  The client submits a transaction on Algorand testnet transferring the requested microAlgos to the receiver, placing the `X-402-Note` inside the transaction note field.
- **Proxy Header Verification**:
  The client sends the final invocation request containing:
  `X-402-TxID: ALGORAND_TRANSACTION_HASH`
  The gateway queries Algorand node validators, confirms the sender, receiver, amount, and note match, and releases the API resource.

---

## 7. Future Scope

- **Algorand Smart Contract Escrow**: Transitioning payment validation from simple transfers to smart contracts to support automatic dispute resolution.
- **Dynamic Pricing Oracles**: Adjusting prices automatically based on server load and real-time ALGO price feeds.
- **Decentralized Reputation Scores**: Using zero-knowledge proofs to let providers prove high SLA status without revealing inner operations.

---

## 8. Team Members

- **Lead Blockchain Architect**: Alex Rivera
- **Full-Stack & Gateway Dev**: Sarah Chen
- **UX Designer & Dev**: Marcus Vance

---

## 9. License
Distributed under the MIT License. Copyright (c) 2026 Aether Registry.




preview link 
https://aether12345.netlify.app/



