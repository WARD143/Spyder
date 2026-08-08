'use client';

import React, { useState, useEffect, use } from 'react';
import { apiGet } from '@/lib/api';
import Link from 'next/link';
import ServiceCard from '@/components/ServiceCard';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import EmptyState from '@/components/EmptyState';
import { ArrowLeft, Tag } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface CategoryPageProps {
  params: Promise<{ id: string }>;
}

export default function CategoryPage({ params }: CategoryPageProps) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();

  const [services, setServices] = useState<any[]>([]);
  const [categoryName, setCategoryName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategoryServices = async () => {
      setLoading(true);
      try {
        // Fetch category details
        const catRes = await apiGet('/categories');
        if (catRes.status === 'success') {
          const cat = catRes.data.categories.find((c: any) => c.id === id);
          if (cat) {
            setCategoryName(cat.name);
          }
        }

        // Fetch services under category
        const res = await apiGet(`/services?categoryId=${id}`);
        if (res.status === 'success') {
          setServices(res.data.services || []);
        }
      } catch (err: any) {
        setError(err.message || 'Error fetching category services');
      } finally {
        setLoading(false);
      }
    };

    fetchCategoryServices();
  }, [id]);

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
        <div className="flex items-center gap-3.5 mt-1">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">
              Category: {categoryName || 'Loading...'}
            </h1>
            <p className="text-xs text-gray-400 mt-1">
              Browse AI services registered under taxonomy group {categoryName}.
            </p>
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
            title="No Services in Category"
            description={`We couldn't find any active services registered under the category ${categoryName}.`}
            actionText="Go to Marketplace"
            onAction={() => router.push('/marketplace')}
          />
        </div>
      )}
    </div>
  );
}
