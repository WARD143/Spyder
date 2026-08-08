import React, { useState, useEffect } from 'react';
import { apiPost } from '../lib/api';
import { ShieldCheck, RefreshCw, X, AlertTriangle, ArrowRight, CheckCircle, ExternalLink } from 'lucide-react';

interface PaymentMetadata {
  serviceId: string;
  provider: string;
  amount: string;
  currency: string;
  walletAddress: string;
  transactionReference: string;
  expiry: string;
  paymentUrl: string;
}

interface PaymentModalProps {
  isOpen: boolean;
  metadata: PaymentMetadata;
  onClose: () => void;
  onPaymentSuccess: (resData: any) => void;
  originalPayload: any; // payload of request that returned 402
  originalUrl: string; // url of request that returned 402
}

export default function PaymentModal({
  isOpen,
  metadata,
  onClose,
  onPaymentSuccess,
  originalPayload,
  originalUrl
}: PaymentModalProps) {
  const [step, setStep] = useState<'DETAILS' | 'PENDING' | 'SUCCESS' | 'FAILED'>('DETAILS');
  const [txId, setTxId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);

  useEffect(() => {
    const checkWallet = () => {
      const addr = localStorage.getItem('connected_wallet_address');
      setWalletAddress(addr);
    };

    checkWallet();
    
    // Synchronize connections reactively
    window.addEventListener('storage', checkWallet);
    const interval = setInterval(checkWallet, 500);

    return () => {
      window.removeEventListener('storage', checkWallet);
      clearInterval(interval);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePay = async (simulateFailure = false) => {
    if (!walletAddress && !simulateFailure) {
      setError('Please connect your Algorand wallet first using the top header button.');
      return;
    }

    setStep('PENDING');
    setError(null);

    // Simulate blockchain confirmation lag (3 seconds)
    await new Promise((resolve) => setTimeout(resolve, 3000));

    try {
      const generatedTxId = simulateFailure 
        ? 'sim_tx_failed_' + Math.random().toString(36).substring(2, 10).toUpperCase()
        : 'sim_tx_algo_' + Math.random().toString(36).substring(2, 10).toUpperCase() + 'X'.repeat(40);
      
      setTxId(generatedTxId);

      if (simulateFailure) {
        throw new Error('On-chain signature rejected by Pera Wallet ledger verification.');
      }

      // Retry original request automatically with payment proof headers!
      const headers: Record<string, string> = {
        'X-402-TxID': generatedTxId
      };
      
      const token = localStorage.getItem('accessToken');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      console.log(`[x402 Retry]: Retrying ${originalUrl} with X-402-TxID: ${generatedTxId}`);
      const res = await fetch(originalUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers
        },
        body: JSON.stringify(originalPayload)
      });

      const data = await res.json();

      if (res.status === 200 || data.status === 'success') {
        setStep('SUCCESS');
        // Let it display success page for 2 seconds then trigger parent callbacks
        setTimeout(() => {
          onPaymentSuccess(data);
          onClose();
        }, 2500);
      } else {
        setStep('FAILED');
        setError(data.message || 'Payment verification failed at gatekeeper.');
      }
    } catch (err: any) {
      setStep('FAILED');
      setError(err.message || 'Transaction signing refused or timed out.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fadeIn">
      <div className="border border-gray-900 bg-gray-950 rounded-3xl max-w-md w-full p-6 space-y-6 shadow-2xl relative">
        
        {step !== 'PENDING' && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1 rounded hover:bg-gray-900 text-gray-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {step === 'DETAILS' && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-gray-900">
              <ShieldCheck className="w-5 h-5 text-amber-400" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">x402 Payment Challenge</h3>
            </div>

            <div className="text-center bg-gray-900/30 border border-gray-900 p-4 rounded-2xl space-y-1">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Service Fee Required</p>
              <p className="text-3xl font-extrabold text-white font-mono">
                {parseFloat(metadata.amount) / 1000000} <span className="text-xs text-amber-400">ALGO</span>
              </p>
              <p className="text-[9px] text-gray-500 font-mono">({metadata.amount} microAlgos)</p>
            </div>

            {!walletAddress && (
              <div className="p-3.5 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs flex items-center gap-2 font-mono">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Connect your Algorand wallet using the top header button to authorize payment.</span>
              </div>
            )}

            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs flex items-center gap-2 font-mono">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-3 pt-1">
              <div className="flex justify-between items-center text-xs pb-2.5 border-b border-gray-900/60">
                <span className="text-gray-400">Target service</span>
                <span className="text-white font-bold">AI Translation API</span>
              </div>
              <div className="flex justify-between items-center text-xs pb-2.5 border-b border-gray-900/60">
                <span className="text-gray-400">Provider Profile</span>
                <span className="text-white font-bold">{metadata.provider}</span>
              </div>
              <div className="flex justify-between items-center text-xs pb-2.5 border-b border-gray-900/60 font-mono">
                <span className="text-gray-400">Receiver Address</span>
                <span className="text-white font-bold" title={metadata.walletAddress}>
                  {metadata.walletAddress.slice(0, 8)}...{metadata.walletAddress.slice(-6)}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-gray-400">Reference Hash</span>
                <span className="text-white font-bold">{metadata.transactionReference.slice(0, 16)}...</span>
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <button
                onClick={() => handlePay(false)}
                disabled={!walletAddress}
                className="w-full flex items-center justify-center gap-2 py-3 bg-amber-400 hover:bg-amber-300 disabled:bg-gray-900 disabled:text-gray-500 disabled:cursor-not-allowed text-gray-950 font-extrabold text-xs uppercase tracking-widest rounded-xl transition-all shadow-[0_0_20px_rgba(245,158,11,0.15)] active:scale-[0.98] cursor-pointer"
              >
                Sign & Pay using Connected Wallet
                <ArrowRight className="w-4 h-4" />
              </button>
              
              <button
                onClick={() => handlePay(true)}
                className="w-full text-center py-2 text-[10px] font-bold text-rose-400 hover:underline uppercase tracking-wider opacity-60 cursor-pointer"
              >
                Simulate Payment Failure Check
              </button>
            </div>
          </div>
        )}

        {step === 'PENDING' && (
          <div className="text-center py-10 space-y-6">
            <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-full flex items-center justify-center mx-auto animate-spin">
              <RefreshCw className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h4 className="text-base font-bold text-white uppercase tracking-wider">On-Chain Broadcast...</h4>
              <p className="text-xs text-gray-400 max-w-xs mx-auto leading-relaxed">
                Staging payment transaction on Algorand Testnet. Waiting for block confirmation (typically ~3.3s).
              </p>
            </div>
          </div>
        )}

        {step === 'SUCCESS' && (
          <div className="text-center py-8 space-y-6 animate-pulse">
            <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h4 className="text-base font-bold text-white uppercase tracking-wider">Payment Confirmed!</h4>
              <p className="text-xs text-emerald-400 font-semibold leading-relaxed">
                Transaction verified successfully. Retrying translation request...
              </p>
            </div>
            {txId && (
              <div className="bg-gray-900/40 border border-gray-900 p-3.5 rounded-xl font-mono text-left space-y-1 max-w-sm mx-auto">
                <p className="text-[8px] font-bold text-gray-500 uppercase tracking-widest">Transaction Hash</p>
                <div className="flex justify-between items-center text-[10px] text-gray-300">
                  <span className="truncate max-w-[250px]">{txId}</span>
                  <a
                    href={`https://testnet.algoexplorer.io/tx/${txId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5"
                  >
                    View <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 'FAILED' && (
          <div className="space-y-6">
            <div className="text-center space-y-3">
              <div className="w-16 h-16 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-full flex items-center justify-center mx-auto">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <h4 className="text-base font-bold text-white uppercase tracking-wider">Payment Verification Failed</h4>
              <p className="text-xs text-gray-400 max-w-xs mx-auto leading-relaxed">
                {error || 'Transaction could not be confirmed on-chain. Please ensure your wallet has sufficient Testnet ALGO balance.'}
              </p>
            </div>

            <div className="pt-2 space-y-2">
              <button
                onClick={() => setStep('DETAILS')}
                className="w-full py-3 bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all border border-gray-800 cursor-pointer text-center"
              >
                Go Back & Retry
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
