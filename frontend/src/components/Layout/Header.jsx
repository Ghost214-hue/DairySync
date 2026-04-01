import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Menu, ChevronDown, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const Header = ({ onMenuClick, farmName }) => {
    const [notifications, setNotifications] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    // Mock notifications - replace with API call
    useEffect(() => {
        const mockNotifications = [
            {
                id: 1,
                type: 'alert',
                title: 'Low Milk Yield Alert',
                message: 'Cow TX-402 showing 30% drop in milk production',
                time: new Date(Date.now() - 2 * 60 * 60 * 1000),
                is_read: false,
                priority: 'high'
            },
            {
                id: 2,
                type: 'reminder',
                title: 'Vaccination Due',
                message: '5 cows due for FMD vaccination tomorrow',
                time: new Date(Date.now() - 5 * 60 * 60 * 1000),
                is_read: false,
                priority: 'medium'
            },
            {
                id: 3,
                type: 'success',
                title: 'Milking Session Completed',
                message: 'Morning milking completed. Total: 124.5 L',
                time: new Date(Date.now() - 8 * 60 * 60 * 1000),
                is_read: true,
                priority: 'low'
            }
        ];
        setNotifications(mockNotifications);
        setUnreadCount(mockNotifications.filter(n => !n.is_read).length);
    }, []);

    const getNotificationIcon = (type) => {
        switch(type) {
            case 'alert':
                return <AlertCircle size={16} className="text-red-500" />;
            case 'reminder':
                return <Clock size={16} className="text-yellow-500" />;
            case 'success':
                return <CheckCircle size={16} className="text-green-500" />;
            default:
                return <Bell size={16} className="text-gray-500" />;
        }
    };

    const markAsRead = (id) => {
        setNotifications(notifications.map(n => 
            n.id === id ? { ...n, is_read: true } : n
        ));
        setUnreadCount(prev => Math.max(0, prev - 1));
    };

    return (
        <header className="sticky top-0 z-20 bg-white shadow-sm">
            <div className="flex items-center justify-between h-16 px-4">
                <div className="flex items-center">
                    <button
                        onClick={onMenuClick}
                        className="lg:hidden text-gray-500 hover:text-gray-600 mr-4"
                    >
                        <Menu size={24} />
                    </button>
                    <div className="hidden lg:block">
                        <h2 className="text-lg font-semibold text-gray-800">{farmName || 'Select Farm'}</h2>
                    </div>
                </div>

                <div className="flex items-center space-x-4">
                    {/* Notifications */}
                    <div className="relative">
                        <button
                            onClick={() => setShowNotifications(!showNotifications)}
                            className="relative p-2 text-gray-500 hover:text-gray-600 rounded-full hover:bg-gray-100"
                        >
                            <Bell size={20} />
                            {unreadCount > 0 && (
                                <span className="absolute top-0 right-0 inline-flex items-center justify-center w-4 h-4 text-xs font-bold text-white bg-red-500 rounded-full">
                                    {unreadCount}
                                </span>
                            )}
                        </button>

                        {showNotifications && (
                            <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                                <div className="p-3 border-b border-gray-200">
                                    <h3 className="font-semibold text-gray-800">Notifications</h3>
                                </div>
                                <div className="max-h-96 overflow-y-auto">
                                    {notifications.length === 0 ? (
                                        <div className="p-4 text-center text-gray-500">
                                            No notifications
                                        </div>
                                    ) : (
                                        notifications.map(notification => (
                                            <div
                                                key={notification.id}
                                                className={`p-3 border-b border-gray-100 hover:bg-gray-50 cursor-pointer ${
                                                    !notification.is_read ? 'bg-blue-50' : ''
                                                }`}
                                                onClick={() => markAsRead(notification.id)}
                                            >
                                                <div className="flex items-start space-x-3">
                                                    <div className="flex-shrink-0 mt-1">
                                                        {getNotificationIcon(notification.type)}
                                                    </div>
                                                    <div className="flex-1">
                                                        <p className="text-sm font-medium text-gray-800">
                                                            {notification.title}
                                                        </p>
                                                        <p className="text-xs text-gray-600 mt-1">
                                                            {notification.message}
                                                        </p>
                                                        <p className="text-xs text-gray-400 mt-1">
                                                            {formatDistanceToNow(notification.time, { addSuffix: true })}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                                <div className="p-2 border-t border-gray-200">
                                    <Link
                                        to="/notifications"
                                        className="block text-center text-sm text-green-600 hover:text-green-700"
                                    >
                                        View all notifications
                                    </Link>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Farm selector - for multiple farms */}
                    <div className="relative">
                        <button className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg">
                            <span className="hidden sm:inline">Green Pastures</span>
                            <ChevronDown size={16} />
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;