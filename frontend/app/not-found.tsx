'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex-grow flex flex-col justify-center items-center px-6 py-20 text-center bg-gray-950">
      <div className="p-4 rounded-2xl bg-rose-950/20 border border-rose-500/20 mb-6 animate-bounce">
        <ShieldAlert className="w-12 h-12 text-rose-500" />
      </div>
      <h1 className="text-4xl font-black font-mono text-white tracking-tight">HTTP 404 - CATALOG ELEMENT MISSING</h1>
      <p className="text-sm text-gray-400 max-w-md mt-3 leading-relaxed">
        The resource pointer you requested does not exist, has been deleted, or resides outside of configured provider routing policies.
      </p>
      
      <Link
        href="/"
        className="mt-8 text-xs font-mono font-bold text-cyan-400 hover:text-cyan-300 border border-cyan-400/30 hover:border-cyan-400 bg-cyan-950/20 px-6 py-3 rounded-lg transition-all"
      >
        [ RETURN TO HOME DIRECTORY ]
      </Link>
    </div>
  );
}
