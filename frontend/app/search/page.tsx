'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { apiGet } from '@/lib/api';
import Link from 'next/link';
import ServiceCard from '@/components/ServiceCard';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import EmptyState from '@/components/EmptyState';
import SearchBar from '@/components/SearchBar';
import { ArrowLeft } from 'lucide-react';

function SearchResultsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get('q') || '';

  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchVal, setSearchVal] = useState(query);

  useEffect(() => {
    setSearchVal(query);
    const fetchSearchResults = async () => {
      setLoading(true);
      try {
        const res = await apiGet(`/services?search=${encodeURIComponent(query)}`);
        if (res.status === 'success') {
          setServices(res.data.services || []);
        }
      } catch (err: any) {
        setError(err.message || 'Error executing catalog search');
      } finally {
        setLoading(false);
      }
    };

    fetchSearchResults();
  }, [query]);

  const handleSearchSubmit = (val: string) => {
    router.push(`/search?q=${encodeURIComponent(val)}`);
  };

  return (
    <div className="flex-grow max-w-7xl mx-auto w-full px-6 py-12">
      <div className="mb-8">
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-cyan-400 transition-colors font-semibold mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Marketplace
        </Link>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mt-1">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">
              Search Results
            </h1>
            <p className="text-xs text-gray-400 mt-1">
              Showing matches for keyword &quot;<span className="text-cyan-400 font-bold font-mono">{query}</span>&quot;.
            </p>
          </div>
          <div className="w-full md:w-80">
            <SearchBar
              value={searchVal}
              onChange={setSearchVal}
              onClear={() => setSearchVal('')}
              placeholder="Search..."
            />
            <button
              onClick={() => handleSearchSubmit(searchVal)}
              className="mt-2 w-full py-2 bg-gray-900 border border-gray-800 text-xs font-bold text-white rounded-xl hover:bg-gray-800 transition-all cursor-pointer"
            >
              Update Search
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-8 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSkeleton count={3} />
      ) : services.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-200">
          {services.map((service) => (
            <div key={service.id}>
              <ServiceCard service={service} showActions={false} />
            </div>
          ))}
        </div>
      ) : (
        <div className="py-12">
          <EmptyState
            title="No Results Matched"
            description={`We couldn't find any registry items matching "${query}". Try different keywords.`}
            actionText="Go to Marketplace"
            onAction={() => router.push('/marketplace')}
          />
        </div>
      )}
    </div>
  );
}

export default function SearchResults() {
  return (
    <Suspense fallback={
      <div className="flex-grow flex items-center justify-center py-24 text-gray-400 font-mono text-xs animate-pulse">
        Initializing search parameters...
      </div>
    }>
      <SearchResultsContent />
    </Suspense>
  );
}
