'use client';

import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return; // Prevent double submit
    setLoading(true);
    setError('');

    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-grow flex items-center justify-center py-12 px-4 relative">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[200px] bg-cyan-500/5 blur-[80px] rounded-full pointer-events-none"></div>

      <div className="max-w-md w-full border border-gray-900 bg-gray-950/80 p-8 rounded-xl shadow-lg relative z-10">
        <h2 className="text-xl font-bold text-white text-center mb-6">Welcome Back</h2>
        
        {error && (
          <div className="border border-red-500/10 bg-red-500/5 p-3 rounded-lg text-xs text-red-400 mb-4 text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-mono">
              Email Address
            </label>
            <input
              type="email"
              className="w-full px-4 py-2 text-sm bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400 transition-colors"
              placeholder="provider@aether.registry"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-mono">
              Password
            </label>
            <input
              type="password"
              className="w-full px-4 py-2 text-sm bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400 transition-colors"
              placeholder="ProviderPass123!"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-sm font-bold text-gray-955 bg-cyan-400 rounded-lg hover:bg-cyan-300 transition-all font-mono shadow-[0_0_12px_rgba(34,211,238,0.2)] disabled:opacity-50 border-cyan-400 text-gray-950"
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-gray-500 mt-6">
          Use the seed email <code className="text-cyan-400 font-mono">provider@aether.registry</code> and password <code className="text-cyan-400 font-mono">ProviderPass123!</code> to log in.
        </p>
      </div>
    </div>
  );
}
