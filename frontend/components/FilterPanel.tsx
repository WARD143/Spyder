import React from 'react';
import { Filter, RotateCcw, DollarSign, Tag as TagIcon } from 'lucide-react';

interface FilterPanelProps {
  categories: any[];
  tags: any[];
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
  selectedTag: string;
  onSelectTag: (tag: string) => void;
  minPrice: string;
  onMinPriceChange: (val: string) => void;
  maxPrice: string;
  onMaxPriceChange: (val: string) => void;
  onReset: () => void;
}

export default function FilterPanel({
  categories,
  tags,
  selectedCategoryId,
  onSelectCategory,
  selectedTag,
  onSelectTag,
  minPrice,
  onMinPriceChange,
  maxPrice,
  onMaxPriceChange,
  onReset,
}: FilterPanelProps) {
  return (
    <div className="border border-gray-900 bg-gray-950/60 backdrop-blur-md rounded-2xl p-6 shadow-xl flex flex-col gap-6 sticky top-24">
      <div className="flex justify-between items-center pb-4 border-b border-gray-900">
        <div className="flex items-center gap-2 text-white font-bold text-sm">
          <Filter className="w-4 h-4 text-cyan-400" />
          Filter Settings
        </div>
        <button
          onClick={onReset}
          className="flex items-center gap-1 text-[10px] text-gray-500 hover:text-cyan-400 font-bold transition-all cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Reset All
        </button>
      </div>

      {/* Category Section */}
      <div>
        <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Categories</h4>
        <div className="space-y-1">
          <button
            onClick={() => onSelectCategory('')}
            className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              selectedCategoryId === ''
                ? 'bg-cyan-500/10 text-cyan-400'
                : 'text-gray-400 hover:text-white hover:bg-gray-900/30'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                selectedCategoryId === cat.id
                  ? 'bg-cyan-500/10 text-cyan-400'
                  : 'text-gray-400 hover:text-white hover:bg-gray-900/30'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Price Filters Section */}
      <div>
        <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-1">
          <DollarSign className="w-3.5 h-3.5 text-cyan-400" />
          Price Range (ALGO)
        </h4>
        <div className="flex gap-2">
          <div className="flex-grow">
            <span className="text-[9px] font-bold text-gray-500 block mb-1">Min Price</span>
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => onMinPriceChange(e.target.value)}
              placeholder="0.0"
              className="w-full px-3 py-1.5 bg-gray-900 border border-gray-800 rounded-lg text-xs focus:outline-none focus:border-cyan-400 text-white font-mono"
            />
          </div>
          <div className="flex-grow">
            <span className="text-[9px] font-bold text-gray-500 block mb-1">Max Price</span>
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => onMaxPriceChange(e.target.value)}
              placeholder="Any"
              className="w-full px-3 py-1.5 bg-gray-900 border border-gray-800 rounded-lg text-xs focus:outline-none focus:border-cyan-400 text-white font-mono"
            />
          </div>
        </div>
      </div>

      {/* Tag pills Section */}
      {tags.length > 0 && (
        <div>
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-1">
            <TagIcon className="w-3.5 h-3.5 text-cyan-400" />
            Popular Tags
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {tags.slice(0, 15).map((t) => {
              const isActive = selectedTag === t.name;
              return (
                <button
                  key={t.name}
                  onClick={() => onSelectTag(isActive ? '' : t.name)}
                  className={`px-2 py-1 text-[9px] font-bold font-mono rounded-lg border transition-all cursor-pointer ${
                    isActive
                      ? 'bg-cyan-500/10 border-cyan-400 text-cyan-400 shadow-md'
                      : 'bg-gray-900 border-gray-800/80 text-gray-400 hover:border-gray-700 hover:text-white'
                  }`}
                >
                  #{t.name} ({t.count})
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
