import React, { useEffect, useState } from 'react';
import { Activity, Clock, ShieldCheck, Heart } from 'lucide-react';
import { apiGet } from '../lib/api';

export default function GatewayStatusCard() {
  const [gatewayData, setGatewayData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = async () => {
    try {
      const res = await apiGet('/gateway/status');
      if (res.status === 'success') {
        setGatewayData(res.data);
      }
    } catch (err: any) {
      setError(err.message || 'Offline');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    // Poll status every 30 seconds
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const formatUptime = (sec: number) => {
    if (!sec) return '0s';
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const secs = sec % 60;
    
    if (hrs > 0) return `${hrs}h ${mins}m`;
    if (mins > 0) return `${mins}m ${secs}s`;
    return `${secs}s`;
  };

  return (
    <div className="border border-gray-900 bg-gray-950/40 p-6 rounded-2xl shadow-lg flex flex-col justify-between h-full">
      <div className="space-y-4">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Gateway Status</h3>
            <span className="text-[10px] text-gray-500 font-medium">Aether Commerce Proxy Engine</span>
          </div>

          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${
            error 
              ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${
              error ? 'bg-rose-400' : 'bg-emerald-400'
            }`}></span>
            {error ? 'DEGRADED' : 'ONLINE'}
          </span>
        </div>

        {loading ? (
          <div className="h-24 flex items-center justify-center text-xs text-gray-500 animate-pulse font-mono">
            Loading telemetry metrics...
          </div>
        ) : (
          <div className="space-y-3 pt-2">
            {/* Uptime */}
            <div className="flex justify-between items-center text-xs">
              <div className="flex items-center gap-2 text-gray-400 font-semibold">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span>Engine Uptime</span>
              </div>
              <span className="font-mono text-white font-bold">
                {formatUptime(gatewayData?.uptimeSeconds)}
              </span>
            </div>

            {/* Average Latency */}
            <div className="flex justify-between items-center text-xs">
              <div className="flex items-center gap-2 text-gray-400 font-semibold">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                <span>Response Latency</span>
              </div>
              <span className="font-mono text-white font-bold">
                {gatewayData?.telemetry?.averageLatencyMs || 0} ms
              </span>
            </div>

            {/* Security Integrity */}
            <div className="flex justify-between items-center text-xs">
              <div className="flex items-center gap-2 text-gray-400 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span>Rate Enforcement</span>
              </div>
              <span className="font-sans text-cyan-400 font-bold uppercase text-[9px] tracking-wider bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                ACTIVE
              </span>
            </div>

            {/* Error Rate */}
            <div className="flex justify-between items-center text-xs">
              <div className="flex items-center gap-2 text-gray-400 font-semibold">
                <Heart className="w-3.5 h-3.5 text-cyan-400" />
                <span>Gateway Success Rate</span>
              </div>
              <span className="font-mono text-white font-bold">
                {parseFloat((100 - (gatewayData?.telemetry?.errorRatePercent || 0)).toFixed(2))}%
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-gray-900/60 mt-4 flex items-center justify-between">
        <span className="text-[10px] text-gray-500 font-mono">v{gatewayData?.version || '1.0.0'}</span>
        <a 
          href="http://localhost:5000/api/docs" 
          target="_blank" 
          rel="noreferrer"
          className="text-[10px] font-bold text-cyan-400 hover:text-cyan-300 transition-colors uppercase tracking-wider flex items-center gap-1"
        >
          View OpenAPI Docs →
        </a>
      </div>
    </div>
  );
}
