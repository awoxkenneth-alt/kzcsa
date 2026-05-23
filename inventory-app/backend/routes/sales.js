const express = require('express');
const router = express.Router();
const { supabase } = require('../config/supabase');
const authMiddleware = require('../middleware/auth');
const { sendSMS } = require('../services/sms');

// Apply auth middleware
router.use(authMiddleware);

/**
 * POST /sales
 * Log a sale: update product stock, record sale, and send low stock SMS if needed
 */
router.post('/', async (req, res) => {
  try {
    const { store_id, store_name, owner_phone } = req.user;
    const { product_id, qty_sold } = req.body;

    // Input Validation
    if (!product_id) {
      return res.status(400).json({ error: 'Product ID is required' });
    }
    const qty = parseInt(qty_sold);
    if (isNaN(qty) || qty <= 0) {
      return res.status(400).json({ error: 'Quantity sold must be a positive integer' });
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

    // Check if there is enough stock
    if (productData.stock_qty < qty) {
      return res.status(400).json({ 
        error: `Insufficient stock. Current stock is ${productData.stock_qty}, but trying to sell ${qty}.` 
      });
    }

    const newStockQty = productData.stock_qty - qty;
    const totalPrice = qty * productData.price;

    // Perform DB Updates
    // Update product stock
    const { error: updateError } = await supabase
      .from('products')
      .update({
        stock_qty: newStockQty,
        updated_at: new Date().toISOString()
      })
      .eq('id', product_id);

    if (updateError) throw updateError;

    // Record the sale
    const saleData = {
      store_id,
      product_id,
      product_name: productData.name,
      qty_sold: qty,
      total_price: totalPrice,
      sold_at: new Date().toISOString(),
      channel: req.body.channel || 'store'
    };

    const { data: insertedSale, error: saleError } = await supabase
      .from('sales')
      .insert(saleData)
      .select()
      .single();

    if (saleError) throw saleError;

    // Check for low stock condition
    let smsAlertSent = false;
    let smsError = null;

    if (newStockQty <= productData.low_stock_threshold) {
      // Send Semaphore SMS
      const smsMessage = `[Inventory Alert] Store: ${store_name}. "${productData.name}" has reached low stock level. Current stock: ${newStockQty} (Threshold: ${productData.low_stock_threshold}). Please restock!`;
      
      if (owner_phone) {
        const smsResult = await sendSMS({
          number: owner_phone,
          message: smsMessage
        });
        smsAlertSent = smsResult.success;
        if (!smsResult.success) {
          smsError = smsResult.error;
        }
      }
    }

    res.status(201).json({
      id: insertedSale?.id,
      product_id,
      product_name: productData.name,
      qty_sold: qty,
      total_price: totalPrice,
      new_stock: newStockQty,
      sms_alert_sent: smsAlertSent,
      sms_error: smsError,
      message: `Sale logged successfully. Sold ${qty} units of ${productData.name} for ₱${totalPrice.toFixed(2)}.`
    });

  } catch (error) {
    console.error("Error logging sale:", error);
    res.status(500).json({ error: 'Failed to log sale' });
  }
});

/**
 * GET /sales/history
 * Fetch past sales history for the authenticated store
 */
router.get('/history', async (req, res) => {
  try {
    const { store_id } = req.user;
    
    const { data: sales, error } = await supabase
      .from('sales')
      .select('*')
      .eq('store_id', store_id)
      .order('sold_at', { ascending: false });

    if (error) throw error;

    res.json(sales);
  } catch (error) {
    console.error("Error fetching sales history:", error);
    res.status(500).json({ error: 'Failed to fetch sales history' });
  }
});

module.exports = router;
