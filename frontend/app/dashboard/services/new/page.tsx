'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Category {
  id: string;
  name: string;
}

export default function NewService() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form Fields
  const [name, setName] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [detailedDescription, setDetailedDescription] = useState('');
  const [endpoint, setEndpoint] = useState('');
  const [price, setPrice] = useState('10'); // Defaults to 10 ALGO
  const [pricingModel, setPricingModel] = useState('PER_CALL');
  const [httpMethod, setHttpMethod] = useState('POST');
  const [authType, setAuthType] = useState('API_KEY');
  const [version, setVersion] = useState('1.0.0');
  const [rateLimit, setRateLimit] = useState(100);
  const [supportedContentTypes, setSupportedContentTypes] = useState('application/json');
  const [sampleRequest] = useState('');
  const [sampleResponse] = useState('');
  const [documentationUrl] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tagsInput, setTagsInput] = useState('translation, nlp');
  const [markdown, setMarkdown] = useState('');
  const [openapiSpec] = useState('');

  useEffect(() => {
    async function loadCategories() {
      try {
        const res = await fetch('http://localhost:5000/api/categories');
        const data = await res.json();
        if (data.status === 'success') {
          setCategories(data.data.categories);
          if (data.data.categories.length > 0) {
            setCategoryId(data.data.categories[0].id);
          }
        }
      } catch {
        console.error('Failed to load categories');
      }
    }
    loadCategories();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

      // Convert price from ALGO to microAlgos (Multiply by 10^6)
      const microAlgoPrice = (parseFloat(price) * 1000000).toString();

      const body = {
        name,
        shortDescription,
        detailedDescription,
        endpoint,
        price: microAlgoPrice,
        pricingModel,
        httpMethod,
        authType,
        version,
        rateLimit: Number(rateLimit),
        supportedContentTypes,
        sampleRequest: sampleRequest || undefined,
        sampleResponse: sampleResponse || undefined,
        documentationUrl: documentationUrl || undefined,
        categoryId,
        tags,
        markdown: markdown || undefined,
        openapiSpec: openapiSpec || undefined,
      };

      const res = await fetch('http://localhost:5000/api/services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (data.status === 'success') {
        router.push('/dashboard/services');
      } else {
        setError(data.message || 'Validation or DB operation failed');
      }
    } catch {
      setError('Failed to query API server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-grow max-w-4xl mx-auto w-full px-6 py-12 flex flex-col gap-6">
      <div className="flex justify-between items-center border-b border-gray-900 pb-6 mb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Register AI Service</h1>
          <p className="text-sm text-gray-400"> Scaffolds a new API endpoint inside the commerce directory registry.</p>
        </div>
        <Link href="/dashboard/services" className="text-xs text-gray-400 hover:text-cyan-400 font-mono">
          Cancel
        </Link>
      </div>

      {error && (
        <div className="border border-red-500/10 bg-red-500/5 p-4 rounded-lg text-sm text-red-400">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 text-sm text-gray-300">
        <div className="grid md:grid-cols-2 gap-6">
          {/* Service Name */}
          <div>
            <label className="block text-xs font-semibold text-gray-450 uppercase tracking-wider mb-2 font-mono text-gray-450">
              Service Name
            </label>
            <input
              type="text"
              required
              placeholder="Translation Core API"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-gray-450 uppercase tracking-wider mb-2 font-mono">
              Taxonomy Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Short Description */}
        <div>
          <label className="block text-xs font-semibold text-gray-450 uppercase tracking-wider mb-2 font-mono">
            Short Description (Catalog Preview)
          </label>
          <input
            type="text"
            required
            placeholder="Lossless text translation converter."
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400"
          />
        </div>

        {/* Detailed Description */}
        <div>
          <label className="block text-xs font-semibold text-gray-450 uppercase tracking-wider mb-2 font-mono">
            Detailed Description (Markdown Supported)
          </label>
          <textarea
            required
            rows={5}
            placeholder="Describe the full parameters, API scope, and behavior..."
            value={detailedDescription}
            onChange={(e) => setDetailedDescription(e.target.value)}
            className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400 font-mono text-xs resize-none"
          />
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Endpoint URL */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-450 uppercase tracking-wider mb-2 font-mono">
              Endpoint Base URL
            </label>
            <input
              type="url"
              required
              placeholder="https://api.yourservice.com/v1"
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          {/* HTTP Method */}
          <div>
            <label className="block text-xs font-semibold text-gray-450 uppercase tracking-wider mb-2 font-mono">
              HTTP Method
            </label>
            <select
              value={httpMethod}
              onChange={(e) => setHttpMethod(e.target.value)}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400 font-mono"
            >
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
            </select>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Price */}
          <div>
            <label className="block text-xs font-semibold text-gray-450 uppercase tracking-wider mb-2 font-mono">
              Price (ALGO)
            </label>
            <input
              type="number"
              required
              step="0.000001"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400 font-mono"
            />
          </div>

          {/* Pricing Model */}
          <div>
            <label className="block text-xs font-semibold text-gray-455 uppercase tracking-wider mb-2 font-mono">
              Pricing Model
            </label>
            <select
              value={pricingModel}
              onChange={(e) => setPricingModel(e.target.value)}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="PER_CALL">Pay-per-Call</option>
              <option value="SUBSCRIPTION">Subscription</option>
            </select>
          </div>

          {/* Auth Type */}
          <div>
            <label className="block text-xs font-semibold text-gray-455 uppercase tracking-wider mb-2 font-mono">
              Security Auth
            </label>
            <select
              value={authType}
              onChange={(e) => setAuthType(e.target.value)}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="API_KEY">API Key</option>
              <option value="FREE">Free Access</option>
            </select>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Version */}
          <div>
            <label className="block text-xs font-semibold text-gray-455 uppercase tracking-wider mb-2 font-mono">
              Semantic Version
            </label>
            <input
              type="text"
              required
              placeholder="1.0.0"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400 font-mono"
            />
          </div>

          {/* Rate Limit */}
          <div>
            <label className="block text-xs font-semibold text-gray-455 uppercase tracking-wider mb-2 font-mono">
              Rate Limit (req/min)
            </label>
            <input
              type="number"
              required
              value={rateLimit}
              onChange={(e) => setRateLimit(Number(e.target.value))}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400 font-mono"
            />
          </div>

          {/* Content Type */}
          <div>
            <label className="block text-xs font-semibold text-gray-455 uppercase tracking-wider mb-2 font-mono">
              Content Type
            </label>
            <input
              type="text"
              required
              value={supportedContentTypes}
              onChange={(e) => setSupportedContentTypes(e.target.value)}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400 font-mono"
            />
          </div>
        </div>

        {/* Tags input */}
        <div>
          <label className="block text-xs font-semibold text-gray-455 uppercase tracking-wider mb-2 font-mono">
            Tags (Comma-separated)
          </label>
          <input
            type="text"
            placeholder="translation, nlp, lookup"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400 font-mono"
          />
        </div>

        {/* Detailed documentation Markdown */}
        <div>
          <label className="block text-xs font-semibold text-gray-455 uppercase tracking-wider mb-2 font-mono">
            API Documentation (Markdown Guide)
          </label>
          <textarea
            rows={5}
            placeholder="# Integration Guide\n\nExplain headers, parameters, code samples..."
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400 font-mono text-xs resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 text-sm font-bold text-gray-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-all font-mono shadow-[0_0_15px_rgba(34,211,238,0.2)] disabled:opacity-50"
        >
          {loading ? 'Creating Service...' : 'Register Service (Saves as Draft)'}
        </button>
      </form>
    </div>
  );
}
