'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { apiGet, apiPut, apiDelete } from '@/lib/api';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Toast {
  id: string;
  title: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  toasts: Toast[];
  addToast: (title: string, message: string, type?: Toast['type']) => void;
  removeToast: (id: string) => void;
  fetchNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const prevNotificationsRef = useRef<Notification[]>([]);

  const addToast = useCallback((title: string, message: string, type: Toast['type'] = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, title, message, type }]);
    
    // Auto remove toast after 4 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiGet('/notifications');
      if (res.status === 'success') {
        const fetchedList: Notification[] = res.data.notifications || [];
        setNotifications(fetchedList);
        const count = fetchedList.filter((n) => !n.isRead).length;
        setUnreadCount(count);

        // Check if there are new notifications and trigger toasts
        if (prevNotificationsRef.current.length > 0) {
          const prevIds = new Set(prevNotificationsRef.current.map((n) => n.id));
          const newNotifications = fetchedList.filter((n) => !prevIds.has(n.id));
          
          newNotifications.forEach((n) => {
            // Determine type from title
            let type: Toast['type'] = 'info';
            if (n.title.toLowerCase().includes('success') || n.title.toLowerCase().includes('connect') || n.title.toLowerCase().includes('publish')) {
              type = 'success';
            } else if (n.title.toLowerCase().includes('fail') || n.title.toLowerCase().includes('error')) {
              type = 'error';
            } else if (n.title.toLowerCase().includes('warning') || n.title.toLowerCase().includes('limit')) {
              type = 'warning';
            }
            addToast(n.title, n.message, type);
          });
        }
        
        prevNotificationsRef.current = fetchedList;
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  }, [user, addToast]);

  const markAsRead = useCallback(async (id: string) => {
    try {
      const res = await apiPut(`/notifications/${id}/read`, {});
      if (res.status === 'success') {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      const res = await apiPut('/notifications/read-all', {});
      if (res.status === 'success') {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
        addToast('Notifications Cleared', 'All notifications marked as read.', 'success');
      }
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  }, [addToast]);

  const deleteNotification = useCallback(async (id: string) => {
    try {
      const res = await apiDelete(`/notifications/${id}`);
      if (res.status === 'success') {
        setNotifications((prev) => {
          const target = prev.find((n) => n.id === id);
          if (target && !target.isRead) {
            setUnreadCount((c) => Math.max(0, c - 1));
          }
          return prev.filter((n) => n.id !== id);
        });
      }
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  }, []);

  // Periodic polling (every 10 seconds)
  useEffect(() => {
    if (user) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 10000);
      return () => clearInterval(interval);
    } else {
      setNotifications([]);
      setUnreadCount(0);
      prevNotificationsRef.current = [];
    }
  }, [user, fetchNotifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        toasts,
        addToast,
        removeToast,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        deleteNotification,
      }}
    >
      {children}
      {/* Toast Portal/Container overlay */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`p-4 rounded-lg border shadow-xl flex flex-col gap-1 pointer-events-auto animate-in slide-in-from-bottom duration-300 transition-all ${
              toast.type === 'success'
                ? 'bg-emerald-950/90 text-emerald-100 border-emerald-500/30'
                : toast.type === 'error'
                ? 'bg-rose-950/90 text-rose-100 border-rose-500/30'
                : toast.type === 'warning'
                ? 'bg-amber-950/90 text-amber-100 border-amber-500/30'
                : 'bg-slate-900/95 text-slate-100 border-slate-800'
            }`}
          >
            <div className="flex justify-between items-start gap-4">
              <span className="font-bold font-mono text-sm leading-tight uppercase tracking-wider">{toast.title}</span>
              <button
                onClick={() => removeToast(toast.id)}
                className="text-xs text-gray-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-xs opacity-90 leading-relaxed font-sans">{toast.message}</p>
          </div>
        ))}
      </div>
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}
