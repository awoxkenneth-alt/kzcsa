import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import { offlineQueue } from '../utils/offlineQueue';
import { useToast } from '../components/Toast';
import { 
  TrendingUp, 
  Layers, 
  AlertTriangle, 
  Plus, 
  ShoppingCart, 
  RotateCcw,
  PlusCircle
} from 'lucide-react';

export default function Dashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  
  const [products, setProducts] = useState([]);
  const [salesHistory, setSalesHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboardData = async (forceRefetch = false) => {
    if (forceRefetch) setRefreshing(true);
    
    // Check if we have cached copies in local storage
    const cachedProds = offlineQueue.getCachedProducts();
    const cachedHistory = offlineQueue.getCachedHistory();

    if (cachedProds.length > 0 && !forceRefetch) {
      setProducts(cachedProds);
      setSalesHistory(cachedHistory);
      setLoading(false);
    }

    if (navigator.onLine && (cachedProds.length === 0 || forceRefetch)) {
      try {
        const fetchedProds = await api.getProducts();
        const fetchedHistory = await api.getSalesHistory();

        setProducts(fetchedProds);
        setSalesHistory(fetchedHistory);
        
        // Cache them
        offlineQueue.setCachedProducts(fetchedProds);
        offlineQueue.setCachedHistory(fetchedHistory);
      } catch (err) {
        console.error("Dashboard fetch error:", err);
        toast.error("Failed to load live dashboard stats. Using local cache.");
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
    loadDashboardData();

    // Listen to sync complete events to refresh data from server
    const handleSyncComplete = () => {
      loadDashboardData();
    };

    window.addEventListener('sync-completed', handleSyncComplete);
    return () => {
      window.removeEventListener('sync-completed', handleSyncComplete);
    };
  }, []);

  // Compute stats
  const totalProducts = products.length;
  
  // Calculate today's sales
  const todayStr = new Date().toDateString();
  const todaySales = salesHistory.filter(sale => {
    const saleDate = new Date(sale.sold_at).toDateString();
    return saleDate === todayStr;
  });

  const totalSalesToday = todaySales.reduce((sum, sale) => sum + sale.total_price, 0);
  const totalSalesCountToday = todaySales.reduce((sum, sale) => sum + sale.qty_sold, 0);

  // Filter low stock items
  const lowStockItems = products.filter(p => p.stock_qty <= p.low_stock_threshold);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Title */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Dashboard</h2>
          <p className="text-xs text-gray-500">Inventory overview and quick actions</p>
        </div>
        {navigator.onLine && (
          <button 
            onClick={() => loadDashboardData(true)} 
            disabled={refreshing}
            className="text-xs font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-lg border border-brand-100 flex items-center transition-colors touch-target"
          >
            <RotateCcw size={12} className={`mr-1 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Reloading...' : 'Refresh'}
          </button>
        )}
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 gap-4">
        {/* Sales Card */}
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Today's Sales</span>
            <div className="text-brand-600 bg-brand-50 rounded-lg p-1.5">
              <TrendingUp size={16} />
            </div>
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-800">₱{totalSalesToday.toFixed(2)}</h3>
            <p className="text-[10px] text-gray-500 mt-1">{totalSalesCountToday} item(s) sold</p>
          </div>
        </div>

        {/* Total Products Card */}
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Products</span>
            <div className="text-blue-600 bg-blue-50 rounded-lg p-1.5">
              <Layers size={16} />
            </div>
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-800">{totalProducts}</h3>
            <p className="text-[10px] text-gray-500 mt-1">active items in store</p>
          </div>
        </div>
      </div>

      {/* Quick Actions Panel */}
      <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Quick Actions</h3>
        <div className="grid grid-cols-3 gap-2">
          {/* Log Sale */}
          <button 
            onClick={() => navigate('/products?action=sale')}
            className="flex flex-col items-center justify-center bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-100 rounded-lg py-3 px-2 text-center transition-colors touch-target"
          >
            <ShoppingCart size={18} className="mb-1" />
            <span className="text-[10px] font-bold">Log Sale</span>
          </button>

          {/* Restock */}
          <button 
            onClick={() => navigate('/products?action=restock')}
            className="flex flex-col items-center justify-center bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-100 rounded-lg py-3 px-2 text-center transition-colors touch-target"
          >
            <PlusCircle size={18} className="mb-1" />
            <span className="text-[10px] font-bold">Restock</span>
          </button>

          {/* Add Product */}
          <button 
            onClick={() => navigate('/products/add')}
            className="flex flex-col items-center justify-center bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-100 rounded-lg py-3 px-2 text-center transition-colors touch-target"
          >
            <Plus size={18} className="mb-1" />
            <span className="text-[10px] font-bold">Add Item</span>
          </button>
        </div>
      </div>

      {/* Low Stock Alerts list */}
      <div className="space-y-3">
        <div className="flex items-center space-x-1.5 text-red-600">
          <AlertTriangle size={18} />
          <h3 className="text-sm font-bold uppercase tracking-wide">
            Low Stock Alerts ({lowStockItems.length})
          </h3>
        </div>

        {lowStockItems.length === 0 ? (
          <div className="bg-green-50 border border-green-200 text-green-800 rounded-lg p-4 text-center text-xs">
            🎉 All products have healthy stock levels!
          </div>
        ) : (
          <div className="space-y-2">
            {lowStockItems.map((item) => (
              <div 
                key={item.id}
                className="bg-red-50 border border-red-200 rounded-xl p-3 flex justify-between items-center"
              >
                <div>
                  <h4 className="text-sm font-bold text-red-900 leading-tight">{item.name}</h4>
                  <p className="text-[10px] text-red-700 mt-0.5">
                    Stock: <span className="font-bold">{item.stock_qty}</span> (Threshold: {item.low_stock_threshold})
                  </p>
                </div>
                <div className="flex space-x-2">
                  {/* Restock button */}
                  <button
                    onClick={() => navigate(`/products/restock?id=${item.id}`)}
                    className="bg-red-600 text-white text-[10px] font-bold uppercase px-3 py-2 rounded-lg hover:bg-red-700 transition-colors shadow-sm touch-target"
                  >
                    Restock
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
