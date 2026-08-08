'use client';

import React, { useState, useEffect } from 'react';
import { apiGet, apiPost } from '@/lib/api';
import ComparisonTable from '@/components/ComparisonTable';
import { Columns, Trash2, Search, Plus, Sparkles } from 'lucide-react';
import Link from 'next/link';

export default function ComparePage() {
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Search autocomplete inside compare page
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const getCompareIds = (): string[] => {
    if (typeof window === 'undefined') return [];
    try {
      return JSON.parse(localStorage.getItem('compare_service_ids') || '[]');
    } catch {
      return [];
    }
  };

  const saveCompareIds = (ids: string[]) => {
    localStorage.setItem('compare_service_ids', JSON.stringify(ids));
  };

  const loadComparedServices = async () => {
    const ids = getCompareIds();
    if (ids.length === 0) {
      setServices([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiPost('/compare', { serviceIds: ids });
      if (res.status === 'success') {
        setServices(res.data.services || []);
      }
    } catch (err: any) {
      setError(err.message || 'Error loading compared services specifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComparedServices();
  }, []);

  // Fetch search suggestions
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSuggestions([]);
      return;
    }
    const delayDebounce = setTimeout(async () => {
      try {
        const res = await apiGet(`/services/search?q=${encodeURIComponent(searchQuery)}`);
        if (res.status === 'success') {
          // Filter to show only service suggestions
          const serviceSugs = (res.data.suggestions || []).filter((s: any) => s.type === 'service');
          setSuggestions(serviceSugs);
        }
      } catch (err) {
        console.error('Error fetching compare suggestions', err);
      }
    }, 250);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const handleAddService = (serviceId: string) => {
    const ids = getCompareIds();
    if (ids.includes(serviceId)) {
      alert('This service is already added to comparison.');
      setSearchQuery('');
      setShowSuggestions(false);
      return;
    }
    if (ids.length >= 3) {
      alert('You can compare a maximum of 3 services simultaneously.');
      setSearchQuery('');
      setShowSuggestions(false);
      return;
    }
    const newIds = [...ids, serviceId];
    saveCompareIds(newIds);
    loadComparedServices();
    setSearchQuery('');
    setShowSuggestions(false);
  };

  const handleRemoveService = (id: string) => {
    const ids = getCompareIds();
    const newIds = ids.filter((val) => val !== id);
    saveCompareIds(newIds);
    loadComparedServices();
  };

  const handleClearAll = () => {
    saveCompareIds([]);
    setServices([]);
  };

  return (
    <div className="flex-grow max-w-7xl mx-auto w-full px-6 py-12 space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-white flex items-center gap-2.5">
          <Columns className="w-6 h-6 text-cyan-400" />
          Compare AI Services
        </h1>
        <p className="text-xs text-gray-400 mt-1">
          Perform a side-by-side specification check of prices, version latency, and authentication protocols to pick the optimal agent.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Control bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gray-950 border border-gray-900 p-4 rounded-2xl">
        <div className="relative w-full md:w-80 z-30">
          <div className="flex items-center bg-gray-900 border border-gray-800 rounded-xl p-2 focus-within:border-cyan-400">
            <Search className="w-4.5 h-4.5 text-gray-500 pl-1 mr-2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Search service to compare..."
              className="bg-transparent border-none text-xs text-white placeholder-gray-500 focus:outline-none w-full"
            />
          </div>

          {/* Autocomplete Dropdown */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 mt-2 bg-gray-900 border border-gray-850 rounded-xl overflow-hidden shadow-2xl">
              {suggestions.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleAddService(item.id)}
                  className="w-full text-left px-4 py-2.5 hover:bg-gray-800 text-xs text-gray-300 hover:text-white transition-all flex items-center justify-between border-b border-gray-850/60 last:border-0 cursor-pointer"
                >
                  <span>{item.label}</span>
                  <Plus className="w-3.5 h-3.5 text-cyan-400" />
                </button>
              ))}
            </div>
          )}

          {showSuggestions && searchQuery.trim() !== '' && suggestions.length === 0 && (
            <div className="absolute left-0 right-0 mt-2 bg-gray-900 border border-gray-850 rounded-xl p-4 text-center text-xs text-gray-500">
              No matching service listings found.
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          {services.length > 0 && (
            <button
              onClick={handleClearAll}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-400 hover:text-white text-xs font-bold rounded-xl transition-all cursor-pointer w-full md:w-auto"
            >
              <Trash2 className="w-4 h-4 text-rose-400" />
              Clear Selection
            </button>
          )}
          <Link
            href="/marketplace"
            className="flex items-center justify-center gap-1 px-4 py-2.5 bg-cyan-400 hover:bg-cyan-300 text-gray-950 text-xs font-bold rounded-xl transition-all w-full md:w-auto font-mono text-center"
          >
            Go to Marketplace
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-20 text-gray-400 font-mono text-xs animate-pulse">
          Fetching side-by-side matrices...
        </div>
      ) : (
        <ComparisonTable services={services} onRemoveService={handleRemoveService} />
      )}

      {/* Helpful Hint */}
      <div className="bg-gray-900/20 border border-gray-900 p-5 rounded-2xl flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="text-xs font-bold text-white uppercase tracking-wider">How to add services?</h4>
          <p className="text-[11px] text-gray-400 leading-relaxed mt-1">
            You can type service names directly inside the lookup input above to add them to comparison. Alternatively, click the &quot;Compare&quot; button directly on any service details page to load it immediately into this workspace.
          </p>
        </div>
      </div>
    </div>
  );
}
