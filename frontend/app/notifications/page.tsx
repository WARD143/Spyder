'use client';

import React from 'react';
import { useNotifications } from '@/contexts/NotificationContext';
import { Bell, Trash2, CheckCircle2, AlertTriangle, Info, ShieldAlert } from 'lucide-react';

export default function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  const getIcon = (title: string) => {
    const t = title.toLowerCase();
    if (t.includes('success') || t.includes('connect')) {
      return <CheckCircle2 className="w-5 h-5 text-emerald-400" />;
    }
    if (t.includes('fail') || t.includes('error')) {
      return <ShieldAlert className="w-5 h-5 text-rose-500" />;
    }
    if (t.includes('warning') || t.includes('limit')) {
      return <AlertTriangle className="w-5 h-5 text-amber-500" />;
    }
    return <Info className="w-5 h-5 text-cyan-400" />;
  };

  return (
    <div className="container mx-auto px-6 py-10 max-w-4xl">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-800 pb-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight font-mono">NOTIFICATION CENTER</h1>
          <p className="text-sm text-gray-400 mt-1">
            Manage system-wide events, micro-payment details, and API gateway logs.
          </p>
        </div>
        
        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="text-xs font-bold text-cyan-400 hover:text-cyan-300 border border-cyan-400/30 hover:border-cyan-400 bg-cyan-950/20 px-4 py-2 rounded-lg transition-all cursor-pointer font-mono"
          >
            CLEAR ALL UNREAD ({unreadCount})
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 border border-dashed border-gray-800 rounded-2xl bg-gray-900/20">
          <Bell className="w-12 h-12 text-gray-600 mb-4 animate-pulse" />
          <p className="text-gray-400 font-mono text-sm uppercase tracking-wider">No notifications yet</p>
          <p className="text-xs text-gray-500 mt-1">We will notify you when blockchain transactions complete.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-5 rounded-xl border transition-all flex gap-4 ${
                !n.isRead
                  ? 'bg-gray-900/60 border-cyan-500/20 shadow-[0_0_15px_rgba(34,211,238,0.05)]'
                  : 'bg-gray-950/40 border-gray-800 opacity-75'
              }`}
            >
              <div className="mt-0.5">{getIcon(n.title)}</div>
              
              <div className="flex-grow">
                <div className="flex justify-between items-start gap-4">
                  <h3 className="font-bold text-white font-mono text-sm leading-tight uppercase tracking-wider">
                    {n.title}
                  </h3>
                  <div className="flex gap-2 items-center">
                    <span className="text-[10px] text-gray-500 font-mono">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                    
                    {!n.isRead && (
                      <button
                        onClick={() => markAsRead(n.id)}
                        className="text-[10px] font-bold text-cyan-400 hover:underline font-mono cursor-pointer"
                      >
                        [MARK READ]
                      </button>
                    )}
                    
                    <button
                      onClick={() => deleteNotification(n.id)}
                      className="text-gray-500 hover:text-rose-400 p-1 transition-colors cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-gray-300 mt-2 leading-relaxed font-sans">{n.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
