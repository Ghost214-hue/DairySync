import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// English translations
const enTranslations = {
    dashboard: 'Dashboard',
    cows: 'Cows',
    milk_production: 'Milk Production',
    feed_inventory: 'Feed & Inventory',
    expenses: 'Expenses',
    health: 'Health',
    breeding: 'Breeding',
    tasks: 'Tasks',
    reports: 'Reports',
    settings: 'Settings',
    staff: 'Staff Management',
    total_cows: 'Total Cows',
    daily_milk: 'Daily Milk',
    monthly_milk: 'Monthly Milk',
    feed_costs: 'Feed Costs',
    total_expenses: 'Total Expenses',
    milk_income: 'Milk Income',
    estimated_profit: 'Estimated Profit',
    feed_efficiency: 'Feed Efficiency',
    welcome_back: 'Welcome back',
    farm_performance: 'farm performance overview',
    milk_production_trend: 'Milk Production Trend',
    profit_loss_analysis: 'Profit & Loss Analysis',
    feed_consumption: 'Feed Consumption',
    top_producers: 'Top Producers',
    health_status: 'Health Status',
    smart_alerts: 'Smart Alerts & Notifications',
    today_tasks: "Today's Tasks",
    // Add more translations as needed
};

// Swahili translations
const swTranslations = {
    dashboard: 'Dashibodi',
    cows: 'Ng\'ombe',
    milk_production: 'Uzalishaji wa Maziwa',
    feed_inventory: 'Malisho na Orodha',
    expenses: 'Gharama',
    health: 'Afya',
    breeding: 'Uzalishaji',
    tasks: 'Kazi',
    reports: 'Ripoti',
    settings: 'Mipangilio',
    staff: 'Usimamizi wa Wafanyakazi',
    total_cows: 'Jumla ya Ng\'ombe',
    daily_milk: 'Maziwa ya Siku',
    monthly_milk: 'Maziwa ya Mwezi',
    feed_costs: 'Gharama za Malisho',
    total_expenses: 'Jumla ya Gharama',
    milk_income: 'Mapato ya Maziwa',
    estimated_profit: 'Makadirio ya Faida',
    feed_efficiency: 'Ufanisi wa Malisho',
    welcome_back: 'Karibu tena',
    farm_performance: 'muhtasari wa utendaji wa shamba',
    milk_production_trend: 'Mwenendo wa Uzalishaji wa Maziwa',
    profit_loss_analysis: 'Uchambuzi wa Faida na Hasara',
    feed_consumption: 'Matumizi ya Malisho',
    top_producers: 'Wazalishaji Bora',
    health_status: 'Hali ya Afya',
    smart_alerts: 'Arifa Mahiri',
    today_tasks: 'Kazi za Leo',
};

i18n
    .use(initReactI18next)
    .init({
        resources: {
            en: {
                translation: enTranslations
            },
            sw: {
                translation: swTranslations
            }
        },
        lng: localStorage.getItem('language') || 'en',
        fallbackLng: 'en',
        interpolation: {
            escapeValue: false
        }
    });

export default i18n;