require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors({
  origin: '*', // For development, allow any origin. In production, configure this properly.
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Import routes
const authRouter = require('./routes/auth');
const productsRouter = require('./routes/products');
const restockRouter = require('./routes/restock');
const salesRouter = require('./routes/sales');
const chatRouter = require('./routes/chat');
const { isMock } = require('./config/supabase');

// Route Middlewares
app.use('/auth', authRouter);
app.use('/products', productsRouter);
app.use('/restock', restockRouter);
app.use('/sales', salesRouter);
app.use('/chat', chatRouter);

// Health check route
app.get('/health', (req, res) => {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  res.json({ 
    status: 'ok', 
    time: new Date().toISOString(), 
    mockMode: require('./config/supabase').isMock,
    keyPrefix: key.substring(0, 15)
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Global error handler caught:", err);
  res.status(500).json({ error: 'Internal Server Error' });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Sari-Sari Store Inventory backend running on port ${PORT}`);
});
