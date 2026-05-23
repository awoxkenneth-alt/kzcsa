require('dotenv').config();
const { supabase, isMock } = require('./config/supabase');

async function seed() {
  console.log(`Starting database seed (Mock Mode: ${isMock})...`);

  try {
    const storeId = 'test-store';
    const ownerUid = 'test-owner-uid';
    const staffUid = 'test-staff-uid';

    // 1. Seed Store
    console.log("Seeding store...");
    await supabase.from('stores').insert({
      id: storeId,
      name: 'Tindahan ni Juan',
      owner_phone: '+639123456789', // Change this to your number to test live SMS
      address: '123 Rizal St, Tondo, Manila',
      created_at: new Date().toISOString()
    });

    // 2. Seed Users
    console.log("Seeding users...");
    
    // Seed Owner Auth & Profile
    if (!isMock) {
      // Create user in Supabase Auth via Admin API
      const { data, error } = await supabase.auth.admin.createUser({
        email: 'owner@tindahan.com',
        password: 'password123',
        email_confirm: true,
        user_metadata: {
          name: 'Juan dela Cruz',
          role: 'owner',
          store_id: storeId
        }
      });
      if (error) {
         console.log("Live owner user auth creation note:", error.message);
      } else if (data && data.user) {
         // Profile is automatically created if handled by triggers, or we insert it manually here depending on schema
         await supabase.from('users').insert({
           id: data.user.id,
           store_id: storeId,
           email: 'owner@tindahan.com',
           role: 'owner',
           name: 'Juan dela Cruz',
           created_at: new Date().toISOString()
         });
      }
    } else {
      // Mock logic inserts directly to users collection
      await supabase.auth.admin.createUser({
        email: 'owner@tindahan.com',
        password: 'password123',
        user_metadata: {
          name: 'Juan dela Cruz',
          role: 'owner',
          store_id: storeId
        }
      });
    }

    // Seed Staff Auth & Profile
    if (!isMock) {
      const { data, error } = await supabase.auth.admin.createUser({
        email: 'staff@tindahan.com',
        password: 'password123',
        email_confirm: true,
        user_metadata: {
          name: 'Maria Santos',
          role: 'staff',
          store_id: storeId
        }
      });
      if (error) {
         console.log("Live staff user auth creation note:", error.message);
      } else if (data && data.user) {
         await supabase.from('users').insert({
           id: data.user.id,
           store_id: storeId,
           email: 'staff@tindahan.com',
           role: 'staff',
           name: 'Maria Santos',
           created_at: new Date().toISOString()
         });
      }
    } else {
      await supabase.auth.admin.createUser({
        email: 'staff@tindahan.com',
        password: 'password123',
        user_metadata: {
          name: 'Maria Santos',
          role: 'staff',
          store_id: storeId
        }
      });
    }

    // 3. Seed Products
    console.log("Seeding products...");
    const products = [
      { id: 'prod-coke', name: 'Coke 1.5L', price: 75.00, stock_qty: 12, low_stock_threshold: 5 },
      { id: 'prod-pancit', name: 'Lucky Me Pancit Canton', price: 15.50, stock_qty: 4, low_stock_threshold: 10 },
      { id: 'prod-milk', name: 'Bear Brand Milk 150g', price: 55.00, stock_qty: 3, low_stock_threshold: 5 },
      { id: 'prod-soysauce', name: 'Silver Swan Soy Sauce 200ml', price: 18.00, stock_qty: 20, low_stock_threshold: 5 },
      { id: 'prod-sardines', name: 'Sardines Ligo Red', price: 26.00, stock_qty: 15, low_stock_threshold: 6 }
    ];

    for (const prod of products) {
      await supabase.from('products').insert({
        ...prod,
        store_id: storeId,
        created_at: new Date().toISOString(),
      });
    }

    // 4. Seed a few past sales
    console.log("Seeding historical sales...");
    const sales = [
      {
        product_id: 'prod-coke',
        product_name: 'Coke 1.5L',
        qty_sold: 2,
        total_price: 150.00,
        sold_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() // 2 hours ago
      },
      {
        product_id: 'prod-soysauce',
        product_name: 'Silver Swan Soy Sauce 200ml',
        qty_sold: 1,
        total_price: 18.00,
        sold_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() // 1 day ago
      }
    ];

    for (const sale of sales) {
      await supabase.from('sales').insert({
        store_id: storeId,
        ...sale,
      });
    }

    console.log("\nDatabase seeded successfully!");
    console.log("----------------------------------------");
    console.log("Credentials for Testing:");
    console.log("Owner: owner@tindahan.com / password123");
    console.log("Staff: staff@tindahan.com / password123");
    console.log("----------------------------------------\n");

  } catch (error) {
    console.error("Error during database seed:", error);
  }
}

// Run the seed function
seed();
