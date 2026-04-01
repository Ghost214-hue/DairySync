import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './i18n';

import Layout from './components/Layout/Layout';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import FarmSetup from './components/Farm/FarmSetup';
import Dashboard from './components/Dashboard/Dashboard';
import HerdManagement from './components/Herd/HerdManagement';
import MilkProduction from './components/Milk/MilkProduction';
import HealthManagement from './components/Health/HealthManagement';
import StaffManagement from './components/Staff/StaffManagement';
import Marketplace from './components/Marketplace/Marketplace';
import { FarmProvider } from './context/FarmContext';

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  const currentFarm = localStorage.getItem('currentFarm');

  if (!token) return <Navigate to="/login" replace />;
  if (!currentFarm) return <Navigate to="/farm-setup" replace />;
  return children;
};

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <FarmProvider>
          <Toaster position="top-right" />
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/farm-setup" element={<FarmSetup />} />

            {/* Protected routes */}
            <Route path="/" element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/cows" element={
              <ProtectedRoute>
                <Layout>
                  <HerdManagement />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/milk" element={
              <ProtectedRoute>
                <Layout>
                  <MilkProduction />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/health" element={
              <ProtectedRoute>
                <Layout>
                  <HealthManagement />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/staff" element={
              <ProtectedRoute>
                <Layout>
                  <StaffManagement />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/marketplace" element={
              <ProtectedRoute>
                <Layout>
                  <Marketplace />
                </Layout>
              </ProtectedRoute>
            } />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </FarmProvider>
      </Router>
    </QueryClientProvider>
  );
}

export default App;