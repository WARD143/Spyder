'use client';

import React, { useState, useEffect } from 'react';
import { apiGet } from '@/lib/api';
import { Terminal, Download, FileText, CheckCircle2, ShieldAlert } from 'lucide-react';

export default function InvocationHistoryPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadLogs() {
      try {
        const res = await apiGet('/usage/history');
        if (res.status === 'success') {
          setLogs(res.data.logs || []);
        }
      } catch (err) {
        console.error('Failed to load invocation history:', err);
      } finally {
        setLoading(false);
      }
    }
    loadLogs();
  }, []);

  const handleExport = (format: 'csv' | 'pdf') => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    const url = `http://localhost:5000/api/exports/invocations?format=${format}&Authorization=Bearer ${token}`;
    
    // In order to send Authorization header with standard window.open, 
    // we can either open the URL with a query param of token (which export controller handles),
    // or fetch it and save locally. 
    // Let's open in new tab!
    window.open(`http://localhost:5000/api/exports/invocations?format=${format}&token=${token}`, '_blank');
  };

  return (
    <div className="container mx-auto px-6 py-10 max-w-6xl">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-800 pb-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight font-mono">INVOCATION REGISTRY LOGS</h1>
          <p className="text-sm text-gray-400 mt-1">
            Complete transaction verification history logs of agent-to-agent gateway invocations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => handleExport('csv')}
            className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-400 hover:text-cyan-300 border border-cyan-400/20 hover:border-cyan-400 bg-cyan-950/20 px-4 py-2.5 rounded-lg transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            EXPORT CSV
          </button>
          
          <button
            onClick={() => handleExport('pdf')}
            className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-400 hover:text-cyan-300 border border-cyan-400/20 hover:border-cyan-400 bg-cyan-950/20 px-4 py-2.5 rounded-lg transition-all cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            EXPORT PDF
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-cyan-400"></div>
        </div>
      ) : logs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 border border-dashed border-gray-800 rounded-2xl bg-gray-900/20">
          <Terminal className="w-12 h-12 text-gray-600 mb-4 animate-pulse" />
          <p className="text-gray-400 font-mono text-sm uppercase tracking-wider">No gateway invocations logged</p>
          <p className="text-xs text-gray-500 mt-1">Submit micro-payments inside the Sandbox to invoke catalog services.</p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-gray-800 rounded-2xl bg-gray-950/40">
          <table className="min-w-full divide-y divide-gray-800">
            <thead className="bg-gray-900/50">
              <tr className="text-[10px] text-gray-400 uppercase tracking-wider font-mono">
                <th scope="col" className="px-6 py-4 text-left font-bold">Service</th>
                <th scope="col" className="px-6 py-4 text-left font-bold">Provider</th>
                <th scope="col" className="px-6 py-4 text-left font-bold">Tx Hash (Algorand)</th>
                <th scope="col" className="px-6 py-4 text-left font-bold">Timestamp</th>
                <th scope="col" className="px-6 py-4 text-left font-bold">Latency</th>
                <th scope="col" className="px-6 py-4 text-left font-bold">Status</th>
              </tr>
            </thead>
            
            <tbody className="divide-y divide-gray-800/60 text-xs">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-900/20 transition-all">
                  <td className="px-6 py-4">
                    <span className="font-bold text-white block">{log.service?.name}</span>
                    <span className="text-[10px] text-gray-500 font-mono">{log.method} {log.endpoint}</span>
                  </td>
                  <td className="px-6 py-4 font-mono text-gray-300">
                    {log.service?.providerProfile?.companyName || 'Aether Stakeholder'}
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-mono text-gray-400 select-all" title={log.id}>
                      {log.id.substring(0, 16)}...
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-400 font-mono">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 font-mono text-cyan-400">
                    {log.responseTimeMs}ms
                  </td>
                  <td className="px-6 py-4">
                    {log.statusCode < 400 ? (
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-400 uppercase font-mono text-[9px] bg-emerald-950/30 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                        <CheckCircle2 className="w-3 h-3" />
                        SUCCESS ({log.statusCode})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-bold text-rose-400 uppercase font-mono text-[9px] bg-rose-950/30 border border-rose-500/20 px-1.5 py-0.5 rounded">
                        <ShieldAlert className="w-3 h-3" />
                        ERROR ({log.statusCode})
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
