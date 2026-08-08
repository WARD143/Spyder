import React, { useState } from 'react';
import { Heart } from 'lucide-react';
import { apiPost, apiDelete, getAccessToken } from '@/lib/api';

interface BookmarkButtonProps {
  serviceId: string;
  initialBookmarked?: boolean;
  onToggle?: (bookmarked: boolean) => void;
}

export default function BookmarkButton({
  serviceId,
  initialBookmarked = false,
  onToggle,
}: BookmarkButtonProps) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [loading, setLoading] = useState(false);

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Verification check
    if (!getAccessToken()) {
      alert('You must sign in to bookmark services.');
      return;
    }

    setLoading(true);
    const originalState = bookmarked;
    // Optimistic UI update
    setBookmarked(!originalState);

    try {
      if (originalState) {
        // Remove bookmark
        const res = await apiDelete(`/bookmarks/${serviceId}`);
        if (res.status !== 'success') {
          throw new Error();
        }
      } else {
        // Add bookmark
        const res = await apiPost('/bookmarks', { serviceId });
        if (res.status !== 'success') {
          throw new Error();
        }
      }
      if (onToggle) onToggle(!originalState);
    } catch {
      // Revert if API fails
      setBookmarked(originalState);
      alert('Failed to update bookmark status. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
        bookmarked
          ? 'bg-rose-500/10 border-rose-500/20 text-rose-500 hover:bg-rose-500/15'
          : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white hover:border-gray-700'
      }`}
      title={bookmarked ? 'Remove Bookmark' : 'Bookmark Service'}
    >
      <Heart className={`w-4 h-4 ${bookmarked ? 'fill-rose-500' : ''}`} />
    </button>
  );
}
