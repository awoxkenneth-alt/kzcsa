/**
 * Backend API verification script
 * Run while backend server is running!
 */

const BACKEND_URL = 'http://localhost:5000';

async function runTests() {
  console.log("Starting backend verification test...");
  let token = '';

  try {
    // 1. Auth Login
    console.log("\nTesting POST /auth/login...");
    const loginRes = await fetch(`${BACKEND_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'owner@tindahan.com',
        password: 'password123'
      })
    });

    const loginData = await loginRes.json();
    if (!loginRes.ok) {
      throw new Error(`Login failed: ${JSON.stringify(loginData)}`);
    }

    token = loginData.token;
    console.log("✓ Login successful! Token acquired:", token.substring(0, 20) + "...");
    console.log("Store Name:", loginData.store.name);
    console.log("Owner Phone:", loginData.store.owner_phone);

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };

    // 2. Fetch products
    console.log("\nTesting GET /products...");
    const prodRes = await fetch(`${BACKEND_URL}/products`, { headers });
    const products = await prodRes.json();
    if (!prodRes.ok) {
      throw new Error(`Fetch products failed: ${JSON.stringify(products)}`);
    }
    console.log(`✓ Products fetched! Found ${products.length} products.`);
    console.log("Sample product:", products[0]);

    // 3. Add a product
    console.log("\nTesting POST /products (Add new item)...");
    const newProductRes = await fetch(`${BACKEND_URL}/products`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: 'SkyFlakes Crackers',
        price: 8.50,
        stock_qty: 5,
        low_stock_threshold: 4
      })
    });
    const newProduct = await newProductRes.json();
    if (!newProductRes.ok) {
      throw new Error(`Add product failed: ${JSON.stringify(newProduct)}`);
    }
    console.log("✓ Product added successfully! Product ID:", newProduct.id);

    // 4. Restock a product
    console.log("\nTesting POST /restock...");
    const restockRes = await fetch(`${BACKEND_URL}/restock`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        product_id: newProduct.id,
        qty_received: 10
      })
    });
    const restockData = await restockRes.json();
    if (!restockRes.ok) {
      throw new Error(`Restock failed: ${JSON.stringify(restockData)}`);
    }
    console.log(`✓ Restock successful! New stock of ${restockData.product_name} is ${restockData.new_stock}`);

    // 5. Log a sale (bringing stock below threshold)
    // Current stock is 5 (initial) + 10 (restocked) = 15.
    // Let's sell 12 units. Remaining stock will be 3, which is below the threshold of 4.
    // This should trigger the low stock SMS alert!
    console.log("\nTesting POST /sales (Log a sale that triggers low-stock SMS)...");
    const saleRes = await fetch(`${BACKEND_URL}/sales`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        product_id: newProduct.id,
        qty_sold: 12
      })
    });
    const saleData = await saleRes.json();
    if (!saleRes.ok) {
      throw new Error(`Sale logging failed: ${JSON.stringify(saleData)}`);
    }
    console.log("✓ Sale logged successfully!");
    console.log(`Product: ${saleData.product_name}, Sold: ${saleData.qty_sold}, Total Price: ₱${saleData.total_price}`);
    console.log(`Remaining stock: ${saleData.new_stock} (Threshold: 4)`);
    console.log(`Low Stock SMS Triggered: ${saleData.sms_alert_sent ? "Yes" : "No"}`);

    // 6. Get Sales History
    console.log("\nTesting GET /sales/history...");
    const historyRes = await fetch(`${BACKEND_URL}/sales/history`, { headers });
    const history = await historyRes.json();
    if (!historyRes.ok) {
      throw new Error(`Fetch history failed: ${JSON.stringify(history)}`);
    }
    console.log(`✓ Sales history fetched! Found ${history.length} sales logs.`);
    console.log("Recent sale log in history:", history[0]);

    console.log("\n==========================================");
    console.log("✓ ALL BACKEND API TESTS COMPLETED SUCCESSFULLY!");
    console.log("==========================================\n");

  } catch (error) {
    console.error("✗ TEST RUN FAILED:", error.message);
  }
}

runTests();
