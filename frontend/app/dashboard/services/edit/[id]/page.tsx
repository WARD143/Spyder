'use client';

import React, { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Category {
  id: string;
  name: string;
}

export default function EditService({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');

  // Form Fields
  const [name, setName] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [detailedDescription, setDetailedDescription] = useState('');
  const [endpoint, setEndpoint] = useState('');
  const [price, setPrice] = useState('');
  const [pricingModel, setPricingModel] = useState('PER_CALL');
  const [httpMethod, setHttpMethod] = useState('POST');
  const [authType, setAuthType] = useState('API_KEY');
  const [version, setVersion] = useState('1.0.0');
  const [rateLimit, setRateLimit] = useState(100);
  const [supportedContentTypes, setSupportedContentTypes] = useState('application/json');
  const [sampleRequest, setSampleRequest] = useState('');
  const [sampleResponse, setSampleResponse] = useState('');
  const [documentationUrl, setDocumentationUrl] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [markdown, setMarkdown] = useState('');
  const [openapiSpec, setOpenapiSpec] = useState('');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError('');
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/login');
          return;
        }

        // 1. Fetch categories
        const catRes = await fetch('http://localhost:5000/api/categories');
        const catData = await catRes.json();
        if (catData.status === 'success') {
          setCategories(catData.data.categories);
        }

        // 2. Fetch service details
        const serviceRes = await fetch(`http://localhost:5000/api/services/${id}`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        const serviceData = await serviceRes.json();
        if (serviceData.status === 'success') {
          const s = serviceData.data.service;
          setName(s.name);
          setShortDescription(s.shortDescription);
          setDetailedDescription(s.detailedDescription);
          setEndpoint(s.endpoint);
          setPrice((parseFloat(s.price) / 1000000).toString()); // Convert back to ALGO
          setPricingModel(s.pricingModel);
          setHttpMethod(s.httpMethod);
          setAuthType(s.authType);
          setVersion(s.version);
          setRateLimit(s.rateLimit);
          setSupportedContentTypes(s.supportedContentTypes);
          setSampleRequest(s.sampleRequest || '');
          setSampleResponse(s.sampleResponse || '');
          setDocumentationUrl(s.documentationUrl || '');
          setCategoryId(s.categoryId);
          setTagsInput(s.tags.map((t: { name: string }) => t.name).join(', '));
          setMarkdown(s.documentation?.markdown || '');
          setOpenapiSpec(s.documentation?.openapiSpec || '');
        } else {
          setError(serviceData.message || 'Service not found');
        }
      } catch {
        setError('Failed to query API server.');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError('');

    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

      // Convert price from ALGO to microAlgos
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

      const res = await fetch(`http://localhost:5000/api/services/${id}`, {
        method: 'PATCH',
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
        setError(data.message || 'Update failed');
      }
    } catch {
      setError('Failed to connect to API server.');
    } finally {
      setSubmitLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-grow flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-cyan-500/20 border-t-cyan-400 rounded-full animate-spin"></div>
          <p className="text-gray-500 font-mono text-xs uppercase tracking-widest">Loading Specs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-grow max-w-4xl mx-auto w-full px-6 py-12 flex flex-col gap-6">
      <div className="flex justify-between items-center border-b border-gray-900 pb-6 mb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Edit Service Specifications</h1>
          <p className="text-sm text-gray-400">Modify endpoint parameters and documentation details.</p>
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
            <label className="block text-xs font-semibold text-gray-455 uppercase tracking-wider mb-2 font-mono">
              Service Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-gray-455 uppercase tracking-wider mb-2 font-mono">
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
          <label className="block text-xs font-semibold text-gray-455 uppercase tracking-wider mb-2 font-mono">
            Short Description
          </label>
          <input
            type="text"
            required
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400"
          />
        </div>

        {/* Detailed Description */}
        <div>
          <label className="block text-xs font-semibold text-gray-455 uppercase tracking-wider mb-2 font-mono">
            Detailed Description (Markdown)
          </label>
          <textarea
            required
            rows={5}
            value={detailedDescription}
            onChange={(e) => setDetailedDescription(e.target.value)}
            className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400 font-mono text-xs resize-none"
          />
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Endpoint URL */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-455 uppercase tracking-wider mb-2 font-mono">
              Endpoint Base URL
            </label>
            <input
              type="url"
              required
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400 font-mono text-xs"
            />
          </div>

          {/* HTTP Method */}
          <div>
            <label className="block text-xs font-semibold text-gray-455 uppercase tracking-wider mb-2 font-mono">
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
            <label className="block text-xs font-semibold text-gray-455 uppercase tracking-wider mb-2 font-mono">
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
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            className="w-full px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400 font-mono text-xs resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitLoading}
          className="w-full py-3 text-sm font-bold text-gray-955 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-all font-mono shadow-[0_0_15px_rgba(34,211,238,0.2)] disabled:opacity-50 border-cyan-400"
        >
          {submitLoading ? 'Saving Changes...' : 'Save Configuration changes'}
        </button>
      </form>
    </div>
  );
}
