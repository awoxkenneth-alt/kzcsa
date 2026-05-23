import React, { useEffect, useState } from 'react';
import { offlineQueue } from '../utils/offlineQueue';
import { useToast } from './Toast';
import { api } from '../utils/api';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const SyncManager = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [syncing, setSyncing] = useState(false);
  const toast = useToast();

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast.info("Connection restored. Checking sync queue...");
      triggerSync();
    };

    const handleOffline = () => {
      setIsOnline(false);
      toast.warning("You are offline. Transactions will be saved locally.");
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial check on mount
    if (navigator.onLine) {
      triggerSync();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [toast]);

  const triggerSync = async () => {
    const queue = offlineQueue.getQueue();
    if (queue.length === 0 || syncing) return;

    setSyncing(true);
    toast.info(`Syncing ${queue.length} offline transaction(s)...`);

    try {
      const token = localStorage.getItem('token');
      
      for (const action of queue) {
        try {
          const res = await fetch(`${API_URL}${action.url}`, {
            method: action.method,
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(action.body)
          });

          const data = await res.json().catch(() => ({}));

          if (res.ok) {
            // If this was an "Add Product" action, update its ID in local cache
            if (action.url === '/products' && action.method === 'POST' && action.tempId && data.id) {
              const products = offlineQueue.getCachedProducts();
              const updated = products.map(p => p.id === action.tempId ? { ...p, id: data.id, offline: undefined } : p);
              offlineQueue.setCachedProducts(updated);
            }
            
            // Remove from queue
            offlineQueue.dequeue(action.id);
          } else {
            console.error(`Sync action ${action.id} failed:`, data.error);
            // If it is a bad request validation error (400), we probably shouldn't block the queue forever.
            // Dequeue it to prevent getting stuck, or mark it as errored.
            if (res.status === 400 || res.status === 404 || res.status === 403) {
              offlineQueue.dequeue(action.id);
              toast.error(`Offline action failed: ${data.error || 'Validation error'}`);
            }
          }
        } catch (err) {
          console.error(`Sync network failure for action ${action.id}:`, err.message);
          // Network error: stop processing queue, we'll try again when connection is better
          break;
        }
      }

      // Check if queue cleared
      const remainingQueue = offlineQueue.getQueue();
      if (remainingQueue.length === 0) {
        toast.success("All offline changes synced with server!");
        
        // Refresh local cache with actual server data
        if (api.isAuthenticated()) {
          try {
            const freshProducts = await api.getProducts();
            offlineQueue.setCachedProducts(freshProducts);
            
            const freshHistory = await api.getSalesHistory();
            offlineQueue.setCachedHistory(freshHistory);
          } catch (e) {
            console.warn("Failed to update cache after sync", e);
          }
        }

        // Notify app components to re-read localStorage caches
        window.dispatchEvent(new Event('sync-completed'));
      } else {
        toast.warning(`${remainingQueue.length} action(s) could not be synced yet.`);
      }
    } catch (e) {
      console.error("Error during sync processing:", e);
    } finally {
      setSyncing(false);
    }
  };

  return null; // This component doesn't render any UI
};
