'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { apiGet } from '@/lib/api';
import SearchBar from '@/components/SearchBar';
import FilterPanel from '@/components/FilterPanel';
import SortingDropdown from '@/components/SortingDropdown';
import ServiceCard from '@/components/ServiceCard';
import Pagination from '@/components/Pagination';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import EmptyState from '@/components/EmptyState';

export default function Marketplace() {
  // Catalog State
  const [services, setServices] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [tags, setTags] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters state
  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  // Cursor Pagination State
  const [cursor, setCursor] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [cursorHistory, setCursorHistory] = useState<string[]>([]);

  // Fetch Categories & Tags on Mount
  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const catRes = await apiGet('/categories');
        if (catRes.status === 'success') {
          setCategories(catRes.data.categories);
        }
        const tagRes = await apiGet('/tags');
        if (tagRes.status === 'success') {
          setTags(tagRes.data.tags);
        }
      } catch (err) {
        console.error('Error fetching metadata', err);
      }
    };
    fetchMetadata();
  }, []);

  // Fetch Services (Catalogs)
  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      // Build query string
      const params = new URLSearchParams();
      params.append('limit', '6'); // 6 per page
      
      if (search) params.append('search', search);
      if (selectedCategoryId) params.append('categoryId', selectedCategoryId);
      if (selectedTag) params.append('tag', selectedTag);
      if (sortBy) params.append('sortBy', sortBy);
      if (cursor) params.append('cursor', cursor);

      // Convert ALGO input value to microAlgos for backend compatibility
      if (minPrice) {
        const microMin = Math.round(parseFloat(minPrice) * 1000000);
        if (!isNaN(microMin)) params.append('minPrice', microMin.toString());
      }
      if (maxPrice) {
        const microMax = Math.round(parseFloat(maxPrice) * 1000000);
        if (!isNaN(microMax)) params.append('maxPrice', microMax.toString());
      }

      const res = await apiGet(`/services?${params.toString()}`);
      if (res.status === 'success') {
        setServices(res.data.services);
        setNextCursor(res.data.nextCursor || null);
      }
    } catch (err) {
      console.error('Error loading service listings', err);
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategoryId, selectedTag, sortBy, minPrice, maxPrice, cursor]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  // Reset page cursors whenever parameters change
  const handleFilterChange = () => {
    setCursor(null);
    setNextCursor(null);
    setCursorHistory([]);
  };

  // Bind change triggers
  const onSearchChange = (val: string) => {
    setSearch(val);
    handleFilterChange();
  };

  const onCategoryChange = (id: string) => {
    setSelectedCategoryId(id);
    handleFilterChange();
  };

  const onTagChange = (tag: string) => {
    setSelectedTag(tag);
    handleFilterChange();
  };

  const onMinPriceChange = (val: string) => {
    setMinPrice(val);
    handleFilterChange();
  };

  const onMaxPriceChange = (val: string) => {
    setMaxPrice(val);
    handleFilterChange();
  };

  const onSortChange = (val: string) => {
    setSortBy(val);
    handleFilterChange();
  };

  const resetAllFilters = () => {
    setSearch('');
    setSelectedCategoryId('');
    setSelectedTag('');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('newest');
    handleFilterChange();
  };

  // Pagination navigation triggers
  const handleNextPage = () => {
    if (nextCursor) {
      setCursorHistory((prev) => [...prev, cursor || '']);
      setCursor(nextCursor);
    }
  };

  const handlePrevPage = () => {
    if (cursorHistory.length > 0) {
      const prevStack = [...cursorHistory];
      const prevCursor = prevStack.pop() || null;
      setCursorHistory(prevStack);
      setCursor(prevCursor);
    }
  };

  return (
    <div className="flex-grow max-w-7xl mx-auto w-full px-6 py-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12 pb-6 border-b border-gray-900">
        <div>
          <h1 className="text-4xl font-display font-extrabold text-white tracking-tight bg-clip-text bg-gradient-to-r from-white to-gray-400">
            Service Marketplace
          </h1>
          <p className="text-sm text-gray-400 mt-2">Discover, invoke, and automate paid API endpoints for agent workflows.</p>
        </div>
        <div className="w-full md:w-96">
          <SearchBar
            value={search}
            onChange={onSearchChange}
            onClear={() => onSearchChange('')}
            placeholder="Search service title, tags, description..."
          />
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-8 items-start">
        {/* Sidebar Filters */}
        <div className="lg:col-span-1">
          <FilterPanel
            categories={categories}
            tags={tags}
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={onCategoryChange}
            selectedTag={selectedTag}
            onSelectTag={onTagChange}
            minPrice={minPrice}
            onMinPriceChange={onMinPriceChange}
            maxPrice={maxPrice}
            onMaxPriceChange={onMaxPriceChange}
            onReset={resetAllFilters}
          />
        </div>

        {/* Content catalog */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-gray-400 font-mono">
              Showing {services.length} listing{services.length === 1 ? '' : 's'}
            </span>
            <SortingDropdown value={sortBy} onChange={onSortChange} />
          </div>

          {loading ? (
            <LoadingSkeleton count={6} />
          ) : services.length > 0 ? (
            <>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {services.map((service) => (
                  <div key={service.id}>
                    <ServiceCard service={service} showActions={false} />
                  </div>
                ))}
              </div>

              <Pagination
                onNext={handleNextPage}
                onPrev={handlePrevPage}
                hasNext={!!nextCursor}
                hasPrev={cursorHistory.length > 0}
              />
            </>
          ) : (
            <div className="py-12">
              <EmptyState
                title="No Services Found"
                description="We couldn't find any services matching your criteria. Try resetting filters or search query."
                actionText="Reset All Filters"
                onAction={resetAllFilters}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
