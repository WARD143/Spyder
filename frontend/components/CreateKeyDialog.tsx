import React, { useState } from 'react';
import { apiPost } from '../lib/api';
import { Copy, Check, Info } from 'lucide-react';

interface CreateKeyDialogProps {
  isOpen: boolean;
  onClose: () => void;
  services: any[];
  onCreated: (newKey: string, record: any) => void;
}

export default function CreateKeyDialog({
  isOpen,
  onClose,
  services,
  onCreated,
}: CreateKeyDialogProps) {
  const [name, setName] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [scopes, setScopes] = useState<string[]>(['READ', 'WRITE', 'INVOKE']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleToggleScope = (scope: string) => {
    if (scopes.includes(scope)) {
      setScopes(scopes.filter((s) => s !== scope));
    } else {
      setScopes([...scopes, scope]);
    }
  };

  const handleCopy = () => {
    if (!generatedKey) return;
    navigator.clipboard.writeText(generatedKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Key name is required');
      return;
    }
    if (!serviceId) {
      setError('Please select a service');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const payload: any = {
        name,
        serviceId,
        scopes,
      };
      if (expiresAt) {
        // Convert local date to ISO
        payload.expiresAt = new Date(expiresAt).toISOString();
      }

      const res = await apiPost('/apikeys', payload);
      if (res.status === 'success') {
        setGeneratedKey(res.data.apiKey);
        onCreated(res.data.apiKey, res.data);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to generate API key');
    } finally {
      setLoading(false);
    }
  };

  const handleResetAndClose = () => {
    setName('');
    setServiceId('');
    setExpiresAt('');
    setScopes(['READ', 'WRITE', 'INVOKE']);
    setGeneratedKey(null);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-gray-950/80 backdrop-blur-sm" onClick={handleResetAndClose}></div>

      {/* Content */}
      <div className="relative w-full max-w-lg border border-gray-800 bg-gray-950 p-8 rounded-2xl shadow-2xl animate-in fade-in zoom-in duration-200">
        {!generatedKey ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <h3 className="text-xl font-bold text-white mb-1">Generate API Key</h3>
              <p className="text-xs text-gray-400">Issue a secure key to authenticate agent requests to your selected service.</p>
            </div>

            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs font-semibold">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Key Display Name</label>
                <input
                  type="text"
                  placeholder="e.g. Summarizer Agent Production Key"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-800 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none transition-colors font-sans"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Target Service</label>
                <select
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-800 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none transition-colors"
                >
                  <option value="">Select an AI service...</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.version})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Expiration Date (Optional)</label>
                  <div className="relative">
                    <input
                      type="datetime-local"
                      value={expiresAt}
                      onChange={(e) => setExpiresAt(e.target.value)}
                      className="w-full bg-gray-900 border border-gray-800 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none transition-colors font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Scopes</label>
                  <div className="space-y-2 mt-1">
                    {['READ', 'WRITE', 'INVOKE', 'ANALYTICS'].map((scope) => (
                      <label key={scope} className="flex items-center gap-2 text-xs text-gray-300 font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={scopes.includes(scope)}
                          onChange={() => handleToggleScope(scope)}
                          className="rounded border-gray-800 text-cyan-400 focus:ring-0 focus:ring-offset-0 bg-gray-900 w-3.5 h-3.5"
                        />
                        <span className="font-mono text-[10px] uppercase tracking-wider">{scope}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-900/60">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white bg-gray-900 border border-gray-800 rounded-xl hover:bg-gray-800 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 text-xs font-bold text-gray-950 bg-cyan-400 hover:bg-cyan-300 rounded-xl transition-all shadow-[0_0_12px_rgba(34,211,238,0.2)] disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Generating...' : 'Create API Key'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-bold text-white mb-1">API Key Generated</h3>
              <p className="text-xs text-gray-400">Copy this key and save it securely. You will not be able to view it again.</p>
            </div>

            <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-start gap-3">
              <Info className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-300 leading-relaxed font-medium">
                Warning: Plaintext keys are never stored in the registry database. If you lose this key, you must rotate it to issue a new one.
              </p>
            </div>

            <div className="flex gap-2">
              <div className="flex-grow bg-gray-900 border border-gray-800 px-4 py-3 rounded-xl font-mono text-xs text-white overflow-x-auto select-all flex items-center justify-between">
                <span>{generatedKey}</span>
              </div>
              <button
                onClick={handleCopy}
                className={`p-3 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                  copied
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                    : 'bg-gray-900 border-gray-800 hover:bg-gray-800 text-gray-400 hover:text-white'
                }`}
                title="Copy to clipboard"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-900/60">
              <button
                onClick={handleResetAndClose}
                className="px-5 py-2.5 text-xs font-bold text-gray-950 bg-cyan-400 hover:bg-cyan-300 rounded-xl transition-all shadow-[0_0_12px_rgba(34,211,238,0.2)] cursor-pointer"
              >
                Close and Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
