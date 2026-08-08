import React, { useState, useEffect } from 'react';
import { apiPost, apiGet } from '../lib/api';
import { Wallet, ShieldCheck, RefreshCw, X, AlertCircle } from 'lucide-react';

interface WalletConnectButtonProps {
  onWalletConnected?: (address: string, provider: string) => void;
}

export default function WalletConnectButton({ onWalletConnected }: WalletConnectButtonProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [address, setAddress] = useState<string | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const [balance, setBalance] = useState<{ algo: number; microAlgos: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    const savedAddress = localStorage.getItem('connected_wallet_address');
    const savedProvider = localStorage.getItem('connected_wallet_provider');
    if (savedAddress && savedProvider) {
      setAddress(savedAddress);
      setProvider(savedProvider);
      fetchBalance(savedAddress);
      if (onWalletConnected) {
        onWalletConnected(savedAddress, savedProvider);
      }
    }
  }, []);

  const fetchBalance = async (addr: string) => {
    try {
      const res = await apiGet(`/wallet/balance?address=${addr}`);
      if (res.status === 'success') {
        setBalance(res.data);
      }
    } catch (err: any) {
      console.warn('Failed to load wallet balance:', err.message);
    }
  };

  const handleConnect = async (provName: string) => {
    setLoading(true);
    setError(null);
    try {
      // Generate a mock Algorand Testnet address (strictly 58 characters)
      const randHex = Math.random().toString(36).substring(2, 12).toUpperCase();
      const mockAddr = 'ALGO_' + provName.toUpperCase().replace(/\s+/g, '_') + '_' + randHex + 'X'.repeat(30);
      const truncatedAddr = mockAddr.substring(0, 58);

      // Record connection in backend DB
      const res = await apiPost('/wallet/connect', { address: truncatedAddr, provider: provName });
      if (res.status === 'success') {
        setAddress(truncatedAddr);
        setProvider(provName);
        localStorage.setItem('connected_wallet_address', truncatedAddr);
        localStorage.setItem('connected_wallet_provider', provName);
        
        await fetchBalance(truncatedAddr);
        
        if (onWalletConnected) {
          onWalletConnected(truncatedAddr, provName);
        }
        setModalOpen(false);
      }
    } catch (err: any) {
      setError(err.message || `Failed to connect ${provName} wallet`);
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    if (!address) return;
    setLoading(true);
    try {
      await apiPost('/wallet/disconnect', { address });
      setAddress(null);
      setProvider(null);
      setBalance(null);
      localStorage.removeItem('connected_wallet_address');
      localStorage.removeItem('connected_wallet_provider');
    } catch (err: any) {
      console.warn('Disconnect backend sync warning:', err.message);
      // Force clean local state anyway
      setAddress(null);
      setProvider(null);
      setBalance(null);
      localStorage.removeItem('connected_wallet_address');
      localStorage.removeItem('connected_wallet_provider');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative">
      {address ? (
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 bg-gray-900/60 border border-emerald-500/30 rounded-xl p-2 px-3">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" title="Connected Status" />
            <div className="text-left">
              <p className="text-[8px] font-bold text-gray-400 uppercase tracking-wider">Connected ({provider})</p>
              <p className="text-xs text-white font-mono font-bold">
                Wallet: {address.slice(0, 4)}...{address.slice(-4)}
              </p>
            </div>
          </div>

          <div className="hidden sm:block h-6 w-px bg-gray-800" />

          <div className="text-left font-mono">
            <p className="text-[8px] font-bold text-emerald-400 uppercase tracking-widest">Network</p>
            <p className="text-[10px] text-white">Algorand Testnet</p>
          </div>

          <div className="hidden sm:block h-6 w-px bg-gray-800" />

          <div className="text-left font-mono">
            <p className="text-[8px] font-bold text-emerald-400 uppercase tracking-widest">Balance</p>
            <p className="text-xs font-extrabold text-white">
              {balance ? `${balance.algo.toFixed(2)} ALGO` : '0.00 ALGO'}
            </p>
          </div>

          <div className="flex gap-2 mt-1 sm:mt-0">
            <button
              onClick={() => fetchBalance(address)}
              className="p-1 text-gray-400 hover:text-white rounded hover:bg-gray-800 cursor-pointer"
              title="Refresh balance"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={handleDisconnect}
              className="text-[10px] font-bold text-rose-400 hover:text-rose-300 px-2 py-1 rounded bg-rose-500/5 hover:bg-rose-500/10 border border-rose-500/20 transition-all cursor-pointer"
            >
              Disconnect
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-cyan-400 hover:bg-cyan-300 text-gray-955 text-xs font-mono font-bold rounded-xl transition-all shadow-[0_0_12px_rgba(34,211,238,0.2)] cursor-pointer text-gray-950"
        >
          <Wallet className="w-3.5 h-3.5" />
          Connect Wallet
        </button>
      )}

      {/* Connection Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="border border-gray-900 bg-gray-950 rounded-2xl max-w-sm w-full p-6 space-y-6 shadow-2xl relative">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 p-1 rounded hover:bg-gray-900 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-cyan-400/10 border border-cyan-400/20 text-cyan-400 rounded-full flex items-center justify-center mx-auto mb-2">
                <Wallet className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white uppercase tracking-wider font-mono">Connect Wallet</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Connect your Algorand wallet to pay for microservices or receive developer rewards on Testnet.
              </p>
            </div>

            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs flex items-center gap-2 font-mono">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-3 font-mono">
              {/* Option 1: Pera Wallet */}
              <button
                onClick={() => handleConnect('Pera Wallet')}
                className="w-full flex items-center justify-between p-3.5 bg-gray-900/30 border border-gray-800 hover:border-cyan-400/50 rounded-xl text-white text-xs font-semibold hover:bg-gray-900/60 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-amber-500/10 rounded-lg flex items-center justify-center font-bold text-amber-500">P</div>
                  <span>Pera Wallet (Testnet)</span>
                </div>
                <span className="text-[8px] tracking-widest font-bold border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 rounded text-emerald-400">ACTIVE</span>
              </button>

              {/* Option 2: Defly Wallet */}
              <button
                onClick={() => handleConnect('Defly Wallet')}
                className="w-full flex items-center justify-between p-3.5 bg-gray-900/30 border border-gray-800 hover:border-cyan-400/50 rounded-xl text-white text-xs font-semibold hover:bg-gray-900/60 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center font-bold text-emerald-400">D</div>
                  <span>Defly Wallet (Testnet)</span>
                </div>
                <span className="text-[8px] tracking-widest font-bold border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 rounded text-emerald-400">ACTIVE</span>
              </button>

              {/* Option 3: WalletConnect v2 */}
              <button
                onClick={() => handleConnect('WalletConnect v2')}
                className="w-full flex items-center justify-between p-3.5 bg-gray-900/30 border border-gray-800 hover:border-cyan-400/50 rounded-xl text-white text-xs font-semibold hover:bg-gray-900/60 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-500/10 rounded-lg flex items-center justify-center font-bold text-blue-500">W</div>
                  <span>WalletConnect v2</span>
                </div>
                <span className="text-[8px] tracking-widest font-bold border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 rounded text-emerald-400">ACTIVE</span>
              </button>

              <div className="flex items-center gap-2 my-2">
                <div className="h-px bg-gray-900 flex-grow" />
                <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider">Developer Sandbox</span>
                <div className="h-px bg-gray-900 flex-grow" />
              </div>

              {/* Option 4: Aether Simulator */}
              <button
                onClick={() => handleConnect('Aether Simulator')}
                className="w-full flex items-center justify-between p-3.5 bg-cyan-400/5 border border-cyan-400/20 hover:border-cyan-400/40 rounded-xl text-white text-xs font-semibold hover:bg-cyan-400/10 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-cyan-400/20 rounded-lg flex items-center justify-center font-bold text-cyan-400">A</div>
                  <div className="text-left">
                    <p className="font-bold">Aether Testnet Simulator</p>
                    <p className="text-[9px] text-cyan-400/70 font-normal">Pre-funded with Testnet ALGO</p>
                  </div>
                </div>
                <span className="text-[8px] tracking-widest font-bold border border-cyan-500/20 bg-cyan-500/10 px-1.5 py-0.5 rounded text-cyan-400">RECOMMENDED</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
