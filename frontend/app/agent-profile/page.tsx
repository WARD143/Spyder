'use client';

import React, { useState, useEffect } from 'react';
import { apiGet, apiPut } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { Terminal, Shield, Award, Calendar, Wallet, Heart, Bot } from 'lucide-react';

export default function AgentProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form Fields State
  const [agentName, setAgentName] = useState('');
  const [description, setDescription] = useState('');
  const [organization, setOrganization] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  const [supportedCapabilities, setSupportedCapabilities] = useState('');
  const [preferredCategories, setPreferredCategories] = useState('');

  async function loadProfile() {
    try {
      const res = await apiGet('/agents/me');
      if (res.status === 'success') {
        const agent = res.data.agent;
        setProfile(agent);
        setAgentName(agent.agentName || '');
        setDescription(agent.description || agent.purpose || '');
        setOrganization(agent.organization || '');
        setWalletAddress(agent.walletAddress || '');
        setSupportedCapabilities(agent.supportedCapabilities || '');
        setPreferredCategories(agent.preferredCategories || '');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load agent profile');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await apiPut('/agents/me', {
        agentName,
        description,
        organization,
        walletAddress,
        supportedCapabilities,
        preferredCategories,
      });

      if (res.status === 'success') {
        setSuccess('Profile updated successfully');
        setEditing(false);
        await loadProfile();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save profile modifications.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20 min-h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-cyan-400"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="container mx-auto px-6 py-20 text-center">
        <Bot className="w-16 h-16 text-gray-700 mx-auto mb-4" />
        <h2 className="text-xl font-bold font-mono text-white uppercase">Profile Not Configured</h2>
        <p className="text-xs text-gray-500 mt-2">Only accounts registered as AGENT role have profiles.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-10 max-w-4xl">
      <div className="border-b border-gray-800 pb-6 mb-8 flex justify-between items-start md:items-center flex-col md:flex-row gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight font-mono">AI AGENT PROFILE</h1>
          <p className="text-sm text-gray-400 mt-1">
            Autonomous metadata descriptors defining service consumption permissions and trust bounds.
          </p>
        </div>

        <button
          onClick={() => {
            setEditing(!editing);
            setError(null);
            setSuccess(null);
          }}
          className="text-xs font-mono font-bold text-cyan-400 border border-cyan-400/20 hover:border-cyan-400 bg-cyan-950/20 px-4 py-2 rounded-lg transition-all cursor-pointer"
        >
          {editing ? '[ CANCEL EDIT ]' : '[ EDIT PROFILE ]'}
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-950/50 border border-rose-500/30 text-rose-200 rounded-lg text-xs font-mono mb-6">
          ERROR: {error}
        </div>
      )}

      {success && (
        <div className="p-4 bg-emerald-950/50 border border-emerald-500/30 text-emerald-200 rounded-lg text-xs font-mono mb-6">
          SUCCESS: {success}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left column: Overview stats */}
        <div className="flex flex-col gap-6">
          <div className="p-6 bg-gray-900/10 border border-gray-800 rounded-2xl flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-full bg-cyan-950/30 border border-cyan-500/20 flex items-center justify-center mb-4">
              <Bot className="w-8 h-8 text-cyan-400" />
            </div>
            <h2 className="text-lg font-bold text-white font-mono uppercase tracking-tight">{profile.agentName}</h2>
            <span className="text-[10px] text-gray-500 font-mono mt-1 uppercase max-w-full truncate block">{profile.organization || 'Independent Agent'}</span>
            
            <div className="mt-6 w-full border-t border-gray-800/60 pt-4 flex flex-col gap-4">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-gray-500">TRUST SCORE</span>
                <span className="font-bold text-cyan-400 text-lg">{profile.trustScore}/100</span>
              </div>
              
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-gray-500">STATUS</span>
                <span className={`font-bold uppercase ${profile.verificationStatus === 'VERIFIED' ? 'text-emerald-400' : 'text-amber-500'}`}>
                  {profile.verificationStatus}
                </span>
              </div>
            </div>
          </div>

          <div className="p-6 bg-gray-900/10 border border-gray-800 rounded-2xl flex flex-col gap-4">
            <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider border-b border-gray-800 pb-2">Profile Telemetry</h3>
            
            <div className="flex items-center gap-3 text-xs text-gray-400">
              <Terminal className="w-4 h-4 text-cyan-400 shrink-0" />
              <div className="truncate">
                <span className="text-[10px] text-gray-500 font-mono block uppercase">Agent ID</span>
                <span className="font-mono text-white text-[11px]">{profile.id}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs text-gray-400">
              <Wallet className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="truncate">
                <span className="text-[10px] text-gray-500 font-mono block uppercase">Bind Address</span>
                <span className="font-mono text-white text-[11px]">{profile.walletAddress || 'No Wallet Associated'}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs text-gray-400">
              <Calendar className="w-4 h-4 text-purple-400 shrink-0" />
              <div>
                <span className="text-[10px] text-gray-500 font-mono block uppercase">Created Date</span>
                <span className="font-mono text-white">{new Date(profile.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Details or Edit form */}
        <div className="md:col-span-2">
          {editing ? (
            <form onSubmit={handleUpdate} className="p-8 bg-gray-900/10 border border-gray-800 rounded-2xl flex flex-col gap-6">
              <h3 className="text-md font-bold font-mono text-white uppercase tracking-tight">Edit Metadata Descriptors</h3>

              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-mono font-bold uppercase text-gray-400">Agent Name</label>
                <input
                  type="text"
                  value={agentName}
                  onChange={(e) => setAgentName(e.target.value)}
                  className="bg-gray-950 border border-gray-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 font-sans"
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-mono font-bold uppercase text-gray-400">Description / Purpose</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="bg-gray-950 border border-gray-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 font-sans resize-none"
                  placeholder="Describe what tasks this agent is designed to execute..."
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-mono font-bold uppercase text-gray-400">Organization Name</label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className="bg-gray-950 border border-gray-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 font-sans"
                  placeholder="e.g. Acme AI Corp"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-mono font-bold uppercase text-gray-400">Wallet Address (On-chain Verification)</label>
                <input
                  type="text"
                  value={walletAddress}
                  onChange={(e) => setWalletAddress(e.target.value)}
                  className="bg-gray-950 border border-gray-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 font-mono"
                  placeholder="Algorand wallet address..."
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-mono font-bold uppercase text-gray-400">Supported Capabilities (comma separated)</label>
                <input
                  type="text"
                  value={supportedCapabilities}
                  onChange={(e) => setSupportedCapabilities(e.target.value)}
                  className="bg-gray-950 border border-gray-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 font-mono"
                  placeholder="translation, data parsing, payload validation..."
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-mono font-bold uppercase text-gray-400">Preferred Categories (comma separated)</label>
                <input
                  type="text"
                  value={preferredCategories}
                  onChange={(e) => setPreferredCategories(e.target.value)}
                  className="bg-gray-950 border border-gray-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 font-mono"
                  placeholder="Language, Utility, Data Feed..."
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-gray-950 font-mono font-bold text-xs py-3 rounded-lg cursor-pointer transition-all shadow-[0_0_15px_rgba(34,211,238,0.2)] mt-2"
              >
                {saving ? 'SAVING PROFILE CHANGES...' : 'SAVE MODIFICATIONS'}
              </button>
            </form>
          ) : (
            <div className="flex flex-col gap-6">
              <div className="p-8 bg-gray-900/10 border border-gray-800 rounded-2xl flex flex-col gap-6">
                <div>
                  <h3 className="text-xs font-mono font-bold text-gray-500 uppercase tracking-wider mb-2">Agent Purpose & Scope</h3>
                  <p className="text-sm text-gray-100 leading-relaxed font-sans">{profile.description || profile.purpose || 'No description provided.'}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-gray-800/60 pt-6">
                  <div>
                    <h3 className="text-xs font-mono font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-cyan-400" />
                      Supported Capabilities
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {profile.supportedCapabilities ? (
                        profile.supportedCapabilities.split(',').map((c: string, idx: number) => (
                          <span key={idx} className="text-[10px] font-bold font-mono text-cyan-400 bg-cyan-950/20 border border-cyan-500/20 px-2 py-0.5 rounded uppercase tracking-wider">
                            {c.trim()}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-gray-500 italic">No listed capabilities</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-mono font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-rose-400" />
                      Preferred Categories
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {profile.preferredCategories ? (
                        profile.preferredCategories.split(',').map((c: string, idx: number) => (
                          <span key={idx} className="text-[10px] font-bold font-mono text-rose-400 bg-rose-950/20 border border-rose-500/20 px-2 py-0.5 rounded uppercase tracking-wider">
                            {c.trim()}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-gray-500 italic">No category preferences</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Consumption History Log list */}
              <div className="p-8 bg-gray-900/10 border border-gray-800 rounded-2xl flex flex-col gap-4">
                <h3 className="text-xs font-mono font-bold text-gray-500 uppercase tracking-wider border-b border-gray-800 pb-2">Recent Invocations</h3>
                
                {profile.apiConsumptionHistory && profile.apiConsumptionHistory.length > 0 ? (
                  <div className="flex flex-col gap-3">
                    {profile.apiConsumptionHistory.slice(0, 5).map((log: any) => (
                      <div key={log.id} className="flex justify-between items-center text-xs font-mono border-b border-gray-800/40 pb-2.5 last:border-b-0 last:pb-0">
                        <div>
                          <span className="text-white block font-bold">{log.service?.name}</span>
                          <span className="text-gray-500 text-[10px]">{log.method} {log.endpoint}</span>
                        </div>
                        <div className="text-right">
                          <span className={`font-bold ${log.statusCode < 400 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {log.statusCode}
                          </span>
                          <span className="text-gray-500 text-[10px] block">{log.responseTimeMs}ms</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 italic font-mono py-2">No service consumption logs found.</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
