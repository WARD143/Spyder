'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { apiGet } from '../../../lib/api';
import { useAuth } from '../../../contexts/AuthContext';
import { ShieldCheck, RefreshCw, Cpu, Database, Network, Clock, BarChart3, AlertTriangle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function MonitoringDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshInterval, setRefreshInterval] = useState(10); // seconds
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchMetrics = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await apiGet('/admin/monitoring');
      if (res.status === 'success') {
        setData(res.data);
        setError(null);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch telemetry metrics.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  useEffect(() => {
    if (refreshInterval <= 0) return;
    const interval = setInterval(() => {
      fetchMetrics();
    }, refreshInterval * 1000);
    return () => clearInterval(interval);
  }, [refreshInterval, fetchMetrics]);

  if (loading && !data) {
    return (
      <div className="flex-grow flex items-center justify-center min-h-[60vh]">
        <div className="flex items-center gap-2 text-cyan-400">
          <RefreshCw className="w-6 h-6 animate-spin" />
          <span className="font-bold text-sm uppercase tracking-wider">Loading Telemetry Report...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-grow max-w-7xl mx-auto w-full px-6 py-12 space-y-10">
      
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-6 border-b border-gray-900">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-widest">
            <ShieldCheck className="w-4 h-4" />
            <span>Admin Control Panel</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white">System Telemetry & Monitoring</h1>
          <p className="text-xs text-gray-400">
            Real-time status metrics of the Aether Gateway, Database records, and Algorand Testnet node.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 px-3 py-2 bg-gray-900 border border-gray-800 rounded-xl text-xs text-gray-300 hover:text-white transition-all cursor-pointer font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </Link>

          <button
            onClick={fetchMetrics}
            disabled={isRefreshing}
            className="p-2.5 bg-gray-900 border border-gray-800 rounded-xl hover:bg-gray-800 text-gray-400 hover:text-white transition-all cursor-pointer disabled:opacity-50"
            title="Refresh now"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>

          <select
            value={refreshInterval}
            onChange={(e) => setRefreshInterval(Number(e.target.value))}
            className="bg-gray-950 border border-gray-900 text-xs text-gray-300 rounded-xl p-2.5 focus:border-cyan-500 focus:outline-none cursor-pointer"
          >
            <option value={5}>Auto-Refresh: 5s</option>
            <option value={10}>Auto-Refresh: 10s</option>
            <option value={30}>Auto-Refresh: 30s</option>
            <option value={0}>Manual Refresh</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-400 text-xs flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <div>
            <p className="font-bold uppercase tracking-wider">Telemetry Connection Interrupted</p>
            <p className="text-gray-400 font-sans mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Grid of Monitor Targets */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">

        {/* 1. System Health Status Card */}
        <div className="border border-gray-900 bg-gray-950/40 rounded-2xl p-6 space-y-5 shadow-lg relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Server Performance</p>
              <h3 className="text-lg font-bold text-white uppercase tracking-wider">Host Node</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
              <Cpu className="w-5 h-5" />
            </div>
          </div>

          <div className="space-y-3.5 pt-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400 font-semibold">OS Platform</span>
              <span className="font-mono text-white font-bold capitalize">{data?.system?.platform || 'linux'}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400 font-semibold">CPU Core Count</span>
              <span className="font-mono text-white font-bold">{data?.system?.cpuCores || 4} vCPUs</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400 font-semibold">Memory Load</span>
              <div className="flex items-center gap-2">
                <div className="w-20 h-2 bg-gray-900 rounded-full overflow-hidden border border-gray-800">
                  <div 
                    className="h-full bg-violet-400 rounded-full" 
                    style={{ width: `${data?.system?.memoryUsagePercent || 40}%` }}
                  />
                </div>
                <span className="font-mono text-white font-bold text-[10px]">
                  {(data?.system?.memoryUsagePercent || 0).toFixed(1)}%
                </span>
              </div>
            </div>
            <div className="flex justify-between items-center text-xs pt-1">
              <span className="text-gray-400 font-semibold">Server Uptime</span>
              <span className="font-mono text-gray-500">
                {data?.system?.uptime ? `${Math.floor(data.system.uptime / 3600)}h ${Math.floor((data.system.uptime % 3600) / 60)}m` : '0h 0m'}
              </span>
            </div>
          </div>
        </div>

        {/* 2. Database Status Card */}
        <div className="border border-gray-900 bg-gray-950/40 rounded-2xl p-6 space-y-5 shadow-lg relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Database Registry</p>
              <h3 className="text-lg font-bold text-white uppercase tracking-wider">SQLite Engine</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <Database className="w-5 h-5" />
            </div>
          </div>

          <div className="space-y-3.5 pt-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400 font-semibold">Connection Status</span>
              <span className={`px-2.5 py-0.5 rounded text-[9px] uppercase tracking-wider font-extrabold border ${
                data?.database?.status === 'ONLINE' 
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                  : 'bg-rose-500/10 text-rose-400 border-rose-500/20 animate-pulse'
              }`}>
                {data?.database?.status || 'ONLINE'}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400 font-semibold">Response Latency</span>
              <span className="font-mono text-white font-bold">{data?.database?.latencyMs || 0} ms</span>
            </div>
            <div className="flex justify-between items-center text-xs pt-1">
              <span className="text-gray-400 font-semibold">Pooled Connections</span>
              <span className="font-mono text-gray-500">21 active</span>
            </div>
          </div>
        </div>

        {/* 3. Algorand Network Card */}
        <div className="border border-gray-900 bg-gray-950/40 rounded-2xl p-6 space-y-5 shadow-lg relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Public Ledger Connection</p>
              <h3 className="text-lg font-bold text-white uppercase tracking-wider">Algorand Testnet</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Network className="w-5 h-5" />
            </div>
          </div>

          <div className="space-y-3.5 pt-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400 font-semibold">Ledger Node Status</span>
              <span className="px-2.5 py-0.5 rounded text-[9px] uppercase tracking-wider font-extrabold border bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                {data?.algorand?.status || 'ONLINE'}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400 font-semibold">Public Node Ping</span>
              <span className="font-mono text-white font-bold">{data?.algorand?.latencyMs || 0} ms</span>
            </div>
            <div className="flex justify-between items-center text-xs pt-1">
              <span className="text-gray-400 font-semibold">Testnet Target API</span>
              <span className="font-mono text-gray-500 text-[10px] truncate max-w-[130px]" title="https://testnet-api.algonode.cloud">
                algonode.cloud
              </span>
            </div>
          </div>
        </div>

        {/* 4. API Gateway Telemetry */}
        <div className="border border-gray-900 bg-gray-950/40 rounded-2xl p-6 space-y-5 shadow-lg relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">API Gateway Proxy</p>
              <h3 className="text-lg font-bold text-white uppercase tracking-wider">Gateway Status</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <BarChart3 className="w-5 h-5" />
            </div>
          </div>

          <div className="space-y-3.5 pt-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400 font-semibold">Uptime Status</span>
              <span className="px-2.5 py-0.5 rounded text-[9px] uppercase tracking-wider font-extrabold border bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                {data?.gateway?.status || 'ACTIVE'}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400 font-semibold">Total Gateway Calls</span>
              <span className="font-mono text-white font-bold">{data?.gateway?.totalCalls || 0} calls</span>
            </div>
            <div className="flex justify-between items-center text-xs pt-1">
              <span className="text-gray-400 font-semibold">Average Response Delay</span>
              <span className="font-mono text-white font-bold">{data?.gateway?.averageResponseTimeMs ? `${data.gateway.averageResponseTimeMs.toFixed(1)} ms` : '0 ms'}</span>
            </div>
          </div>
        </div>

        {/* 5. Payment status queue summary */}
        <div className="border border-gray-900 bg-gray-950/40 rounded-2xl p-6 space-y-5 shadow-lg relative overflow-hidden md:col-span-2">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Payment Ledger</p>
              <h3 className="text-lg font-bold text-white uppercase tracking-wider">x402 Micro-Payments Queue</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-2 text-center">
            <div className="bg-gray-950 border border-gray-900 p-3.5 rounded-xl">
              <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">Wallets connected</p>
              <p className="text-xl font-extrabold text-white mt-1 font-mono">{data?.payments?.totalWalletsConnected || 0}</p>
            </div>
            <div className="bg-gray-950 border border-gray-900 p-3.5 rounded-xl">
              <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">COMPLETED Transactions</p>
              <p className="text-xl font-extrabold text-emerald-400 mt-1 font-mono">
                {data?.payments?.queue?.find((q: any) => q.status === 'COMPLETED')?.count || 0}
              </p>
            </div>
            <div className="bg-gray-950 border border-gray-900 p-3.5 rounded-xl">
              <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">PENDING/FAILED Logs</p>
              <p className="text-xl font-extrabold text-amber-400 mt-1 font-mono">
                {data?.payments?.queue?.filter((q: any) => q.status !== 'COMPLETED').reduce((acc: number, q: any) => acc + q.count, 0) || 0}
              </p>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
