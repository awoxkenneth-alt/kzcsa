const express = require('express');
const router = express.Router();
const { supabase } = require('../config/supabase');
const authMiddleware = require('../middleware/auth');

// Apply auth middleware to all product routes
router.use(authMiddleware);

/**
 * GET /products
 * Get all products for the authenticated user's store
 */
router.get('/', async (req, res) => {
  try {
    const { store_id } = req.user;
    
    const { data: products, error } = await supabase
      .from('products')
      .select('*')
      .eq('store_id', store_id)
      .order('name', { ascending: true });

    if (error) {
      throw error;
    }

    res.json(products);
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

/**
 * POST /products
 * Add a new product to the store
 */
router.post('/', async (req, res) => {
  try {
    const { store_id } = req.user;
    const { name, price, stock_qty, low_stock_threshold } = req.body;

    // Input Validation
    if (!name || name.trim() === '') {
      return res.status(400).json({ error: 'Product name is required' });
    }
    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum < 0) {
      return res.status(400).json({ error: 'Price must be a positive number' });
    }
    const stockNum = parseInt(stock_qty);
    if (isNaN(stockNum) || stockNum < 0) {
      return res.status(400).json({ error: 'Stock quantity must be a non-negative integer' });
    }
    const thresholdNum = parseInt(low_stock_threshold);
    if (isNaN(thresholdNum) || thresholdNum < 0) {
      return res.status(400).json({ error: 'Low stock threshold must be a non-negative integer' });
    }

    const newProduct = {
      store_id,
      name: name.trim(),
      price: priceNum,
      stock_qty: stockNum,
      low_stock_threshold: thresholdNum,
      created_at: new Date().toISOString()
    };

    const { data: insertedData, error } = await supabase
      .from('products')
      .insert(newProduct)
      .select()
      .single();

    if (error) {
      throw error;
    }
    
    res.status(201).json({
      ...insertedData,
      message: 'Product added successfully'
    });
  } catch (error) {
    console.error("Error adding product:", error);
    res.status(500).json({ error: 'Failed to add product' });
  }
});

/**
 * PUT /products/:id
 * Edit an existing product
 */
router.put('/:id', async (req, res) => {
  try {
    const { store_id } = req.user;
    const productId = req.params.id;
    const { name, price, stock_qty, low_stock_threshold } = req.body;

    // Verify product exists and belongs to the user's store
    const { data: productDoc, error: getError } = await supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .single();

    if (getError || !productDoc) {
      return res.status(404).json({ error: 'Product not found' });
    }

    if (productDoc.store_id !== store_id) {
      return res.status(403).json({ error: 'Forbidden: Access denied to this product' });
    }

    // Input Validation
    const updates = {};
    if (name !== undefined) {
      if (name.trim() === '') {
        return res.status(400).json({ error: 'Product name cannot be empty' });
      }
      updates.name = name.trim();
    }
    if (price !== undefined) {
      const priceNum = parseFloat(price);
      if (isNaN(priceNum) || priceNum < 0) {
        return res.status(400).json({ error: 'Price must be a positive number' });
      }
      updates.price = priceNum;
    }
    if (stock_qty !== undefined) {
      const stockNum = parseInt(stock_qty);
      if (isNaN(stockNum) || stockNum < 0) {
        return res.status(400).json({ error: 'Stock quantity must be a non-negative integer' });
      }
      updates.stock_qty = stockNum;
    }
    if (low_stock_threshold !== undefined) {
      const thresholdNum = parseInt(low_stock_threshold);
      if (isNaN(thresholdNum) || thresholdNum < 0) {
        return res.status(400).json({ error: 'Low stock threshold must be a non-negative integer' });
      }
      updates.low_stock_threshold = thresholdNum;
    }

    updates.updated_at = new Date().toISOString();

    const { data: updatedData, error: updateError } = await supabase
      .from('products')
      .update(updates)
      .eq('id', productId)
      .select()
      .single();

    if (updateError) {
      throw updateError;
    }

    res.json({
      ...updatedData,
      message: 'Product updated successfully'
    });
  } catch (error) {
    console.error("Error updating product:", error);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

module.exports = router;
