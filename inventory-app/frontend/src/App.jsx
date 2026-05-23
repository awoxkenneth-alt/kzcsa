import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './components/Toast';
import { SyncManager } from './components/SyncManager';
import { Layout } from './components/Layout';

// Pages
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import LogSale from './pages/LogSale';
import Restock from './pages/Restock';
import AddProduct from './pages/AddProduct';
import History from './pages/History';
import ChatBot from './pages/ChatBot';

function App() {
  return (
    <ToastProvider>
      <SyncManager />
      <Router>
        <Routes>
          {/* Unauthenticated Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Authenticated Routes wrapped in mobile Layout */}
          <Route
            path="/"
            element={
              <Layout>
                <Dashboard />
              </Layout>
            }
          />
          <Route
            path="/products"
            element={
              <Layout>
                <Products />
              </Layout>
            }
          />
          <Route
            path="/products/add"
            element={
              <Layout>
                <AddProduct />
              </Layout>
            }
          />
          <Route
            path="/products/edit"
            element={
              <Layout>
                <AddProduct />
              </Layout>
            }
          />
          <Route
            path="/products/sale"
            element={
              <Layout>
                <LogSale />
              </Layout>
            }
          />
          <Route
            path="/products/restock"
            element={
              <Layout>
                <Restock />
              </Layout>
            }
          />
          <Route
            path="/history"
            element={
              <Layout>
                <History />
              </Layout>
            }
          />
          <Route
            path="/chat"
            element={
              <Layout>
                <ChatBot />
              </Layout>
            }
          />
        </Routes>
      </Router>
    </ToastProvider>
  );
}

export default App;
