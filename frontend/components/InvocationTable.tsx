import React, { useState } from 'react';
import { Terminal, ChevronDown, ChevronUp } from 'lucide-react';

interface InvocationTableProps {
  logs: any[];
}

export default function InvocationTable({ logs = [] }: InvocationTableProps) {
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    if (expandedLogId === id) {
      setExpandedLogId(null);
    } else {
      setExpandedLogId(id);
    }
  };

  const getMethodBadgeClass = (method: string) => {
    const m = (method || 'POST').toUpperCase();
    if (m === 'GET') return 'bg-sky-500/10 text-sky-400 border-sky-500/20';
    if (m === 'POST') return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    if (m === 'PATCH' || m === 'PUT') return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
  };

  const getStatusClass = (code: number) => {
    if (code >= 200 && code < 300) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
    if (code >= 400 && code < 500) return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
    return 'text-rose-400 bg-rose-500/10 border-rose-500/20';
  };

  const getLatencyClass = (ms: number) => {
    if (ms < 100) return 'text-emerald-400 font-semibold';
    if (ms < 400) return 'text-amber-400 font-semibold';
    return 'text-rose-400 font-bold';
  };

  return (
    <div className="border border-gray-900 bg-gray-950/40 rounded-2xl overflow-hidden shadow-lg">
      <div className="p-5 border-b border-gray-900 bg-gray-950/60 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Live Service Invocations</h3>
        </div>
        <span className="text-[10px] bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 px-2 py-0.5 rounded-full font-mono font-bold">
          {logs.length} logged
        </span>
      </div>

      <div className="overflow-x-auto w-full">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-gray-900 text-[10px] font-bold text-gray-500 uppercase tracking-widest bg-gray-950/20">
              <th className="py-3.5 px-6">Timestamp</th>
              <th className="py-3.5 px-4">Service</th>
              <th className="py-3.5 px-4">API Key Name</th>
              <th className="py-3.5 px-4">Method / Endpoint</th>
              <th className="py-3.5 px-4 text-center">Status</th>
              <th className="py-3.5 px-4 text-right">Latency</th>
              <th className="py-3.5 px-6"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-900/60 text-xs">
            {logs.map((log) => {
              const isExpanded = expandedLogId === log.id;
              const hasError = !!log.errorMessage;

              return (
                <React.Fragment key={log.id}>
                  <tr className={`hover:bg-gray-900/30 transition-colors ${hasError ? 'bg-rose-500/[0.01]' : ''}`}>
                    {/* Timestamp */}
                    <td className="py-3.5 px-6 font-mono text-gray-400 text-[11px] whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>

                    {/* Service name */}
                    <td className="py-3.5 px-4 font-semibold text-white whitespace-nowrap">
                      {log.service?.name || 'Unknown Service'}
                    </td>

                    {/* API Key */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {log.apiKey ? (
                        <div className="flex flex-col">
                          <span className="text-gray-300 font-medium">{log.apiKey.name}</span>
                          <span className="text-[9px] text-gray-500 font-mono">{log.apiKey.displayPrefix}...</span>
                        </div>
                      ) : (
                        <span className="text-gray-600 font-mono italic">No API Key</span>
                      )}
                    </td>

                    {/* Method & Endpoint */}
                    <td className="py-3.5 px-4 max-w-[200px] truncate">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 text-[9px] font-bold border rounded uppercase ${getMethodBadgeClass(log.method)}`}>
                          {log.method}
                        </span>
                        <span className="text-gray-400 font-mono text-[11px] truncate" title={log.endpoint}>
                          {log.endpoint.replace(/^https?:\/\/[^/]+/, '') || '/'}
                        </span>
                      </div>
                    </td>

                    {/* Status Code */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border font-mono ${getStatusClass(log.statusCode)}`}>
                        {log.statusCode}
                      </span>
                    </td>

                    {/* Latency */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono">
                      <span className={getLatencyClass(log.responseTimeMs)}>
                        {log.responseTimeMs} ms
                      </span>
                    </td>

                    {/* Toggle expand */}
                    <td className="py-3.5 px-6 text-right">
                      {(hasError || log.ipAddress || log.userAgent) && (
                        <button
                          onClick={() => toggleExpand(log.id)}
                          className="text-gray-500 hover:text-white transition-colors cursor-pointer"
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      )}
                    </td>
                  </tr>

                  {/* Expanded metadata details view */}
                  {isExpanded && (
                    <tr className="bg-gray-950/80 border-l-2 border-cyan-500 animate-in slide-in-from-top-1 duration-150">
                      <td colSpan={7} className="py-4 px-6 text-[11px] leading-relaxed">
                        <div className="grid md:grid-cols-3 gap-6 font-mono text-gray-400">
                          <div>
                            <span className="block text-[9px] font-bold text-gray-600 uppercase mb-1">Request Details</span>
                            <p><span className="text-gray-500">IP Address:</span> {log.ipAddress || 'unknown'}</p>
                            <p><span className="text-gray-500">User Agent:</span> {log.userAgent || 'unknown'}</p>
                            <p><span className="text-gray-500">Payload Size:</span> {log.requestSize ? `${log.requestSize} bytes` : '0 bytes'}</p>
                          </div>
                          <div>
                            <span className="block text-[9px] font-bold text-gray-600 uppercase mb-1">Response details</span>
                            <p><span className="text-gray-500">Response Size:</span> {log.responseSize ? `${log.responseSize} bytes` : '0'}</p>
                            <p><span className="text-gray-500">Invocation ID:</span> {log.id}</p>
                          </div>
                          <div className="md:col-span-1">
                            {hasError ? (
                              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400">
                                <span className="block text-[9px] font-bold text-rose-500 uppercase mb-1">Execution Error Log</span>
                                <p className="text-[10px] leading-normal font-sans font-semibold">{log.errorMessage}</p>
                              </div>
                            ) : (
                              <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10 text-emerald-400">
                                <span className="block text-[9px] font-bold text-emerald-500 uppercase mb-1">Payload status</span>
                                <p className="font-sans">Proxy execution completed with normal response boundaries.</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}

            {logs.length === 0 && (
              <tr>
                <td colSpan={7} className="py-12 text-center text-gray-500">
                  <Terminal className="w-8 h-8 text-gray-700 mx-auto mb-2" />
                  <p className="text-xs">No service invocation history recorded yet.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
