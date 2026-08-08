'use client';

import React, { useState, useEffect } from 'react';
import { apiGet } from '@/lib/api';
import { ShieldCheck, Star, Activity, Coins, Award, Users } from 'lucide-react';
import Link from 'next/link';

export default function TrustScorePage() {
  const [providers, setProviders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProviders() {
      try {
        const res = await apiGet('/providers');
        if (res.status === 'success') {
          // Fetch detailed trust report for each provider to display actual ratings
          const list = res.data.providers || [];
          const detailedList = await Promise.all(
            list.map(async (p: any) => {
              try {
                const detailsRes = await apiGet(`/providers/${p.id}`);
                if (detailsRes.status === 'success') {
                  return detailsRes.data.provider;
                }
              } catch (err) {
                console.warn('Failed to load details for provider:', p.id);
              }
              return p;
            })
          );
          setProviders(detailedList);
        }
      } catch (err) {
        console.error('Failed to load provider list:', err);
      } finally {
        setLoading(false);
      }
    }
    loadProviders();
  }, []);

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'PLATINUM':
        return 'text-cyan-400 border-cyan-400 bg-cyan-950/20';
      case 'GOLD':
        return 'text-amber-400 border-amber-400 bg-amber-950/20';
      case 'SILVER':
        return 'text-slate-300 border-slate-300 bg-slate-800/20';
      default:
        return 'text-amber-700 border-amber-800 bg-amber-950/10';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-cyan-400';
    if (score >= 75) return 'text-amber-400';
    if (score >= 50) return 'text-slate-300';
    return 'text-amber-700';
  };

  return (
    <div className="container mx-auto px-6 py-10 max-w-5xl">
      <div className="border-b border-gray-800 pb-6 mb-8">
        <h1 className="text-3xl font-bold text-white tracking-tight font-mono">PROVIDER TRUST DIRECTORY</h1>
        <p className="text-sm text-gray-400 mt-1">
          Dynamic trust evaluation for blockchain-backed autonomous agent integrations.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="p-6 bg-slate-900/30 border border-gray-800 rounded-xl">
          <div className="flex items-center gap-3 mb-3">
            <ShieldCheck className="w-5 h-5 text-cyan-400" />
            <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white">Trust Indicators</h3>
          </div>
          <p className="text-xs text-gray-400 leading-relaxed">
            Provider trust is calculated using success rate logs, review scores, response latency, connected wallet audits, and transaction histories.
          </p>
        </div>

        <div className="p-6 bg-slate-900/30 border border-gray-800 rounded-xl">
          <div className="flex items-center gap-3 mb-3">
            <Star className="w-5 h-5 text-amber-400" />
            <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white">Verification Tiers</h3>
          </div>
          <ul className="text-xs text-gray-400 flex flex-col gap-2">
            <li><strong className="text-cyan-400 font-mono">PLATINUM</strong>: Score &gt;= 90 (Highly Secure)</li>
            <li><strong className="text-amber-400 font-mono">GOLD</strong>: Score &gt;= 75</li>
            <li><strong className="text-slate-300 font-mono">SILVER</strong>: Score &gt;= 50</li>
            <li><strong className="text-amber-700 font-mono">BRONZE</strong>: Score &lt; 50 (Under Review)</li>
          </ul>
        </div>

        <div className="p-6 bg-slate-900/30 border border-gray-800 rounded-xl">
          <div className="flex items-center gap-3 mb-3">
            <Coins className="w-5 h-5 text-emerald-400" />
            <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white">On-Chain Safety</h3>
          </div>
          <p className="text-xs text-gray-400 leading-relaxed">
            All micro-payments are secured using Algorand testnet smart verification. Providers are validated with connected wallets before hosting APIs.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-cyan-400"></div>
        </div>
      ) : providers.length === 0 ? (
        <div className="text-center py-16 border border-gray-800 rounded-xl bg-gray-900/10">
          <p className="text-gray-400 font-mono text-sm">No registered providers found.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {providers.map((p) => {
            const report = p.trustReport || { score: 100, tier: 'PLATINUM', availabilityPercent: 100, averageRating: 5.0, averageResponseTimeMs: 100 };
            return (
              <div
                key={p.id}
                className="p-6 bg-gray-900/20 border border-gray-800 rounded-xl hover:border-gray-700 transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-6"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold text-white font-mono uppercase tracking-tight">{p.companyName || 'Aether Stakeholder'}</h2>
                    <span className={`text-[9px] font-bold px-2 py-0.5 border rounded uppercase font-mono tracking-wider ${getTierColor(report.tier)}`}>
                      {report.tier}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 font-mono mt-1">{p.email} | Joined {new Date(p.joinedDate).toLocaleDateString()}</p>
                  
                  <div className="flex flex-wrap items-center gap-6 mt-4 text-xs text-gray-400">
                    <div className="flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      <span>{report.averageRating} Rating</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-cyan-400" />
                      <span>{report.availabilityPercent}% Availability</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-purple-400" />
                      <span>{report.averageResponseTimeMs}ms Response</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{p.totalServices || 0} Registered APIs</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-start md:items-end gap-2 shrink-0 self-stretch md:self-auto justify-between md:justify-center border-t md:border-t-0 border-gray-800 pt-4 md:pt-0 w-full md:w-auto">
                  <div className="text-right">
                    <span className="text-[10px] text-gray-500 font-mono block">TRUST RATING</span>
                    <span className={`text-4xl font-extrabold font-mono leading-none ${getScoreColor(report.score)}`}>
                      {report.score}
                    </span>
                    <span className="text-xs text-gray-500 font-mono">/100</span>
                  </div>
                  <Link
                    href={`/providers/${p.id}`}
                    className="text-xs font-mono font-bold text-cyan-400 hover:underline mt-1"
                  >
                    [VIEW PROFILE]
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
