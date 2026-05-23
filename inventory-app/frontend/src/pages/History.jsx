import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import { offlineQueue } from '../utils/offlineQueue';
import { useToast } from '../components/Toast';
import { History as HistoryIcon, Clock, AlertCircle, RotateCcw, ArrowLeft } from 'lucide-react';

export default function History() {
  const navigate = useNavigate();
  const toast = useToast();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadHistory = async (forceRefetch = false) => {
    if (forceRefetch) setRefreshing(true);

    const cached = offlineQueue.getCachedHistory();
    if (cached.length > 0 && !forceRefetch) {
      setSales(cached);
      setLoading(false);
    }

    if (navigator.onLine && (cached.length === 0 || forceRefetch)) {
      try {
        const fetched = await api.getSalesHistory();
        setSales(fetched);
        offlineQueue.setCachedHistory(fetched);
      } catch (err) {
        console.error("History fetch error:", err);
        toast.error("Failed to load live sales history. Using local cache.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    } else {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadHistory();

    const handleSyncComplete = () => {
      loadHistory();
    };

    window.addEventListener('sync-completed', handleSyncComplete);
    return () => {
      window.removeEventListener('sync-completed', handleSyncComplete);
    };
  }, []);

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }) + ' ' + d.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Back to Dashboard */}
      <button
        onClick={() => navigate('/')}
        className="flex items-center text-xs font-semibold text-gray-500 hover:text-brand-600 transition-colors touch-target mb-2 w-max"
      >
        <ArrowLeft size={14} className="mr-1" />
        <span>Back to Dashboard</span>
      </button>

      {/* Title Header */}
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <div className="bg-brand-50 text-brand-600 rounded-lg p-2">
            <HistoryIcon size={20} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-800">Sales History</h2>
            <p className="text-xs text-gray-500">Audit of all store transactions</p>
          </div>
        </div>
        
        {navigator.onLine && (
          <button 
            onClick={() => loadHistory(true)} 
            disabled={refreshing}
            className="text-xs font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-lg border border-brand-100 flex items-center transition-colors touch-target"
          >
            <RotateCcw size={12} className={`mr-1 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Reloading...' : 'Refresh'}
          </button>
        )}
      </div>

      {/* Sales List */}
      {sales.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-xl p-8 text-center text-gray-500 text-xs">
          No sales logged yet.
        </div>
      ) : (
        <div className="space-y-3">
          {sales.map((sale) => (
            <div 
              key={sale.id}
              className={`bg-white border rounded-xl p-4 shadow-sm flex items-center justify-between transition-colors ${
                sale.offline ? 'border-amber-200 bg-amber-50/10' : 'border-gray-100'
              }`}
            >
              {/* Product details & date */}
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="text-sm font-bold text-gray-800 leading-tight">
                    {sale.product_name}
                  </h3>
                  {sale.channel === 'foodpanda' && (
                    <span className="bg-pink-100 text-[#D70F64] text-[8px] font-extrabold px-1.5 py-0.5 rounded uppercase select-none">
                      Foodpanda
                    </span>
                  )}
                  {sale.channel === 'grab' && (
                    <span className="bg-emerald-100 text-[#00B14F] text-[8px] font-extrabold px-1.5 py-0.5 rounded uppercase select-none">
                      GrabMart
                    </span>
                  )}
                  {sale.offline && (
                    <span className="bg-amber-100 text-amber-800 text-[8px] font-bold px-1.5 py-0.5 rounded uppercase flex items-center select-none">
                      <AlertCircle size={8} className="mr-0.5" />
                      Pending Sync
                    </span>
                  )}
                </div>
                <div className="flex items-center text-[10px] text-gray-400">
                  <Clock size={10} className="mr-1 text-gray-300" />
                  <span>{formatDate(sale.sold_at)}</span>
                </div>
              </div>

              {/* Quantity & price summary */}
              <div className="text-right">
                <div className="text-xs font-semibold text-gray-500">
                  {sale.qty_sold} unit{sale.qty_sold > 1 ? 's' : ''} sold
                </div>
                <div className="text-sm font-bold text-gray-800 mt-0.5">
                  ₱{sale.total_price.toFixed(2)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
