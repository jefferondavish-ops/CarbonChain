# Architecture
React/Vite (5173) → Express API (5000) → MongoDB · Flask AI (8000) · ethers.js → CarbonCredit.sol (Ganache 7545) ← MetaMask (browser).

* **On-chain authority**: `CarbonCredit.sol` holds ownership, listing, retirement and history. MongoDB mirrors it for dashboards.
* **Issuance** (admin/node account signs; Ganache unlocked account → no private key stored): emission approved by verifier → company clicks *Issue* → backend validates → contract `issueCredit`.
* **Purchase**: UI calls `purchaseCredit` through MetaMask → backend `/market/confirm` verifies the mined receipt + `CreditPurchased` event → only then updates MongoDB.
* **Fraud**: backend calls `/api/fraud/detect` before the buyer signs (advisory) and again after confirmation; suspicious → `FraudAlert` for admin. Sales are never blocked, and still work if the AI service is down.
* **Forecast** (Linear Regression) and **recommendation** (rule-based, `utils/emission.js`) are separate components.
* Contract quantity unit = 0.01 credit; price = wei per unit; INR shown via `INR_PER_ETH` (display rate only).
