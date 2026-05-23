const express = require('express');
const router = express.Router();
const { supabase } = require('../config/supabase');
const authMiddleware = require('../middleware/auth');

// Apply auth middleware
router.use(authMiddleware);

/**
 * POST /restock
 * Restock a product (increase stock quantity)
 */
router.post('/', async (req, res) => {
  try {
    const { store_id } = req.user;
    const { product_id, qty_received } = req.body;

    // Input Validation
    if (!product_id) {
      return res.status(400).json({ error: 'Product ID is required' });
    }
    const qty = parseInt(qty_received);
    if (isNaN(qty) || qty <= 0) {
      return res.status(400).json({ error: 'Quantity received must be a positive integer' });
    }

    // Retrieve product
    const { data: productData, error: getError } = await supabase
      .from('products')
      .select('*')
      .eq('id', product_id)
      .single();

    if (getError || !productData) {
      return res.status(404).json({ error: 'Product not found' });
    }

    if (productData.store_id !== store_id) {
      return res.status(403).json({ error: 'Forbidden: Access denied to this product' });
    }

    const newStockQty = productData.stock_qty + qty;

    // Update stock quantity
    const { error: updateError } = await supabase
      .from('products')
      .update({
        stock_qty: newStockQty,
        updated_at: new Date().toISOString()
      })
      .eq('id', product_id);

    if (updateError) {
      throw updateError;
    }

    res.json({
      product_id,
      product_name: productData.name,
      previous_stock: productData.stock_qty,
      new_stock: newStockQty,
      message: `Successfully restocked ${qty} units of ${productData.name}.`
    });

  } catch (error) {
    console.error("Error restocking product:", error);
    res.status(500).json({ error: 'Failed to restock product' });
  }
});

module.exports = router;
