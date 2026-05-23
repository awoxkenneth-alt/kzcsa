const QUEUE_KEY = 'offline_actions_queue';
const PRODUCTS_CACHE_KEY = 'cached_products';
const HISTORY_CACHE_KEY = 'cached_sales_history';

export const offlineQueue = {
  // Queue Management
  getQueue: () => {
    try {
      const q = localStorage.getItem(QUEUE_KEY);
      return q ? JSON.parse(q) : [];
    } catch {
      return [];
    }
  },

  saveQueue: (queue) => {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  },

  enqueue: (action) => {
    const queue = offlineQueue.getQueue();
    const newAction = {
      id: Math.random().toString(36).substring(2, 11),
      timestamp: Date.now(),
      ...action
    };
    queue.push(newAction);
    offlineQueue.saveQueue(queue);
    
    // Dispatch a custom event to notify components that the queue has updated
    window.dispatchEvent(new Event('offline-queue-changed'));
    return newAction;
  },

  dequeue: (id) => {
    let queue = offlineQueue.getQueue();
    queue = queue.filter(item => item.id !== id);
    offlineQueue.saveQueue(queue);
    window.dispatchEvent(new Event('offline-queue-changed'));
  },

  clearQueue: () => {
    localStorage.removeItem(QUEUE_KEY);
    window.dispatchEvent(new Event('offline-queue-changed'));
  },

  // Caching local copies of data
  getCachedProducts: () => {
    try {
      const p = localStorage.getItem(PRODUCTS_CACHE_KEY);
      return p ? JSON.parse(p) : [];
    } catch {
      return [];
    }
  },

  setCachedProducts: (products) => {
    localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(products));
  },

  getCachedHistory: () => {
    try {
      const h = localStorage.getItem(HISTORY_CACHE_KEY);
      return h ? JSON.parse(h) : [];
    } catch {
      return [];
    }
  },

  setCachedHistory: (history) => {
    localStorage.setItem(HISTORY_CACHE_KEY, JSON.stringify(history));
  },

  // Optimistic UI updates
  applyOptimisticSale: (productId, qtySold, channel = 'store') => {
    // 1. Update cached products
    const products = offlineQueue.getCachedProducts();
    const product = products.find(p => p.id === productId);
    let productName = 'Unknown Product';
    let totalPrice = 0;

    if (product) {
      product.stock_qty = Math.max(0, product.stock_qty - qtySold);
      productName = product.name;
      totalPrice = product.price * qtySold;
      offlineQueue.setCachedProducts(products);
    }

    // 2. Add temporary sale log to cached history
    const history = offlineQueue.getCachedHistory();
    const tempSale = {
      id: `temp-sale-${Math.random().toString(36).substring(2, 7)}`,
      product_id: productId,
      product_name: productName,
      qty_sold: qtySold,
      total_price: totalPrice,
      sold_at: new Date().toISOString(),
      offline: true,
      channel: channel
    };
    
    history.unshift(tempSale);
    offlineQueue.setCachedHistory(history);

    // 3. Queue the API call
    offlineQueue.enqueue({
      url: '/sales',
      method: 'POST',
      body: { product_id: productId, qty_sold: qtySold, channel: channel },
      description: `Sale (${channel}): ${qtySold}x ${productName} (₱${totalPrice.toFixed(2)})`
    });

    return tempSale;
  },

  applyOptimisticRestock: (productId, qtyReceived) => {
    // 1. Update cached products
    const products = offlineQueue.getCachedProducts();
    const product = products.find(p => p.id === productId);
    let productName = 'Unknown Product';

    if (product) {
      product.stock_qty += qtyReceived;
      productName = product.name;
      offlineQueue.setCachedProducts(products);
    }

    // 2. Queue the API call
    offlineQueue.enqueue({
      url: '/restock',
      method: 'POST',
      body: { product_id: productId, qty_received: qtyReceived },
      description: `Restock: +${qtyReceived} ${productName}`
    });
  },

  applyOptimisticEditProduct: (productId, updates) => {
    const products = offlineQueue.getCachedProducts();
    const index = products.findIndex(p => p.id === productId);
    if (index !== -1) {
      products[index] = { ...products[index], ...updates };
      offlineQueue.setCachedProducts(products);
    }

    offlineQueue.enqueue({
      url: `/products/${productId}`,
      method: 'PUT',
      body: updates,
      description: `Edit Product: ${updates.name || 'details'}`
    });
  },

  applyOptimisticAddProduct: (productData) => {
    const products = offlineQueue.getCachedProducts();
    const tempId = `temp-prod-${Math.random().toString(36).substring(2, 7)}`;
    const newProduct = {
      id: tempId,
      ...productData,
      offline: true
    };
    products.unshift(newProduct);
    // Sort products by name alphabetically
    products.sort((a, b) => a.name.localeCompare(b.name));
    offlineQueue.setCachedProducts(products);

    offlineQueue.enqueue({
      url: '/products',
      method: 'POST',
      body: productData,
      description: `Add Product: ${productData.name}`,
      tempId // save to update cached id when synced
    });

    return newProduct;
  }
};
