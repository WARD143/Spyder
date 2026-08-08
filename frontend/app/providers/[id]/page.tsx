'use client';

import React, { useState, useEffect, use } from 'react';
import { apiGet } from '@/lib/api';
import Link from 'next/link';
import ServiceCard from '@/components/ServiceCard';
import RatingComponent from '@/components/RatingComponent';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import EmptyState from '@/components/EmptyState';
import { ArrowLeft, ShieldCheck, Globe, GitBranch, Share2, Calendar, Star, Users, Briefcase } from 'lucide-react';

interface ProviderProfileProps {
  params: Promise<{ id: string }>;
}

export default function ProviderProfile({ params }: ProviderProfileProps) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  const [provider, setProvider] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProvider = async () => {
      setLoading(true);
      try {
        const res = await apiGet(`/providers/${id}`);
        if (res.status === 'success') {
          setProvider(res.data.provider);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load provider profile');
      } finally {
        setLoading(false);
      }
    };
    fetchProvider();
  }, [id]);

  if (loading) {
    return (
      <div className="flex-grow flex items-center justify-center py-24 text-gray-400 font-mono text-xs animate-pulse">
        Retrieving provider credentials and catalog metrics...
      </div>
    );
  }

  if (error || !provider) {
    return (
      <div className="flex-grow flex items-center justify-center p-6 py-24">
        <div className="max-w-md w-full border border-gray-900 bg-gray-950 p-8 rounded-2xl text-center">
          <ShieldCheck className="w-12 h-12 text-rose-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Provider Not Found</h2>
          <p className="text-xs text-gray-400 leading-relaxed mb-6">
            {error || 'This provider profile could not be retrieved.'}
          </p>
          <Link
            href="/"
            className="px-5 py-2.5 bg-cyan-400 text-gray-950 text-xs font-bold rounded-xl hover:bg-cyan-300 transition-all cursor-pointer"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const joinDate = provider.joinedDate
    ? new Date(provider.joinedDate).toLocaleDateString(undefined, { year: 'numeric', month: 'long' })
    : 'August 2026';

  const providerServices = provider.services || [];

  return (
    <div className="flex-grow max-w-7xl mx-auto w-full px-6 py-12 space-y-12">
      {/* Profile Header Banner */}
      <div className="border border-gray-900 bg-gray-950/40 backdrop-blur-md rounded-3xl p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 blur-[120px] rounded-full pointer-events-none"></div>

        <div className="flex flex-col md:flex-row gap-5 items-start md:items-center relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 via-teal-400 to-indigo-500 flex items-center justify-center text-gray-950 font-black font-mono text-xl tracking-tighter shadow-lg shadow-cyan-400/5">
            {provider.companyName?.substring(0, 2).toUpperCase() || 'AE'}
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <h1 className="text-2xl font-black text-white tracking-tight">{provider.companyName || 'Verified Provider'}</h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-extrabold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 uppercase tracking-widest">
                <ShieldCheck className="w-3.5 h-3.5 fill-cyan-400/10" />
                Verified Partner
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1 font-medium">{provider.email || 'partner@aether.registry'}</p>
            <div className="flex flex-wrap items-center gap-4 mt-3 text-[10px] text-gray-500 font-mono">
              <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Joined {joinDate}</span>
              {provider.website && (
                <a
                  href={provider.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 hover:text-cyan-400 transition-colors"
                >
                  <Globe className="w-3.5 h-3.5" />
                  {provider.website.replace(/^https?:\/\//, '')}
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 w-full md:w-auto relative z-10">
          {provider.website && (
            <a
              href={provider.website}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-4 py-2.5 bg-gray-900 border border-gray-800 hover:bg-gray-800 text-white text-xs font-bold rounded-xl transition-all"
            >
              <Globe className="w-4 h-4 text-cyan-400" />
              Website
            </a>
          )}
          <button className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-4 py-2.5 bg-cyan-400 hover:bg-cyan-300 text-gray-950 text-xs font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(34,211,238,0.2)]">
            <Share2 className="w-4 h-4 fill-gray-950" />
            Share Profile
          </button>
        </div>
      </div>

      {/* Aggregate metrics grid */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <div className="border border-gray-900 bg-gray-950/30 p-5 rounded-2xl">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">Total Services</span>
          <span className="text-xl font-extrabold text-white font-mono">{provider.totalServices}</span>
        </div>
        <div className="border border-gray-900 bg-gray-950/30 p-5 rounded-2xl">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">Average Review Score</span>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xl font-extrabold text-white font-mono">{provider.averageRating?.toFixed(1)}</span>
            <Star className="w-4 h-4 text-cyan-400 fill-cyan-400" />
          </div>
        </div>
        <div className="border border-gray-900 bg-gray-950/30 p-5 rounded-2xl">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">Agent Followers</span>
          <span className="text-xl font-extrabold text-white font-mono">{(provider.followers || 0).toLocaleString()}</span>
        </div>
        <div className="border border-gray-900 bg-gray-950/30 p-5 rounded-2xl">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">Completed Cycles</span>
          <span className="text-xl font-extrabold text-cyan-400 font-mono">{(provider.completedTransactions || 0).toLocaleString()}</span>
        </div>
      </section>

      {/* Provider services grid */}
      <section className="space-y-6">
        <div className="pb-3 border-b border-gray-900 flex justify-between items-center">
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <Briefcase className="w-4.5 h-4.5 text-cyan-400" />
            Registered Catalog Listings ({providerServices.length})
          </h2>
          <span className="text-[10px] text-gray-500 font-mono">Live API modules</span>
        </div>

        {providerServices.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {providerServices.map((service: any) => (
              <div key={service.id}>
                <ServiceCard service={service} showActions={false} />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="Catalog is Empty"
            description="This provider does not have any active service listings in the marketplace."
          />
        )}
      </section>
    </div>
  );
}
