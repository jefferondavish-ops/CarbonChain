# API (base `/api`, JWT `Authorization: Bearer <token>`)
| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | /auth/register, /auth/login, /auth/forgot-password, /auth/reset-password | public | account flows |
| POST | /auth/wallet-nonce, /auth/wallet-login | public | MetaMask signature login |
| GET/PUT | /auth/me, /auth/profile | any | profile |
| POST | /emissions/calculate, /emissions, /emissions/upload | company | calculator, submit, CSV |
| GET | /emissions/mine | company | own records |
| GET | /emissions/pending, /emissions/verified | verifier/admin | queue / history |
| POST | /emissions/:id/verify | verifier | approve / reject + comment |
| GET | /credits/eligible, /credits/mine | company | issuance candidates / assets |
| POST | /credits/issue, /credits/:tokenId/retire | company | on-chain issue / sync retire |
| GET | /market/listings(?q,minPrice,maxPrice), /market/listings/mine | auth | marketplace |
| POST | /market/listings, /market/precheck, /market/confirm | company | sync listing / fraud precheck / verify purchase |
| GET | /transactions(?q,status,page,limit), /transactions/:id | company/admin | history |
| POST | /fraud/run · GET /fraud/model-info, /fraud/alerts · PATCH /fraud/alerts/:id | company/admin (PATCH admin) | detection + review |
| GET | /dashboard, /forecast, /recommendation | company | dashboard, LR forecast, Buy/Hold/Sell |
| GET/PATCH | /admin/stats, /admin/users, /admin/users/:id/status | admin | management |
| GET | /health | public | service status |

AI service: `POST /api/fraud/detect|batch`, `GET /api/fraud/model-info`, `POST /api/forecast/emissions`, `GET /api/forecast/company/:id`.
