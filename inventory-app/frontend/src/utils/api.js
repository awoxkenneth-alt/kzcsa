const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Helper to get auth headers
const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

// Response helper
const handleResponse = async (response) => {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `HTTP error! status: ${response.status}`);
  }
  return data;
};

export const api = {
  // Auth
  login: async (email, password) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await handleResponse(res);
    
    // Save details to localStorage
    if (data.token) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('store', JSON.stringify(data.store));
    }
    return data;
  },

  signup: async (email, password, name, storeName) => {
    const res = await fetch(`${API_URL}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name, storeName })
    });
    const data = await handleResponse(res);
    
    // Save details to localStorage if automatically logged in
    if (data.token) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('store', JSON.stringify(data.store));
    }
    return data;
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('store');
    localStorage.removeItem('cached_products');
    localStorage.removeItem('cached_sales_history');
    localStorage.removeItem('offline_actions_queue');
  },

  getCurrentUser: () => {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  getCurrentStore: () => {
    const storeStr = localStorage.getItem('store');
    return storeStr ? JSON.parse(storeStr) : null;
  },

  isAuthenticated: () => {
    return !!localStorage.getItem('token');
  },

  // Products
  getProducts: async () => {
    const res = await fetch(`${API_URL}/products`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  addProduct: async (product) => {
    const res = await fetch(`${API_URL}/products`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(product)
    });
    return handleResponse(res);
  },

  updateProduct: async (id, updates) => {
    const res = await fetch(`${API_URL}/products/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(updates)
    });
    return handleResponse(res);
  },

  // Restock
  restock: async (productId, qtyReceived) => {
    const res = await fetch(`${API_URL}/restock`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ product_id: productId, qty_received: qtyReceived })
    });
    return handleResponse(res);
  },

  // Sales
  logSale: async (productId, qtySold, channel = 'store') => {
    const res = await fetch(`${API_URL}/sales`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ product_id: productId, qty_sold: qtySold, channel })
    });
    return handleResponse(res);
  },

  getSalesHistory: async () => {
    const res = await fetch(`${API_URL}/sales/history`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  // Chat
  sendChatMessage: async (message) => {
    const res = await fetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ message })
    });
    return handleResponse(res);
  }
};
