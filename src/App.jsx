import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Pages
import Home from './user/pages/Home';
import FindDonors from './user/pages/FindDonors';
import Profile from './user/pages/Profile';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './admin/pages/AdminDashboard';
import HealthTips from './user/pages/HealthTips';

// Shared Components
import UserHeader from './user/components/UserHeader';
import Footer from './components/Footer';
import RequestModal from './components/RequestModal';
import LifePulseAssistant from './components/LifePulseAssistant';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';

// Auth & Role Guard: Redirects unauthenticated visitors to /login and enforces strict role separation
function ProtectedRoute({ children, allowedRole }) {
  const token = sessionStorage.getItem('token');
  const user = JSON.parse(sessionStorage.getItem('user') || '{}');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/'} replace />;
  }

  return children;
}

// Layout Wrapper
function UserLayout({ children, onRequestClick }) {
  return (
    <div className="min-h-screen bg-[#0f0f11] text-white flex flex-col justify-between relative">
      <UserHeader onRequestClick={onRequestClick} />
      <main className="flex-1 pb-24 sm:pb-12">{children}</main>
      <LifePulseAssistant />
      <Footer />
    </div>
  );
}

function App() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleOpenModal = () => setIsModalOpen(true);
  const handleCloseModal = () => setIsModalOpen(false);

  return (
    <Router>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#1a1a1a',
            color: '#fff',
            border: '1px solid #333',
          },
          success: {
            iconTheme: {
              primary: '#10b981',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />
      <Routes>
        <Route
          path="/"
          element={
            <ProtectedRoute allowedRole="user">
              <UserLayout onRequestClick={handleOpenModal}>
                <Home />
              </UserLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/requests"
          element={
            <ProtectedRoute allowedRole="user">
              <UserLayout onRequestClick={handleOpenModal}>
                <FindDonors />
              </UserLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRole="user">
              <UserLayout onRequestClick={handleOpenModal}>
                <Profile />
              </UserLayout>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/health-tips"
          element={
            <ProtectedRoute allowedRole="user">
              <HealthTips />
            </ProtectedRoute>
          }
        />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
      </Routes>

      <RequestModal isOpen={isModalOpen} onClose={handleCloseModal} />
    </Router>
  );
}

export default App;