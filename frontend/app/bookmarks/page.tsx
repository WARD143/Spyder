'use client';

import React, { useState, useEffect } from 'react';
import { apiGet, apiDelete } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import ServiceCard from '@/components/ServiceCard';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import EmptyState from '@/components/EmptyState';
import { Heart, ShieldAlert, ArrowLeft, RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function BookmarksPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBookmarks = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiGet('/bookmarks');
      if (res.status === 'success') {
        setBookmarks(res.data.bookmarks || []);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to retrieve saved services.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadBookmarks();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading]);

  // Remove bookmark callback
  const handleRemoveBookmark = async (serviceId: string) => {
    try {
      await apiDelete(`/bookmarks/${serviceId}`);
      setBookmarks((prev) => prev.filter((b) => b.serviceId !== serviceId));
    } catch {
      alert('Failed to remove bookmark.');
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex-grow flex items-center justify-center py-24 text-gray-400 font-mono text-xs animate-pulse">
        Retrieving your saved services catalog...
      </div>
    );
  }

  // Auth guard
  if (!user) {
    return (
      <div className="flex-grow flex items-center justify-center p-6 py-24">
        <div className="max-w-md w-full border border-gray-900 bg-gray-950 p-8 rounded-2xl text-center">
          <ShieldAlert className="w-12 h-12 text-rose-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Authentication Required</h2>
          <p className="text-xs text-gray-400 leading-relaxed mb-6">
            You must be logged in to view and manage bookmarked AI services.
          </p>
          <Link
            href="/login"
            className="px-5 py-2.5 bg-cyan-400 text-gray-950 text-xs font-bold rounded-xl hover:bg-cyan-300 transition-all cursor-pointer inline-block"
          >
            Sign In Account
          </Link>
        </div>
      </div>
    );
  }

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
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mt-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500">
              <Heart className="w-5 h-5 fill-rose-500/20" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-white">Saved Services</h1>
              <p className="text-xs text-gray-400 mt-1">
                Your curated catalog of bookmarked AI Agent modules.
              </p>
            </div>
          </div>
          <button
            onClick={loadBookmarks}
            className="flex items-center gap-1.5 px-3 py-2 bg-gray-900 border border-gray-800 rounded-xl hover:bg-gray-800 text-gray-400 hover:text-white text-xs font-bold transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Bookmarks
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-8 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold">
          {error}
        </div>
      )}

      {bookmarks.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-200">
          {bookmarks.map((b) => (
            <div key={b.id} className="relative">
              <ServiceCard service={b.service} showActions={false} />
              {/* Overlay delete control or rely on standard card action? We can add a simple hover overlay or let the user click details */}
              <button
                onClick={() => handleRemoveBookmark(b.serviceId)}
                className="absolute top-4 right-4 p-2 bg-rose-500/15 text-rose-400 border border-rose-500/20 rounded-xl hover:bg-rose-500 hover:text-white transition-all text-[10px] font-bold cursor-pointer"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-12">
          <EmptyState
            title="No Saved Services"
            description="Keep track of services you'd like to use by clicking the bookmark heart button on service cards."
            actionText="Go to Marketplace"
            onAction={() => router.push('/marketplace')}
          />
        </div>
      )}
    </div>
  );
}
