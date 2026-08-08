'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { apiGet, apiPost, apiDelete } from '@/lib/api';
import Link from 'next/link';
import ServiceCard from '@/components/ServiceCard';
import ConfirmationDialog from '@/components/ConfirmationDialog';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import EmptyState from '@/components/EmptyState';
import ApiKeyManager from '@/components/ApiKeyManager';
import UsageCharts from '@/components/UsageCharts';
import InvocationTable from '@/components/InvocationTable';
import GatewayStatusCard from '@/components/GatewayStatusCard';
import WalletConnectButton from '@/components/WalletConnectButton';
import PaymentModal from '@/components/PaymentModal';
import { 
  ShieldAlert, 
  Plus, 
  Eye, 
  BarChart3, 
  Coins, 
  Database, 
  RefreshCw, 
  Key, 
  Activity, 
  ActivitySquare,
  ShieldCheck,
  Server,
  Terminal
} from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  // Services list (for Provider view)
  const [services, setServices] = useState<any[]>([]);
  const [loadingServices, setLoadingServices] = useState(false);

  // Telemetry Analytics State
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  
  const [error, setError] = useState<string | null>(null);

  // Dialog State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogTitle, setDialogTitle] = useState('');
  const [dialogMessage, setDialogMessage] = useState('');
  const [dialogAction, setDialogAction] = useState<() => Promise<void>>(() => async () => {});
  const [isDestructiveAction, setIsDestructiveAction] = useState(false);

  // Wallet & Payments State
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(false);

  // API Sandbox Invoker State
  const [sandboxText, setSandboxText] = useState('Hello World');
  const [sandboxResult, setSandboxResult] = useState<any>(null);
  const [invoking, setInvoking] = useState(false);
  const [paymentChallenge, setPaymentChallenge] = useState<any>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [originalPayload, setOriginalPayload] = useState<any>(null);

  // Load telemetry report data
  const loadAnalyticsData = useCallback(async () => {
    try {
      const res = await apiGet('/usage');
      if (res.status === 'success') {
        setAnalyticsData(res.data);
      }
    } catch (err: any) {
      console.warn('Failed to retrieve usage stats:', err.message);
    }
  }, []);

  // Fetch provider services
  const loadProviderServices = useCallback(async () => {
    if (!user || (user.role !== 'PROVIDER' && user.role !== 'ADMIN')) return;
    if (!user.providerProfile?.id) return;
    
    setLoadingServices(true);
    try {
      const res = await apiGet(`/providers/${user.providerProfile.id}/services`);
      if (res.status === 'success') {
        setServices(res.data.services || []);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to retrieve your registered services.');
    } finally {
      setLoadingServices(false);
    }
  }, [user]);

  // Fetch payments history
  const loadPaymentHistory = useCallback(async () => {
    setLoadingPayments(true);
    try {
      const res = await apiGet('/payment/history');
      if (res.status === 'success') {
        setPayments(res.data || []);
      }
    } catch (err: any) {
      console.warn('Failed to retrieve payments history:', err.message);
    } finally {
      setLoadingPayments(false);
    }
  }, []);

  const loadAllDashboardData = useCallback(async () => {
    if (!user) return;
    setError(null);
    await Promise.all([
      loadProviderServices(),
      loadAnalyticsData(),
      loadPaymentHistory()
    ]);
  }, [user, loadProviderServices, loadAnalyticsData, loadPaymentHistory]);

  const handleInvokeSandbox = async () => {
    setInvoking(true);
    setSandboxResult(null);
    setPaymentChallenge(null);

    // Simulate immediate free sandbox translation response
    setTimeout(() => {
      let translatedText = '';
      if (sandboxText.toLowerCase().trim() === 'hello world') {
        translatedText = 'Bonjour le monde';
      } else {
        translatedText = `[Sandbox Mock Translated]: ${sandboxText.split('').reverse().join('')}`;
      }

      setSandboxResult({
        status: 'success',
        statusCode: 200,
        mode: 'SANDBOX (DEVELOPER TESTING)',
        notes: 'Developer Testing - Free translation bypass - No on-chain payment required.',
        data: {
          originalText: sandboxText,
          translatedText,
        }
      });
      setInvoking(false);
    }, 800);
  };

  const handleInvokeProduction = async () => {
    // 1. Verify wallet connection
    const savedAddress = localStorage.getItem('connected_wallet_address');
    if (!savedAddress) {
      setSandboxResult({
        status: 'failed',
        message: 'Please connect your Algorand wallet.'
      });
      return;
    }

    setInvoking(true);
    setSandboxResult(null);
    setPaymentChallenge(null);

    const payload = {
      text: sandboxText,
      source: 'English',
      target: 'French'
    };
    
    setOriginalPayload(payload);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      
      const token = localStorage.getItem('accessToken');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('http://localhost:5000/api/services/translation', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (res.status === 402) {
        setPaymentChallenge(data.paymentMetadata);
        setPaymentModalOpen(true);
      } else {
        setSandboxResult(data);
      }
    } catch (err: any) {
      setSandboxResult({ error: err.message || 'Service invocation failed' });
    } finally {
      setInvoking(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadAllDashboardData();
    }
  }, [user, loadAllDashboardData]);

  // Aggregate stats (Provider view)
  const totalServices = services.length;
  const publishedCount = services.filter((s) => s.status === 'PUBLISHED').length;
  const draftCount = services.filter((s) => s.status === 'DRAFT').length;
  const archivedCount = services.filter((s) => s.status === 'ARCHIVED').length;

  const totalViews = services.reduce((acc, s) => acc + (s.analytics?.views || 0), 0);
  const totalInvocations = analyticsData?.summary?.totalRequests || 
                           services.reduce((acc, s) => acc + (s.analytics?.invocationsCount || 0), 0);
  
  const totalRevenueMicroAlgos = payments.reduce((acc, p) => acc + parseFloat(p.amount), 0) ||
                                 services.reduce(
                                   (acc, s) => acc + (s.analytics?.totalRevenue ? parseFloat(s.analytics.totalRevenue.toString()) : 0),
                                   0
                                 );
  const totalRevenueAlgos = totalRevenueMicroAlgos / 1000000;

  // Actions (Provider service listings)
  const handleEdit = (id: string) => {
    router.push(`/dashboard/services/edit/${id}`);
  };

  const handleDuplicate = (id: string) => {
    setDialogTitle('Duplicate Service');
    setDialogMessage('Are you sure you want to clone this service configuration into a new draft listing?');
    setIsDestructiveAction(false);
    setDialogAction(() => async () => {
      try {
        await apiPost(`/services/${id}/duplicate`, {});
        await loadProviderServices();
      } catch (err: any) {
        alert(err.message || 'Duplication failed');
      } finally {
        setDialogOpen(false);
      }
    });
    setDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    setDialogTitle('Delete Service (Soft Delete)');
    setDialogMessage('Are you sure you want to delete this service? It will be deactivated and hidden from the catalog.');
    setIsDestructiveAction(true);
    setDialogAction(() => async () => {
      try {
        await apiDelete(`/services/${id}`);
        await loadProviderServices();
      } catch (err: any) {
        alert(err.message || 'Deletion failed');
      } finally {
        setDialogOpen(false);
      }
    });
    setDialogOpen(true);
  };

  const handlePublishToggle = (id: string, currentStatus: string) => {
    const isPublished = currentStatus === 'PUBLISHED';
    setDialogTitle(isPublished ? 'Unpublish Service' : 'Publish Service');
    setDialogMessage(
      isPublished
        ? 'Unpublishing will set the status back to Draft, making it invisible to the public marketplace.'
        : 'Publishing will make this service instantly visible and discoverable in the public marketplace.'
    );
    setIsDestructiveAction(false);
    setDialogAction(() => async () => {
      try {
        const endpointPath = isPublished ? `/services/${id}/unpublish` : `/services/${id}/publish`;
        await apiPost(endpointPath, {});
        await loadProviderServices();
      } catch (err: any) {
        alert(err.message || 'Status toggle failed');
      } finally {
        setDialogOpen(false);
      }
    });
    setDialogOpen(true);
  };

  if (authLoading) {
    return (
      <div className="flex-grow flex items-center justify-center py-24 text-gray-400 font-mono text-xs animate-pulse">
        Retrieving user credentials...
      </div>
    );
  }

  // Guards - Guests check
  if (!user) {
    return (
      <div className="flex-grow flex items-center justify-center p-6 py-24">
        <div className="max-w-md w-full border border-gray-900 bg-gray-950 p-8 rounded-2xl text-center">
          <ShieldAlert className="w-12 h-12 text-rose-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Access Restricted</h2>
          <p className="text-xs text-gray-400 leading-relaxed mb-6">
            Please register or sign in to open your transaction portal.
          </p>
          <Link
            href="/login"
            className="px-5 py-2.5 bg-cyan-400 text-gray-950 text-xs font-bold rounded-xl hover:bg-cyan-300 transition-all"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER DRAFT/PUBLISHED PROVIDER VIEW
  // ==========================================
  if (user.role === 'PROVIDER' || user.role === 'ADMIN') {
    return (
      <div className="flex-grow max-w-7xl mx-auto w-full px-6 py-12 space-y-10">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-6 border-b border-gray-900">
          <div>
            <h1 className="text-3xl font-extrabold text-white">Provider Dashboard</h1>
            <p className="text-xs text-gray-400 mt-1">
              Manage your registered API endpoints, track views, and monitor agent transactions.
            </p>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <WalletConnectButton onWalletConnected={(addr) => setWalletAddress(addr)} />
            <button
              onClick={loadAllDashboardData}
              className="p-2.5 bg-gray-900 border border-gray-800 rounded-xl hover:bg-gray-800 text-gray-400 hover:text-white transition-all cursor-pointer"
              title="Refresh dashboard"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <Link
              href="/dashboard/services/new"
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-cyan-400 hover:bg-cyan-300 text-gray-950 text-xs font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(34,211,238,0.2)] active:scale-[0.98] w-full md:w-auto"
            >
              <Plus className="w-4 h-4" />
              Add AI Service
            </Link>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold">
            {error}
          </div>
        )}

        {/* Summary Statistics Widget Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="border border-gray-900 bg-gray-950/40 p-6 rounded-2xl flex items-center justify-between shadow-lg">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Views Metric</p>
              <p className="text-2xl font-extrabold text-white font-mono">{totalViews.toLocaleString()}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <Eye className="w-5 h-5" />
            </div>
          </div>

          <div className="border border-gray-900 bg-gray-950/40 p-6 rounded-2xl flex items-center justify-between shadow-lg">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Invocations</p>
              <p className="text-2xl font-extrabold text-white font-mono">{totalInvocations.toLocaleString()}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
              <BarChart3 className="w-5 h-5" />
            </div>
          </div>

          <div className="border border-gray-900 bg-gray-950/40 p-6 rounded-2xl flex items-center justify-between shadow-lg">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Total Revenue</p>
              <p className="text-2xl font-extrabold text-white font-mono">
                {totalRevenueAlgos.toLocaleString(undefined, { minimumFractionDigits: 1 })} ALGO
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Coins className="w-5 h-5" />
            </div>
          </div>

          <div className="border border-gray-900 bg-gray-950/40 p-6 rounded-2xl flex items-center justify-between shadow-lg">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Total Services</p>
              <p className="text-2xl font-extrabold text-white font-mono">{totalServices}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Database className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Charts and Health section */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <UsageCharts 
              dailyRequests={analyticsData?.dailyRequests || []} 
              peakUsage={analyticsData?.peakUsage || []} 
            />
          </div>
          <div className="lg:col-span-1">
            <GatewayStatusCard />
          </div>
        </div>

        {/* API Key management and Registered Services */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <ApiKeyManager 
              services={services} 
              onKeysUpdated={loadAnalyticsData} 
            />
            
            {/* Registered Services Panel */}
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-gray-900">
                <h2 className="text-lg font-bold text-white uppercase tracking-wider">Registered AI Services ({totalServices})</h2>
              </div>

              {loadingServices ? (
                <LoadingSkeleton count={2} />
              ) : services.length > 0 ? (
                <div className="grid md:grid-cols-2 gap-6">
                  {services.map((service) => (
                    <div key={service.id}>
                      <ServiceCard
                        service={service}
                        showActions={true}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        onDuplicate={handleDuplicate}
                        onPublishToggle={handlePublishToggle}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No Services Registered"
                  description="Get started by listing your first AI Service. It will remain as a private Draft until you decide to publish it."
                  actionText="+ Register AI Service"
                  onAction={() => router.push('/dashboard/services/new')}
                />
              )}
            </div>
          </div>

          <div className="lg:col-span-1 flex flex-col gap-6">
            {/* Service Status Breakdown */}
            <div className="border border-gray-900 bg-gray-950/40 rounded-2xl p-6 space-y-4 shadow-lg">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider pb-2 border-b border-gray-900/60">Service Metrics</h3>
              <div className="flex justify-between items-center pb-3 border-b border-gray-900/40">
                <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Published Listings</span>
                <span className="text-xs font-bold text-emerald-400 font-mono">{publishedCount}</span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-gray-900/40">
                <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Draft Parameters</span>
                <span className="text-xs font-bold text-amber-400 font-mono">{draftCount}</span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-gray-900/40">
                <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Archived Endpoint Records</span>
                <span className="text-xs font-bold text-rose-400 font-mono">{archivedCount}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Company Profile</span>
                <span className="text-xs font-bold text-white font-mono max-w-[150px] truncate">
                  {user.providerProfile?.companyName || 'Aether Stakeholder'}
                </span>
              </div>
            </div>

            {/* Top performing services list */}
            <div className="border border-gray-900 bg-gray-950/40 rounded-2xl p-6 space-y-3.5 shadow-lg">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider pb-2 border-b border-gray-900/60">Most Used Services</h3>
              {analyticsData?.topServices?.map((s: any, idx: number) => (
                <div key={idx} className="flex justify-between items-center text-xs">
                  <span className="text-gray-300 font-medium">{s.name}</span>
                  <span className="font-mono text-cyan-400 font-bold bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">{s.requestsCount} reqs</span>
                </div>
              ))}
              {(!analyticsData?.topServices || analyticsData.topServices.length === 0) && (
                <p className="text-xs text-gray-500 text-center py-2">No service usage records.</p>
              )}
            </div>

            {/* Most active agents */}
            <div className="border border-gray-900 bg-gray-950/40 rounded-2xl p-6 space-y-3.5 shadow-lg">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider pb-2 border-b border-gray-900/60">Most Active Agents</h3>
              {analyticsData?.activeAgents?.map((a: any, idx: number) => (
                <div key={idx} className="flex justify-between items-center text-xs">
                  <span className="text-gray-300 font-medium truncate max-w-[150px]" title={a.email}>{a.email}</span>
                  <span className="font-mono text-violet-400 font-bold bg-violet-500/10 px-2 py-0.5 rounded border border-violet-500/20">{a.requestsCount} calls</span>
                </div>
              ))}
              {(!analyticsData?.activeAgents || analyticsData.activeAgents.length === 0) && (
                <p className="text-xs text-gray-500 text-center py-2">No active consumers yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Live logs table */}
        <InvocationTable logs={analyticsData?.recentInvocations || []} />

        {/* Payments Ledger */}
        <div className="border border-gray-900 bg-gray-950/40 rounded-2xl p-6 space-y-4 shadow-lg">
          <div className="flex items-center justify-between pb-3 border-b border-gray-900">
            <h3 className="text-base font-bold text-white uppercase tracking-wider">Algorand Micro-Payments History ({payments.length})</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-300">
              <thead>
                <tr className="border-b border-gray-900 text-gray-400 font-bold uppercase tracking-widest text-[9px]">
                  <th className="py-3">Payment ID</th>
                  <th className="py-3">Service Name</th>
                  <th className="py-3">Caller/Agent</th>
                  <th className="py-3">Amount (ALGO)</th>
                  <th className="py-3">Status</th>
                  <th className="py-3">Date</th>
                  <th className="py-3">Tx Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-900/60 font-mono">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-900/10">
                    <td className="py-3 pr-2 text-gray-400 truncate max-w-[100px]">{p.id}</td>
                    <td className="py-3 text-white font-sans font-semibold">{p.service?.name || 'Translation Service'}</td>
                    <td className="py-3 text-gray-300">{p.user?.email || 'AI Consumer'}</td>
                    <td className="py-3 text-amber-400 font-extrabold">{parseFloat(p.amount) / 1000000} ALGO</td>
                    <td className="py-3">
                      <span className="px-2.5 py-0.5 rounded text-[9px] uppercase tracking-wider font-extrabold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {p.status?.name || 'COMPLETED'}
                      </span>
                    </td>
                    <td className="py-3 text-gray-500 font-sans">{new Date(p.createdAt).toLocaleDateString()}</td>
                    <td className="py-3 text-cyan-400 hover:underline">
                      <a href={`https://testnet.algoexplorer.io/tx/${p.txHash}`} target="_blank" rel="noreferrer">
                        {p.txHash ? `${p.txHash.slice(0, 8)}...` : 'N/A'}
                      </a>
                    </td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-4 text-gray-500 italic">No micro-payments received yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <ConfirmationDialog
          isOpen={dialogOpen}
          title={dialogTitle}
          message={dialogMessage}
          onConfirm={dialogAction}
          onCancel={() => setDialogOpen(false)}
          isDestructive={isDestructiveAction}
        />
      </div>
    );
  }

  // ==========================================
  // RENDER DETAILED AI AGENT VIEW
  // ==========================================
  return (
    <div className="flex-grow max-w-7xl mx-auto w-full px-6 py-12 space-y-10">
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-6 border-b border-gray-900">
        <div>
          <h1 className="text-3xl font-extrabold text-white">AI Agent Terminal</h1>
          <p className="text-xs text-gray-400 mt-1">
            Monitor autonomous invocations, check rate limits, and rotate service integration keys.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <WalletConnectButton onWalletConnected={(addr) => setWalletAddress(addr)} />
          <button
            onClick={loadAllDashboardData}
            className="p-2.5 bg-gray-900 border border-gray-800 rounded-xl hover:bg-gray-800 text-gray-400 hover:text-white transition-all cursor-pointer"
            title="Refresh logs"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <Link
            href="/marketplace"
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-cyan-400 hover:bg-cyan-300 text-gray-950 text-xs font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(34,211,238,0.2)] active:scale-[0.98]"
          >
            Browse Marketplace Services
          </Link>
        </div>
      </div>

      {/* Stats Widgets */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="border border-gray-900 bg-gray-950/40 p-6 rounded-2xl flex items-center justify-between shadow-lg">
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Invocations</p>
            <p className="text-2xl font-extrabold text-white font-mono">
              {(analyticsData?.summary?.totalRequests || 0).toLocaleString()}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <ActivitySquare className="w-5 h-5" />
          </div>
        </div>

        <div className="border border-gray-900 bg-gray-950/40 p-6 rounded-2xl flex items-center justify-between shadow-lg">
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Cumulative Payments</p>
            <p className="text-2xl font-extrabold text-white font-mono">
              {(payments.reduce((acc, p) => acc + parseFloat(p.amount), 0) / 1000000).toFixed(2)} <span className="text-xs">ALGO</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Coins className="w-5 h-5" />
          </div>
        </div>

        <div className="border border-gray-900 bg-gray-950/40 p-6 rounded-2xl flex items-center justify-between shadow-lg">
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Active Key Set</p>
            <p className="text-2xl font-extrabold text-white font-mono">
              {analyticsData?.keyStatusCounts?.active || 0}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
            <Key className="w-5 h-5" />
          </div>
        </div>

        <div className="border border-gray-900 bg-gray-950/40 p-6 rounded-2xl flex items-center justify-between shadow-lg">
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Gateway Status</p>
            <p className="text-2xl font-extrabold text-emerald-400 font-mono">ONLINE</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Usage Charts & Gateway health */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <UsageCharts 
            dailyRequests={analyticsData?.dailyRequests || []} 
            peakUsage={analyticsData?.peakUsage || []} 
          />
        </div>
        <div className="lg:col-span-1">
          <GatewayStatusCard />
        </div>
      </div>

      {/* Keys Manager and Accessible services */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Key Manager (must load all services for creation target dropdown) */}
          <ApiKeyManager 
            services={analyticsData?.accessibleServices || []} 
            onKeysUpdated={loadAnalyticsData} 
          />

          {/* Sandbox Invoker Panel */}
          <div className="border border-gray-900 bg-gray-950/40 rounded-2xl p-6 space-y-6 shadow-lg">
            <div className="flex justify-between items-center pb-2 border-b border-gray-900">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">AI Service Sandbox Invoker</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[8px] tracking-widest font-bold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                  [SANDBOX]
                </span>
                <span className="px-2 py-0.5 rounded text-[8px] tracking-widest font-bold uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono">
                  [PRODUCTION]
                </span>
              </div>
            </div>

            <p className="text-xs text-gray-400 leading-relaxed font-sans">
              Choose invocation mode: <code className="text-emerald-400 font-mono">Sandbox</code> bypasses billing check for local testing, while <code className="text-amber-400 font-mono">Production</code> triggers the x402 payment handshake validating receipts on the Algorand testnet.
            </p>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Text Payload (to translate)</label>
                  <textarea
                    value={sandboxText}
                    onChange={(e) => setSandboxText(e.target.value)}
                    className="w-full h-24 bg-gray-950 border border-gray-900 rounded-xl p-3 text-xs text-white font-mono focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => handleInvokeSandbox()}
                    disabled={invoking}
                    className="flex-grow flex items-center justify-center gap-2 py-2.5 bg-emerald-950/40 hover:bg-emerald-900/40 text-emerald-400 border border-emerald-500/20 hover:border-emerald-500 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer disabled:opacity-50 font-mono"
                  >
                    Invoke Sandbox Call (Free)
                  </button>
                  
                  <button
                    onClick={() => handleInvokeProduction()}
                    disabled={invoking}
                    className="flex-grow flex items-center justify-center gap-2 py-2.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-gray-950 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer font-mono"
                  >
                    Invoke Production API (x402)
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Response Payload</label>
                <div className="w-full h-36 bg-gray-950 border border-gray-900 rounded-xl p-3.5 text-xs text-gray-300 font-mono overflow-auto leading-relaxed">
                  {sandboxResult ? (
                    <pre>{JSON.stringify(sandboxResult, null, 2)}</pre>
                  ) : invoking ? (
                    <div className="flex items-center gap-2 text-amber-400">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Invoking service...</span>
                    </div>
                  ) : (
                    <span className="text-gray-600 italic">Response headers and body will display here after execution.</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Rate limit status card & Purchased services */}
        <div className="lg:col-span-1 space-y-6">
          <div className="border border-gray-900 bg-gray-950/40 rounded-2xl p-6 space-y-4 shadow-lg">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-900/60">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Purchased Services</h3>
            </div>
            
            <p className="text-[10px] text-gray-400 leading-relaxed">
              Paid microservices with verified transactions on the Algorand blockchain ledger.
            </p>

            <div className="space-y-3 pt-2">
              {Array.from(new Set(payments.map(p => p.serviceId))).map((id, index) => {
                const s = payments.find(p => p.serviceId === id)?.service;
                if (!s) return null;
                return (
                  <div key={index} className="flex justify-between items-center text-xs pb-2 border-b border-gray-900/40">
                    <span className="text-gray-200 font-bold">{s.name}</span>
                    <span className="font-mono text-emerald-400 text-[10px] font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">ACTIVE</span>
                  </div>
                );
              })}
              {payments.length === 0 && (
                <p className="text-xs text-gray-500 italic">No purchased services found.</p>
              )}
            </div>
          </div>

          <div className="border border-gray-900 bg-gray-950/40 rounded-2xl p-6 space-y-4 shadow-lg">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-900/60">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Rate Limit Allocations</h3>
            </div>
            
            <div className="space-y-3.5 pt-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-400 font-semibold">Requests/Minute</span>
                <span className="font-mono text-white font-bold bg-gray-900 border border-gray-800 px-2 py-0.5 rounded">60 RPM</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-400 font-semibold">Requests/Hour</span>
                <span className="font-mono text-white font-bold bg-gray-900 border border-gray-800 px-2 py-0.5 rounded">3,000 RPH</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Payments History Ledger */}
      <div className="border border-gray-900 bg-gray-950/40 rounded-2xl p-6 space-y-4 shadow-lg">
        <div className="flex items-center justify-between pb-3 border-b border-gray-900">
          <h3 className="text-base font-bold text-white uppercase tracking-wider">Your Algorand Micropayments Ledger ({payments.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-300">
            <thead>
              <tr className="border-b border-gray-900 text-gray-400 font-bold uppercase tracking-widest text-[9px]">
                <th className="py-3">Payment ID</th>
                <th className="py-3">Service Name</th>
                <th className="py-3">Amount (ALGO)</th>
                <th className="py-3">Status</th>
                <th className="py-3">Date</th>
                <th className="py-3">Tx Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-900/60 font-mono">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-gray-900/10">
                  <td className="py-3 pr-2 text-gray-400 truncate max-w-[100px]">{p.id}</td>
                  <td className="py-3 text-white font-sans font-semibold">{p.service?.name || 'Translation Service'}</td>
                  <td className="py-3 text-amber-400 font-extrabold">{parseFloat(p.amount) / 1000000} ALGO</td>
                  <td className="py-3">
                    <span className="px-2.5 py-0.5 rounded text-[9px] uppercase tracking-wider font-extrabold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      {p.status?.name || 'COMPLETED'}
                    </span>
                  </td>
                  <td className="py-3 text-gray-500 font-sans">{new Date(p.createdAt).toLocaleDateString()}</td>
                  <td className="py-3 text-cyan-400 hover:underline">
                    <a href={`https://testnet.algoexplorer.io/tx/${p.txHash}`} target="_blank" rel="noreferrer">
                      {p.txHash ? `${p.txHash.slice(0, 8)}...` : 'N/A'}
                    </a>
                  </td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-4 text-gray-500 italic">You haven't made any micro-payments yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invocations Table */}
      <InvocationTable logs={analyticsData?.recentInvocations || []} />

      {/* x402 Payment Challenge Modal */}
      {paymentChallenge && (
        <PaymentModal
          isOpen={paymentModalOpen}
          metadata={paymentChallenge}
          onClose={() => setPaymentModalOpen(false)}
          onPaymentSuccess={(resData) => {
            setSandboxResult(resData);
            loadPaymentHistory();
          }}
          originalPayload={originalPayload}
          originalUrl="http://localhost:5000/api/services/translation"
        />
      )}
    </div>
  );
}
