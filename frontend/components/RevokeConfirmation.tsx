import React, { useState } from 'react';
import { apiDelete } from '../lib/api';
import { AlertOctagon } from 'lucide-react';

interface RevokeConfirmationProps {
  isOpen: boolean;
  onClose: () => void;
  keyId: string | null;
  keyName: string | null;
  onRevoked: () => void;
}

export default function RevokeConfirmation({
  isOpen,
  onClose,
  keyId,
  keyName,
  onRevoked,
}: RevokeConfirmationProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !keyId) return null;

  const handleRevoke = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiDelete(`/apikeys/${keyId}`);
      if (res.status === 'success') {
        onRevoked();
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to revoke API key');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-gray-950/80 backdrop-blur-sm" onClick={onClose}></div>

      {/* Content */}
      <div className="relative w-full max-w-md border border-gray-800 bg-gray-950 p-6 rounded-2xl shadow-2xl animate-in fade-in zoom-in duration-200">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Revoke API Key?</h3>
              <p className="text-xs text-gray-400 font-mono mt-0.5">{keyName}</p>
            </div>
          </div>

          <p className="text-xs text-gray-400 leading-relaxed">
            This action is <span className="text-rose-400 font-bold">permanent</span> and cannot be undone. Once revoked, all external agent client requests using this API Key will be permanently denied gateway execution access.
          </p>

          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs font-semibold">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-gray-900 pt-4">
            <button
              disabled={loading}
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white bg-gray-900 border border-gray-800 rounded-xl hover:bg-gray-800 transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              disabled={loading}
              onClick={handleRevoke}
              className="px-4 py-2 text-xs font-bold text-white bg-rose-500 hover:bg-rose-400 rounded-xl transition-all shadow-[0_0_12px_rgba(244,63,94,0.2)] cursor-pointer"
            >
              {loading ? 'Revoking...' : 'Revoke Key'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
