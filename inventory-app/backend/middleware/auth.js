const { supabase } = require('../config/supabase');

module.exports = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    const token = authHeader.split(' ')[1];
    
    // Verify the Supabase JWT Token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      console.error("Token verification failed:", authError?.message);
      return res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }

    const uid = user.id;
    const email = user.email;

    // Fetch user details from DB
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', uid)
      .single();

    if (userError || !userData) {
      return res.status(403).json({ error: 'Forbidden: User profile not found' });
    }
    
    // Fetch store details to make sure it exists
    const { data: storeData, error: storeError } = await supabase
      .from('stores')
      .select('*')
      .eq('id', userData.store_id)
      .single();

    if (storeError || !storeData) {
      return res.status(404).json({ error: 'Store not found' });
    }

    // Attach to request object
    req.user = {
      uid,
      email,
      role: userData.role,
      store_id: userData.store_id,
      store_name: storeData.name,
      owner_phone: storeData.owner_phone
    };

    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    res.status(500).json({ error: 'Internal Server Error during authentication' });
  }
};
