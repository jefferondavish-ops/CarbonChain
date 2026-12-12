# MongoDB collections (backend/models/index.js)
User · Company · EmissionRecord (unique company+period) · CarbonCredit (tokenId unique) · MarketplaceListing · Transaction (txHash unique, sparse) · FraudAlert (one per transaction) · Verification · Notification.
Blockchain references (`tokenId`, `txHash`, `blockNumber`, wallets) live in CarbonCredit/Transaction; the contract remains the authority for ownership.
