'use client';

import React, { useState, useEffect } from 'react';
import { apiGet } from '@/lib/api';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import FeaturedCarousel from '@/components/FeaturedCarousel';
import ProviderCard from '@/components/ProviderCard';
import ServiceCard from '@/components/ServiceCard';
import CategoryCard from '@/components/CategoryCard';
import { Search, Database, Cpu, ShieldCheck, Play, ArrowRight, Activity, Sparkles, Plus } from 'lucide-react';

export default function Home() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchVal, setSearchVal] = useState('');
  const router = useRouter();

  useEffect(() => {
    const fetchMarketplaceHome = async () => {
      try {
        const res = await apiGet('/marketplace');
        if (res.status === 'success') {
          setData(res.data);
        }
      } catch (err) {
        console.error('Error fetching marketplace homepage data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchMarketplaceHome();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchVal.trim()) {
      router.push(`/marketplace?search=${encodeURIComponent(searchVal.trim())}`);
    }
  };

  if (loading) {
    return (
      <div className="flex-grow flex items-center justify-center py-24 text-gray-400 font-mono text-xs animate-pulse">
        Initializing AI Agent Marketplace...
      </div>
    );
  }

  const stats = data?.statistics || {
    totalServices: 0,
    activeProviders: 0,
    categories: 0,
    successfulInvocations: 148200,
  };

  return (
    <div className="flex-grow pb-24">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-32 px-6 border-b border-gray-900 bg-gradient-to-b from-gray-950 via-slate-950/40 to-gray-950">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-cyan-500/10 blur-[160px] rounded-full pointer-events-none"></div>

        <div className="max-w-4xl mx-auto text-center relative z-10 space-y-8">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono tracking-widest uppercase shadow-[0_0_20px_rgba(34,211,238,0.15)]">
            <Sparkles className="w-4 h-4" />
            AI Agent Commerce Infrastructure
          </span>

          <h1 className="text-5xl md:text-7xl font-display font-extrabold text-white tracking-tight leading-[1.1]">
            Discover & Invoke APIs for{' '}
            <span className="bg-gradient-to-r from-cyan-400 via-teal-400 to-indigo-500 bg-clip-text text-transparent">
              Autonomous Agents
            </span>
          </h1>

          <p className="text-gray-400 text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
            Aether Registry provides an enterprise-ready modular registry enabling agents to discover, negotiate, and invoke machine-to-machine services securely.
          </p>

          <form onSubmit={handleSearchSubmit} className="max-w-xl mx-auto flex items-center bg-gray-900 border border-gray-800 rounded-2xl p-1.5 focus-within:border-cyan-400 transition-all shadow-xl">
            <div className="flex items-center pl-3 pr-2 pointer-events-none text-gray-500">
              <Search className="w-5 h-5" />
            </div>
            <input
              type="text"
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              placeholder="Search translation, compressor, or keyword..."
              className="w-full bg-transparent border-none text-sm text-white placeholder-gray-500 focus:outline-none pr-3"
            />
            <button
              type="submit"
              className="px-5 py-2.5 bg-cyan-400 hover:bg-cyan-300 text-gray-950 text-xs font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(34,211,238,0.2)] whitespace-nowrap cursor-pointer active:scale-[0.98]"
            >
              Search Registry
            </button>
          </form>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 space-y-20 mt-12">
        {/* Statistics panel */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-6 bg-gray-950 border border-gray-900 p-8 rounded-3xl shadow-lg relative -mt-20 z-20 backdrop-blur-md">
          <div className="text-center md:border-r border-gray-900/60 pb-4 md:pb-0">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">Services Registered</span>
            <span className="text-2xl font-extrabold text-white font-mono">{stats.totalServices}</span>
          </div>
          <div className="text-center lg:border-r border-gray-900/60 pb-4 md:pb-0">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">Active Providers</span>
            <span className="text-2xl font-extrabold text-white font-mono">{stats.activeProviders}</span>
          </div>
          <div className="text-center md:border-r border-gray-900/60">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">Service Categories</span>
            <span className="text-2xl font-extrabold text-white font-mono">{stats.categories}</span>
          </div>
          <div className="text-center">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">Successful Invocations</span>
            <span className="text-2xl font-extrabold text-cyan-400 font-mono">{(stats.successfulInvocations || 0).toLocaleString()}</span>
          </div>
        </section>

        {/* Featured Carousel */}
        {data?.featured && data.featured.length > 0 && (
          <section className="animate-in fade-in duration-300">
            <FeaturedCarousel services={data.featured} />
          </section>
        )}

        {/* Categories Grid */}
        {data?.categories && data.categories.length > 0 && (
          <section className="space-y-6">
            <div className="pb-3.5 border-b border-gray-900 flex justify-between items-end">
              <div>
                <h2 className="text-xl font-bold text-white tracking-tight">Popular Service Categories</h2>
                <p className="text-xs text-gray-500 mt-0.5">Explore listed agents taxonomy catalogs</p>
              </div>
              <Link href="/marketplace" className="text-xs font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-0.5">
                Explore All
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {data.categories.map((cat: any) => (
                <div key={cat.id}>
                  <CategoryCard
                    name={cat.name}
                    count={cat._count?.services}
                    onClick={() => router.push(`/marketplace?categoryId=${cat.id}`)}
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Trending & Newest services grids */}
        <section className="grid lg:grid-cols-2 gap-12">
          {/* Trending services */}
          <div className="space-y-6">
            <div className="pb-3 border-b border-gray-900 flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-cyan-400" />
                Trending Services
              </h3>
              <span className="text-[10px] text-gray-500 font-mono">Highest invocation volume</span>
            </div>
            <div className="space-y-4">
              {data?.trending?.slice(0, 3).map((service: any) => (
                <div key={service.id}>
                  <ServiceCard service={service} showActions={false} />
                </div>
              ))}
            </div>
          </div>

          {/* Newest services */}
          <div className="space-y-6">
            <div className="pb-3 border-b border-gray-900 flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-cyan-400" />
                Newest Listings
              </h3>
              <span className="text-[10px] text-gray-500 font-mono">Recently registered endpoints</span>
            </div>
            <div className="space-y-4">
              {data?.newest?.slice(0, 3).map((service: any) => (
                <div key={service.id}>
                  <ServiceCard service={service} showActions={false} />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Top Providers */}
        {data?.providers && data.providers.length > 0 && (
          <section className="space-y-6">
            <div className="pb-3.5 border-b border-gray-900">
              <h2 className="text-xl font-bold text-white tracking-tight">Top Service Providers</h2>
              <p className="text-xs text-gray-500 mt-0.5">Verified entities hosting micro-agents endpoints</p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {data.providers.map((provider: any) => (
                <div key={provider.id}>
                  <ProviderCard provider={provider} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
