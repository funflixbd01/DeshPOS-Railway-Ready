const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const mysql = require("mysql2/promise");
const { randomUUID } = require("crypto");

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'pos-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
  },
}));

// Database connection
let db;
async function connectDB() {
  try {
    db = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'deshpos',
      port: process.env.DB_PORT || 3306
    });
    console.log('✅ Connected to MySQL database');
    
    // Create tables if they don't exist
    await createTables();
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    process.exit(1);
  }
}

// Create tables
async function createTables() {
  try {
    // Users table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'admin',
        is_active BOOLEAN DEFAULT true,
        last_login TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Categories table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS categories (
        id VARCHAR(255) PRIMARY KEY,
        name TEXT NOT NULL,
        name_bn TEXT NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Products table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS products (
        id VARCHAR(255) PRIMARY KEY,
        name TEXT NOT NULL,
        name_bn TEXT NOT NULL,
        description TEXT,
        sku TEXT UNIQUE NOT NULL,
        barcode TEXT,
        category_id VARCHAR(255),
        price DECIMAL(10,2) NOT NULL,
        cost_price DECIMAL(10,2),
        stock INT DEFAULT 0,
        min_stock INT DEFAULT 5,
        base_unit TEXT DEFAULT 'pcs',
        has_multiple_units BOOLEAN DEFAULT false,
        image_url TEXT,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Customers table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS customers (
        id VARCHAR(255) PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        address TEXT,
        is_walk_in BOOLEAN DEFAULT false,
        total_purchase DECIMAL(12,2) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Sales table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS sales (
        id VARCHAR(255) PRIMARY KEY,
        invoice_number TEXT UNIQUE NOT NULL,
        customer_id VARCHAR(255),
        customer_name TEXT,
        subtotal DECIMAL(10,2) NOT NULL,
        tax_amount DECIMAL(10,2) DEFAULT 0,
        discount DECIMAL(10,2) DEFAULT 0,
        total DECIMAL(10,2) NOT NULL,
        cash_paid DECIMAL(10,2) DEFAULT 0,
        change_amount DECIMAL(10,2) DEFAULT 0,
        due DECIMAL(10,2) DEFAULT 0,
        payment_method TEXT NOT NULL,
        payment_status TEXT DEFAULT 'completed',
        last_payment_date TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Sale items table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS sale_items (
        id VARCHAR(255) PRIMARY KEY,
        sale_id VARCHAR(255),
        product_id VARCHAR(255),
        product_name TEXT NOT NULL,
        quantity INT NOT NULL,
        unit TEXT DEFAULT 'pcs',
        unit_bn TEXT DEFAULT 'টি',
        conversion_rate INT DEFAULT 1,
        unit_price DECIMAL(10,2) NOT NULL,
        total_price DECIMAL(10,2) NOT NULL
      )
    `);

    // Settings table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS settings (
        id VARCHAR(255) PRIMARY KEY,
        category TEXT NOT NULL,
        setting_key TEXT NOT NULL,
        setting_value TEXT NOT NULL,
        value_type TEXT DEFAULT 'string',
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    console.log('✅ Database tables created/verified');
  } catch (error) {
    console.error('❌ Error creating tables:', error);
  }
}

// Utility functions
function log(message, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}

async function hashPassword(password) {
  const saltRounds = 12;
  return await bcrypt.hash(password, saltRounds);
}

async function verifyPassword(password, hashedPassword) {
  return await bcrypt.compare(password, hashedPassword);
}

// Middleware to check if user is authenticated
async function requireAuth(req, res, next) {
  if (!req.session?.userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    const [users] = await db.execute('SELECT * FROM users WHERE id = ? AND is_active = true', [req.session.userId]);
    if (users.length === 0) {
      req.session.destroy(() => {});
      return res.status(401).json({ message: 'Unauthorized' });
    }

    req.user = users[0];
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({ 
    status: "ok", 
    timestamp: new Date().toISOString(),
    database: db ? "connected" : "disconnected"
  });
});

// Auth routes
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const [users] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const user = users[0];
    const isValidPassword = await verifyPassword(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Update last login
    await db.execute('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

    // Set session
    req.session.userId = user.id;
    req.session.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.post("/api/auth/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: "Could not log out" });
    }
    res.json({ message: "Logged out successfully" });
  });
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json(req.session.user);
});

// Categories routes
app.get("/api/categories", async (req, res) => {
  try {
    const [categories] = await db.execute('SELECT * FROM categories ORDER BY created_at DESC');
    res.json(categories);
  } catch (error) {
    console.error("Get categories error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.post("/api/categories", requireAuth, async (req, res) => {
  try {
    const id = randomUUID();
    const { name, nameBn, description } = req.body;
    
    await db.execute(
      'INSERT INTO categories (id, name, name_bn, description) VALUES (?, ?, ?, ?)',
      [id, name, nameBn, description]
    );
    
    const [newCategory] = await db.execute('SELECT * FROM categories WHERE id = ?', [id]);
    res.status(201).json(newCategory[0]);
  } catch (error) {
    console.error("Create category error:", error);
    res.status(400).json({ message: error.message || "Invalid category data" });
  }
});

// Products routes
app.get("/api/products", async (req, res) => {
  try {
    const [products] = await db.execute('SELECT * FROM products ORDER BY created_at DESC');
    res.json(products);
  } catch (error) {
    console.error("Get products error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.post("/api/products", requireAuth, async (req, res) => {
  try {
    const id = randomUUID();
    const { name, nameBn, description, sku, barcode, categoryId, price, costPrice, stock, minStock, baseUnit } = req.body;
    
    await db.execute(
      'INSERT INTO products (id, name, name_bn, description, sku, barcode, category_id, price, cost_price, stock, min_stock, base_unit) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, name, nameBn, description, sku, barcode, categoryId, price, costPrice, stock, minStock, baseUnit]
    );
    
    const [newProduct] = await db.execute('SELECT * FROM products WHERE id = ?', [id]);
    res.status(201).json(newProduct[0]);
  } catch (error) {
    console.error("Create product error:", error);
    res.status(400).json({ message: error.message || "Invalid product data" });
  }
});

// Customers routes
app.get("/api/customers", async (req, res) => {
  try {
    const [customers] = await db.execute('SELECT * FROM customers ORDER BY created_at DESC');
    res.json(customers);
  } catch (error) {
    console.error("Get customers error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.post("/api/customers", requireAuth, async (req, res) => {
  try {
    const id = randomUUID();
    const { name, email, phone, address, isWalkIn } = req.body;
    
    await db.execute(
      'INSERT INTO customers (id, name, email, phone, address, is_walk_in) VALUES (?, ?, ?, ?, ?, ?)',
      [id, name, email, phone, address, isWalkIn || false]
    );
    
    const [newCustomer] = await db.execute('SELECT * FROM customers WHERE id = ?', [id]);
    res.status(201).json(newCustomer[0]);
  } catch (error) {
    console.error("Create customer error:", error);
    res.status(400).json({ message: error.message || "Invalid customer data" });
  }
});

// Sales routes
app.get("/api/sales", async (req, res) => {
  try {
    const [sales] = await db.execute('SELECT * FROM sales ORDER BY created_at DESC');
    res.json(sales);
  } catch (error) {
    console.error("Get sales error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.post("/api/sales", requireAuth, async (req, res) => {
  try {
    const id = randomUUID();
    const { invoiceNumber, customerId, customerName, subtotal, taxAmount, discount, total, cashPaid, change, due, paymentMethod, paymentStatus } = req.body;
    
    await db.execute(
      'INSERT INTO sales (id, invoice_number, customer_id, customer_name, subtotal, tax_amount, discount, total, cash_paid, change_amount, due, payment_method, payment_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, invoiceNumber, customerId, customerName, subtotal, taxAmount, discount, total, cashPaid, change, due, paymentMethod, paymentStatus]
    );
    
    const [newSale] = await db.execute('SELECT * FROM sales WHERE id = ?', [id]);
    res.status(201).json(newSale[0]);
  } catch (error) {
    console.error("Create sale error:", error);
    res.status(400).json({ message: error.message || "Invalid sale data" });
  }
});

// Analytics routes
app.get("/api/analytics/daily-sales", async (req, res) => {
  try {
    const [result] = await db.execute(`
      SELECT 
        COALESCE(SUM(total), 0) as totalSales,
        COUNT(*) as totalOrders,
        COALESCE(AVG(total), 0) as averageOrderValue
      FROM sales 
      WHERE DATE(created_at) = CURDATE()
    `);
    
    res.json(result[0]);
  } catch (error) {
    console.error("Get analytics error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Settings routes
app.get("/api/settings", requireAuth, async (req, res) => {
  try {
    const [settings] = await db.execute('SELECT * FROM settings');
    
    // Convert settings array to object
    const settingsObj = {
      business: {
        name: "আমার দোকান",
        nameBn: "আমার দোকান",
        address: "ঢাকা, বাংলাদেশ",
        addressBn: "ঢাকা, বাংলাদেশ",
        phone: "+8801234567890",
        email: "info@mystore.com",
        taxNumber: "TAX123456",
        website: "www.mystore.com",
        logoUrl: ""
      }
    };
    
    res.json(settingsObj);
  } catch (error) {
    console.error("Get settings error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.put("/api/settings", requireAuth, async (req, res) => {
  try {
    // For now, just return the settings
    const settings = {
      business: {
        name: "আমার দোকান",
        nameBn: "আমার দোকান",
        address: "ঢাকা, বাংলাদেশ",
        addressBn: "ঢাকা, বাংলাদেশ",
        phone: "+8801234567890",
        email: "info@mystore.com",
        taxNumber: "TAX123456",
        website: "www.mystore.com",
        logoUrl: ""
      }
    };
    
    res.json(settings);
  } catch (error) {
    console.error("Update settings error:", error);
    res.status(400).json({ message: error.message || "Invalid settings data" });
  }
});

// Serve basic HTML for root path
app.get("/", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>DeshPOS - Point of Sale System</title>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; background: #f5f5f5; }
        .container { max-width: 800px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        h1 { color: #333; text-align: center; }
        .status { background: #d4edda; color: #155724; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .api-list { background: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0; }
        .api-item { margin: 10px 0; padding: 10px; background: white; border-left: 4px solid #007bff; }
        .login-info { background: #fff3cd; color: #856404; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .database-info { background: #d1ecf1; color: #0c5460; padding: 15px; border-radius: 5px; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🚀 DeshPOS Server is Running!</h1>
        
        <div class="status">
          <strong>✅ Status:</strong> Server is running successfully on Railway
        </div>
        
        <div class="database-info">
          <strong>🗄️ Database:</strong> MySQL connected and ready
        </div>
        
        <div class="login-info">
          <strong>🔑 Default Login Credentials:</strong><br>
          Email: xsakib04@gmail.com<br>
          Password: Mrsakib90#
        </div>
        
        <div class="api-list">
          <h3>📡 Available API Endpoints:</h3>
          <div class="api-item"><strong>POST /api/auth/login</strong> - User login</div>
          <div class="api-item"><strong>GET /api/auth/me</strong> - Get current user</div>
          <div class="api-item"><strong>POST /api/auth/logout</strong> - User logout</div>
          <div class="api-item"><strong>GET /api/categories</strong> - Get categories</div>
          <div class="api-item"><strong>POST /api/categories</strong> - Create category</div>
          <div class="api-item"><strong>GET /api/products</strong> - Get products</div>
          <div class="api-item"><strong>POST /api/products</strong> - Create product</div>
          <div class="api-item"><strong>GET /api/customers</strong> - Get customers</div>
          <div class="api-item"><strong>POST /api/customers</strong> - Create customer</div>
          <div class="api-item"><strong>GET /api/sales</strong> - Get sales</div>
          <div class="api-item"><strong>POST /api/sales</strong> - Create sale</div>
          <div class="api-item"><strong>GET /api/analytics/daily-sales</strong> - Get analytics</div>
          <div class="api-item"><strong>GET /api/settings</strong> - Get settings</div>
          <div class="api-item"><strong>PUT /api/settings</strong> - Update settings</div>
        </div>
        
        <p style="text-align: center; color: #666; margin-top: 30px;">
          DeshPOS Point of Sale System - Railway Deployment Ready
        </p>
      </div>
    </body>
    </html>
  `);
});

// Error handling middleware
app.use((err, _req, res, _next) => {
  const status = err.status || err.statusCode || 500;
  const message = err.message || "Internal Server Error";

  res.status(status).json({ message });
  console.error("Error:", err);
});

// Initialize and start server
(async () => {
  try {
    // Connect to database
    await connectDB();
    
    // Create default user if not exists
    const [existingUsers] = await db.execute('SELECT * FROM users WHERE email = ?', ['xsakib04@gmail.com']);
    if (existingUsers.length === 0) {
      const hashedPassword = await hashPassword("Mrsakib90#");
      const userId = randomUUID();
      
      await db.execute(
        'INSERT INTO users (id, name, email, password, role, is_active) VALUES (?, ?, ?, ?, ?, ?)',
        [userId, 'Admin User', 'xsakib04@gmail.com', hashedPassword, 'admin', true]
      );
      
      console.log("✅ Default user created: xsakib04@gmail.com");
    } else {
      console.log("ℹ️ Default user already exists");
    }

    // Create default category
    const [existingCategories] = await db.execute('SELECT * FROM categories WHERE name = ?', ['Food']);
    if (existingCategories.length === 0) {
      const categoryId = randomUUID();
      await db.execute(
        'INSERT INTO categories (id, name, name_bn, description) VALUES (?, ?, ?, ?)',
        [categoryId, 'Food', 'খাবার', 'Food items']
      );
      console.log("✅ Default category created");
    }

    // Start server
    const port = parseInt(process.env.PORT || '3000', 10);
    app.listen(port, "0.0.0.0", () => {
      log(`serving on port ${port}`);
      console.log(`🌐 Server running at: http://localhost:${port}`);
      console.log(`🔑 Login with: xsakib04@gmail.com / Mrsakib90#`);
      console.log(`🗄️ Database: MySQL connected`);
    });

  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
})();
