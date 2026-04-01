import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    AreaChart, Area
} from 'recharts';
import {
    TrendingUp, TrendingDown, DollarSign, Milk, Package,
    AlertTriangle, Calendar, Heart, Activity, ArrowUp, ArrowDown,
    ShoppingCart, Users, Clock, Award, Target, Thermometer,
    CheckCircle  // ✅ Add CheckCircle here
} from 'lucide-react';
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns';
import { DashboardAPI } from '../../services/api';

const Dashboard = () => {
    const farmId = localStorage.getItem('currentFarm');
    const [timeRange, setTimeRange] = useState('week');
    const [selectedMetric, setSelectedMetric] = useState('milk');

    // Fetch dashboard data
    const { data: dashboardData, isLoading, refetch } = useQuery({
        queryKey: ['dashboard', farmId, timeRange],
        queryFn: () => dashboardAPI.getOverview(farmId, timeRange),
        enabled: !!farmId,
        refetchInterval: 30000, // Refresh every 30 seconds
    });

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading dashboard data...</p>
                </div>
            </div>
        );
    }

    const data = dashboardData?.data || {};
    const metrics = data.metrics || {};

    // Key Metrics Cards
    const metricCards = [
        {
            title: 'Total Cows',
            value: metrics.total_cows || 0,
            change: metrics.cow_growth || 0,
            icon: Users,
            color: 'bg-blue-500',
            bgColor: 'bg-blue-100',
            textColor: 'text-blue-600'
        },
        {
            title: 'Daily Milk',
            value: `${(metrics.daily_milk || 0).toFixed(1)} L`,
            change: metrics.milk_change || 0,
            icon: Milk,
            color: 'bg-green-500',
            bgColor: 'bg-green-100',
            textColor: 'text-green-600'
        },
        {
            title: 'Monthly Milk',
            value: `${(metrics.monthly_milk || 0).toFixed(1)} L`,
            change: metrics.monthly_milk_change || 0,
            icon: TrendingUp,
            color: 'bg-emerald-500',
            bgColor: 'bg-emerald-100',
            textColor: 'text-emerald-600'
        },
        {
            title: 'Feed Costs',
            value: `${(metrics.feed_costs || 0).toLocaleString()} ${metrics.currency || 'KES'}`,
            change: metrics.feed_cost_change || 0,
            icon: Package,
            color: 'bg-orange-500',
            bgColor: 'bg-orange-100',
            textColor: 'text-orange-600'
        },
        {
            title: 'Total Expenses',
            value: `${(metrics.total_expenses || 0).toLocaleString()} ${metrics.currency || 'KES'}`,
            change: metrics.expense_change || 0,
            icon: ShoppingCart,
            color: 'bg-red-500',
            bgColor: 'bg-red-100',
            textColor: 'text-red-600'
        },
        {
            title: 'Milk Income',
            value: `${(metrics.milk_income || 0).toLocaleString()} ${metrics.currency || 'KES'}`,
            change: metrics.income_change || 0,
            icon: DollarSign,
            color: 'bg-yellow-500',
            bgColor: 'bg-yellow-100',
            textColor: 'text-yellow-600'
        },
        {
            title: 'Estimated Profit',
            value: `${(metrics.profit || 0).toLocaleString()} ${metrics.currency || 'KES'}`,
            change: metrics.profit_change || 0,
            icon: TrendingUp,
            color: 'bg-purple-500',
            bgColor: 'bg-purple-100',
            textColor: 'text-purple-600'
        },
        {
            title: 'Feed Efficiency',
            value: `${(metrics.feed_efficiency || 0).toFixed(2)} L/kg`,
            change: metrics.efficiency_change || 0,
            icon: Target,
            color: 'bg-teal-500',
            bgColor: 'bg-teal-100',
            textColor: 'text-teal-600'
        }
    ];

    return (
        <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
            {/* Welcome Header */}
            <div className="mb-6">
                <h1 className="text-2xl md:text-3xl font-bold text-gray-800">
                    Welcome back, {JSON.parse(localStorage.getItem('user'))?.full_name?.split(' ')[0]}!
                </h1>
                <p className="text-gray-600 mt-1">
                    Here's your farm performance overview
                </p>
            </div>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {metricCards.map((card, index) => (
                    <div key={index} className="bg-white rounded-lg shadow p-4 hover:shadow-lg transition">
                        <div className="flex items-center justify-between mb-2">
                            <h3 className="text-sm font-medium text-gray-500">{card.title}</h3>
                            <div className={`p-2 ${card.bgColor} rounded-full`}>
                                <card.icon size={16} className={card.textColor} />
                            </div>
                        </div>
                        <p className="text-xl md:text-2xl font-bold text-gray-800">{card.value}</p>
                        {card.change !== 0 && (
                            <div className={`flex items-center mt-2 text-xs ${card.change > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {card.change > 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
                                <span className="ml-1">{Math.abs(card.change)}%</span>
                                <span className="text-gray-500 ml-1">vs last period</span>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                {/* Milk Production Chart */}
                <div className="bg-white rounded-lg shadow p-4">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-gray-800">Milk Production Trend</h3>
                        <select
                            value={timeRange}
                            onChange={(e) => setTimeRange(e.target.value)}
                            className="text-sm border border-gray-300 rounded-lg px-2 py-1"
                        >
                            <option value="week">Last 7 Days</option>
                            <option value="month">Last 30 Days</option>
                            <option value="year">Last 12 Months</option>
                        </select>
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                        <AreaChart data={data.milk_trend || []}>
                            <defs>
                                <linearGradient id="colorMilk" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="date" />
                            <YAxis />
                            <Tooltip />
                            <Area
                                type="monotone"
                                dataKey="milk"
                                stroke="#10b981"
                                fill="url(#colorMilk)"
                                name="Milk (L)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* Profit/Loss Chart */}
                <div className="bg-white rounded-lg shadow p-4">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Profit & Loss Analysis</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={data.profit_loss || []}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="period" />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="income" fill="#10b981" name="Income" />
                            <Bar dataKey="expenses" fill="#ef4444" name="Expenses" />
                            <Bar dataKey="profit" fill="#f59e0b" name="Profit" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Second Row Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                {/* Feed Consumption */}
                <div className="bg-white rounded-lg shadow p-4">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Feed Consumption</h3>
                    <ResponsiveContainer width="100%" height={200}>
                        <PieChart>
                            <Pie
                                data={data.feed_consumption || []}
                                cx="50%"
                                cy="50%"
                                innerRadius={40}
                                outerRadius={70}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {(data.feed_consumption || []).map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="mt-2 space-y-1">
                        {(data.feed_consumption || []).map((item, index) => (
                            <div key={index} className="flex justify-between text-sm">
                                <span className="text-gray-600">{item.name}</span>
                                <span className="font-medium">{item.value} kg</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Top Producing Cows */}
                <div className="bg-white rounded-lg shadow p-4">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                        <Award size={18} className="mr-2 text-yellow-500" />
                        Top Producers
                    </h3>
                    <div className="space-y-3">
                        {(data.top_cows || []).map((cow, index) => (
                            <div key={index} className="flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                    <span className={`font-bold ${index === 0 ? 'text-yellow-500' : index === 1 ? 'text-gray-400' : 'text-orange-500'}`}>
                                        #{index + 1}
                                    </span>
                                    <div>
                                        <p className="font-medium text-gray-800">{cow.tag_id}</p>
                                        <p className="text-xs text-gray-500">{cow.breed}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="font-bold text-green-600">{cow.yield.toFixed(1)} L</p>
                                    <p className="text-xs text-gray-500">this week</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Health Status Summary */}
                <div className="bg-white rounded-lg shadow p-4">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Health Status</h3>
                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <span className="text-gray-600">Healthy</span>
                            <div className="flex-1 mx-4">
                                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-green-500 rounded-full"
                                        style={{ width: `${(data.health_stats?.healthy_percentage || 0)}%` }}
                                    />
                                </div>
                            </div>
                            <span className="font-medium">{data.health_stats?.healthy || 0}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-gray-600">Sick</span>
                            <div className="flex-1 mx-4">
                                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-red-500 rounded-full"
                                        style={{ width: `${(data.health_stats?.sick_percentage || 0)}%` }}
                                    />
                                </div>
                            </div>
                            <span className="font-medium">{data.health_stats?.sick || 0}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-gray-600">Recovering</span>
                            <div className="flex-1 mx-4">
                                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-yellow-500 rounded-full"
                                        style={{ width: `${(data.health_stats?.recovering_percentage || 0)}%` }}
                                    />
                                </div>
                            </div>
                            <span className="font-medium">{data.health_stats?.recovering || 0}</span>
                        </div>
                    </div>

                    {/* Upcoming Treatments */}
                    {(data.upcoming_treatments || []).length > 0 && (
                        <div className="mt-4 pt-3 border-t">
                            <p className="text-sm font-medium text-gray-700 mb-2">Upcoming Treatments</p>
                            <div className="space-y-2">
                                {data.upcoming_treatments.slice(0, 2).map((treatment, index) => (
                                    <div key={index} className="flex items-center text-sm">
                                        <AlertTriangle size={12} className="text-yellow-500 mr-2" />
                                        <span className="text-gray-600">{treatment.tag_id}</span>
                                        <span className="mx-2">•</span>
                                        <span className="text-xs text-gray-500">Due {treatment.days} days</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Alerts and Notifications */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <AlertTriangle size={18} className="mr-2 text-red-500" />
                    Smart Alerts & Notifications
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Heat Alerts */}
                    {(data.heat_alerts || []).length > 0 && (
                        <div className="bg-pink-50 border-l-4 border-pink-500 p-3 rounded">
                            <p className="font-semibold text-pink-800">Heat Alerts</p>
                            {data.heat_alerts.map((alert, index) => (
                                <p key={index} className="text-sm text-pink-700 mt-1">
                                    {alert.tag_id} - Expected heat in {alert.days} days
                                </p>
                            ))}
                        </div>
                    )}

                    {/* Calving Alerts */}
                    {(data.calving_alerts || []).length > 0 && (
                        <div className="bg-purple-50 border-l-4 border-purple-500 p-3 rounded">
                            <p className="font-semibold text-purple-800">Calving Alerts</p>
                            {data.calving_alerts.map((alert, index) => (
                                <p key={index} className="text-sm text-purple-700 mt-1">
                                    {alert.tag_id} - Calving in {alert.days} days
                                </p>
                            ))}
                        </div>
                    )}

                    {/* Low Stock Alerts */}
                    {(data.low_stock_alerts || []).length > 0 && (
                        <div className="bg-orange-50 border-l-4 border-orange-500 p-3 rounded">
                            <p className="font-semibold text-orange-800">Low Stock Alerts</p>
                            {data.low_stock_alerts.map((alert, index) => (
                                <p key={index} className="text-sm text-orange-700 mt-1">
                                    {alert.feed_name} - Only {alert.current_stock} {alert.unit} left
                                </p>
                            ))}
                        </div>
                    )}

                    {/* Health Alerts */}
                    {(data.health_alerts || []).length > 0 && (
                        <div className="bg-red-50 border-l-4 border-red-500 p-3 rounded">
                            <p className="font-semibold text-red-800">Health Alerts</p>
                            {data.health_alerts.map((alert, index) => (
                                <p key={index} className="text-sm text-red-700 mt-1">
                                    {alert.tag_id} - {alert.condition}
                                </p>
                            ))}
                        </div>
                    )}
                </div>

                {(!data.heat_alerts?.length && !data.calving_alerts?.length &&
                    !data.low_stock_alerts?.length && !data.health_alerts?.length) && (
                        <div className="text-center py-8 text-gray-500">
                            <CheckCircle size={48} className="mx-auto mb-3 text-green-300" />
                            <p>No active alerts! Your farm is running smoothly.</p>
                        </div>
                    )}
            </div>

            {/* Upcoming Tasks */}
            <div className="bg-white rounded-lg shadow p-6">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-gray-800 flex items-center">
                        <Clock size={18} className="mr-2 text-blue-500" />
                        Today's Tasks
                    </h3>
                    <button className="text-sm text-green-600 hover:text-green-700">View All</button>
                </div>

                <div className="space-y-3">
                    {(data.today_tasks || []).map((task, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div className="flex items-center space-x-3">
                                <input type="checkbox" className="rounded border-gray-300" />
                                <div>
                                    <p className="font-medium text-gray-800">{task.title}</p>
                                    <p className="text-xs text-gray-500">Assigned to: {task.assigned_to}</p>
                                </div>
                            </div>
                            <span className={`text-xs px-2 py-1 rounded ${task.priority === 'high' ? 'bg-red-100 text-red-800' :
                                    task.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                        'bg-green-100 text-green-800'
                                }`}>
                                {task.priority}
                            </span>
                        </div>
                    ))}

                    {(!data.today_tasks || data.today_tasks.length === 0) && (
                        <div className="text-center py-8 text-gray-500">
                            <CheckCircle size={48} className="mx-auto mb-3 text-gray-300" />
                            <p>No tasks scheduled for today</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;