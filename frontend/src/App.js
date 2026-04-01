import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Components
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import FarmSetup from './components/Farm/FarmSetup';
import Dashboard from './components/Dashboard/Dashboard';
import HerdManagement from './components/Herd/HerdManagement';
import MilkProduction from './components/Milk/MilkProduction';
import HealthManagement from './components/Health/HealthManagement';
import Layout from './components/Layout/Layout';

// Context
import { FarmProvider } from './context/FarmContext';

// Protected Route Component - Checks if user is logged in
const ProtectedRoute = ({ children }) => {
    const token = localStorage.getItem('token');
    if (!token) {
        return <Navigate to="/login" replace />;
    }
    return children;
};

// Farm Setup Guard - Checks if user has a farm set up
const FarmSetupGuard = ({ children }) => {
    const token = localStorage.getItem('token');
    const currentFarm = localStorage.getItem('currentFarm');
    
    if (!token) {
        return <Navigate to="/login" replace />;
    }
    
    // If no farm is selected/set up, redirect to farm-setup
    if (!currentFarm) {
        return <Navigate to="/farm-setup" replace />;
    }
    
    return children;
};

const queryClient = new QueryClient();

function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <Router>
                <FarmProvider>
                    <Toaster position="top-right" />
                    <Routes>
                        {/* Public Routes */}
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        
                        {/* Farm Setup Route - Protected but no farm required yet */}
                        <Route path="/farm-setup" element={
                            <ProtectedRoute>
                                <FarmSetup />
                            </ProtectedRoute>
                        } />
                        
                        {/* Protected Routes with Farm Setup Guard */}
                        <Route path="/" element={
                            <ProtectedRoute>
                                <FarmSetupGuard>
                                    <Layout>
                                        <Dashboard />
                                    </Layout>
                                </FarmSetupGuard>
                            </ProtectedRoute>
                        } />
                        
                        <Route path="/herd" element={
                            <ProtectedRoute>
                                <FarmSetupGuard>
                                    <Layout>
                                        <HerdManagement />
                                    </Layout>
                                </FarmSetupGuard>
                            </ProtectedRoute>
                        } />
                        
                        <Route path="/milk" element={
                            <ProtectedRoute>
                                <FarmSetupGuard>
                                    <Layout>
                                        <MilkProduction />
                                    </Layout>
                                </FarmSetupGuard>
                            </ProtectedRoute>
                        } />
                        
                        <Route path="/health" element={
                            <ProtectedRoute>
                                <FarmSetupGuard>
                                    <Layout>
                                        <HealthManagement />
                                    </Layout>
                                </FarmSetupGuard>
                            </ProtectedRoute>
                        } />
                        
                        {/* Catch all - redirect to dashboard if logged in, otherwise to login */}
                        <Route path="*" element={
                            <Navigate to="/" replace />
                        } />
                    </Routes>
                </FarmProvider>
            </Router>
        </QueryClientProvider>
    );
}

export default App;