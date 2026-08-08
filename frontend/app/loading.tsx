import React from 'react';

export default function Loading() {
  return (
    <div className="flex-grow flex items-center justify-center min-h-[50vh]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-4 border-cyan-500/20 border-t-cyan-400 rounded-full animate-spin"></div>
        <p className="text-gray-500 font-mono text-xs tracking-widest uppercase">
          Loading Registry Data...
        </p>
      </div>
    </div>
  );
}
