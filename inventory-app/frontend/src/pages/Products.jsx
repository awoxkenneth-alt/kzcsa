import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../utils/api';
import { offlineQueue } from '../utils/offlineQueue';
import { useToast } from '../components/Toast';
import { 
  Search, 
  Plus, 
  ShoppingCart, 
  PlusCircle, 
  Edit2, 
  AlertTriangle,
  RotateCcw,
  ArrowLeft
} from 'lucide-react';

export default function Products() {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const quickActionParam = searchParams.get('action'); // 'sale' or 'restock'

  const [products, setProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadProducts = async (forceRefetch = false) => {
    if (forceRefetch) setRefreshing(true);
    
    // Load from local storage cache first
    const cached = offlineQueue.getCachedProducts();
    if (cached.length > 0 && !forceRefetch) {
      setProducts(cached);
      setLoading(false);
    }

    if (navigator.onLine && (cached.length === 0 || forceRefetch)) {
      try {
        const fetched = await api.getProducts();
        setProducts(fetched);
        offlineQueue.setCachedProducts(fetched);
      } catch (err) {
        console.error("Products load error:", err);
        toast.error("Failed to load live product list. Using local cache.");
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
    loadProducts();

    // Listen to sync complete to refresh data
    const handleSyncComplete = () => {
      loadProducts();
    };

    window.addEventListener('sync-completed', handleSyncComplete);
    return () => {
      window.removeEventListener('sync-completed', handleSyncComplete);
    };
  }, []);

  // Filter products by search query
  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
        <div>
          <h2 className="text-xl font-bold text-gray-800">
            {quickActionParam === 'sale' ? 'Select Item for Sale' : 
             quickActionParam === 'restock' ? 'Select Item to Restock' : 'Product Inventory'}
          </h2>
          <p className="text-xs text-gray-500">
            {filteredProducts.length} items available
          </p>
        </div>
        <div className="flex space-x-2">
          {navigator.onLine && (
            <button 
              onClick={() => loadProducts(true)} 
              disabled={refreshing}
              className="p-2 text-brand-600 bg-brand-50 hover:bg-brand-100 rounded-lg border border-brand-100 flex items-center transition-colors touch-target"
            >
              <RotateCcw size={16} className={refreshing ? 'animate-spin' : ''} />
            </button>
          )}
          <button
            onClick={() => navigate('/products/add')}
            className="bg-brand-600 hover:bg-brand-700 text-white p-2 rounded-lg flex items-center font-semibold text-xs transition-colors shadow-sm touch-target"
          >
            <Plus size={16} className="sm:mr-1" />
            <span className="hidden sm:inline">Add Product</span>
          </button>
        </div>
      </div>

      {/* Search Input Bar */}
      <div className="relative">
        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
          <Search size={18} />
        </span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search product name..."
          className="w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all touch-target bg-white"
        />
      </div>

      {/* Products List (Separated Grid Table) */}
      {filteredProducts.length === 0 ? (
        <div className="bg-gray-100 rounded-xl p-8 text-center text-gray-500 text-xs">
          No products found.
        </div>
      ) : (
        <div className="space-y-3">
          {/* Table Header (Aligned Columns - Desktop/Tablet Only) */}
          <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-2.5 text-xs font-bold text-gray-400 uppercase tracking-wider">
            <div className="col-span-5">Product Name</div>
            <div className="col-span-2">Price</div>
            <div className="col-span-2">Stock Level</div>
            <div className="col-span-3 text-right">Actions</div>
          </div>

          {/* Separated Item Cards/Rows */}
          {filteredProducts.map((product) => {
            const isLowStock = product.stock_qty <= product.low_stock_threshold;
            
            return (
              <div
                key={product.id}
                className={`bg-white border rounded-xl p-4 sm:p-5 shadow-sm hover:shadow transition-all grid grid-cols-12 gap-4 items-center ${
                  isLowStock ? 'border-red-200 bg-red-50/10' : 'border-gray-100'
                }`}
              >
                {/* Product Name & Sync Status */}
                <div className="col-span-12 sm:col-span-5 flex flex-col justify-center">
                  <span className="text-sm font-bold text-gray-800 leading-tight">
                    {product.name}
                  </span>
                  {product.offline && (
                    <span className="w-max bg-amber-100 text-amber-800 text-[8px] font-bold px-1.5 py-0.5 rounded uppercase mt-1">
                      Saved Offline
                    </span>
                  )}
                </div>

                {/* Price (₱ PHP) */}
                <div className="col-span-6 sm:col-span-2 flex flex-col justify-center sm:block">
                  <span className="text-[10px] text-gray-400 sm:hidden uppercase font-bold tracking-wider mb-0.5">Price</span>
                  <span className="text-sm font-semibold text-gray-600">
                    ₱{product.price.toFixed(2)}
                  </span>
                </div>

                {/* Stock Level (with Low Stock warnings) */}
                <div className="col-span-6 sm:col-span-2 flex flex-col justify-center sm:block">
                  <span className="text-[10px] text-gray-400 sm:hidden uppercase font-bold tracking-wider mb-0.5">Stock</span>
                  <div className="flex flex-col">
                    <span className={`text-sm font-bold ${
                      isLowStock ? 'text-red-600' : 'text-gray-700'
                    }`}>
                      {product.stock_qty} pcs
                    </span>
                    {isLowStock && (
                      <span className="text-red-500 flex items-center text-[9px] font-semibold mt-0.5">
                        <AlertTriangle size={10} className="mr-0.5 text-red-500" />
                        Low Stock
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions Panel */}
                <div className="col-span-12 sm:col-span-3 flex justify-end space-x-2 pt-3 sm:pt-0 border-t border-gray-100 sm:border-0">
                  {/* Log Sale */}
                  <button
                    onClick={() => navigate(`/products/sale?id=${product.id}`)}
                    title="Sell Item"
                    className="flex-1 sm:flex-initial bg-brand-50 hover:bg-brand-100 text-brand-700 p-2 sm:px-3 rounded-lg flex items-center justify-center space-x-1.5 transition-colors touch-target font-bold text-xs"
                  >
                    <ShoppingCart size={14} />
                    <span>Sell</span>
                  </button>

                  {/* Restock */}
                  <button
                    onClick={() => navigate(`/products/restock?id=${product.id}`)}
                    title="Restock Item"
                    className="flex-1 sm:flex-initial bg-blue-50 hover:bg-blue-100 text-blue-700 p-2 sm:px-3 rounded-lg flex items-center justify-center space-x-1.5 transition-colors touch-target font-bold text-xs"
                  >
                    <PlusCircle size={14} />
                    <span>Restock</span>
                  </button>

                  {/* Edit */}
                  <button
                    onClick={() => navigate(`/products/edit?id=${product.id}`)}
                    title="Edit Item"
                    className="flex-1 sm:flex-initial bg-gray-50 hover:bg-gray-100 text-gray-700 p-2 sm:px-3 rounded-lg flex items-center justify-center space-x-1.5 transition-colors touch-target font-bold text-xs"
                  >
                    <Edit2 size={14} />
                    <span>Edit</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
