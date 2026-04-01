import React, { createContext, useContext, useState, useEffect } from 'react';
import { farmAPI } from '../services/api';

const FarmContext = createContext();

export const useFarm = () => {
    const context = useContext(FarmContext);
    if (!context) {
        throw new Error('useFarm must be used within FarmProvider');
    }
    return context;
};

export const FarmProvider = ({ children }) => {
    const [currentFarm, setCurrentFarm] = useState(null);
    const [farms, setFarms] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadFarms();
    }, []);

    const loadFarms = async () => {
        try {
            // This would be an API call to get user's farms
            // For now, we'll check localStorage
            const storedFarmId = localStorage.getItem('currentFarm');
            if (storedFarmId) {
                const response = await farmAPI.get(storedFarmId);
                if (response.data.success) {
                    setCurrentFarm(response.data.data);
                }
            }
        } catch (error) {
            console.error('Error loading farms:', error);
        } finally {
            setLoading(false);
        }
    };

    const switchFarm = async (farmId) => {
        try {
            const response = await farmAPI.get(farmId);
            if (response.data.success) {
                setCurrentFarm(response.data.data);
                localStorage.setItem('currentFarm', farmId);
                return true;
            }
        } catch (error) {
            console.error('Error switching farm:', error);
            return false;
        }
    };

    const value = {
        currentFarm,
        farms,
        loading,
        switchFarm,
        refreshFarms: loadFarms
    };

    return (
        <FarmContext.Provider value={value}>
            {children}
        </FarmContext.Provider>
    );
};