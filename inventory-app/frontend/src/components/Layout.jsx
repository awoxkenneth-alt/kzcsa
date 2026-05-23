import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../utils/api';
import { offlineQueue } from '../utils/offlineQueue';
import { 
  LayoutDashboard, 
  Package, 
  History, 
  LogOut, 
  Wifi, 
  WifiOff, 
  AlertCircle,
  Bot
} from 'lucide-react';

export const Layout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [queueLength, setQueueLength] = useState(0);
  const [storeInfo, setStoreInfo] = useState(null);
  const [userInfo, setUserInfo] = useState(null);

  useEffect(() => {
    // Redirect if not authenticated
    if (!api.isAuthenticated()) {
      navigate('/login');
      return;
    }

    setStoreInfo(api.getCurrentStore());
    setUserInfo(api.getCurrentUser());

    // Listen to network status
    const updateOnlineStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    // Listen to offline queue changes
    const updateQueueLength = () => {
      setQueueLength(offlineQueue.getQueue().length);
    };
    updateQueueLength();
    window.addEventListener('offline-queue-changed', updateQueueLength);
    window.addEventListener('sync-completed', updateQueueLength);

    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
      window.removeEventListener('offline-queue-changed', updateQueueLength);
      window.removeEventListener('sync-completed', updateQueueLength);
    };
  }, [navigate]);

  const handleLogout = () => {
    api.logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Products', path: '/products', icon: Package },
    { name: 'History', path: '/history', icon: History },
    { name: 'Chat', path: '/chat', icon: Bot }
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col pb-16 sm:pb-0 sm:pt-16">
      {/* Top Header */}
      <header className="bg-white border-b border-gray-200 fixed top-0 left-0 right-0 z-40 h-16 px-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="bg-brand-500 text-white rounded-lg p-1.5 shadow-sm">
            <Package size={20} />
          </div>
          <div>
            <h1 className="text-base font-bold text-gray-900 leading-tight">
              {storeInfo ? storeInfo.name : 'Sari-Sari Store'}
            </h1>
            <p className="text-xs text-gray-500">
              {userInfo ? `${userInfo.role === 'owner' ? 'Owner' : 'Staff'} Session` : ''}
            </p>
          </div>
        </div>

        {/* Status Actions */}
        <div className="flex items-center space-x-3">
          {/* Connection status */}
          <div className={`flex items-center px-2 py-1 rounded-full text-xs font-semibold ${
            isOnline ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-800'
          }`}>
            {isOnline ? (
              <>
                <Wifi size={14} className="mr-1" />
                <span>Online</span>
              </>
            ) : (
              <>
                <WifiOff size={14} className="mr-1" />
                <span>Offline</span>
              </>
            )}
          </div>

          {/* Sync warning queue */}
          {queueLength > 0 && (
            <div className="bg-amber-100 text-amber-800 flex items-center px-2 py-1 rounded-full text-xs font-semibold">
              <AlertCircle size={14} className="mr-1 animate-pulse" />
              <span>{queueLength} queued</span>
            </div>
          )}

          {/* Logout */}
          <button 
            onClick={handleLogout}
            className="text-gray-500 hover:text-red-600 transition-colors p-2 touch-target rounded-full hover:bg-gray-100"
            title="Log out"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full pt-20 sm:pt-16">
        {children}
      </main>

      {/* Bottom Nav Bar (Mobile View) */}
      <nav className="bg-white border-t border-gray-200 fixed bottom-0 left-0 right-0 z-40 h-16 flex justify-around items-center sm:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.name}
              onClick={() => navigate(item.path)}
              className={`flex flex-col items-center justify-center flex-1 h-full touch-target ${
                isActive ? 'text-brand-600 font-semibold' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <Icon size={20} className={isActive ? 'stroke-[2.5px]' : 'stroke-[2px]'} />
              <span className="text-[10px] mt-1">{item.name}</span>
            </button>
          );
        })}
      </nav>

      {/* Sidebar / Top Nav (Tablet & Desktop View helper) */}
      <nav className="bg-white border-b border-gray-200 fixed top-16 left-0 right-0 z-30 h-12 hidden sm:flex justify-end items-center px-4 space-x-6 shadow-sm">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.name}
              onClick={() => navigate(item.path)}
              className={`text-sm font-medium transition-colors ${
                isActive ? 'text-brand-600 font-semibold border-b-2 border-brand-500 pb-1.5 mt-1.5' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              {item.name}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
