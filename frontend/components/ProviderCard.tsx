import React from 'react';
import Link from 'next/link';
import RatingComponent from './RatingComponent';
import { ShieldCheck, Calendar, ArrowUpRight, Mail } from 'lucide-react';

interface ProviderCardProps {
  provider: any;
}

export default function ProviderCard({ provider }: ProviderCardProps) {
  const joinDate = provider.joinedDate
    ? new Date(provider.joinedDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short' })
    : 'Aug 2026';

  return (
    <div className="border border-gray-900 bg-gray-950/70 backdrop-blur-md p-6 rounded-2xl flex flex-col justify-between hover:border-cyan-500/30 transition-all shadow-lg hover:shadow-cyan-500/5 group h-full">
      <div>
        <div className="flex items-center gap-3.5 mb-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 flex items-center justify-center text-gray-950 font-bold font-mono text-sm tracking-tighter">
            {provider.companyName?.substring(0, 2).toUpperCase() || 'AE'}
          </div>
          <div>
            <div className="flex items-center gap-1">
              <h3 className="text-white font-extrabold text-sm group-hover:text-cyan-400 transition-colors line-clamp-1">
                {provider.companyName || 'Aether Provider'}
              </h3>
              <ShieldCheck className="w-4 h-4 text-cyan-400 fill-cyan-400/10 flex-shrink-0" />
            </div>
            {provider.website && (
              <a
                href={provider.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] text-gray-500 hover:text-cyan-300 font-mono transition-colors block truncate"
              >
                {provider.website.replace(/^https?:\/\//, '')}
              </a>
            )}
          </div>
        </div>

        <div className="space-y-2 mb-5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-gray-400">Services Catalog</span>
            <span className="text-white font-bold font-mono">{provider.totalServices || 0} active</span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-gray-400">Total Rating</span>
            <RatingComponent rating={provider.averageRating || 5.0} />
          </div>
          {provider.email && (
            <div className="flex items-center gap-1.5 text-[10px] text-gray-500 font-mono">
              <Mail className="w-3 h-3 text-cyan-500" />
              <span className="truncate">{provider.email}</span>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-gray-900 pt-3.5 flex items-center justify-between">
        <div className="flex items-center gap-1 text-[10px] text-gray-500 font-mono">
          <Calendar className="w-3.5 h-3.5 text-gray-600" />
          <span>Joined: {joinDate}</span>
        </div>
        <Link
          href={`/providers/${provider.id}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-cyan-400 group-hover:text-cyan-300 hover:underline"
        >
          View Profile
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
