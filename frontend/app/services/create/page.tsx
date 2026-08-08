'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { apiGet, apiPost } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { ShieldAlert, Plus, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function CreateService() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  // Form State
  const [name, setName] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [detailedDescription, setDetailedDescription] = useState('');
  const [endpoint, setEndpoint] = useState('');
  const [httpMethod, setHttpMethod] = useState<'GET' | 'POST' | 'PUT' | 'DELETE'>('POST');
  const [authType, setAuthType] = useState<'API_KEY' | 'FREE'>('API_KEY');
  const [price, setPrice] = useState('');
  const [pricingModel, setPricingModel] = useState<'PER_CALL' | 'SUBSCRIPTION'>('PER_CALL');
  const [version, setVersion] = useState('1.0.0');
  const [rateLimit, setRateLimit] = useState('100');
  const [supportedContentTypes, setSupportedContentTypes] = useState('application/json');
  const [sampleRequest, setSampleRequest] = useState('');
  const [sampleResponse, setSampleResponse] = useState('');
  const [documentationUrl, setDocumentationUrl] = useState('');
  const [markdown, setMarkdown] = useState('');
  const [openapiSpec, setOpenapiSpec] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tagsInput, setTagsInput] = useState('');

  // Metadata lists
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<any>({});

  // Fetch Categories
  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res = await apiGet('/categories');
        if (res.status === 'success') {
          setCategories(res.data.categories);
          if (res.data.categories.length > 0) {
            setCategoryId(res.data.categories[0].id);
          }
        }
      } catch (err) {
        console.error('Error fetching categories', err);
      }
    };
    fetchCats();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    // Basic Validation checks
    if (!name || name.length < 3) {
      setFieldErrors((prev: any) => ({ ...prev, name: 'Service name must be at least 3 characters' }));
      return;
    }
    if (!shortDescription || shortDescription.length < 5 || shortDescription.length > 150) {
      setFieldErrors((prev: any) => ({ ...prev, shortDescription: 'Short description must be between 5 and 150 characters' }));
      return;
    }
    if (!detailedDescription || detailedDescription.length < 10) {
      setFieldErrors((prev: any) => ({ ...prev, detailedDescription: 'Detailed description must be at least 10 characters' }));
      return;
    }
    if (!endpoint.startsWith('http://') && !endpoint.startsWith('https://')) {
      setFieldErrors((prev: any) => ({ ...prev, endpoint: 'Endpoint must be a valid HTTP/HTTPS URL' }));
      return;
    }
    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum < 0) {
      setFieldErrors((prev: any) => ({ ...prev, price: 'Price must be a valid non-negative number' }));
      return;
    }
    const rateLimitInt = parseInt(rateLimit, 10);
    if (isNaN(rateLimitInt) || rateLimitInt <= 0) {
      setFieldErrors((prev: any) => ({ ...prev, rateLimit: 'Rate limit must be a positive integer' }));
      return;
    }
    if (!version.match(/^\d+\.\d+\.\d+$/)) {
      setFieldErrors((prev: any) => ({ ...prev, version: 'Version must follow semantic format x.y.z' }));
      return;
    }

    setLoading(true);

    // Convert tags comma input to string array
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    // Convert price to microAlgos
    const microAlgos = Math.round(priceNum * 1000000);

    const payload = {
      name,
      shortDescription,
      detailedDescription,
      endpoint,
      httpMethod,
      authType,
      price: microAlgos.toString(), // Send as string representation of BigInt
      pricingModel,
      version,
      rateLimit: rateLimitInt,
      supportedContentTypes,
      sampleRequest: sampleRequest || undefined,
      sampleResponse: sampleResponse || undefined,
      documentationUrl: documentationUrl || undefined,
      markdown: markdown || undefined,
      openapiSpec: openapiSpec || undefined,
      categoryId,
      tags,
      status: 'DRAFT', // Always create as DRAFT
      visibility: 'PUBLIC',
    };

    try {
      const res = await apiPost('/services', payload);
      if (res.status === 'success') {
        router.push('/dashboard');
      }
    } catch (err: any) {
      if (err.details) {
        setFieldErrors(err.details);
      } else {
        setError(err.message || 'Failed to register the service. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex-grow flex items-center justify-center py-24 text-gray-400 font-mono text-xs animate-pulse">
        Verifying user credentials...
      </div>
    );
  }

  // Route protection - must be PROVIDER or ADMIN
  if (!user || (user.role !== 'PROVIDER' && user.role !== 'ADMIN')) {
    return (
      <div className="flex-grow flex items-center justify-center p-6 py-24">
        <div className="max-w-md w-full border border-gray-900 bg-gray-950 p-8 rounded-2xl text-center">
          <ShieldAlert className="w-12 h-12 text-rose-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Access Restricted</h2>
          <p className="text-xs text-gray-400 leading-relaxed mb-6">
            Only registered Service Providers can publish and manage AI services on the registry catalog.
          </p>
          <Link
            href="/login"
            className="px-5 py-2.5 bg-cyan-400 text-gray-950 text-xs font-bold rounded-xl hover:bg-cyan-300 transition-all"
          >
            Sign in as Provider
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-grow max-w-4xl mx-auto w-full px-6 py-12">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-cyan-400 transition-colors font-semibold mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white">Register New AI Service</h1>
          <p className="text-xs text-gray-400 mt-1">Submit configuration parameters for autonomous discovery.</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic specifications section */}
        <div className="border border-gray-900 bg-gray-950/40 p-6 rounded-2xl space-y-4">
          <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-widest border-b border-gray-900 pb-2">
            1. Basic Specifications
          </h3>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                Service Name / Title
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Translation Core API"
                className="w-full px-3.5 py-2 text-sm bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all"
              />
              {fieldErrors.name && (
                <span className="text-[10px] text-rose-400 font-medium block mt-1">{fieldErrors.name}</span>
              )}
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all cursor-pointer"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id} className="bg-gray-950">
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
              Short Description (Max 150 chars)
            </label>
            <input
              type="text"
              required
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="High throughput semantic text parser and translator converter."
              maxLength={150}
              className="w-full px-3.5 py-2 text-sm bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all"
            />
            {fieldErrors.shortDescription && (
              <span className="text-[10px] text-rose-400 font-medium block mt-1">{fieldErrors.shortDescription}</span>
            )}
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
              Detailed Description
            </label>
            <textarea
              required
              rows={4}
              value={detailedDescription}
              onChange={(e) => setDetailedDescription(e.target.value)}
              placeholder="Provide a comprehensive specification explaining what your AI Service accomplishes, features, and target users."
              className="w-full px-3.5 py-2 text-sm bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all resize-none"
            />
            {fieldErrors.detailedDescription && (
              <span className="text-[10px] text-rose-400 font-medium block mt-1">{fieldErrors.detailedDescription}</span>
            )}
          </div>
        </div>

        {/* API connection parameters section */}
        <div className="border border-gray-900 bg-gray-950/40 p-6 rounded-2xl space-y-4">
          <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-widest border-b border-gray-900 pb-2">
            2. API Connection Parameters
          </h3>

          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                Endpoint URL
              </label>
              <input
                type="url"
                required
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                placeholder="https://api.domain.com/v1/translate"
                className="w-full px-3.5 py-2 text-sm bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all font-mono text-xs"
              />
              {fieldErrors.endpoint && (
                <span className="text-[10px] text-rose-400 font-medium block mt-1">{fieldErrors.endpoint}</span>
              )}
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                HTTP Method
              </label>
              <select
                value={httpMethod}
                onChange={(e: any) => setHttpMethod(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all cursor-pointer"
              >
                <option value="POST" className="bg-gray-950">POST</option>
                <option value="GET" className="bg-gray-950">GET</option>
                <option value="PUT" className="bg-gray-950">PUT</option>
                <option value="DELETE" className="bg-gray-950">DELETE</option>
              </select>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                Authentication Type
              </label>
              <select
                value={authType}
                onChange={(e: any) => setAuthType(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all cursor-pointer"
              >
                <option value="API_KEY" className="bg-gray-950">API Key Header</option>
                <option value="FREE" className="bg-gray-950">No Auth (Free)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                Semantic Version
              </label>
              <input
                type="text"
                required
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="1.0.0"
                className="w-full px-3.5 py-2 text-sm bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all font-mono"
              />
              {fieldErrors.version && (
                <span className="text-[10px] text-rose-400 font-medium block mt-1">{fieldErrors.version}</span>
              )}
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                Rate Limit (req/sec)
              </label>
              <input
                type="number"
                min="1"
                required
                value={rateLimit}
                onChange={(e) => setRateLimit(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all font-mono"
              />
              {fieldErrors.rateLimit && (
                <span className="text-[10px] text-rose-400 font-medium block mt-1">{fieldErrors.rateLimit}</span>
              )}
            </div>
          </div>
        </div>

        {/* Pricing structure & details section */}
        <div className="border border-gray-900 bg-gray-950/40 p-6 rounded-2xl space-y-4">
          <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-widest border-b border-gray-900 pb-2">
            3. Pricing Structure & Metadata
          </h3>

          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                Pricing Model
              </label>
              <select
                value={pricingModel}
                onChange={(e: any) => setPricingModel(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all cursor-pointer"
              >
                <option value="PER_CALL" className="bg-gray-950">Pay Per Call (Call stake)</option>
                <option value="SUBSCRIPTION" className="bg-gray-950">Subscription (Epoch-based)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                Price (ALGO)
              </label>
              <input
                type="number"
                step="0.000001"
                min="0"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 0.05"
                className="w-full px-3.5 py-2 text-sm bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all font-mono"
              />
              {fieldErrors.price && (
                <span className="text-[10px] text-rose-400 font-medium block mt-1">{fieldErrors.price}</span>
              )}
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                Tags (Comma-separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="e.g. translation, nlp, agent"
                className="w-full px-3.5 py-2 text-sm bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all"
              />
            </div>
          </div>
        </div>

        {/* Documentation details section */}
        <div className="border border-gray-900 bg-gray-950/40 p-6 rounded-2xl space-y-4">
          <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-widest border-b border-gray-900 pb-2">
            4. Sandbox & Markdown Documentation
          </h3>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                Sample Request JSON Payload
              </label>
              <textarea
                rows={3}
                value={sampleRequest}
                onChange={(e) => setSampleRequest(e.target.value)}
                placeholder='{ "text": "Hello world", "target": "es" }'
                className="w-full px-3.5 py-2 text-xs bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all font-mono resize-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                Sample Response JSON Payload
              </label>
              <textarea
                rows={3}
                value={sampleResponse}
                onChange={(e) => setSampleResponse(e.target.value)}
                placeholder='{ "translated": "Hola mundo", "status": 200 }'
                className="w-full px-3.5 py-2 text-xs bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all font-mono resize-none"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                External Documentation URL
              </label>
              <input
                type="url"
                value={documentationUrl}
                onChange={(e) => setDocumentationUrl(e.target.value)}
                placeholder="https://docs.yourservice.com"
                className="w-full px-3.5 py-2 text-sm bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                OpenAPI Spec (JSON text or URL)
              </label>
              <input
                type="text"
                value={openapiSpec}
                onChange={(e) => setOpenapiSpec(e.target.value)}
                placeholder='{"openapi": "3.0.0", "info": ...}'
                className="w-full px-3.5 py-2 text-sm bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
              Markdown Documentation Guide
            </label>
            <textarea
              rows={6}
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              placeholder="# Quick Start Guide&#10;&#10;Explain here step-by-step how to call your service, configure authentication keys, and parse replies."
              className="w-full px-3.5 py-2 text-sm bg-gray-900 border border-gray-800 rounded-xl focus:outline-none focus:border-cyan-400 text-white transition-all resize-none font-mono"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`w-full py-4 text-sm font-bold text-gray-950 bg-cyan-400 rounded-xl transition-all shadow-[0_0_20px_rgba(34,211,238,0.25)] hover:bg-cyan-300 active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer ${
            loading ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          <Plus className="w-4 h-4" />
          {loading ? 'Registering Service...' : 'Register AI Service (Draft)'}
        </button>
      </form>
    </div>
  );
}
