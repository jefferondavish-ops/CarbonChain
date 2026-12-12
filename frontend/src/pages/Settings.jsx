import { useEffect, useState } from 'react';
import api from '../services/api';
import { CONTRACT_ADDRESS, EXPLORER, INR_PER_ETH } from '../services/chain';
import { useWallet } from '../context/WalletContext';
export default function Settings() {
  const [h, setH] = useState({}); const w = useWallet(); useEffect(() => { api.get('/health').then((r) => setH(r.data)); }, []);
  const rows = [['API', h.api ? 'Online' : '…'], ['Blockchain node', h.blockchain ? 'Online' : 'Offline'], ['AI service', h.ai ? 'Online' : 'Offline'], ['Contract address (frontend)', CONTRACT_ADDRESS || 'Not deployed'], ['Contract address (backend)', h.contractAddress || 'Not deployed'],
    ['MetaMask network', w.network || 'Not connected'], ['Block explorer', EXPLORER || 'None (local network)'], ['INR per ETH (display rate)', INR_PER_ETH]];
  return <div className="page"><h1 className="page-title">Settings</h1><div className="cc-card mt-3"><table className="table table-cc mb-0"><tbody>{rows.map(([k, v]) => <tr key={k}><th style={{ width: '35%' }}>{k}</th><td className="mono">{String(v)}</td></tr>)}</tbody></table></div></div>;
}
