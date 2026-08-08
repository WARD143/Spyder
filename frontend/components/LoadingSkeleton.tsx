import React from 'react';

export default function LoadingSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid md:grid-cols-3 gap-6 w-full">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="border border-gray-900 bg-gray-950 p-6 rounded-2xl flex flex-col justify-between h-52 animate-pulse">
          <div>
            <div className="flex justify-between items-center mb-4">
              <div className="h-4 w-16 bg-gray-900 rounded-md"></div>
              <div className="h-4 w-12 bg-gray-900 rounded-md"></div>
            </div>
            <div className="h-6 w-3/4 bg-gray-900 rounded-md mb-3"></div>
            <div className="h-4 w-full bg-gray-900 rounded-md mb-2"></div>
            <div className="h-4 w-5/6 bg-gray-900 rounded-md"></div>
          </div>
          <div className="h-9 w-full bg-gray-900 rounded-xl mt-4"></div>
        </div>
      ))}
    </div>
  );
}
