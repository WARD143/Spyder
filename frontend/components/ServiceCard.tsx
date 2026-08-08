import React from 'react';
import Link from 'next/link';
import StatusBadge from './StatusBadge';
import RatingComponent from './RatingComponent';
import ProviderBadge from './ProviderBadge';
import { Cpu, Edit, Trash, Copy, Globe, Eye } from 'lucide-react';

interface ServiceCardProps {
  service: any;
  showActions?: boolean;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  onDuplicate?: (id: string) => void;
  onPublishToggle?: (id: string, currentStatus: string) => void;
}

export default function ServiceCard({
  service,
  showActions = false,
  onEdit,
  onDelete,
  onDuplicate,
  onPublishToggle,
}: ServiceCardProps) {
  // Convert price from microAlgos (BigInt representation) to ALGO
  const formatPrice = (priceVal: any) => {
    try {
      const p = parseFloat(priceVal.toString());
      return `${(p / 1000000).toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 6 })} ALGO`;
    } catch {
      return '0.0 ALGO';
    }
  };

  const tagsList = service.tags || [];
  const status = service.status || 'DRAFT';

  return (
    <div className="border border-gray-900 bg-gray-950/70 backdrop-blur-md p-6 rounded-2xl flex flex-col justify-between hover:border-cyan-500/30 transition-all shadow-lg hover:shadow-cyan-500/5 group h-full">
      <div>
        <div className="flex justify-between items-start mb-3 gap-2">
          <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 uppercase tracking-wider">
            {service.category?.name || 'Uncategorized'}
          </span>
          <span className="text-sm font-bold text-cyan-400 font-mono tracking-tight">
            {formatPrice(service.price)}
          </span>
        </div>

        <Link href={`/services/${service.id}`} className="block group-hover:text-cyan-400 transition-colors">
          <h3 className="text-white font-extrabold text-base mb-1.5 line-clamp-1">{service.name}</h3>
        </Link>

        {service.providerProfile && (
          <div className="mb-2">
            <ProviderBadge
              companyName={service.providerProfile.companyName}
              website={service.providerProfile.website}
            />
          </div>
        )}

        <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed mb-4 min-h-[2.5rem]">
          {service.shortDescription}
        </p>

        {tagsList.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-4">
            {tagsList.slice(0, 3).map((st: any) => (
              <span
                key={st.id || st.tag?.name}
                className="text-[9px] font-medium font-mono text-gray-500 bg-gray-900 px-1.5 py-0.5 rounded border border-gray-800"
              >
                #{st.tag?.name || st.name}
              </span>
            ))}
            {tagsList.length > 3 && (
              <span className="text-[9px] font-bold text-gray-600 px-1">+{tagsList.length - 3}</span>
            )}
          </div>
        )}

        <div className="flex justify-between items-center border-t border-gray-900 pt-3 mt-1.5 text-xs text-gray-500">
          <RatingComponent rating={4.8} count={service.analytics?.views || 0} />
          <div className="flex items-center gap-1.5 font-mono text-[10px]">
            <Cpu className="w-3 h-3 text-cyan-500" />
            <span>Rate Limit: {service.rateLimit || 100}/s</span>
          </div>
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-gray-900/60">
        {showActions ? (
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center mb-1">
              <StatusBadge status={status} />
              <span className="text-[9px] text-gray-500 font-mono">Views: {service.analytics?.views || 0}</span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 mt-1">
              <Link
                href={`/services/${service.id}`}
                title="View Listing Details"
                className="flex items-center justify-center p-2 rounded-xl bg-gray-900 border border-gray-800 hover:bg-gray-800 text-gray-300 hover:text-white transition-all cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
              </Link>
              {onEdit && (
                <button
                  onClick={() => onEdit(service.id)}
                  title="Edit Service"
                  className="flex items-center justify-center p-2 rounded-xl bg-gray-900 border border-gray-800 hover:bg-gray-800 text-cyan-400 hover:text-cyan-300 transition-all cursor-pointer"
                >
                  <Edit className="w-3.5 h-3.5" />
                </button>
              )}
              {onDuplicate && (
                <button
                  onClick={() => onDuplicate(service.id)}
                  title="Clone/Duplicate Service"
                  className="flex items-center justify-center p-2 rounded-xl bg-gray-900 border border-gray-800 hover:bg-gray-800 text-amber-400 hover:text-amber-300 transition-all cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              )}
              {onDelete && (
                <button
                  onClick={() => onDelete(service.id)}
                  title="Delete Service"
                  className="flex items-center justify-center p-2 rounded-xl bg-gray-900 border border-gray-800 hover:bg-rose-950/30 hover:border-rose-900/50 text-rose-400 hover:text-rose-300 transition-all cursor-pointer"
                >
                  <Trash className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {onPublishToggle && (
              <button
                onClick={() => onPublishToggle(service.id, status)}
                className={`w-full py-1.5 text-[10px] font-bold rounded-xl border transition-all cursor-pointer mt-1 ${
                  status === 'PUBLISHED'
                    ? 'bg-amber-500/5 border-amber-500/20 text-amber-400 hover:bg-amber-500/10'
                    : 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/10'
                }`}
              >
                {status === 'PUBLISHED' ? 'Unpublish (Draft)' : 'Publish Marketplace'}
              </button>
            )}
          </div>
        ) : (
          <Link
            href={`/services/${service.id}`}
            className="w-full py-2.5 flex items-center justify-center gap-1.5 text-xs font-bold bg-gray-900 hover:bg-gray-800 border border-gray-800 text-white rounded-xl transition-all cursor-pointer active:scale-[0.98]"
          >
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            Launch Sandbox
          </Link>
        )}
      </div>
    </div>
  );
}
