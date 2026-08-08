'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { apiGet, apiPost, apiDelete } from '@/lib/api';
import Link from 'next/link';
import ServiceCard from '@/components/ServiceCard';
import ConfirmationDialog from '@/components/ConfirmationDialog';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import EmptyState from '@/components/EmptyState';
import { ArrowLeft, ShieldAlert, Plus, RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function MyServices() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  // Catalog state
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Status Filter
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Dialog State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogTitle, setDialogTitle] = useState('');
  const [dialogMessage, setDialogMessage] = useState('');
  const [dialogAction, setDialogAction] = useState<() => Promise<void>>(() => async () => {});
  const [isDestructiveAction, setIsDestructiveAction] = useState(false);

  const loadServices = useCallback(async () => {
    if (!user?.providerProfile?.id) return;
    setLoading(true);
    try {
      const res = await apiGet(`/providers/${user.providerProfile.id}/services`);
      if (res.status === 'success') {
        setServices(res.data.services || []);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load your services.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadServices();
    }
  }, [user, loadServices]);

  // Actions
  const handleEdit = (id: string) => {
    router.push(`/services/${id}/edit`);
  };

  const handleDuplicate = (id: string) => {
    setDialogTitle('Duplicate Service');
    setDialogMessage('Are you sure you want to clone this service configuration into a new draft listing?');
    setIsDestructiveAction(false);
    setDialogAction(() => async () => {
      try {
        await apiPost(`/services/${id}/duplicate`, {});
        await loadServices();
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
        await loadServices();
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
        await loadServices();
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
        Retrieving credentials...
      </div>
    );
  }

  // Guard page for provider role
  if (!user || (user.role !== 'PROVIDER' && user.role !== 'ADMIN')) {
    return (
      <div className="flex-grow flex items-center justify-center p-6 py-24">
        <div className="max-w-md w-full border border-gray-900 bg-gray-950 p-8 rounded-2xl text-center">
          <ShieldAlert className="w-12 h-12 text-rose-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Access Restricted</h2>
          <p className="text-xs text-gray-400 leading-relaxed mb-6">
            Only registered Service Providers can publish and manage AI services.
          </p>
          <Link
            href="/login"
            className="px-5 py-2.5 bg-cyan-400 text-gray-950 text-xs font-bold rounded-xl hover:bg-cyan-300 transition-all"
          >
            Sign in as Provider
          </Link>
        </div>
      </div>
    );
  }

  // Filter local service states
  const filteredServices = services.filter((s) => {
    if (statusFilter === 'ALL') return true;
    return s.status === statusFilter;
  });

  return (
    <div className="flex-grow max-w-7xl mx-auto w-full px-6 py-12">
      <div className="mb-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-cyan-400 transition-colors font-semibold mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Overview Dashboard
        </Link>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mt-1">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">My Registered Services</h1>
            <p className="text-xs text-gray-400 mt-1">
              Complete catalog list of endpoints registered under company profile {user.providerProfile?.companyName}.
            </p>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <button
              onClick={loadServices}
              className="p-2.5 bg-gray-900 border border-gray-800 rounded-xl hover:bg-gray-800 text-gray-400 hover:text-white transition-all cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <Link
              href="/services/create"
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-cyan-400 hover:bg-cyan-300 text-gray-950 text-xs font-bold rounded-xl transition-all w-full md:w-auto"
            >
              <Plus className="w-4 h-4" />
              Add Service
            </Link>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-8 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Tabs Filter Bar */}
      <div className="flex bg-gray-950 border border-gray-900 p-1.5 rounded-2xl mb-8 max-w-md">
        {['ALL', 'PUBLISHED', 'DRAFT', 'ARCHIVED'].map((statusOption) => (
          <button
            key={statusOption}
            onClick={() => setStatusFilter(statusOption)}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              statusFilter === statusOption
                ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            {statusOption.charAt(0) + statusOption.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* Services Grid */}
      {loading ? (
        <LoadingSkeleton count={3} />
      ) : filteredServices.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((service) => (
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
        <div className="py-12">
          <EmptyState
            title="No Services Found"
            description="You don't have any services with status filter setting "
            actionText="Clear Filter Settings"
            onAction={() => setStatusFilter('ALL')}
          />
        </div>
      )}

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
