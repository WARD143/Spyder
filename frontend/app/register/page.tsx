'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

type RoleName = 'PROVIDER' | 'AGENT' | 'GUEST';

export default function Register() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleName, setRoleName] = useState<RoleName>('PROVIDER');
  const [companyName, setCompanyName] = useState('');
  const [website, setWebsite] = useState('');
  const [agentName, setAgentName] = useState('');
  const [purpose, setPurpose] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const payload: Record<string, string | undefined> = {
        email,
        password,
        roleName,
      };

      if (roleName === 'PROVIDER') {
        payload.companyName = companyName || undefined;
        payload.website = website || undefined;
      } else if (roleName === 'AGENT') {
        payload.agentName = agentName || undefined;
        payload.purpose = purpose || undefined;
      }

      const res = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.status === 'success') {
        setSuccess(true);
        setTimeout(() => {
          router.push('/login');
        }, 1500);
      } else {
        setError(data.message || 'Registration failed');
      }
    } catch {
      setError('Connection refused. Is backend server listening on port 5000?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-grow flex items-center justify-center py-12 px-4 relative">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[200px] bg-cyan-500/5 blur-[80px] rounded-full pointer-events-none"></div>

      <div className="max-w-md w-full border border-gray-900 bg-gray-950/80 p-8 rounded-xl shadow-lg relative z-10">
        <h2 className="text-xl font-bold text-white text-center mb-6">Create Account</h2>
        
        {error && (
          <div className="border border-red-500/10 bg-red-500/5 p-3 rounded-lg text-xs text-red-400 mb-4 text-center">
            {error}
          </div>
        )}

        {success && (
          <div className="border border-emerald-500/10 bg-emerald-500/5 p-3 rounded-lg text-xs text-emerald-400 mb-4 text-center">
            Registration successful! Redirecting to login...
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
              placeholder="name@company.com"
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
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-mono">
              Platform Role
            </label>
            <select
              value={roleName}
              onChange={(e) => setRoleName(e.target.value as RoleName)}
              className="w-full px-4 py-2 text-sm bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="PROVIDER">Service Provider</option>
              <option value="AGENT">AI Agent Profile</option>
              <option value="GUEST">General Developer / Guest</option>
            </select>
          </div>

          {/* Conditional provider details */}
          {roleName === 'PROVIDER' && (
            <div className="space-y-4 border-t border-gray-900 pt-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-mono">
                  Company Name
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2 text-sm bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400"
                  placeholder="Aether Systems"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-mono">
                  Website URL
                </label>
                <input
                  type="url"
                  className="w-full px-4 py-2 text-sm bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400"
                  placeholder="https://aether.systems"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Conditional agent details */}
          {roleName === 'AGENT' && (
            <div className="space-y-4 border-t border-gray-900 pt-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-mono">
                  Agent Name
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2 text-sm bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400"
                  placeholder="TranslationBot"
                  value={agentName}
                  onChange={(e) => setAgentName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-mono">
                  Primary Purpose
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2 text-sm bg-gray-900 border border-gray-800 rounded-lg text-white focus:outline-none focus:border-cyan-400"
                  placeholder="Translates semantic objects"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                />
              </div>
            </div>
          )}
          
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-sm font-bold text-gray-955 bg-cyan-400 rounded-lg hover:bg-cyan-300 transition-all font-mono shadow-[0_0_12px_rgba(34,211,238,0.2)] disabled:opacity-50 border-cyan-400 text-gray-950"
          >
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <p className="text-center text-xs text-gray-400 mt-6">
          Already have an account?{' '}
          <Link href="/login" className="text-cyan-400 hover:text-cyan-300 font-semibold transition-colors">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
