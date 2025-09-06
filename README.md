# 🚀 DeshPOS - Railway Deployment

## ✅ Railway + MySQL Ready!

This is a complete Point of Sale (POS) system optimized for Railway deployment with MySQL database.

## 🎯 Features

- **User Authentication** - Secure login system
- **Product Management** - Add, edit, delete products
- **Customer Management** - Customer database
- **Sales Management** - Process sales transactions
- **Analytics Dashboard** - Sales reports and analytics
- **Bengali Language Support** - Full Bengali interface
- **MySQL Database** - Persistent data storage
- **Railway Optimized** - Auto-scaling and deployment

## 🚀 Quick Deploy to Railway

1. **Fork this repository**
2. **Go to [Railway.app](https://railway.app)**
3. **Create new project from GitHub**
4. **Add MySQL database**
5. **Deploy automatically**

## 🔑 Default Login

- **Email:** `xsakib04@gmail.com`
- **Password:** `Mrsakib90#`

## 📁 Files

- `server.js` - Main application (Node.js + Express)
- `package.json` - Dependencies
- `railway.json` - Railway configuration
- `RAILWAY-DEPLOYMENT-GUIDE.md` - Detailed deployment guide

## 🗄️ Database

- **MySQL** - Provided by Railway
- **Automatic table creation**
- **Default data seeding**
- **Connection pooling**

## 🌐 API Endpoints

- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - User logout
- `GET /api/categories` - Get categories
- `POST /api/categories` - Create category
- `GET /api/products` - Get products
- `POST /api/products` - Create product
- `GET /api/customers` - Get customers
- `POST /api/customers` - Create customer
- `GET /api/sales` - Get sales
- `POST /api/sales` - Create sale
- `GET /api/analytics/daily-sales` - Get analytics
- `GET /api/settings` - Get settings
- `PUT /api/settings` - Update settings

## 🛠️ Local Development

```bash
# Install dependencies
npm install

# Set environment variables
export DB_HOST=localhost
export DB_USER=root
export DB_PASSWORD=your_password
export DB_NAME=deshpos

# Start server
npm start
```

## 📊 Railway Features

- **Automatic deployments** from GitHub
- **MySQL database** included
- **Auto-scaling** based on traffic
- **Health checks** and monitoring
- **Custom domains** support
- **HTTPS** enabled by default

## 🎉 Ready to Deploy!

Your POS system is ready for Railway deployment with MySQL database. Just follow the deployment guide and you'll have a fully functional POS system running in minutes!

---

**Made with ❤️ for Railway deployment**
