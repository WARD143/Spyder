'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Bell } from 'lucide-react';
import { useNotifications } from '@/contexts/NotificationContext';
import WalletConnectButton from './WalletConnectButton';
import SpidermanWidget from './SpidermanWidget';

export default function Navbar() {
  const { unreadCount } = useNotifications();
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const navLinks = [
    { name: 'Home', href: '/' },
    { name: 'Marketplace', href: '/marketplace' },
    { name: 'Compare', href: '/compare' },
  ];

  if (user) {
    navLinks.push({ name: 'Dashboard', href: '/dashboard' });
    navLinks.push({ name: 'Demo Sandbox', href: '/dashboard/sandbox' });
    navLinks.push({ name: 'Analytics', href: '/analytics' });
    navLinks.push({ name: 'APIs Health', href: '/health-monitoring' });
    navLinks.push({ name: 'System Health', href: '/health' });
    navLinks.push({ name: 'Trust Scores', href: '/trust-score' });
    if (user.role === 'AGENT') {
      navLinks.push({ name: 'Profile', href: '/agent-profile' });
      navLinks.push({ name: 'Logs', href: '/invocation-history' });
    }
  } else {
    navLinks.push({ name: 'Saved', href: '/bookmarks' });
  }

  return (
    <nav className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex justify-between items-center">
      <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)]"></div>
        <Link href="/" className="font-bold text-lg text-white font-mono tracking-tight hover:opacity-90">
          AETHER REGISTRY
        </Link>
      </div>

      <div className="flex items-center gap-8">
        <ul className="flex gap-6 text-sm font-medium text-gray-300">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={`hover:text-cyan-400 transition-colors ${
                    isActive ? 'text-cyan-400' : 'text-gray-300'
                  }`}
                >
                  {link.name}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link href="/notifications" className="relative mr-2 p-1.5 rounded-lg text-gray-400 hover:text-cyan-400 hover:bg-gray-900 transition-colors cursor-pointer" title="Notifications">
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center font-mono">
                    {unreadCount}
                  </span>
                )}
              </Link>
              <WalletConnectButton />
              <div className="flex flex-col items-end mr-1 text-right">
                <span className="text-xs font-semibold text-white font-mono max-w-[150px] truncate">{user.email}</span>
                <span className="text-[9px] font-bold text-cyan-400 font-mono tracking-wider uppercase bg-cyan-950/30 border border-cyan-500/20 px-1.5 py-0.5 rounded mt-0.5">
                  {typeof user.role === 'object' ? user.role.name : user.role}
                </span>
              </div>
              <button
                onClick={logout}
                className="text-xs font-bold text-rose-400 hover:text-rose-300 px-3.5 py-2 rounded-lg bg-rose-500/5 hover:bg-rose-500/10 border border-rose-500/20 transition-all cursor-pointer"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-semibold text-gray-300 hover:text-white px-4 py-2 rounded-lg hover:bg-gray-900 transition-all"
              >
                Sign In
              </Link>
              <Link
                id="nav-register-btn"
                href="/register"
                className="text-sm font-semibold text-gray-950 bg-cyan-400 hover:bg-cyan-300 px-4 py-2 rounded-lg transition-all shadow-[0_0_12px_rgba(34,211,238,0.3)]"
              >
                Register
              </Link>
              <SpidermanWidget targetId="nav-register-btn" />
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
