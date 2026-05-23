import React, { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const show = useCallback((message, type = 'success', duration = 3000) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const success = useCallback((msg, dur) => show(msg, 'success', dur), [show]);
  const error = useCallback((msg, dur) => show(msg, 'error', dur), [show]);
  const info = useCallback((msg, dur) => show(msg, 'info', dur), [show]);
  const warning = useCallback((msg, dur) => show(msg, 'warning', dur), [show]);

  return (
    <ToastContext.Provider value={{ success, error, info, warning }}>
      {children}
      {/* Toast container */}
      <div className="fixed bottom-20 left-4 right-4 z-50 flex flex-col gap-2 pointer-events-none sm:left-auto sm:right-6 sm:bottom-6 sm:w-96">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-4 py-3 rounded-lg shadow-lg text-white font-medium text-sm transition-all duration-300 transform translate-y-0 pointer-events-auto flex items-center justify-between ${
              toast.type === 'success' ? 'bg-green-600 border border-green-500' :
              toast.type === 'error' ? 'bg-red-600 border border-red-500' :
              toast.type === 'warning' ? 'bg-amber-500 border border-amber-400' :
              'bg-blue-600 border border-blue-500'
            }`}
          >
            <span>{toast.message}</span>
            <button
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="ml-3 font-bold opacity-80 hover:opacity-100 touch-target w-6 h-6 flex items-center justify-center rounded-full bg-white/20"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
