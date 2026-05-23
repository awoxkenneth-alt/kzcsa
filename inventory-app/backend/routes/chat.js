const express = require('express');
const router = express.Router();
const { supabase } = require('../config/supabase');
const authMiddleware = require('../middleware/auth');
const { GoogleGenAI } = require('@google/genai');

// Initialize Gemini client if API key is present
const apiKey = process.env.GEMINI_API_KEY;
let ai = null;
if (apiKey) {
  try {
    ai = new GoogleGenAI({ apiKey });
  } catch (err) {
    console.error("Failed to initialize GoogleGenAI:", err);
  }
}

// Apply auth middleware to protect chat routes
router.use(authMiddleware);

/**
 * POST /chat
 * Send a message to the AI assistant with store context
 */
router.post('/', async (req, res) => {
  try {
    const { store_id } = req.user;
    const { message } = req.body;

    if (!message || message.trim() === '') {
      return res.status(400).json({ error: 'Message is required' });
    }

    if (!ai) {
      return res.status(503).json({ 
        error: 'AI is not configured. Please add GEMINI_API_KEY to your environment variables.' 
      });
    }

    // 1. Fetch current inventory context
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('*')
      .eq('store_id', store_id)
      .order('name', { ascending: true });

    if (productsError) {
      console.error("Error fetching products for chat context:", productsError);
      return res.status(500).json({ error: 'Failed to retrieve store context for AI' });
    }

    // 2. Format context for the AI
    const inventoryContext = products.map(p => 
      `- ${p.name}: ${p.stock_qty} in stock (Price: ₱${p.price}, Low Stock Threshold: ${p.low_stock_threshold})`
    ).join('\n');

    const systemInstruction = `
You are a helpful, friendly, and professional AI Assistant for a Sari-Sari Store (a small convenience store in the Philippines). 
The store owner relies on you for insights about their inventory, sales, and business operations.
Keep your answers concise, practical, and conversational. You can use common Filipino terms like "Po" or "Tita/Tito" to sound friendly if appropriate.

Here is the current inventory data for the store:
${inventoryContext || 'No products in inventory yet.'}

Answer the user's question based on this data. If they ask about something not in the data, try your best to answer generally or remind them what data you have access to.
    `.trim();

    // 3. Call Gemini
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: message,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      }
    });

    res.json({
      reply: response.text
    });

  } catch (error) {
    console.error("Error in AI Chat:", error);
    res.status(500).json({ error: 'Failed to generate AI response' });
  }
});

module.exports = router;
