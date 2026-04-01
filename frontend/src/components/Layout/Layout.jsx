import React, { useState } from 'react';
import Header from "./Header.jsx";
import Sidebar from "./Sidebar";

const Layout = ({ children }) => {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const farmName = localStorage.getItem('farmName') || 'Green Pastures Farm';

    return (
        <div className="min-h-screen bg-gray-50">
            <Sidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />

            <div className="lg:pl-64">
                <Header
                    onMenuClick={() => setSidebarOpen(true)}
                    farmName={farmName}
                />

                <main className="py-6">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default Layout;