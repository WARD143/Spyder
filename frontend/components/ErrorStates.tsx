import React from 'react';
import { KeyRound, ShieldX, WifiOff, Construction, RotateCcw } from 'lucide-react';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function WalletFailureState({ title = 'WALLET BINDING FAILED', message = 'The secure connection handshake with your Algorand wallet extension failed. Make sure Pera Wallet is unlocked and try again.', onRetry }: ErrorStateProps) {
  return (
    <div className="p-8 border border-rose-500/20 rounded-2xl bg-rose-950/10 text-center flex flex-col items-center max-w-lg mx-auto">
      <div className="p-3 bg-rose-950/40 rounded-xl border border-rose-500/30 mb-4 text-rose-500">
        <KeyRound className="w-8 h-8" />
      </div>
      <h3 className="font-bold text-white font-mono uppercase tracking-tight text-md">{title}</h3>
      <p className="text-xs text-gray-400 mt-2 leading-relaxed">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-5 flex items-center gap-1.5 text-xs font-mono font-bold text-rose-400 hover:text-rose-300 border border-rose-400/20 hover:border-rose-400 bg-rose-950/20 px-4 py-2 rounded-lg cursor-pointer transition-all"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          RETRY CONNECTION
        </button>
      )}
    </div>
  );
}

export function PaymentFailureState({ title = 'TRANSACTION VERIFICATION FAILED', message = 'The on-chain payment proof could not be verified on the Algorand testnet node. The gateway expects a transaction receiver mismatch or insufficient fees.', onRetry }: ErrorStateProps) {
  return (
    <div className="p-8 border border-amber-500/20 rounded-2xl bg-amber-950/10 text-center flex flex-col items-center max-w-lg mx-auto">
      <div className="p-3 bg-amber-950/40 rounded-xl border border-amber-500/30 mb-4 text-amber-500">
        <ShieldX className="w-8 h-8 animate-pulse" />
      </div>
      <h3 className="font-bold text-white font-mono uppercase tracking-tight text-md">{title}</h3>
      <p className="text-xs text-gray-400 mt-2 leading-relaxed">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-5 flex items-center gap-1.5 text-xs font-mono font-bold text-amber-400 hover:text-amber-300 border border-amber-400/20 hover:border-amber-400 bg-amber-950/20 px-4 py-2 rounded-lg cursor-pointer transition-all"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          RE-VERIFY TRANSACTION
        </button>
      )}
    </div>
  );
}

export function ServiceOfflineState({ title = 'TARGET GATEWAY SERVICE OFFLINE', message = 'The endpoint registered for this service could not be reached. The server returned a timeout or connection refused.', onRetry }: ErrorStateProps) {
  return (
    <div className="p-8 border border-gray-800 rounded-2xl bg-gray-900/10 text-center flex flex-col items-center max-w-lg mx-auto">
      <div className="p-3 bg-gray-950 rounded-xl border border-gray-800 mb-4 text-gray-500">
        <WifiOff className="w-8 h-8" />
      </div>
      <h3 className="font-bold text-white font-mono uppercase tracking-tight text-md">{title}</h3>
      <p className="text-xs text-gray-400 mt-2 leading-relaxed">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-5 flex items-center gap-1.5 text-xs font-mono font-bold text-cyan-400 hover:text-cyan-300 border border-cyan-400/20 hover:border-cyan-400 bg-cyan-950/20 px-4 py-2 rounded-lg cursor-pointer transition-all"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          TEST ENDPOINT AGAIN
        </button>
      )}
    </div>
  );
}

export function MaintenanceState({ title = 'SYSTEM UNDER ACTIVE MAINTENANCE', message = 'The platform components are undergoing database seeding or migrations. Evaluators should check back in a few seconds.' }: ErrorStateProps) {
  return (
    <div className="p-8 border border-blue-500/20 rounded-2xl bg-blue-950/10 text-center flex flex-col items-center max-w-lg mx-auto">
      <div className="p-3 bg-blue-950/40 rounded-xl border border-blue-500/30 mb-4 text-blue-400">
        <Construction className="w-8 h-8 animate-spin" />
      </div>
      <h3 className="font-bold text-white font-mono uppercase tracking-tight text-md">{title}</h3>
      <p className="text-xs text-gray-400 mt-2 leading-relaxed">{message}</p>
    </div>
  );
}
