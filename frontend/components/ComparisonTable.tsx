import React from 'react';
import RatingComponent from './RatingComponent';
import { Cpu, ShieldCheck, Mail, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

interface ComparisonTableProps {
  services: any[];
  onRemoveService?: (id: string) => void;
}

export default function ComparisonTable({ services, onRemoveService }: ComparisonTableProps) {
  if (!services || services.length === 0) {
    return (
      <div className="border border-dashed border-gray-800 rounded-2xl p-12 text-center text-gray-500 font-medium text-sm">
        Select services to compare side-by-side.
      </div>
    );
  }

  const formatPrice = (priceVal: any) => {
    try {
      const p = parseFloat(priceVal.toString());
      return `${(p / 1000000).toLocaleString(undefined, { minimumFractionDigits: 1 })} ALGO`;
    } catch {
      return '0.0 ALGO';
    }
  };

  const rows = [
    { label: 'Category', render: (s: any) => s.category?.name || 'Uncategorized' },
    { label: 'Price Rate', render: (s: any) => <span className="font-mono text-cyan-400 font-bold">{formatPrice(s.price)}</span> },
    { label: 'Pricing Model', render: (s: any) => s.pricingModel === 'PER_CALL' ? 'Per Call Stake' : 'Subscription' },
    { label: 'HTTP Method', render: (s: any) => <span className="font-mono text-[10px] font-bold text-gray-400 uppercase bg-gray-900 border border-gray-850 px-1.5 py-0.5 rounded">{s.httpMethod || 'POST'}</span> },
    { label: 'Authentication', render: (s: any) => <span className="font-mono text-[10px] text-cyan-400 font-semibold">{s.authType}</span> },
    { label: 'Rate Limit', render: (s: any) => <span className="font-mono">{s.rateLimit || 100} req/sec</span> },
    { label: 'Avg Latency', render: (s: any) => <span className="font-mono">{(s.analytics?.averageLatencyMs || 85)} ms</span> },
    { label: 'Global Rating', render: (s: any) => <RatingComponent rating={s.averageRating || 5.0} count={s.reviewsCount || 0} /> },
    { label: 'Semantic Version', render: (s: any) => <span className="font-mono text-xs text-gray-400">{s.version}</span> },
    { label: 'Availability', render: (s: any) => <span className="text-emerald-400 text-xs font-semibold flex items-center gap-1"><span className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></span>{s.healthStatus || 'HEALTHY'}</span> },
  ];

  return (
    <div className="border border-gray-900 bg-gray-950/40 backdrop-blur-md rounded-2xl overflow-x-auto shadow-2xl">
      <table className="w-full text-left border-collapse min-w-[600px]">
        <thead>
          <tr className="border-b border-gray-900">
            <th className="p-5 text-xs font-bold text-gray-500 uppercase tracking-widest w-1/4 bg-gray-950/60">Features</th>
            {services.map((s) => (
              <th key={s.id} className="p-5 w-1/4 relative group bg-gray-950/20 border-l border-gray-900">
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <span className="text-[9px] font-bold text-cyan-500 uppercase tracking-wider block mb-1">
                      {s.providerProfile?.companyName || 'Aether Provider'}
                    </span>
                    <Link
                      href={`/services/${s.id}`}
                      className="font-extrabold text-sm text-white hover:text-cyan-400 transition-colors line-clamp-1 block mb-2"
                    >
                      {s.name}
                    </Link>
                  </div>
                  {onRemoveService && (
                    <button
                      onClick={() => onRemoveService(s.id)}
                      className="text-[9px] font-bold text-rose-400 hover:text-rose-300 transition-colors uppercase cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <Link
                  href={`/services/${s.id}`}
                  className="mt-2 py-1.5 w-full flex items-center justify-center gap-1 bg-gray-900 hover:bg-gray-800 text-[10px] font-bold rounded-lg border border-gray-800 text-white transition-all"
                >
                  Inspect API
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={idx} className="border-b border-gray-900/60 hover:bg-gray-950/20 transition-all">
              <td className="p-4 text-xs font-bold text-gray-400 bg-gray-950/30">{row.label}</td>
              {services.map((s) => (
                <td key={s.id} className="p-4 text-xs text-white border-l border-gray-900/60 bg-gray-950/10">
                  {row.render(s)}
                </td>
              ))}
            </tr>
          ))}
          <tr className="hover:bg-gray-950/20 transition-all">
            <td className="p-5 text-xs font-bold text-gray-400 bg-gray-950/30">Description</td>
            {services.map((s) => (
              <td key={s.id} className="p-5 text-xs text-gray-400 border-l border-gray-900/60 bg-gray-950/10 leading-relaxed font-sans align-top">
                {s.shortDescription}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
