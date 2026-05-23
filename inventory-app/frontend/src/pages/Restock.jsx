import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { offlineQueue } from '../utils/offlineQueue';
import { useToast } from '../components/Toast';
import { api } from '../utils/api';
import { ArrowLeft, PlusCircle } from 'lucide-react';

export default function Restock() {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const productId = searchParams.get('id');

  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(5); // default to 5 for restock
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!productId) {
      toast.error("No product specified.");
      navigate('/products');
      return;
    }

    const products = offlineQueue.getCachedProducts();
    const foundProduct = products.find(p => p.id === productId);

    if (foundProduct) {
      setProduct(foundProduct);
      setLoading(false);
    } else {
      toast.error("Product not found in local inventory.");
      navigate('/products');
    }
  }, [productId, navigate, toast]);

  const handleIncrement = () => {
    setQty(prev => prev + 1);
  };

  const handleDecrement = () => {
    if (qty > 1) {
      setQty(prev => prev - 1);
    }
  };

  const handleConfirm = async () => {
    if (!product) return;

    if (qty <= 0) {
      toast.error("Quantity must be greater than zero.");
      return;
    }

    try {
      const isOnline = navigator.onLine;

      if (isOnline) {
        // Send directly to API
        const response = await api.restock(product.id, qty);
        toast.success(response.message || `Restock saved successfully!`);
        
        // Refresh local cache with latest state
        const freshProducts = await api.getProducts();
        offlineQueue.setCachedProducts(freshProducts);
      } else {
        // Queue offline
        offlineQueue.applyOptimisticRestock(product.id, qty);
        toast.success(`Restock saved offline: added ${qty} to ${product.name}`);
      }

      navigate('/products');
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to restock product.");
    }
  };

  if (loading || !product) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back button */}
      <button
        onClick={() => navigate('/products')}
        className="flex items-center text-sm font-semibold text-gray-600 hover:text-gray-900 transition-colors touch-target"
      >
        <ArrowLeft size={16} className="mr-1" />
        <span>Back to Products</span>
      </button>

      {/* Product Details Header */}
      <div className="bg-white border border-gray-150 rounded-xl p-5 shadow-sm text-center">
        <div className="inline-flex bg-blue-50 text-blue-600 rounded-full p-2.5 mb-2">
          <PlusCircle size={24} />
        </div>
        <h2 className="text-lg font-bold text-gray-800">{product.name}</h2>
        <p className="text-xs text-gray-500 mt-1">Price: ₱{product.price.toFixed(2)} each</p>
        <p className="text-xs font-bold text-blue-600 mt-1">Current Stock: {product.stock_qty} pcs</p>
      </div>

      {/* Restock form */}
      <div className="bg-white border border-gray-150 rounded-xl p-5 shadow-sm space-y-5">
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider text-center">
          Enter Quantity Received
        </h3>

        {/* Adjust Buttons */}
        <div className="flex justify-center items-center space-x-6">
          <button
            onClick={handleDecrement}
            disabled={qty <= 1}
            className="w-14 h-14 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-full flex items-center justify-center text-2xl transition-colors disabled:opacity-40 touch-target"
          >
            -
          </button>
          
          <input
            type="number"
            value={qty}
            onChange={(e) => {
              const val = parseInt(e.target.value);
              if (!isNaN(val)) {
                setQty(Math.max(1, val));
              }
            }}
            className="w-20 text-center font-bold text-3xl border-b-2 border-gray-300 focus:outline-none focus:border-blue-500 py-1"
          />

          <button
            onClick={handleIncrement}
            className="w-14 h-14 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-full flex items-center justify-center text-2xl transition-colors touch-target"
          >
            +
          </button>
        </div>

        {/* Quick select presets */}
        <div className="border-t border-gray-100 pt-4 flex flex-col items-center space-y-2">
          <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Quick Presets</span>
          <div className="flex space-x-2">
            {[5, 10, 20, 50].map((preset) => (
              <button
                key={preset}
                onClick={() => setQty(preset)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors touch-target ${
                  qty === preset 
                    ? 'bg-blue-600 border-blue-600 text-white' 
                    : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                +{preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Confirm button */}
      <button
        onClick={handleConfirm}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm text-sm transition-colors touch-target py-3.5 flex items-center justify-center space-x-2"
      >
        <PlusCircle size={18} />
        <span>Save Restock</span>
      </button>
    </div>
  );
}
