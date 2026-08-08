import React from 'react';
import { Database } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
}

export default function EmptyState({ title, description, actionText, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center p-12 border border-gray-900 bg-gray-950/40 backdrop-blur-md rounded-2xl max-w-lg mx-auto w-full">
      <div className="w-12 h-12 bg-gray-900 border border-gray-800 rounded-xl flex items-center justify-center mb-4 text-cyan-400">
        <Database className="w-6 h-6" />
      </div>
      <h3 className="text-white font-bold text-base mb-1.5">{title}</h3>
      <p className="text-gray-400 text-xs leading-relaxed mb-6 max-w-sm">{description}</p>
      {actionText && onAction && (
        <button
          onClick={onAction}
          className="px-5 py-2.5 bg-cyan-400 hover:bg-cyan-300 text-gray-950 text-xs font-bold rounded-xl transition-all cursor-pointer shadow-[0_0_12px_rgba(34,211,238,0.2)] active:scale-[0.98]"
        >
          {actionText}
        </button>
      )}
    </div>
  );
}
