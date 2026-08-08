'use client';

import React, { useEffect } from 'react';
import { AlertCircle } from 'lucide-react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled frontend exception digest:', error);
  }, [error]);

  return (
    <div className="flex-grow flex flex-col justify-center items-center px-6 py-20 text-center bg-gray-950">
      <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/20 mb-6">
        <AlertCircle className="w-12 h-12 text-amber-500 animate-pulse" />
      </div>
      <h1 className="text-4xl font-black font-mono text-white tracking-tight">HTTP 500 - STACK RUNTIME FAULT</h1>
      <p className="text-sm text-gray-400 max-w-md mt-3 leading-relaxed">
        An unhandled state mismatch or system timeout occurred on the client-side gateway layer.
      </p>
      
      {error.message && (
        <code className="mt-4 p-3 bg-gray-900 border border-gray-800 rounded-lg text-xs font-mono text-rose-400 max-w-lg block truncate">
          {error.message}
        </code>
      )}

      <div className="flex gap-4 mt-8">
        <button
          onClick={() => reset()}
          className="text-xs font-mono font-bold text-cyan-400 hover:text-cyan-300 border border-cyan-400/30 hover:border-cyan-400 bg-cyan-950/20 px-6 py-3 rounded-lg transition-all cursor-pointer"
        >
          [ RE-EVALUATE / RESET ]
        </button>
        <button
          onClick={() => (window.location.href = '/')}
          className="text-xs font-mono font-bold text-gray-400 hover:text-white border border-gray-800 hover:border-gray-700 bg-gray-900 px-6 py-3 rounded-lg transition-all cursor-pointer"
        >
          [ GOTO HOME ]
        </button>
      </div>
    </div>
  );
}
