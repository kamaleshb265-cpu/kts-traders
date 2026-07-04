# 🛒 D-Mart Shopping Website

A full-stack e-commerce platform with **Admin**, **Seller**, and **Buyer** portals — built with React + Firebase.

---

## 🚀 Quick Start

### Step 1: Install Node.js
Go to https://nodejs.org and download the **LTS version** for Windows.
Run the installer, keep all defaults. **Restart your terminal** after installing.

### Step 2: Install Firebase CLI
```bash
npm install -g firebase-tools
```

### Step 3: Install project dependencies
```bash
cd dmart-shopping
npm install
```

### Step 4: Set up Firebase
1. Go to https://console.firebase.google.com
2. Click **"Create a project"** → Name it `dmart-shopping`
3. Enable these services:
   - **Authentication** → Sign-in method → Email/Password ✓
   - **Firestore Database** → Start in **test mode**
   - **Storage** → Get started

4. Go to **Project Settings** → **Your apps** → Click the **</>** (Web) icon
5. Register app, copy the `firebaseConfig` object

### Step 5: Configure your Firebase credentials
Copy `.env.example` to `.env` and fill in your Firebase values:
```
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### Step 6: Create the Admin account
In Firebase Console → Authentication → Users → Add User:
- Email: `admin@dmart.com`
- Password: `Admin@123`

Then in Firestore → users collection → Add document:
- Document ID: (paste the UID from the user you just created)
- Fields:
  - `name`: "Admin"
  - `email`: "admin@dmart.com"
  - `role`: "admin"
  - `status`: "active"

### Step 7: Run the app locally
```bash
npm run dev
```
Open http://localhost:5173

---

## 🌐 Deploy to Firebase Hosting (Make it live for everyone!)

### Login to Firebase
```bash
firebase login
```

### Initialize hosting
```bash
firebase init hosting
```
- Select your project
- Set public directory to: `dist`
- Configure as single-page app: **Yes**

### Build and Deploy
```bash
npm run build
firebase deploy
```

Your site will be live at: `https://your-project.web.app` 🎉

---

## 👤 User Roles

| Role | Access | How to Create |
|------|--------|---------------|
| **Admin** | Full platform control, all reports | Create manually in Firebase Console |
| **Seller** | Add/manage products, view orders | Register on website → select "Seller" |
| **Buyer** | Browse, cart, orders, wishlist | Register on website → select "Buyer" |

---

## 📱 Features

### Admin Portal
- ✅ Dashboard with charts (revenue, orders, monthly trends)
- ✅ Seller Management (activate/deactivate/delete)
- ✅ Buyer Management
- ✅ Category Management (parent + subcategories, seed defaults)
- ✅ Product Management (view all, delete, feature)
- ✅ Order Management (update status)
- ✅ Reports (revenue, pie charts, top sellers)

### Seller Portal
- ✅ Dashboard with sales stats
- ✅ Product Management (add/edit/delete with image upload)
- ✅ Order Management (accept, pack, ship, deliver)
- ✅ Reports (monthly sales, daily sales, buyer list)

### Buyer Portal
- ✅ Beautiful dashboard with featured products
- ✅ Product browsing with search, filters, sort
- ✅ Product detail with reviews & ratings
- ✅ Shopping cart with quantity management
- ✅ Wishlist
- ✅ Checkout with delivery address
- ✅ Order tracking with visual progress bar
- ✅ Profile management

---

## 🗃️ Database Structure (Firestore)

```
users/{uid}         → name, email, role, phone, status
categories/{id}     → name, parentId
products/{id}       → name, brand, price, discount, stock, sellerId, images[]
cart/{uid}/items    → productId, name, price, quantity
wishlist/{uid}/items→ productId, name, price
orders/{id}         → buyerId, sellerIds[], items[], totalAmount, status, address
reviews/{id}        → productId, buyerId, rating, comment
```

---

## 🛠️ Tech Stack

| Technology | Purpose |
|-----------|---------|
| React 18 | Frontend UI |
| Vite | Build tool |
| React Router v6 | Navigation |
| Firebase Auth | Authentication |
| Firebase Firestore | Database |
| Firebase Storage | Image uploads |
| Firebase Hosting | Deployment |
| Recharts | Analytics charts |
