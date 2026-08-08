'use client';

import React, { useState, useEffect, use } from 'react';
import { apiGet, apiPost } from '@/lib/api';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import StatusBadge from '@/components/StatusBadge';
import ProviderBadge from '@/components/ProviderBadge';
import RatingComponent from '@/components/RatingComponent';
import BookmarkButton from '@/components/BookmarkButton';
import ReviewCard from '@/components/ReviewCard';
import { ArrowLeft, Cpu, Terminal, FileText, Play, HelpCircle, Columns, Star, MessageSquare, AlertTriangle } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface ServiceDetailsProps {
  params: Promise<{ id: string }>;
}

// Simple client-side Markdown to HTML renderer for clean presentation
function renderSimpleMarkdown(md: string): string {
  if (!md) return '';
  return md
    .replace(/^# (.*$)/gim, '<h1 class="text-xl font-extrabold text-white mt-4 mb-2">$1</h1>')
    .replace(/^## (.*$)/gim, '<h2 class="text-lg font-bold text-cyan-400 mt-4 mb-2">$1</h2>')
    .replace(/^### (.*$)/gim, '<h3 class="text-sm font-bold text-gray-200 mt-3 mb-1.5">$1</h3>')
    .replace(/^\* (.*$)/gim, '<li class="text-xs text-gray-300 ml-4 list-disc mb-1">$1</li>')
    .replace(/^- (.*$)/gim, '<li class="text-xs text-gray-300 ml-4 list-disc mb-1">$1</li>')
    .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-gray-900 text-cyan-400 font-mono text-[11px] border border-gray-800">$1</code>')
    .replace(/\n/g, '<br/>');
}

export default function ServiceDetails({ params }: ServiceDetailsProps) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();
  const { user } = useAuth();

  const [service, setService] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Compare state
  const [inCompare, setInCompare] = useState(false);

  // Sandbox Playground State
  const [sandboxRequest, setSandboxRequest] = useState('');
  const [sandboxResponse, setSandboxResponse] = useState('');
  const [sandboxLoading, setSandboxLoading] = useState(false);
  const [latency, setLatency] = useState<number | null>(null);
  const [statusCode, setStatusCode] = useState<number | null>(null);

  // Review Form State
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const fetchService = async () => {
    try {
      const res = await apiGet(`/services/${id}`);
      if (res.status === 'success') {
        setService(res.data.service);
        setSandboxRequest(res.data.service.sampleRequest || '{}');
        setSandboxResponse(res.data.service.sampleResponse || '{}');

        // Check if in compare
        if (typeof window !== 'undefined') {
          const compareIds = JSON.parse(localStorage.getItem('compare_service_ids') || '[]');
          setInCompare(compareIds.includes(id));
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to retrieve service parameters.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchService();
  }, [id]);

  const handleSandboxInvoke = () => {
    setSandboxLoading(true);
    setLatency(null);
    setStatusCode(null);

    const start = Date.now();
    
    setTimeout(() => {
      const end = Date.now();
      setLatency(end - start + (service?.analytics?.averageLatencyMs || 50));
      setStatusCode(200);
      
      try {
        if (service?.sampleResponse) {
          setSandboxResponse(JSON.stringify(JSON.parse(service.sampleResponse), null, 2));
        } else {
          setSandboxResponse(JSON.stringify({ status: 'success', message: 'Sandbox invocation test complete' }, null, 2));
        }
      } catch {
        setSandboxResponse(service?.sampleResponse || '{"status": "success"}');
      }
      setSandboxLoading(false);
    }, 450);
  };

  const handleCompareToggle = () => {
    if (typeof window === 'undefined') return;
    const compareIds = JSON.parse(localStorage.getItem('compare_service_ids') || '[]');
    if (inCompare) {
      const filtered = compareIds.filter((cid: string) => cid !== id);
      localStorage.setItem('compare_service_ids', JSON.stringify(filtered));
      setInCompare(false);
    } else {
      if (compareIds.length >= 3) {
        alert('You can compare a maximum of 3 services simultaneously.');
        return;
      }
      compareIds.push(id);
      localStorage.setItem('compare_service_ids', JSON.stringify(compareIds));
      setInCompare(true);
      router.push('/compare');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      alert('You must sign in to submit a review.');
      return;
    }
    if (!reviewComment || reviewComment.length < 5) {
      setReviewError('Comment must be at least 5 characters long.');
      return;
    }

    setReviewSubmitting(true);
    setReviewError(null);
    try {
      const res = await apiPost('/reviews', {
        serviceId: id,
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
      });

      if (res.status === 'success') {
        setReviewTitle('');
        setReviewComment('');
        setReviewRating(5);
        // Refresh service data to reflect new review
        await fetchService();
      } else {
        setReviewError(res.message || 'Error occurred publishing review.');
      }
    } catch (err: any) {
      setReviewError(err.message || 'Error occurred publishing review.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-grow flex items-center justify-center py-24 text-gray-400 font-mono text-xs animate-pulse">
        Fetching service configuration specifications...
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="flex-grow flex items-center justify-center p-6 py-24">
        <div className="max-w-md w-full border border-gray-900 bg-gray-950 p-8 rounded-2xl text-center">
          <AlertTriangle className="w-12 h-12 text-rose-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Service Not Found</h2>
          <p className="text-xs text-gray-400 leading-relaxed mb-6">
            {error || 'This service listing could not be found or has been removed.'}
          </p>
          <Link
            href="/marketplace"
            className="px-5 py-2.5 bg-cyan-400 text-gray-950 text-xs font-bold rounded-xl hover:bg-cyan-300 transition-all cursor-pointer"
          >
            Back to Marketplace
          </Link>
        </div>
      </div>
    );
  }

  const formatPrice = (priceVal: any) => {
    try {
      const p = parseFloat(priceVal.toString());
      return `${(p / 1000000).toLocaleString(undefined, { minimumFractionDigits: 1 })} ALGO`;
    } catch {
      return '0.0 ALGO';
    }
  };

  // Compute average rating and distribution
  const reviews = service.reviews || [];
  const reviewsCount = reviews.length;
  const averageRating =
    reviewsCount > 0
      ? parseFloat((reviews.reduce((acc: number, r: any) => acc + r.rating, 0) / reviewsCount).toFixed(1))
      : 5.0;

  const distribution = [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews.filter((r: any) => r.rating === stars).length;
    const percentage = reviewsCount > 0 ? (count / reviewsCount) * 100 : 0;
    return { stars, count, percentage };
  });

  return (
    <div className="flex-grow max-w-7xl mx-auto w-full px-6 py-12 space-y-12">
      {/* Header breadcrumbs */}
      <div>
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-cyan-400 transition-colors font-semibold mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Marketplace Catalog
        </Link>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mt-1">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 uppercase tracking-wider">
                {service.category?.name}
              </span>
              <StatusBadge status={service.status} />
              <span className="text-[10px] text-gray-500 font-mono">Version {service.version}</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">{service.name}</h1>
            {service.providerProfile && (
              <div className="mt-2.5">
                <ProviderBadge
                  companyName={service.providerProfile.companyName}
                  website={service.providerProfile.website}
                />
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-4 w-full md:w-auto md:justify-end">
            <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-4 text-right min-w-[140px]">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">Pricing Rate</span>
              <span className="text-xl font-black text-cyan-400 font-mono">{formatPrice(service.price)}</span>
              <span className="text-[9px] text-gray-400 block mt-0.5 font-medium">
                {service.pricingModel === 'PER_CALL' ? 'Per invocation stake' : 'Subscription'}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <BookmarkButton serviceId={id} />
              <button
                onClick={handleCompareToggle}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  inCompare
                    ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400'
                    : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white hover:border-gray-700'
                }`}
              >
                <Columns className="w-4 h-4" />
                {inCompare ? 'Compared' : 'Compare'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8 items-start">
        {/* Left Side: Documentation & Specs */}
        <div className="lg:col-span-2 space-y-8">
          {/* Detailed description */}
          <div className="border border-gray-900 bg-gray-950/40 backdrop-blur-md rounded-2xl p-6 shadow-lg">
            <h2 className="text-sm font-bold text-white uppercase tracking-widest border-b border-gray-900 pb-3.5 mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4 text-cyan-400" />
              Service Specs Description
            </h2>
            <p className="text-xs text-gray-300 leading-relaxed font-sans">{service.detailedDescription}</p>
          </div>

          {/* Connection metrics */}
          <div className="border border-gray-900 bg-gray-950/40 backdrop-blur-md rounded-2xl p-6 shadow-lg space-y-4">
            <h2 className="text-sm font-bold text-white uppercase tracking-widest border-b border-gray-900 pb-3.5 mb-2 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              API Connection Details
            </h2>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-gray-900/50 p-3 rounded-xl border border-gray-800/80">
                <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Rate Limit</span>
                <span className="text-xs font-bold text-white font-mono">{service.rateLimit || 100} req/sec</span>
              </div>
              <div className="bg-gray-900/50 p-3 rounded-xl border border-gray-800/80">
                <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Response Type</span>
                <span className="text-xs font-bold text-white font-mono truncate block">
                  {service.supportedContentTypes || 'application/json'}
                </span>
              </div>
              <div className="bg-gray-900/50 p-3 rounded-xl border border-gray-800/80">
                <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Avg Latency</span>
                <span className="text-xs font-bold text-white font-mono">{(service.analytics?.averageLatencyMs || 85)} ms</span>
              </div>
              <div className="bg-gray-900/50 p-3 rounded-xl border border-gray-800/80">
                <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Health Status</span>
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></span>
                  {service.healthStatus || 'HEALTHY'}
                </span>
              </div>
            </div>

            <div className="bg-gray-900/40 border border-gray-800 p-4 rounded-xl space-y-2 mt-2">
              <div className="flex items-center gap-2 text-xs">
                <span className={`px-2 py-0.5 rounded font-extrabold text-[9px] font-mono border uppercase ${
                  service.httpMethod === 'POST'
                    ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400'
                    : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                }`}>
                  {service.httpMethod || 'POST'}
                </span>
                <span className="text-xs font-mono text-gray-300 break-all select-all">{service.endpoint}</span>
              </div>
              <div className="flex justify-between items-center text-[10px] text-gray-500 border-t border-gray-900/60 pt-2.5 mt-2">
                <span>Auth Protocol: <span className="font-bold text-cyan-400 font-mono">{service.authType}</span></span>
                {service.documentationUrl && (
                  <a
                    href={service.documentationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-cyan-400 hover:underline font-semibold"
                  >
                    External API docs ↗
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Documentation markdown guide */}
          <div className="border border-gray-900 bg-gray-950/40 backdrop-blur-md rounded-2xl p-6 shadow-lg">
            <h2 className="text-sm font-bold text-white uppercase tracking-widest border-b border-gray-900 pb-3.5 mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4 text-cyan-400" />
              Integration Documentation Guide
            </h2>
            {service.documentation?.markdown ? (
              <div
                className="prose prose-invert max-w-none text-xs text-gray-300 leading-relaxed space-y-2.5"
                dangerouslySetInnerHTML={{ __html: renderSimpleMarkdown(service.documentation.markdown) }}
              />
            ) : (
              <p className="text-xs text-gray-500 italic">No detailed markdown integration documentation guide supplied.</p>
            )}
          </div>

          {/* Review Summary & Customer reviews */}
          <div className="border border-gray-900 bg-gray-950/40 backdrop-blur-md rounded-2xl p-6 shadow-lg space-y-8">
            <h2 className="text-sm font-bold text-white uppercase tracking-widest border-b border-gray-900 pb-3.5 mb-2 flex items-center gap-2">
              <MessageSquare className="w-4.5 h-4.5 text-cyan-400" />
              Agent Feedback Reviews ({reviewsCount})
            </h2>

            {/* Review aggregations */}
            <div className="grid md:grid-cols-3 gap-6 items-center bg-gray-900/20 border border-gray-900 p-5 rounded-2xl">
              <div className="text-center">
                <span className="text-4xl font-extrabold text-white font-mono">{averageRating}</span>
                <div className="flex justify-center mt-1.5">
                  <RatingComponent rating={averageRating} />
                </div>
                <span className="text-[10px] text-gray-500 font-mono block mt-2">Based on {reviewsCount} review(s)</span>
              </div>

              <div className="md:col-span-2 space-y-2">
                {distribution.map(({ stars, count, percentage }) => (
                  <div key={stars} className="flex items-center gap-3 text-xs">
                    <span className="text-gray-400 font-mono w-3 text-right">{stars}</span>
                    <Star className="w-3.5 h-3.5 text-gray-600 fill-gray-600 flex-shrink-0" />
                    <div className="flex-grow h-2 bg-gray-900 rounded-full overflow-hidden">
                      <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${percentage}%` }}></div>
                    </div>
                    <span className="text-[10px] text-gray-500 font-mono w-6 text-right">({count})</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Review submission Form */}
            {user ? (
              <form onSubmit={handleReviewSubmit} className="space-y-4 border-t border-gray-900/60 pt-6">
                <h3 className="text-xs font-bold text-white uppercase tracking-widest">Post a Review</h3>

                {reviewError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-medium rounded-xl">
                    {reviewError}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="block text-[9px] font-bold text-gray-500 uppercase tracking-wider">Rating Score</label>
                    <select
                      value={reviewRating}
                      onChange={(e) => setReviewRating(parseInt(e.target.value, 10))}
                      className="w-full p-2.5 bg-gray-900 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400"
                    >
                      {[5, 4, 3, 2, 1].map((val) => (
                        <option key={val} value={val}>
                          {val} Star{val > 1 ? 's' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="block text-[9px] font-bold text-gray-500 uppercase tracking-wider">Review Title</label>
                    <input
                      type="text"
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      placeholder="e.g. Fast response, great schemas"
                      className="w-full p-2.5 bg-gray-900 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-gray-500 uppercase tracking-wider">Detailed Comment</label>
                  <textarea
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Describe your machine invocation experience..."
                    className="w-full p-3 bg-gray-900 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="px-5 py-2.5 bg-cyan-400 hover:bg-cyan-300 text-gray-950 text-xs font-bold rounded-xl transition-all cursor-pointer shadow-lg shadow-cyan-400/5 active:scale-[0.98]"
                >
                  {reviewSubmitting ? 'Posting Review...' : 'Submit Review'}
                </button>
              </form>
            ) : (
              <div className="border border-dashed border-gray-850 p-6 rounded-2xl text-center text-gray-500 text-xs">
                You must{' '}
                <Link href="/login" className="text-cyan-400 font-bold hover:underline">
                  sign in
                </Link>{' '}
                as an authenticated Agent to leave feedback.
              </div>
            )}

            {/* List reviews */}
            <div className="space-y-4 border-t border-gray-900/60 pt-6">
              {reviews.length > 0 ? (
                reviews.map((rev: any) => <ReviewCard key={rev.id} review={rev} />)
              ) : (
                <p className="text-xs text-gray-500 italic text-center py-4">No reviews have been posted for this service yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Interactive Sandbox Console */}
        <div className="lg:col-span-1 space-y-6">
          <div className="border border-gray-900 bg-gray-950/60 backdrop-blur-md rounded-2xl p-6 shadow-xl flex flex-col gap-5 sticky top-24">
            <div className="flex justify-between items-center pb-3.5 border-b border-gray-900">
              <h2 className="text-sm font-bold text-white uppercase tracking-widest flex items-center gap-2">
                <Terminal className="w-4.5 h-4.5 text-cyan-400" />
                API Sandbox Console
              </h2>
              <span className="text-[9px] font-bold text-cyan-400 bg-cyan-950/40 border border-cyan-500/20 px-1.5 py-0.5 rounded uppercase tracking-wider font-mono">
                Mock Playground
              </span>
            </div>

            <div>
              <label className="block text-[9px] font-bold text-gray-500 uppercase tracking-widest mb-1.5 font-mono">
                Request Payload Body (JSON)
              </label>
              <textarea
                rows={5}
                value={sandboxRequest}
                onChange={(e) => setSandboxRequest(e.target.value)}
                className="w-full p-3 bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-xs font-mono text-cyan-300 resize-none"
              />
            </div>

            <button
              onClick={handleSandboxInvoke}
              disabled={sandboxLoading}
              className={`w-full py-3 text-xs font-bold text-gray-950 bg-cyan-400 rounded-xl transition-all shadow-[0_0_15px_rgba(34,211,238,0.2)] hover:bg-cyan-300 active:scale-[0.98] flex items-center justify-center gap-1.5 cursor-pointer ${
                sandboxLoading ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-gray-950" />
              {sandboxLoading ? 'Invoking Endpoint...' : 'Invoke Sandbox Call'}
            </button>

            {/* Response Console */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-[9px] font-bold text-gray-500 uppercase tracking-widest font-mono">
                  Response Console
                </label>
                {latency !== null && (
                  <div className="flex gap-2 text-[9px] font-mono">
                    <span className="text-emerald-400 font-bold">Status: {statusCode} OK</span>
                    <span className="text-gray-400">Time: {latency}ms</span>
                  </div>
                )}
              </div>
              <div className="w-full min-h-[120px] p-3 bg-gray-900/60 border border-gray-850 rounded-xl text-xs font-mono text-gray-400 overflow-x-auto whitespace-pre">
                {sandboxLoading ? (
                  <span className="text-gray-500 animate-pulse block">Sending headers... waiting for response stream...</span>
                ) : (
                  sandboxResponse || <span className="text-gray-600 italic">No response generated. Invoke Sandbox to inspect.</span>
                )}
              </div>
            </div>

            <div className="flex gap-2 items-start border-t border-gray-900/60 pt-4 mt-1 bg-gray-900/10 p-2.5 rounded-xl text-[10px] text-gray-500 leading-relaxed">
              <HelpCircle className="w-4 h-4 text-cyan-400/80 flex-shrink-0" />
              <span>
                Sandbox invocations are executed inside a secure local sandbox simulator. No actual gas or ALGO tokens are burned.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
