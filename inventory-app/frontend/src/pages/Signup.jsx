import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../utils/api';
import { useToast } from '../components/Toast';
import { Package, Lock, Mail, Store, User, AlertTriangle } from 'lucide-react';

export default function Signup() {
  const [name, setName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    // If already authenticated, redirect to dashboard
    if (api.isAuthenticated()) {
      navigate('/');
    }

    const checkOnline = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', checkOnline);
    window.addEventListener('offline', checkOnline);

    return () => {
      window.removeEventListener('online', checkOnline);
      window.removeEventListener('offline', checkOnline);
    };
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email || !password || !name || !storeName) {
      toast.error("Please fill in all fields.");
      return;
    }

    if (!navigator.onLine) {
      toast.error("An active internet connection is required to sign up.");
      return;
    }

    setLoading(true);

    try {
      await api.signup(email.trim(), password, name.trim(), storeName.trim());
      toast.success("Account created successfully! Welcome to TindahanTracker.");
      navigate('/');
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to create account. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center px-4 py-8">
      {/* App Header logo */}
      <div className="flex flex-col items-center mb-6">
        <div className="bg-brand-500 text-white rounded-2xl p-3 shadow-md mb-3">
          <Package size={36} />
        </div>
        <h1 className="text-2xl font-bold text-gray-900">TindahanTracker</h1>
        <p className="text-sm text-gray-500 text-center mt-1">
          Sari-Sari Store & Small Shop Inventory
        </p>
      </div>

      {/* Signup Card */}
      <div className="bg-white rounded-xl shadow-md border border-gray-100 p-6 w-full max-w-sm">
        <h2 className="text-lg font-bold text-gray-800 mb-5 text-center">
          Create Your Store Account
        </h2>

        {!isOnline && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-3 mb-5 flex items-start space-x-2 text-xs">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <span>
              <strong>You are currently offline.</strong> Please connect to the internet to create an account.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name field */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1">
              Your Full Name
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                <User size={18} />
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Juan dela Cruz"
                className="w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all touch-target"
                required
              />
            </div>
          </div>

          {/* Store Name field */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1">
              Store Name
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                <Store size={18} />
              </span>
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="Tindahan ni Juan"
                className="w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all touch-target"
                required
              />
            </div>
          </div>

          {/* Email field */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                <Mail size={18} />
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@tindahan.com"
                className="w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all touch-target"
                required
              />
            </div>
          </div>

          {/* Password field */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                <Lock size={18} />
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                minLength="6"
                className="w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all touch-target"
                required
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-600 text-white rounded-lg font-bold text-sm hover:bg-brand-700 transition-colors shadow-sm disabled:bg-brand-400 touch-target mt-2"
          >
            {loading ? 'Creating Account...' : 'Sign Up'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-600 font-semibold hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
