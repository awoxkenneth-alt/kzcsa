const express = require('express');
const router = express.Router();
const { supabase, isMock } = require('../config/supabase');

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    // 1. Authenticate with Supabase
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (authError || !authData.user) {
      return res.status(401).json({ error: authError?.message || 'Invalid email or password' });
    }

    const uid = authData.user.id;
    const token = authData.session.access_token;

    // 2. Retrieve user profile from Supabase
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', uid)
      .single();

    if (userError || !userData) {
      return res.status(404).json({ error: 'User profile not found in database' });
    }
    
    // 3. Retrieve store details
    const { data: storeData, error: storeError } = await supabase
      .from('stores')
      .select('*')
      .eq('id', userData.store_id)
      .single();

    if (storeError || !storeData) {
      return res.status(404).json({ error: 'Store associated with this account not found' });
    }

    res.json({
      token,
      user: {
        uid,
        email,
        role: userData.role,
        store_id: userData.store_id
      },
      store: {
        id: userData.store_id,
        name: storeData.name,
        owner_phone: storeData.owner_phone,
        address: storeData.address
      }
    });

  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: 'Internal Server Error during login' });
  }
});

router.post('/signup', async (req, res) => {
  const { email, password, name, storeName } = req.body;

  if (!email || !password || !name || !storeName) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    // 1. Create User in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name, role: 'owner' }
      }
    });

    if (authError || !authData.user) {
      return res.status(400).json({ error: authError?.message || 'Failed to create user account' });
    }

    const uid = authData.user.id;
    // In mock mode, we might not get a session immediately on signUp
    const token = authData.session?.access_token; 

    // Generate a new store ID
    const store_id = `store_${Math.random().toString(36).substr(2, 9)}`;

    // 2. Create Store Profile
    const { error: storeError } = await supabase.from('stores').insert({
      id: store_id,
      name: storeName,
      created_at: new Date().toISOString()
    });

    if (storeError) {
      console.error("Store creation error:", storeError);
      return res.status(500).json({ error: 'Failed to create store profile' });
    }

    // 3. Create User Profile
    const { error: userError } = await supabase.from('users').insert({
      id: uid,
      store_id,
      email,
      name,
      role: 'owner',
      created_at: new Date().toISOString()
    });

    if (userError) {
      console.error("User profile error:", userError);
      return res.status(500).json({ error: 'Failed to create user profile' });
    }

    // If we didn't get a session (e.g. if email confirmation is required by Supabase settings),
    // we should try to log them in directly or inform them to check email.
    // For this app, we'll assume auto-confirm is off or we just return success without token.
    if (!token) {
       // Attempt manual login to get token (works if auto-confirm is on)
       const { data: loginData } = await supabase.auth.signInWithPassword({ email, password });
       if (loginData?.session) {
         return res.json({
           token: loginData.session.access_token,
           user: { uid, email, role: 'owner', store_id },
           store: { id: store_id, name: storeName }
         });
       }
       return res.status(201).json({ message: 'Account created. Please check your email to verify.', user: { email } });
    }

    res.status(201).json({
      token,
      user: { uid, email, role: 'owner', store_id },
      store: { id: store_id, name: storeName }
    });

  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ error: 'Internal Server Error during registration' });
  }
});

module.exports = router;
