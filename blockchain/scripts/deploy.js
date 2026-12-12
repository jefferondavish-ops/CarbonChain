const fs = require("fs");
const path = require("path");
const hre = require("hardhat");
async function main() {
  const c = await (await hre.ethers.getContractFactory("CarbonCredit")).deploy();
  await c.waitForDeployment();
  const address = await c.getAddress();
  const chainId = Number((await hre.ethers.provider.getNetwork()).chainId);
  console.log("CarbonCredit deployed to:", address, "chainId:", chainId);
  const out = JSON.stringify({ address, chainId }, null, 2);
  for (const p of ["../../frontend/src/deployment.json", "../../backend/config/deployment.json"])
    fs.writeFileSync(path.join(__dirname, p), out);
  console.log("deployment.json written for frontend and backend");
}
main().catch((e) => { console.error(e); process.exit(1); });
