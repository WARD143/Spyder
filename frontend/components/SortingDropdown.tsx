import React from 'react';
import { ArrowUpDown } from 'lucide-react';

interface SortingDropdownProps {
  value: string;
  onChange: (val: string) => void;
}

export default function SortingDropdown({ value, onChange }: SortingDropdownProps) {
  const options = [
    { label: 'Newest', value: 'newest' },
    { label: 'Oldest', value: 'oldest' },
    { label: 'Alphabetical', value: 'alpha' },
    { label: 'Most Popular', value: 'popular' },
    { label: 'Recently Updated', value: 'updated' },
  ];

  return (
    <div className="flex items-center gap-2 bg-gray-900/60 border border-gray-800 rounded-xl px-3 py-2 text-sm text-gray-300">
      <ArrowUpDown className="w-4 h-4 text-cyan-400" />
      <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Sort:</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent border-none text-white focus:outline-none focus:ring-0 text-sm font-medium pr-2 cursor-pointer"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-gray-950 text-white">
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
