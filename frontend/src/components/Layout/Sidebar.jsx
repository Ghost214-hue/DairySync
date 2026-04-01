import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    LayoutDashboard,
    Beef, // ✅ Using Beef instead of Cow
    Milk,
    Package,
    DollarSign,
    Heart,
    Baby,
    CheckSquare,
    FileText,
    Settings,
    Users,
    LogOut,
    ChevronLeft,
    ChevronRight,
    Bell,
    Menu,
    X,
    Home,
    TrendingUp,
    Syringe,
    Calendar
} from 'lucide-react';

const Sidebar = ({ isOpen, onClose, onToggle }) => {
    const { t, i18n } = useTranslation();
    const location = useLocation();
    const navigate = useNavigate();
    const [isCollapsed, setIsCollapsed] = useState(false);
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    const navigation = [
        { name: t('dashboard'), href: '/', icon: LayoutDashboard },
        { name: t('cows'), href: '/cows', icon: Beef }, // ✅ Changed from Cow to Beef
        { name: t('milk_production'), href: '/milk', icon: Milk },
        { name: t('feed_inventory'), href: '/feed', icon: Package },
        { name: t('expenses'), href: '/expenses', icon: DollarSign },
        { name: t('health'), href: '/health', icon: Heart },
        { name: t('breeding'), href: '/breeding', icon: Baby },
        { name: t('tasks'), href: '/tasks', icon: CheckSquare },
        { name: t('reports'), href: '/reports', icon: FileText },
        { name: t('staff'), href: '/staff', icon: Users },
        { name: t('settings'), href: '/settings', icon: Settings },
    ];

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('currentFarm');
        navigate('/login');
    };

    const toggleLanguage = () => {
        const newLang = i18n.language === 'en' ? 'sw' : 'en';
        i18n.changeLanguage(newLang);
        localStorage.setItem('language', newLang);
    };

    return (
        <>
            {/* Mobile sidebar */}
            <div className={`fixed inset-0 z-40 lg:hidden ${isOpen ? 'block' : 'hidden'}`}>
                <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={onClose} />
                <div className="fixed inset-y-0 left-0 flex flex-col w-64 bg-white shadow-xl">
                    <SidebarContent
                        navigation={navigation}
                        isCollapsed={false}
                        user={user}
                        onLogout={handleLogout}
                        onToggleLanguage={toggleLanguage}
                        currentLang={i18n.language}
                    />
                </div>
            </div>

            {/* Desktop sidebar */}
            <div className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 ${isCollapsed ? 'lg:w-20' : 'lg:w-64'
                } bg-white border-r border-gray-200 transition-all duration-300 z-30`}>
                <SidebarContent
                    navigation={navigation}
                    isCollapsed={isCollapsed}
                    user={user}
                    onLogout={handleLogout}
                    onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
                    onToggleLanguage={toggleLanguage}
                    currentLang={i18n.language}
                />
            </div>
        </>
    );
};

const SidebarContent = ({ navigation, isCollapsed, user, onLogout, onToggleCollapse, onToggleLanguage, currentLang }) => {
    const location = useLocation();

    return (
        <div className="flex flex-col h-full">
            {/* Logo */}
            <div className="flex items-center justify-between h-16 px-4 bg-gradient-to-r from-green-600 to-green-700">
                {!isCollapsed && (
                    <h1 className="text-xl font-bold text-white">DairySync</h1>
                )}
                {isCollapsed && (
                    <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                        <Beef size={20} className="text-green-600" /> {/* ✅ Changed from Cow to Beef */}
                    </div>
                )}
                {onToggleCollapse && (
                    <button
                        onClick={onToggleCollapse}
                        className="text-white hover:text-green-100"
                    >
                        {isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
                    </button>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
                {navigation.map((item) => {
                    const isActive = location.pathname === item.href;
                    return (
                        <Link
                            key={item.name}
                            to={item.href}
                            className={`flex items-center px-3 py-2 text-sm rounded-lg transition ${isActive
                                    ? 'bg-green-50 text-green-700'
                                    : 'text-gray-600 hover:bg-gray-50'
                                } ${isCollapsed ? 'justify-center' : ''}`}
                            title={isCollapsed ? item.name : ''}
                        >
                            <item.icon size={20} className={!isCollapsed ? 'mr-3' : ''} />
                            {!isCollapsed && <span>{item.name}</span>}
                        </Link>
                    );
                })}
            </nav>

            {/* User section */}
            <div className="p-4 border-t">
                {!isCollapsed ? (
                    <>
                        <div className="flex items-center mb-3">
                            <div className="flex-shrink-0">
                                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                                    <Users size={16} className="text-green-600" />
                                </div>
                            </div>
                            <div className="ml-3">
                                <p className="text-sm font-medium text-gray-700">{user.full_name}</p>
                                <p className="text-xs text-gray-500">{user.email}</p>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <button
                                onClick={onToggleLanguage}
                                className="flex items-center w-full px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg"
                            >
                                <Globe size={16} className="mr-3" />
                                <span>{currentLang === 'en' ? 'Kiswahili' : 'English'}</span>
                            </button>

                            <button
                                onClick={onLogout}
                                className="flex items-center w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg"
                            >
                                <LogOut size={16} className="mr-3" />
                                <span>Logout</span>
                            </button>
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col items-center space-y-3">
                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                            <Users size={16} className="text-green-600" />
                        </div>
                        <button
                            onClick={onToggleLanguage}
                            className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg"
                            title={currentLang === 'en' ? 'Kiswahili' : 'English'}
                        >
                            <Globe size={16} />
                        </button>
                        <button
                            onClick={onLogout}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                            title="Logout"
                        >
                            <LogOut size={16} />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

// Globe icon component
const Globe = ({ size, className }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
);

export default Sidebar;