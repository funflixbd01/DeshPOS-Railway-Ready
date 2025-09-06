# 🚀 DeshPOS Railway Deployment Guide

## ✅ Railway + MySQL Ready!

This version is specifically designed for Railway deployment with MySQL database.

## 📋 Prerequisites
- Railway account (free tier available)
- GitHub account (for code repository)

## 🔧 Step 1: Prepare Your Repository

### 1.1 Upload Files to GitHub
1. Create a new repository on GitHub
2. Upload all files from this folder:
   - `server.js` (main application)
   - `package.json` (dependencies)
   - `railway.json` (Railway configuration)

### 1.2 Repository Structure
```
your-repo/
├── server.js          ← Main application file
├── package.json       ← Dependencies
└── railway.json       ← Railway configuration
```

## ⚙️ Step 2: Deploy to Railway

### 2.1 Create New Project
1. Go to [Railway.app](https://railway.app)
2. Sign in with GitHub
3. Click **"New Project"**
4. Select **"Deploy from GitHub repo"**
5. Choose your repository

### 2.2 Add MySQL Database
1. In your Railway project dashboard
2. Click **"New"** → **"Database"** → **"MySQL"**
3. Railway will automatically create a MySQL database
4. Note down the connection details

### 2.3 Configure Environment Variables
In Railway project settings, add these environment variables:

```env
NODE_ENV=production
PORT=3000
SESSION_SECRET=your-super-secret-session-key-change-this-in-production

# MySQL Database (Railway will provide these)
DB_HOST=your-mysql-host
DB_USER=your-mysql-user
DB_PASSWORD=your-mysql-password
DB_NAME=your-mysql-database
DB_PORT=3306
```

### 2.4 Deploy
1. Railway will automatically detect the `package.json`
2. It will install dependencies and start the server
3. Your app will be available at the provided Railway URL

## 🌐 Step 3: Access Your Application

1. Go to your Railway project dashboard
2. Click on the **"Deployments"** tab
3. Click on your deployment to get the URL
4. Visit the URL to access your POS system

### Default Login Credentials:
- **Email:** `xsakib04@gmail.com`
- **Password:** `Mrsakib90#`

## 🗄️ Step 4: Database Features

### 4.1 Automatic Table Creation
The application automatically creates all necessary tables:
- `users` - User authentication
- `categories` - Product categories
- `products` - Product inventory
- `customers` - Customer management
- `sales` - Sales transactions
- `sale_items` - Sale line items
- `settings` - System settings

### 4.2 Default Data
- Default admin user is created automatically
- Default "Food" category is created
- All tables are ready for use

## 🛠️ Step 5: Railway Features

### 5.1 Automatic Deployments
- Railway automatically deploys when you push to GitHub
- No manual deployment needed
- Automatic scaling based on traffic

### 5.2 Database Management
- MySQL database is managed by Railway
- Automatic backups
- Easy to scale
- Connection pooling included

### 5.3 Monitoring
- Built-in monitoring and logging
- Health checks at `/api/health`
- Automatic restarts on failure

## 🔧 Step 6: Custom Domain (Optional)

### 6.1 Add Custom Domain
1. Go to Railway project settings
2. Click **"Domains"**
3. Add your custom domain
4. Update DNS records as instructed

## 📊 Features Included

✅ **Railway Optimized**
✅ **MySQL Database Integration**
✅ **Automatic Table Creation**
✅ **User Authentication**
✅ **Product Management**
✅ **Customer Management**
✅ **Sales Management**
✅ **Analytics Dashboard**
✅ **Settings Management**
✅ **Bengali Language Support**
✅ **Responsive Design**
✅ **Health Checks**
✅ **Auto Scaling**

## 🎯 Success Indicators

✅ Application loads without errors
✅ Database connection successful
✅ Login page appears
✅ Can login with default credentials
✅ Dashboard loads successfully
✅ All features work properly
✅ No module errors

## 🚀 Quick Start

1. **Upload files to GitHub repository**
2. **Create Railway project from GitHub**
3. **Add MySQL database in Railway**
4. **Set environment variables**
5. **Deploy automatically**
6. **Visit your Railway URL**

**That's it! Your POS system is live on Railway with MySQL!** 🎉

## 💡 Tips

- Railway free tier includes 500 hours of usage per month
- MySQL database is included in Railway plans
- Automatic HTTPS is enabled
- No server management needed
- Easy to scale up when needed

---

**🎉 Congratulations! Your DeshPOS is now live on Railway with MySQL database!**
