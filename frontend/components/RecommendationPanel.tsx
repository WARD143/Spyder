import React, { useState, useEffect } from 'react';
import { apiGet } from '@/lib/api';
import Link from 'next/link';
import RatingComponent from './RatingComponent';
import { Sparkles, ArrowRight } from 'lucide-react';

export default function RecommendationPanel() {
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecommendations = async () => {
      try {
        const res = await apiGet('/services/recommended');
        if (res.status === 'success') {
          setRecommendations(res.data.services || []);
        }
      } catch (err) {
        console.error('Error fetching recommendations', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRecommendations();
  }, []);

  if (loading) {
    return (
      <div className="border border-gray-900 bg-gray-950/40 p-6 rounded-2xl animate-pulse space-y-4">
        <div className="h-5 w-24 bg-gray-900 rounded"></div>
        <div className="space-y-2">
          <div className="h-10 w-full bg-gray-900 rounded"></div>
          <div className="h-10 w-full bg-gray-900 rounded"></div>
        </div>
      </div>
    );
  }

  if (recommendations.length === 0) return null;

  return (
    <div className="border border-gray-900 bg-gray-950/40 backdrop-blur-md rounded-2xl p-6 shadow-lg space-y-5">
      <div className="flex items-center gap-2 pb-3.5 border-b border-gray-900">
        <Sparkles className="w-5 h-5 text-cyan-400 fill-cyan-400/10" />
        <h3 className="text-sm font-bold text-white uppercase tracking-widest">Recommended for You</h3>
      </div>

      <div className="space-y-4">
        {recommendations.map((service) => {
          const formattedPrice = service.price
            ? `${(parseFloat(service.price.toString()) / 1000000).toFixed(1)} ALGO`
            : '0.0 ALGO';

          return (
            <div key={service.id} className="group relative flex flex-col justify-between p-3.5 rounded-xl border border-gray-900 hover:border-cyan-500/20 bg-gray-950/30 transition-all">
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-[8px] font-bold text-cyan-400 uppercase tracking-widest font-mono">
                    {service.category?.name || 'Category'}
                  </span>
                  <span className="text-[10px] font-bold text-white font-mono">{formattedPrice}</span>
                </div>
                <Link
                  href={`/services/${service.id}`}
                  className="text-xs font-bold text-white hover:text-cyan-400 transition-colors line-clamp-1 block"
                >
                  {service.name}
                </Link>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <RatingComponent rating={service.averageRating || 5.0} />
                  <span className="text-[9px] text-gray-500 font-mono">({service.reviewsCount || 0})</span>
                </div>
              </div>

              <div className="flex justify-between items-center border-t border-gray-900/60 pt-2.5 mt-3 text-[10px] text-gray-500">
                <span className="font-semibold text-cyan-500/80 tracking-wide font-mono uppercase bg-cyan-950/10 border border-cyan-500/10 px-1 py-0.5 rounded">
                  {service.reason || 'Popular Choice'}
                </span>
                <Link
                  href={`/services/${service.id}`}
                  className="inline-flex items-center gap-0.5 text-gray-400 group-hover:text-cyan-400 hover:underline"
                >
                  Explore
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
