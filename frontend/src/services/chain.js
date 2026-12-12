import { ethers } from 'ethers';
import abi from '../abi.json';
import deployment from '../deployment.json';
export const INR_PER_ETH = Number(import.meta.env.VITE_INR_PER_ETH || 72368);
export const EXPLORER = import.meta.env.VITE_EXPLORER_URL || '';
export const CHAIN_IDS = (import.meta.env.VITE_CHAIN_IDS || '1337,5777,11155111').split(',').map(Number);
export const CONTRACT_ADDRESS = deployment.address;
export const NETWORKS = { 1337: 'Ganache (Local)', 5777: 'Ganache (Local)', 11155111: 'Ethereum Sepolia (Testnet)' };
export const hasMetaMask = () => typeof window !== 'undefined' && !!window.ethereum;
export const browserProvider = () => new ethers.BrowserProvider(window.ethereum);
export const getContract = async () => {
  if (!CONTRACT_ADDRESS) throw new Error('Smart contract not deployed. Run the Hardhat deploy script (see README).');
  return new ethers.Contract(CONTRACT_ADDRESS, abi, await browserProvider().getSigner());
};
// 1 contract unit = 0.01 credit; price is wei per unit
export const toUnits = (credits) => Math.round(credits * 100);
export const inrToWeiPerUnit = (inr) => ethers.parseEther((inr / INR_PER_ETH).toFixed(18)) / 100n;
export const ethFromInr = (inr) => inr / INR_PER_ETH;
export const explorerTx = (h) => (EXPLORER && h ? `${EXPLORER}/tx/${h}` : null);
export const short = (a, l = 6, r = 4) => (a ? `${a.slice(0, l)}...${a.slice(-r)}` : '—');
export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export function walletError(e) {
  if (e.code === 'ACTION_REJECTED' || e.code === 4001) return 'You rejected the request in MetaMask.';
  if (e.code === 'INSUFFICIENT_FUNDS' || /insufficient funds/i.test(e.message || '')) return 'Insufficient funds in your wallet for this transaction and gas.';
  return e.reason || e.shortMessage || e.message;
}
