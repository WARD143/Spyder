'use client';

import React from 'react';
import { ShieldCheck, RefreshCw } from 'lucide-react';

export default function Maintenance() {
  return (
    <div className="flex-grow flex flex-col items-center justify-center min-h-[75vh] px-6 text-center space-y-6">
      <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-full flex items-center justify-center animate-spin">
        <RefreshCw className="w-8 h-8" />
      </div>

      <div className="space-y-2 max-w-sm">
        <div className="flex items-center justify-center gap-1.5 text-amber-400 text-xs font-bold uppercase tracking-wider mb-2">
          <ShieldCheck className="w-4 h-4" />
          <span>Security Hardening</span>
        </div>
        <h2 className="text-2xl font-extrabold text-white uppercase tracking-wider">Scheduled Upkeep</h2>
        <p className="text-xs text-gray-400 leading-relaxed">
          The registry gateway is currently upgrading nodes to improve Algorand consensus round performance. We expect to be online momentarily.
        </p>
      </div>
    </div>
  );
}
