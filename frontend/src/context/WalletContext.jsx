import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { hasMetaMask, browserProvider, CHAIN_IDS, NETWORKS } from '../services/chain';
const Ctx = createContext(null); export const useWallet = () => useContext(Ctx);
export function WalletProvider({ children }) {
  const [account, setAccount] = useState(null); const [chainId, setChainId] = useState(null);
  const sync = useCallback(async () => {
    if (!hasMetaMask()) return;
    const accs = await window.ethereum.request({ method: 'eth_accounts' }); setAccount(accs[0] || null);
    setChainId(Number((await browserProvider().getNetwork()).chainId));
  }, []);
  useEffect(() => { if (!hasMetaMask()) return; sync().catch(() => {}); const h = () => sync().catch(() => {});
    window.ethereum.on('accountsChanged', h); window.ethereum.on('chainChanged', h);
    return () => { window.ethereum.removeListener('accountsChanged', h); window.ethereum.removeListener('chainChanged', h); }; }, [sync]);
  const connect = async () => { if (!hasMetaMask()) throw new Error('MetaMask is not installed in this browser.'); await window.ethereum.request({ method: 'eth_requestAccounts' }); await sync(); };
  const signMessage = async (m) => (await browserProvider().getSigner()).signMessage(m);
  const supported = chainId ? CHAIN_IDS.includes(chainId) : false;
  return <Ctx.Provider value={{ account, chainId, network: chainId ? NETWORKS[chainId] || `Chain ${chainId}` : null, supported, connect, signMessage, installed: hasMetaMask() }}>{children}</Ctx.Provider>;
}
