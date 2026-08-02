import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import PublicLayout from './components/PublicLayout';

import Login from './pages/Login';

import AdminDashboard from './pages/admin/AdminDashboard';
import SellerManagement from './pages/admin/SellerManagement';
import BuyerManagement from './pages/admin/BuyerManagement';
import CategoryManagement from './pages/admin/CategoryManagement';
import ProductManagement from './pages/admin/ProductManagement';
import OrderManagement from './pages/admin/OrderManagement';
import AdminReports from './pages/admin/AdminReports';

import SellerDashboard from './pages/seller/SellerDashboard';
import SellerProducts from './pages/seller/SellerProducts';
import SellerOrders from './pages/seller/SellerOrders';
import SellerReports from './pages/seller/SellerReports';

import BuyerDashboard from './pages/buyer/BuyerDashboard';
import ProductList from './pages/buyer/ProductList';
import ProductDetail from './pages/buyer/ProductDetail';
import MyOrders from './pages/buyer/MyOrders';
import Profile from './pages/buyer/Profile';

// Redirect logged-in users to their dashboard
function RoleRedirect() {
  const { userProfile, profileError, logout } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (userProfile) {
      const map = { admin: '/admin', seller: '/seller', buyer: '/buyer' };
      navigate(map[userProfile.role] || '/', { replace: true });
    }
  }, [userProfile]);

  if (profileError) {
    return (
      <div className="page" style={{ maxWidth: 480, margin: '80px auto', textAlign: 'center' }}>
        <div className="alert alert-error" style={{ userSelect: 'all', wordBreak: 'break-all' }}>{profileError}</div>
        <button className="btn btn-secondary" onClick={logout}>Sign out</button>
      </div>
    );
  }
  return <div className="page-loading">Redirecting...</div>;
}

export default function App() {
  const { currentUser } = useAuth();

  return (
    <Routes>
      {/* ── Public routes (no login needed) ── */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<ProductList />} />
        <Route path="/product/:id" element={<ProductDetail />} />
      </Route>

      {/* ── Auth ── */}
      <Route path="/login" element={currentUser ? <RoleRedirect /> : <Login />} />

      {/* ── Admin portal ── */}
      <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><Layout /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="sellers" element={<SellerManagement />} />
        <Route path="buyers" element={<BuyerManagement />} />
        <Route path="categories" element={<CategoryManagement />} />
        <Route path="products" element={<ProductManagement />} />
        <Route path="orders" element={<OrderManagement />} />
        <Route path="reports" element={<AdminReports />} />
      </Route>

      {/* ── Seller portal ── */}
      <Route path="/seller" element={<ProtectedRoute allowedRoles={['seller']}><Layout /></ProtectedRoute>}>
        <Route index element={<SellerDashboard />} />
        <Route path="products" element={<SellerProducts />} />
        <Route path="orders" element={<SellerOrders />} />
        <Route path="reports" element={<SellerReports />} />
      </Route>

      {/* ── Buyer portal (login required) ── */}
      <Route path="/buyer" element={<ProtectedRoute allowedRoles={['buyer']}><Layout /></ProtectedRoute>}>
        <Route index element={<BuyerDashboard />} />
      </Route>
      <Route path="/orders" element={<ProtectedRoute allowedRoles={['buyer']}><Layout /></ProtectedRoute>}>
        <Route index element={<MyOrders />} />
      </Route>
      <Route path="/profile" element={<ProtectedRoute allowedRoles={['buyer']}><Layout /></ProtectedRoute>}>
        <Route index element={<Profile />} />
      </Route>

      {/* ── Fallback ── */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
