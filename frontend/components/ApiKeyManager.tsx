import React, { useEffect, useState } from 'react';
import { apiGet } from '../lib/api';
import { Key, Plus, RotateCw, Trash2, Calendar, Shield, Ban, Eye } from 'lucide-react';
import CreateKeyDialog from './CreateKeyDialog';
import RotateKeyDialog from './RotateKeyDialog';
import RevokeConfirmation from './RevokeConfirmation';

interface ApiKeyManagerProps {
  services: any[];
  onKeysUpdated?: () => void;
}

export default function ApiKeyManager({ services = [], onKeysUpdated }: ApiKeyManagerProps) {
  const [keys, setKeys] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Dialog states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  
  const [isRotateOpen, setIsRotateOpen] = useState(false);
  const [rotateKeyId, setRotateKeyId] = useState<string | null>(null);
  const [rotateKeyName, setRotateKeyName] = useState<string | null>(null);

  const [isRevokeOpen, setIsRevokeOpen] = useState(false);
  const [revokeKeyId, setRevokeKeyId] = useState<string | null>(null);
  const [revokeKeyName, setRevokeKeyName] = useState<string | null>(null);

  const fetchKeys = async () => {
    try {
      const res = await apiGet('/apikeys');
      if (res.status === 'success') {
        setKeys(res.data.apiKeys || []);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch API keys.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKeys();
  }, []);

  const handleKeyCreated = () => {
    fetchKeys();
    if (onKeysUpdated) onKeysUpdated();
  };

  const handleKeyRotated = () => {
    fetchKeys();
    if (onKeysUpdated) onKeysUpdated();
  };

  const handleKeyRevoked = () => {
    fetchKeys();
    if (onKeysUpdated) onKeysUpdated();
  };

  const triggerRotate = (id: string, name: string) => {
    setRotateKeyId(id);
    setRotateKeyName(name);
    setIsRotateOpen(true);
  };

  const triggerRevoke = (id: string, name: string) => {
    setRevokeKeyId(id);
    setRevokeKeyName(name);
    setIsRevokeOpen(true);
  };

  const getKeyStatusBadge = (k: any) => {
    if (!k.isActive || k.status === 'REVOKED') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 uppercase tracking-wider font-mono">
          <Ban className="w-2.5 h-2.5" /> Revoked
        </span>
      );
    }

    if (k.expiresAt && new Date(k.expiresAt) <= new Date()) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase tracking-wider font-mono">
          Expired
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wider font-mono">
        Active
      </span>
    );
  };

  return (
    <div className="border border-gray-900 bg-gray-950/40 rounded-2xl overflow-hidden shadow-lg">
      <div className="p-6 border-b border-gray-900 bg-gray-950/60 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h3 className="text-base font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Key className="w-4 h-4 text-cyan-400" />
            API Key Management
          </h3>
          <p className="text-[10px] text-gray-500 font-medium mt-0.5">
            Issue credentials to authorize autonomous agent execution calls.
          </p>
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center justify-center gap-1.5 px-4 py-2 bg-cyan-400 hover:bg-cyan-300 text-gray-950 text-xs font-bold rounded-xl transition-all shadow-[0_0_12px_rgba(34,211,238,0.2)] active:scale-[0.98] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Generate Key
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border-b border-rose-500/20 text-rose-400 text-xs font-semibold">
          {error}
        </div>
      )}

      <div className="divide-y divide-gray-900/60">
        {loading ? (
          <div className="p-8 text-center text-xs text-gray-500 animate-pulse font-mono">
            Retrieving database key records...
          </div>
        ) : keys.length > 0 ? (
          keys.map((k) => (
            <div key={k.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:bg-gray-900/10 transition-colors">
              <div className="space-y-2.5 flex-grow">
                {/* Header detail */}
                <div className="flex flex-wrap items-center gap-3">
                  <h4 className="text-xs font-bold text-white leading-none">{k.name}</h4>
                  {getKeyStatusBadge(k)}
                  <span className="text-[9px] text-gray-500 font-mono">Service: {k.serviceName || 'Generic'}</span>
                </div>

                {/* Key value, prefix and scopes */}
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <div className="bg-gray-900 border border-gray-800 px-2.5 py-1 rounded font-mono text-[10px] text-gray-300">
                    {k.displayPrefix}••••••••••••
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-gray-400">
                    <Shield className="w-3.5 h-3.5 text-cyan-400" />
                    <div className="flex gap-1.5 font-mono">
                      {k.scopes.map((s: string) => (
                        <span key={s} className="bg-gray-900 px-1.5 py-0.5 rounded text-[8px] uppercase tracking-wider font-semibold border border-gray-800">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Usage metrics info */}
                <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-[10px] text-gray-500">
                  <span className="flex items-center gap-1 font-medium">
                    <Eye className="w-3.5 h-3.5 text-gray-600" />
                    Usage: <span className="text-gray-300 font-bold font-mono">{k.usageCount}</span> calls
                  </span>
                  {k.lastUsedAt && (
                    <span>
                      Last Call:{' '}
                      <span className="text-gray-400 font-bold">
                        {new Date(k.lastUsedAt).toLocaleString()}
                      </span>
                    </span>
                  )}
                  {k.expiresAt && (
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-gray-600" />
                      Expires:{' '}
                      <span className={new Date(k.expiresAt) <= new Date() ? 'text-rose-400 font-bold' : 'text-gray-400 font-bold'}>
                        {new Date(k.expiresAt).toLocaleDateString()}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              {/* Actions triggers */}
              {k.isActive && k.status === 'ACTIVE' && (
                <div className="flex items-center gap-2 self-end md:self-center">
                  <button
                    onClick={() => triggerRotate(k.id, k.name)}
                    className="p-2 bg-gray-900 border border-gray-800 rounded-xl hover:bg-gray-800 text-gray-400 hover:text-white transition-all cursor-pointer flex items-center justify-center gap-1 text-[10px] font-bold px-3 uppercase tracking-wider"
                    title="Rotate Key value"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    Rotate
                  </button>
                  <button
                    onClick={() => triggerRevoke(k.id, k.name)}
                    className="p-2 bg-gray-900 border border-gray-800 rounded-xl hover:bg-rose-500/10 border-rose-500/10 text-gray-500 hover:text-rose-400 transition-all cursor-pointer flex items-center justify-center gap-1 text-[10px] font-bold px-3 uppercase tracking-wider"
                    title="Revoke Key"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Revoke
                  </button>
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="py-12 text-center text-gray-500">
            <Key className="w-8 h-8 text-gray-700 mx-auto mb-2" />
            <p className="text-xs">No active API keys found.</p>
          </div>
        )}
      </div>

      {/* Generation dialog modal */}
      <CreateKeyDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        services={services}
        onCreated={handleKeyCreated}
      />

      {/* Rotation modal */}
      <RotateKeyDialog
        isOpen={isRotateOpen}
        onClose={handleCloseAndReset}
        keyId={rotateKeyId}
        keyName={rotateKeyName}
        onRotated={handleKeyRotated}
      />

      {/* Revocation modal */}
      <RevokeConfirmation
        isOpen={isRevokeOpen}
        onClose={handleCloseAndReset}
        keyId={revokeKeyId}
        keyName={revokeKeyName}
        onRevoked={handleKeyRevoked}
      />
    </div>
  );

  function handleCloseAndReset() {
    setIsRotateOpen(false);
    setRotateKeyId(null);
    setRotateKeyName(null);
    setIsRevokeOpen(false);
    setRevokeKeyId(null);
    setRevokeKeyName(null);
  }
}
