import React from 'react';
import { ShieldCheck } from 'lucide-react';

export default function ProviderBadge({
  companyName,
  website,
}: {
  companyName?: string;
  website?: string;
}) {
  const display = companyName || 'Unknown Provider';

  return (
    <div className="inline-flex items-center gap-1.5 bg-gray-900/60 border border-gray-800 rounded-lg px-2.5 py-1 text-xs text-gray-300">
      <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
      {website ? (
        <a
          href={website}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium hover:text-cyan-300 transition-colors"
        >
          {display}
        </a>
      ) : (
        <span className="font-medium">{display}</span>
      )}
    </div>
  );
}
