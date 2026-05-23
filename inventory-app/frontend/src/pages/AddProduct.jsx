import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { offlineQueue } from '../utils/offlineQueue';
import { useToast } from '../components/Toast';
import { api } from '../utils/api';
import { ArrowLeft, Save, PlusCircle, Edit3 } from 'lucide-react';

export default function AddProduct() {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const productId = searchParams.get('id');
  const isEditMode = !!productId;

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [stockQty, setStockQty] = useState('10'); // Default starting stock
  const [threshold, setThreshold] = useState('5'); // Default low stock alert threshold
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEditMode) {
      const products = offlineQueue.getCachedProducts();
      const product = products.find(p => p.id === productId);

      if (product) {
        setName(product.name);
        setPrice(product.price.toString());
        setStockQty(product.stock_qty.toString());
        setThreshold(product.low_stock_threshold.toString());
      } else {
        toast.error("Product details not found.");
        navigate('/products');
      }
    }
  }, [productId, isEditMode, navigate, toast]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Product name is required.");
      return;
    }

    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum < 0) {
      toast.error("Price must be a valid positive number.");
      return;
    }

    const stockNum = parseInt(stockQty);
    if (isNaN(stockNum) || stockNum < 0) {
      toast.error("Stock quantity must be a non-negative integer.");
      return;
    }

    const thresholdNum = parseInt(threshold);
    if (isNaN(thresholdNum) || thresholdNum < 0) {
      toast.error("Threshold must be a non-negative integer.");
      return;
    }

    setLoading(true);

    const productPayload = {
      name: name.trim(),
      price: priceNum,
      stock_qty: stockNum,
      low_stock_threshold: thresholdNum
    };

    try {
      const isOnline = navigator.onLine;

      if (isEditMode) {
        if (isOnline) {
          const response = await api.updateProduct(productId, productPayload);
          toast.success(response.message || "Product updated successfully!");
          
          // Refresh cache
          const freshProducts = await api.getProducts();
          offlineQueue.setCachedProducts(freshProducts);
        } else {
          offlineQueue.applyOptimisticEditProduct(productId, productPayload);
          toast.success("Product edits saved offline.");
        }
      } else {
        if (isOnline) {
          const response = await api.addProduct(productPayload);
          toast.success(response.message || "Product added successfully!");
          
          // Refresh cache
          const freshProducts = await api.getProducts();
          offlineQueue.setCachedProducts(freshProducts);
        } else {
          offlineQueue.applyOptimisticAddProduct(productPayload);
          toast.success("New product saved offline.");
        }
      }

      navigate('/products');
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to save product.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Back link */}
      <button
        onClick={() => navigate('/products')}
        className="flex items-center text-sm font-semibold text-gray-600 hover:text-gray-900 transition-colors touch-target"
      >
        <ArrowLeft size={16} className="mr-1" />
        <span>Back to Products</span>
      </button>

      {/* Header title */}
      <div className="flex items-center space-x-2">
        <div className="bg-brand-50 text-brand-600 rounded-lg p-2">
          {isEditMode ? <Edit3 size={20} /> : <PlusCircle size={20} />}
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-800">
            {isEditMode ? 'Edit Product Details' : 'Add New Product'}
          </h2>
          <p className="text-xs text-gray-500">
            {isEditMode ? 'Modify properties of this catalog item' : 'Register a new item into store inventory'}
          </p>
        </div>
      </div>

      {/* Form Card */}
      <form onSubmit={handleSubmit} className="bg-white border border-gray-150 rounded-xl p-5 shadow-sm space-y-4">
        {/* Name input */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1">
            Product Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Coke 1.5L, SkyFlakes, Bear Brand"
            className="w-full px-3 py-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all touch-target"
            required
            disabled={loading}
          />
        </div>

        {/* Price input */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1">
            Unit Price (₱ PHP)
          </label>
          <input
            type="number"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="e.g. 75.00"
            className="w-full px-3 py-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all touch-target"
            required
            disabled={loading}
          />
        </div>

        {/* Starting Stock (Editable only during Creation) */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1">
            {isEditMode ? 'Current Stock Level' : 'Starting Stock Quantity'}
          </label>
          <input
            type="number"
            value={stockQty}
            onChange={(e) => setStockQty(e.target.value)}
            placeholder="e.g. 10"
            className={`w-full px-3 py-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all touch-target ${
              isEditMode ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''
            }`}
            required
            disabled={loading || isEditMode}
          />
          {isEditMode && (
            <p className="text-[10px] text-gray-400 mt-1">
              * To adjust inventory quantities, please use the Sale or Restock features.
            </p>
          )}
        </div>

        {/* Low Stock alert Threshold */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1">
            Low Stock Threshold (Alert limit)
          </label>
          <input
            type="number"
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            placeholder="e.g. 5"
            className="w-full px-3 py-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all touch-target"
            required
            disabled={loading}
          />
          <p className="text-[10px] text-gray-400 mt-1">
            An SMS alert is automatically sent to the owner's phone when stock falls to or below this amount.
          </p>
        </div>

        {/* Save button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-lg text-sm transition-colors shadow-sm disabled:bg-brand-400 touch-target py-3 flex items-center justify-center space-x-2 mt-6"
        >
          <Save size={16} />
          <span>{loading ? 'Saving...' : 'Save Product'}</span>
        </button>
      </form>
    </div>
  );
}
