'use client';

import React, { useState, useEffect } from 'react';
import { apiGet } from '@/lib/api';
import { Activity, RefreshCw, Server, Database, Key, Shield, Radio, Flame, Cpu } from 'lucide-react';

export default function HealthPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function loadHealth() {
    try {
      const res = await apiGet('/health/dashboard');
      if (res.status === 'success') {
        setData(res.data);
      }
    } catch (err) {
      console.error('Failed to load health reports:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadHealth();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadHealth();
  };

  const getStatusBadge = (status: string) => {
    if (status === 'ONLINE' || status === 'HEALTHY') {
      return (
        <span className="flex items-center gap-1 text-[10px] font-bold font-mono text-emerald-400 uppercase tracking-wider bg-emerald-950/30 border border-emerald-500/20 px-2 py-0.5 rounded">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          ONLINE
        </span>
      );
    }
    if (status === 'DEGRADED') {
      return (
        <span className="flex items-center gap-1 text-[10px] font-bold font-mono text-amber-400 uppercase tracking-wider bg-amber-950/30 border border-amber-500/20 px-2 py-0.5 rounded">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
          DEGRADED
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 text-[10px] font-bold font-mono text-rose-400 uppercase tracking-wider bg-rose-950/30 border border-rose-500/20 px-2 py-0.5 rounded">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse"></span>
        OFFLINE
      </span>
    );
  };

  const getServiceIcon = (name: string) => {
    switch (name) {
      case 'database':
        return <Database className="w-5 h-5 text-cyan-400" />;
      case 'algorandNode':
        return <Radio className="w-5 h-5 text-purple-400" />;
      case 'walletService':
        return <Key className="w-5 h-5 text-amber-400" />;
      case 'x402Service':
        return <Flame className="w-5 h-5 text-rose-400" />;
      case 'apiGateway':
        return <Cpu className="w-5 h-5 text-emerald-400" />;
      default:
        return <Server className="w-5 h-5 text-gray-400" />;
    }
  };

  return (
    <div className="container mx-auto px-6 py-10 max-w-5xl">
      <div className="flex justify-between items-center border-b border-gray-800 pb-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight font-mono">SYSTEM HEALTH STATUS</h1>
          <p className="text-sm text-gray-400 mt-1">
            Real-time status metrics monitoring the Aether backend stack and connected node pools.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-400 hover:text-cyan-300 border border-cyan-400/20 hover:border-cyan-400 bg-cyan-950/20 px-4 py-2 rounded-lg transition-all cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          REFRESH STATUS
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-cyan-400"></div>
        </div>
      ) : !data ? (
        <div className="text-center py-16 border border-gray-800 rounded-xl bg-gray-900/10">
          <p className="text-gray-400 font-mono text-sm">Failed to retrieve status metrics. Server offline.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {/* Top Aggregate Stats Card */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-gray-900/10 border border-gray-800 rounded-2xl flex flex-col gap-1">
              <span className="text-[10px] text-gray-500 font-mono block uppercase">Gateway Avg Latency</span>
              <span className="text-3xl font-extrabold font-mono text-cyan-400 mt-1">
                {data.metrics.averageResponseTimeMs}ms
              </span>
              <span className="text-[10px] text-gray-500 font-mono mt-1">Calculated over last 100 calls</span>
            </div>

            <div className="p-6 bg-gray-900/10 border border-gray-800 rounded-2xl flex flex-col gap-1">
              <span className="text-[10px] text-gray-500 font-mono block uppercase">Gateway Requests (Last 10 Min)</span>
              <span className="text-3xl font-extrabold font-mono text-purple-400 mt-1">
                {data.metrics.currentRequestsTenMinutes} reqs
              </span>
              <span className="text-[10px] text-gray-500 font-mono mt-1">Dynamic workload load</span>
            </div>

            <div className="p-6 bg-gray-900/10 border border-gray-800 rounded-2xl flex flex-col gap-1">
              <span className="text-[10px] text-gray-500 font-mono block uppercase">Active Node Pool Status</span>
              <span className="text-3xl font-extrabold font-mono text-emerald-400 mt-1">
                {data.services.algorandNode === 'ONLINE' ? 'CONNECTED' : 'DISCONNECTED'}
              </span>
              <span className="text-[10px] text-gray-500 font-mono mt-1">Algonode testnet client</span>
            </div>
          </div>

          {/* Grid of Sub-services status cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Object.keys(data.services).map((key) => {
              const status = data.services[key];
              return (
                <div
                  key={key}
                  className="p-5 bg-gray-900/20 border border-gray-800/80 rounded-2xl flex justify-between items-center hover:border-gray-700/80 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-gray-950 border border-gray-800">
                      {getServiceIcon(key)}
                    </div>
                    <div>
                      <h3 className="font-bold text-white font-mono uppercase tracking-tight text-sm">
                        {key.replace(/([A-Z])/g, ' $1')}
                      </h3>
                      <span className="text-[10px] text-gray-500 font-mono">
                        Ping status checks passed
                      </span>
                    </div>
                  </div>

                  {getStatusBadge(status)}
                </div>
              );
            })}
          </div>

          <div className="text-center text-[10px] text-gray-500 font-mono">
            LAST HEALTH AUDIT RECORDED: {new Date(data.timestamp).toLocaleString()}
          </div>
        </div>
      )}
    </div>
  );
}
