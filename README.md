# CarbonChain — AI-Driven Blockchain-Based Carbon Asset Exchange

React/Vite + Express + MongoDB + Flask (Isolation Forest, Linear Regression) + Solidity/Hardhat/Ganache + MetaMask.
Docs: `docs/architecture.md`, `docs/api-documentation.md`, `docs/database-schema.md`.

## Honest status
* Verified in the build environment: AI service (datasets, training, endpoints), emission/credit/recommendation math (paper example = 4,533 kg → 0.47 credits), backend + frontend **syntax**.
* **NOT run there** (no internet for npm/solc): `npm install`, Hardhat compile/tests, Vite build, MongoDB, MetaMask flows. Run the steps below; fix any version issue you hit.
* All datasets are **synthetic**. Metrics are computed by `ai-service/training/train.py`, not hard-coded, and may differ from the paper. Isolation Forest metrics are a reproduction check (fit and scored on the same file).

## Prerequisites
Node 18+, Python 3.10+, MongoDB (local service), Ganache (GUI 7545), MetaMask.

## 1 · AI service (PowerShell)
```powershell
cd ai-service
python -m venv .venv; .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python training\make_datasets.py; python training\train.py
python app.py            # http://127.0.0.1:8000
```
## 2 · Blockchain
Start Ganache (RPC `http://127.0.0.1:7545`, chain id 1337 — if Ganache shows 5777 set `$env:GANACHE_CHAIN_ID=5777`).
```powershell
cd blockchain
npm install
npx hardhat test                  # 8 tests
npm run deploy:ganache            # writes frontend/src/deployment.json + backend/config/deployment.json
```
## 3 · Backend
```powershell
cd backend; npm install
Copy-Item .env.example .env       # set JWT_SECRET to a long random string
npm run seed                      # add --reset to wipe first
npm start                         # http://localhost:5000
```
Seed logins: `admin@carbonchain.com / Admin@123`, `verifier@carbonchain.com / Verifier@123`, `company1@carbonchain.test / Company@123` (GreenTech).
## 4 · Frontend
```powershell
cd frontend; npm install
Copy-Item .env.example .env
npm run dev                       # http://localhost:5173
```
## MetaMask / Ganache setup
Add network: RPC `http://127.0.0.1:7545`, chain id `1337` (or 5777), symbol ETH. Import two Ganache account private keys **into MetaMask only** (seller, buyer). Backend signs admin actions with Ganache's unlocked account #0 (the deployer) — no private key in any `.env`.

## Demo workflow (matches paper)
1. Register a company (optionally with wallet) → login as admin → approve (registers wallet on-chain).
2. Company: Profile → set wallet; Emission Entry → submit (try `docs/sample_emission_upload.csv`; seed history exists for 2024-11…2026-10 — use a new period).
3. Verifier: approve. Company: My Credits → *Issue Carbon Credit* (tx hash + token id saved).
4. Company A: Marketplace → My Carbon Assets → List (MetaMask). Company B (second account/browser profile, wallet set + registered): Buy → confirm in MetaMask → Transaction Success page.
5. AI Fraud Detection → Run Detection; admin reviews alerts. Reports → forecast + Buy/Hold/Sell.
Explorer links appear only if `VITE_EXPLORER_URL` is set (none on Ganache). For Sepolia set it to `https://sepolia.etherscan.io`, add chain id to `VITE_CHAIN_IDS`, and point `RPC_URL`/Hardhat at a Sepolia endpoint (backend admin signing then needs a provider with an unlocked account or a signer you add yourself).

## Troubleshooting
* *Contract not deployed* → run deploy script; restart backend and frontend.
* *Unsupported network* → switch MetaMask to chain id in `VITE_CHAIN_IDS`.
* *Nonce too high after restarting Ganache* → MetaMask › Settings › Advanced › Clear activity tab data.
* *AI offline* → purchases still work; fraud pages show an error.
