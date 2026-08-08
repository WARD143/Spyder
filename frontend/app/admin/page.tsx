import React from 'react';

export default function Admin() {
  return (
    <div className="flex-grow max-w-7xl mx-auto w-full px-6 py-12">
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-extrabold text-white">Platform Administration</h1>
        <p className="text-sm text-gray-400">Review system activity, audit provider stakes, and resolve disputes.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="border border-gray-900 bg-gray-950 p-6 rounded-xl">
          <h3 className="text-white font-bold text-base mb-3 font-mono">Registry Fee Rate</h3>
          <p className="text-xl font-extrabold text-white mb-2">0.50%</p>
          <span className="text-xs text-gray-500">Collected on settled x402 payments</span>
        </div>

        <div className="border border-gray-900 bg-gray-950 p-6 rounded-xl">
          <h3 className="text-white font-bold text-base mb-3 font-mono">Dispute Queue</h3>
          <p className="text-xl font-extrabold text-yellow-400 mb-2">0 Pending</p>
          <span className="text-xs text-gray-500">SLA violations pending arbitration</span>
        </div>

        <div className="border border-gray-900 bg-gray-950 p-6 rounded-xl">
          <h3 className="text-white font-bold text-base mb-3 font-mono">Slashing Events</h3>
          <p className="text-xl font-extrabold text-red-500 mb-2">0 Slashed</p>
          <span className="text-xs text-gray-500">Total stakes confiscated to treasury</span>
        </div>
      </div>
    </div>
  );
}
