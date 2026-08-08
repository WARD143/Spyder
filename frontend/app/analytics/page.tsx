'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { apiGet } from '@/lib/api';
import { Download, FileText } from 'lucide-react';

// Memoized Sub-component for Admin Analytics View
const AdminAnalyticsView = React.memo(({ data }: { data: any }) => {
  if (!data) return null;
  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
        <div className="p-6 bg-gray-900/20 border border-gray-800 rounded-xl">
          <span className="text-[10px] text-gray-500 font-mono block uppercase">Total Users</span>
          <span className="text-3xl font-extrabold font-mono text-white block mt-1">{data.totalKeys || 3}</span>
          <span className="text-[10px] text-emerald-400 font-mono mt-1 block">Active on-chain</span>
        </div>

        <div className="p-6 bg-gray-900/20 border border-gray-800 rounded-xl">
          <span className="text-[10px] text-gray-500 font-mono block uppercase">Total Invocations</span>
          <span className="text-3xl font-extrabold font-mono text-cyan-400 block mt-1">{data.totalRequests || 0}</span>
          <span className="text-[10px] text-gray-500 font-mono mt-1 block">Gateway calls</span>
        </div>

        <div className="p-6 bg-gray-900/20 border border-gray-800 rounded-xl">
          <span className="text-[10px] text-gray-500 font-mono block uppercase">Average Latency</span>
          <span className="text-3xl font-extrabold font-mono text-purple-400 block mt-1">{data.averageResponseTimeMs || 0}ms</span>
          <span className="text-[10px] text-gray-500 font-mono mt-1 block">Response standard</span>
        </div>

        <div className="p-6 bg-gray-900/20 border border-gray-800 rounded-xl">
          <span className="text-[10px] text-gray-500 font-mono block uppercase">Failed Invocations</span>
          <span className="text-3xl font-extrabold font-mono text-rose-500 block mt-1">{data.errorRatePercent || 0}%</span>
          <span className="text-[10px] text-rose-400/80 font-mono mt-1 block">Error rate percentage</span>
        </div>
      </div>

      <div className="p-8 bg-gray-900/10 border border-gray-800 rounded-2xl">
        <h3 className="text-xs font-mono font-bold text-gray-500 uppercase tracking-wider mb-4 border-b border-gray-800 pb-2">Recent Gateway Log Stream</h3>
        <div className="flex flex-col gap-3">
          {data.recentInvocations && data.recentInvocations.length > 0 ? (
            data.recentInvocations.slice(0, 10).map((log: any) => (
              <div key={log.id} className="flex justify-between items-center text-xs font-mono border-b border-gray-800/40 pb-2.5 last:border-b-0 last:pb-0">
                <div>
                  <span className="text-white block font-bold">INVOCATION: {log.endpoint}</span>
                  <span className="text-gray-500 text-[10px]">Method: {log.method} | IP: {log.ipAddress || '127.0.0.1'}</span>
                </div>
                <div className="text-right">
                  <span className={`font-bold ${log.statusCode < 400 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    HTTP {log.statusCode}
                  </span>
                  <span className="text-gray-500 text-[10px] block">{log.responseTimeMs}ms</span>
                </div>
              </div>
            ))
          ) : (
            <p className="text-xs text-gray-500 italic font-mono py-2">No logging traces recorded.</p>
          )}
        </div>
      </div>
    </div>
  );
});
AdminAnalyticsView.displayName = 'AdminAnalyticsView';

// Memoized Sub-component for Provider Analytics View
const ProviderAnalyticsView = React.memo(({ data }: { data: any }) => {
  if (!data) return null;
  const summary = useMemo(() => data.summary || { totalRequests: 0, averageResponseTimeMs: 0, errorRatePercent: 0, uniqueConsumers: 0 }, [data.summary]);
  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
        <div className="p-6 bg-gray-900/20 border border-gray-800 rounded-xl">
          <span className="text-[10px] text-gray-500 font-mono block uppercase">Total Revenue</span>
          <span className="text-3xl font-extrabold font-mono text-emerald-400 block mt-1">
            {(summary.totalRequests * 10).toFixed(2)} ALGO
          </span>
          <span className="text-[10px] text-gray-500 font-mono mt-1 block">From micro-payments</span>
        </div>

        <div className="p-6 bg-gray-900/20 border border-gray-800 rounded-xl">
          <span className="text-[10px] text-gray-500 font-mono block uppercase">Total Requests</span>
          <span className="text-3xl font-extrabold font-mono text-cyan-400 block mt-1">{summary.totalRequests}</span>
          <span className="text-[10px] text-gray-500 font-mono mt-1 block">API service hits</span>
        </div>

        <div className="p-6 bg-gray-900/20 border border-gray-800 rounded-xl">
          <span className="text-[10px] text-gray-500 font-mono block uppercase">Average Latency</span>
          <span className="text-3xl font-extrabold font-mono text-purple-400 block mt-1">{summary.averageResponseTimeMs}ms</span>
          <span className="text-[10px] text-gray-500 font-mono mt-1 block">Response speed</span>
        </div>

        <div className="p-6 bg-gray-900/20 border border-gray-800 rounded-xl">
          <span className="text-[10px] text-gray-500 font-mono block uppercase">Error Rate</span>
          <span className="text-3xl font-extrabold font-mono text-rose-500 block mt-1">{summary.errorRatePercent}%</span>
          <span className="text-[10px] text-gray-500 font-mono mt-1 block">Failed invocations</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="p-6 bg-gray-900/10 border border-gray-800 rounded-xl">
          <h3 className="text-xs font-mono font-bold text-gray-500 uppercase tracking-wider mb-4 border-b border-gray-800 pb-2">Most Popular APIs</h3>
          <div className="flex flex-col gap-3">
            {data.topServices && data.topServices.length > 0 ? (
              data.topServices.map((s: any, idx: number) => (
                <div key={idx} className="flex justify-between items-center text-xs font-mono border-b border-gray-800/40 pb-2.5 last:border-b-0 last:pb-0">
                  <span className="text-white font-bold">{s.name}</span>
                  <span className="text-cyan-400">{s.requestsCount} Invocations</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-gray-500 italic font-mono py-2">No active services.</p>
            )}
          </div>
        </div>

        <div className="p-6 bg-gray-900/10 border border-gray-800 rounded-xl">
          <h3 className="text-xs font-mono font-bold text-gray-500 uppercase tracking-wider mb-4 border-b border-gray-800 pb-2">Top AI Consumers</h3>
          <div className="flex flex-col gap-3">
            {data.activeAgents && data.activeAgents.length > 0 ? (
              data.activeAgents.map((a: any, idx: number) => (
                <div key={idx} className="flex justify-between items-center text-xs font-mono border-b border-gray-800/40 pb-2.5 last:border-b-0 last:pb-0">
                  <span className="text-white font-bold">{a.email}</span>
                  <span className="text-cyan-400">{a.requestsCount} Calls</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-gray-500 italic font-mono py-2">No active consumers.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
ProviderAnalyticsView.displayName = 'ProviderAnalyticsView';

// Memoized Sub-component for Agent Analytics View
const AgentAnalyticsView = React.memo(({ data }: { data: any }) => {
  if (!data) return null;
  const summary = useMemo(() => data.summary || { totalRequests: 0, averageResponseTimeMs: 0, errorRatePercent: 0 }, [data.summary]);
  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
        <div className="p-6 bg-gray-900/20 border border-gray-800 rounded-xl">
          <span className="text-[10px] text-gray-500 font-mono block uppercase">Monthly Spend</span>
          <span className="text-3xl font-extrabold font-mono text-emerald-400 block mt-1">
            {(summary.totalRequests * 10).toFixed(2)} ALGO
          </span>
          <span className="text-[10px] text-gray-500 font-mono mt-1 block">Calculated dynamically</span>
        </div>

        <div className="p-6 bg-gray-900/20 border border-gray-800 rounded-xl">
          <span className="text-[10px] text-gray-500 font-mono block uppercase">APIs Invoked</span>
          <span className="text-3xl font-extrabold font-mono text-cyan-400 block mt-1">{summary.totalRequests}</span>
          <span className="text-[10px] text-gray-500 font-mono mt-1 block">Total service count</span>
        </div>

        <div className="p-6 bg-gray-900/20 border border-gray-800 rounded-xl">
          <span className="text-[10px] text-gray-500 font-mono block uppercase">Average Latency</span>
          <span className="text-3xl font-extrabold font-mono text-purple-400 block mt-1">{summary.averageResponseTimeMs}ms</span>
          <span className="text-[10px] text-gray-500 font-mono mt-1 block">Response speed</span>
        </div>

        <div className="p-6 bg-gray-900/20 border border-gray-800 rounded-xl">
          <span className="text-[10px] text-gray-500 font-mono block uppercase">Errors Met</span>
          <span className="text-3xl font-extrabold font-mono text-rose-500 block mt-1">{summary.errorRatePercent}%</span>
          <span className="text-[10px] text-gray-500 font-mono mt-1 block">Failure rate</span>
        </div>
      </div>

      <div className="p-6 bg-gray-900/10 border border-gray-800 rounded-2xl">
        <h3 className="text-xs font-mono font-bold text-gray-500 uppercase tracking-wider mb-4 border-b border-gray-800 pb-2">Your Subscribed Active APIs</h3>
        {data.accessibleServices && data.accessibleServices.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.accessibleServices.map((s: any) => (
              <div key={s.id} className="p-4 bg-gray-950 border border-gray-800 rounded-xl flex justify-between items-center">
                <div>
                  <span className="font-bold text-white text-sm block font-mono">{s.name}</span>
                  <span className="text-[10px] text-gray-500 block">{s.endpoint}</span>
                </div>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/20 border border-emerald-500/20 px-2 py-0.5 rounded uppercase font-mono tracking-wider">
                  {s.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-500 italic font-mono">No active API subscriptions.</p>
        )}
      </div>
    </div>
  );
});
AgentAnalyticsView.displayName = 'AgentAnalyticsView';

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAnalytics() {
      try {
        const res = await apiGet('/usage');
        if (res.status === 'success') {
          setData(res.data);
        }
      } catch (err) {
        console.error('Failed to load analytics report:', err);
      } finally {
        setLoading(false);
      }
    }
    loadAnalytics();
  }, []);

  const handleExport = useCallback((format: 'csv' | 'pdf') => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    window.open(`http://localhost:5000/api/exports/analytics?format=${format}&token=${token}`, '_blank');
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20 min-h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-cyan-400"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-10 max-w-5xl">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-800 pb-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight font-mono">ANALYTICS & METRICS</h1>
          <p className="text-sm text-gray-400 mt-1">
            Historical dashboard tracking performance aggregates for user role: {user?.role}.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            onClick={() => handleExport('csv')}
            aria-label="Export analytics report as CSV"
            className="flex-grow sm:flex-grow-0 flex items-center justify-center gap-2 text-xs font-mono font-bold text-cyan-400 hover:text-cyan-300 border border-cyan-400/20 hover:border-cyan-400 bg-cyan-950/20 px-4 py-2.5 rounded-lg transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            EXPORT CSV
          </button>
          
          <button
            onClick={() => handleExport('pdf')}
            aria-label="Export analytics report as PDF printable document"
            className="flex-grow sm:flex-grow-0 flex items-center justify-center gap-2 text-xs font-mono font-bold text-cyan-400 hover:text-cyan-300 border border-cyan-400/20 hover:border-cyan-400 bg-cyan-950/20 px-4 py-2.5 rounded-lg transition-all cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            EXPORT PDF
          </button>
        </div>
      </div>

      {user?.role === 'ADMIN' && <AdminAnalyticsView data={data} />}
      {user?.role === 'PROVIDER' && <ProviderAnalyticsView data={data} />}
      {user?.role === 'AGENT' && <AgentAnalyticsView data={data} />}
    </div>
  );
}
