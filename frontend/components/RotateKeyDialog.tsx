import React, { useState } from 'react';
import { apiPost } from '../lib/api';
import { Copy, Check, AlertTriangle } from 'lucide-react';

interface RotateKeyDialogProps {
  isOpen: boolean;
  onClose: () => void;
  keyId: string | null;
  keyName: string | null;
  onRotated: (newKey: string, record: any) => void;
}

export default function RotateKeyDialog({
  isOpen,
  onClose,
  keyId,
  keyName,
  onRotated,
}: RotateKeyDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rotatedKey, setRotatedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen || !keyId) return null;

  const handleCopy = () => {
    if (!rotatedKey) return;
    navigator.clipboard.writeText(rotatedKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRotate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiPost(`/apikeys/${keyId}/rotate`, {});
      if (res.status === 'success') {
        setRotatedKey(res.data.apiKey);
        onRotated(res.data.apiKey, res.data);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to rotate API Key');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseAndReset = () => {
    setRotatedKey(null);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-gray-950/80 backdrop-blur-sm" onClick={handleCloseAndReset}></div>

      {/* Content */}
      <div className="relative w-full max-w-md border border-gray-800 bg-gray-950 p-6 rounded-2xl shadow-2xl animate-in fade-in zoom-in duration-200">
        {!rotatedKey ? (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Rotate API Key?</h3>
                <p className="text-xs text-gray-400 font-mono mt-0.5">{keyName}</p>
              </div>
            </div>

            <p className="text-xs text-gray-400 leading-relaxed">
              Rotating this key will immediately invalidate the current credential value. Any AI Agents or scripts actively using this token will fail with 401 Unauthorized errors until updated.
            </p>

            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs font-semibold">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-3 border-t border-gray-900 pt-4">
              <button
                disabled={loading}
                onClick={handleCloseAndReset}
                className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white bg-gray-900 border border-gray-800 rounded-xl hover:bg-gray-800 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={loading}
                onClick={handleRotate}
                className="px-4 py-2 text-xs font-bold text-white bg-amber-500 hover:bg-amber-400 rounded-xl transition-all shadow-[0_0_12px_rgba(245,158,11,0.2)] cursor-pointer"
              >
                {loading ? 'Rotating...' : 'Confirm Rotation'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white">API Key Rotated</h3>
              <p className="text-xs text-gray-400 mt-1">Copy and save your new key value. You will not be able to retrieve it again.</p>
            </div>

            <div className="flex gap-2">
              <div className="flex-grow bg-gray-900 border border-gray-800 px-4 py-3 rounded-xl font-mono text-xs text-white overflow-x-auto select-all flex items-center justify-between">
                <span>{rotatedKey}</span>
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

            <div className="flex justify-end border-t border-gray-900 pt-4">
              <button
                onClick={handleCloseAndReset}
                className="px-5 py-2 text-xs font-bold text-gray-950 bg-cyan-400 hover:bg-cyan-300 rounded-xl transition-all shadow-[0_0_12px_rgba(34,211,238,0.2)] cursor-pointer"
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
