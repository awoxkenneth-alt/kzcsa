const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_API_KEY;

let supabase;
let isMock = false;

// Initialize Mock Setup function
function initializeMock() {
  isMock = true;
  const mockFilePath = path.join(__dirname, '..', 'mock_db.json');

  // Helper to read database
  const readDB = () => {
    if (!fs.existsSync(mockFilePath)) {
      const defaultDB = {
        stores: {},
        users: {},
        products: {},
        sales: {}
      };
      fs.writeFileSync(mockFilePath, JSON.stringify(defaultDB, null, 2), 'utf-8');
      return defaultDB;
    }
    try {
      return JSON.parse(fs.readFileSync(mockFilePath, 'utf-8'));
    } catch (e) {
      return { stores: {}, users: {}, products: {}, sales: {} };
    }
  };

  // Helper to write database
  const writeDB = (data) => {
    fs.writeFileSync(mockFilePath, JSON.stringify(data, null, 2), 'utf-8');
  };

  // Build a query chain simulator for Supabase
  class MockQueryBuilder {
    constructor(tableName) {
      this.tableName = tableName;
      this.db = readDB();
      this.tableData = this.db[tableName] || {};
      this.results = Object.keys(this.tableData).map(id => ({
        id,
        ...this.tableData[id]
      }));
      this.queryType = 'select'; // 'select', 'insert', 'update', 'delete'
      this.payload = null;
      this.singleResult = false;
    }

    select(columns = '*') {
      if (this.queryType === 'select') {
        this.queryType = 'select';
      }
      return this;
    }

    insert(data) {
      this.queryType = 'insert';
      this.payload = Array.isArray(data) ? data : [data];
      return this;
    }

    update(data) {
      this.queryType = 'update';
      this.payload = data;
      return this;
    }

    delete() {
      this.queryType = 'delete';
      return this;
    }

    eq(column, value) {
      this.results = this.results.filter(row => row[column] === value);
      return this;
    }
    
    neq(column, value) {
      this.results = this.results.filter(row => row[column] !== value);
      return this;
    }

    order(column, { ascending = true } = {}) {
      this.results = this.results.sort((a, b) => {
        let valA = a[column];
        let valB = b[column];
        
        if (typeof valA === 'string' && typeof valB === 'string') {
          const dateA = Date.parse(valA);
          const dateB = Date.parse(valB);
          if (!isNaN(dateA) && !isNaN(dateB)) {
            valA = dateA;
            valB = dateB;
          }
        }

        if (valA < valB) return ascending ? -1 : 1;
        if (valA > valB) return ascending ? 1 : -1;
        return 0;
      });
      return this;
    }

    single() {
      this.singleResult = true;
      return this;
    }

    maybeSingle() {
      this.singleResult = true;
      return this;
    }

    async then(resolve, reject) {
      try {
        const fullDB = readDB();
        
        if (this.queryType === 'select') {
          if (this.singleResult) {
            resolve({ data: this.results.length > 0 ? this.results[0] : null, error: null });
          } else {
            resolve({ data: this.results, error: null });
          }
        } 
        
        else if (this.queryType === 'insert') {
          const inserted = [];
          for (const item of this.payload) {
            const id = item.id || Math.random().toString(36).substring(2, 15);
            const row = { ...item, id };
            if (!fullDB[this.tableName]) fullDB[this.tableName] = {};
            fullDB[this.tableName][id] = row;
            inserted.push(row);
          }
          writeDB(fullDB);
          if (this.singleResult) {
             resolve({ data: inserted[0], error: null });
          } else {
             resolve({ data: inserted, error: null });
          }
        }
        
        else if (this.queryType === 'update') {
          const updated = [];
          for (const row of this.results) {
            const id = row.id;
            const updatedRow = { ...fullDB[this.tableName][id], ...this.payload };
            fullDB[this.tableName][id] = updatedRow;
            updated.push(updatedRow);
          }
          writeDB(fullDB);
          if (this.singleResult) {
             resolve({ data: updated[0], error: null });
          } else {
             resolve({ data: updated, error: null });
          }
        }

        else if (this.queryType === 'delete') {
          const deleted = [];
          for (const row of this.results) {
            const id = row.id;
            deleted.push(fullDB[this.tableName][id]);
            delete fullDB[this.tableName][id];
          }
          writeDB(fullDB);
          resolve({ data: deleted, error: null });
        }
      } catch (error) {
        resolve({ data: null, error });
      }
    }
  }

  // Create Mock Supabase object
  supabase = {
    from: (tableName) => new MockQueryBuilder(tableName),
    auth: {
      signInWithPassword: async ({ email, password }) => {
        const fullDB = readDB();
        const users = fullDB.users || {};
        const uid = Object.keys(users).find(key => users[key].email === email);
        
        if (!uid || password !== 'password123') {
          return { data: { user: null, session: null }, error: new Error('Invalid login credentials') };
        }

        return {
          data: {
            user: { id: uid, email },
            session: { access_token: `mock-token-${email}` }
          },
          error: null
        };
      },
      getUser: async (token) => {
        if (token && token.startsWith('mock-token-')) {
          const email = token.replace('mock-token-', '');
          const fullDB = readDB();
          const users = fullDB.users || {};
          const uid = Object.keys(users).find(key => users[key].email === email) || 'mock-uid';
          return {
            data: { user: { id: uid, email } },
            error: null
          };
        }
        return { data: { user: null }, error: new Error('Invalid token') };
      },
      admin: {
        createUser: async (attributes) => {
          const fullDB = readDB();
          const uid = Math.random().toString(36).substring(2, 15);
          
          if (!fullDB.users) fullDB.users = {};
          
          fullDB.users[uid] = {
            email: attributes.email,
            role: attributes.user_metadata?.role || 'staff',
            store_id: attributes.user_metadata?.store_id || 'test-store',
            name: attributes.user_metadata?.name || 'Staff'
          };
          writeDB(fullDB);
          return { data: { user: { id: uid, email: attributes.email } }, error: null };
        }
      }
    }
  };
}

if (supabaseUrl && supabaseKey) {
  try {
    supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
    console.log("Supabase Client initialized successfully.");
  } catch (error) {
    console.error("Supabase initialization failed. Falling back to Mock DB.", error);
    initializeMock();
  }
} else {
  console.log("No Supabase environment variables provided. Falling back to local Mock JSON database.");
  initializeMock();
}

module.exports = { supabase, isMock };
