const { ethers } = require('ethers');
const abi = require('../config/abi.json');
let dep = require('../config/deployment.json');
const rpc = () => process.env.RPC_URL || 'http://127.0.0.1:7545';
const provider = () => new ethers.JsonRpcProvider(rpc());
const ready = () => !!(dep.address && ethers.isAddress(dep.address));
const iface = new ethers.Interface(abi);
const adminContract = async () => new ethers.Contract(dep.address, abi, await provider().getSigner(Number(process.env.ADMIN_ACCOUNT_INDEX || 0)));
const readContract = () => new ethers.Contract(dep.address, abi, provider());
function events(receipt) {
  const out = [];
  for (const l of receipt.logs) { if (l.address.toLowerCase() !== dep.address.toLowerCase()) continue; try { const p = iface.parseLog(l); if (p) out.push(p); } catch {} }
  return out;
}
async function ensureRegistered(addr) {
  const c = await adminContract();
  if (!(await c.registered(addr))) { const tx = await c.registerCompany(addr); await tx.wait(); return tx.hash; }
  return null;
}
async function issue(addr, qtyUnits, project) {
  await ensureRegistered(addr);
  const c = await adminContract();
  const tx = await c.issueCredit(addr, qtyUnits, project);
  const rc = await tx.wait();
  const ev = events(rc).find((e) => e.name === 'CreditIssued');
  return { tokenId: Number(ev.args.id), txHash: tx.hash };
}
async function health() { try { await provider().getBlockNumber(); return true; } catch { return false; } }
module.exports = { ready, provider, readContract, events, ensureRegistered, issue, health, address: () => dep.address, chainId: () => dep.chainId };
