import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { farmAPI } from '../../services/api';
import toast from 'react-hot-toast';

const FarmSetup = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        farm_name: '',
        location: '',
        time_zone: 'UTC+2',
        herd_size: 0
    });
    const [loading, setLoading] = useState(false);

    // Check if user is logged in
  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    if (!token || !user) {
        navigate('/login');
        return;
    }
    // Remove stale farm from localStorage on mount
    // Don't trust it — let farm creation set it fresh
    localStorage.removeItem('currentFarm');
    localStorage.removeItem('currentFarmName');
}, [navigate]);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        
        try {
            // Clear any existing farm data first
            localStorage.removeItem('currentFarm');
            localStorage.removeItem('currentFarmName');
            
            const userStr = localStorage.getItem('user');
            if (!userStr) {
                throw new Error('User not found');
            }
            
            const user = JSON.parse(userStr);
            
            // Prepare data for API
            const farmData = {
                farm_name: formData.farm_name,
                location: formData.location,
                time_zone: formData.time_zone,
                herd_size: parseInt(formData.herd_size)
            };
            
            console.log('Creating farm with data:', farmData);
            
            const response = await farmAPI.create(farmData);
            console.log('Farm creation response:', response.data);
            
            if (response.data.success && response.data.farm_id) {
                // Store farm info
                localStorage.setItem('currentFarm', response.data.farm_id.toString());
                localStorage.setItem('currentFarmName', formData.farm_name);
                
                toast.success('Farm created successfully!');
                console.log('Farm created, redirecting to dashboard');
                navigate('/');
            } else {
                throw new Error(response.data.error || 'Failed to create farm');
            }
        } catch (error) {
            console.error('Error creating farm:', error);
            toast.error(error.response?.data?.error || error.message || 'Failed to create farm');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-emerald-900 via-teal-900 to-green-900 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white/10 backdrop-blur-xl rounded-2xl shadow-2xl p-8 border border-emerald-400/20">
                <div className="text-center mb-8">
                    <h2 className="text-3xl font-bold bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
                        Welcome to DairySync!
                    </h2>
                    <p className="text-emerald-200/80 mt-2">
                        Let's set up your farm to get started
                    </p>
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-emerald-200 mb-2">
                            Farm Name *
                        </label>
                        <input
                            type="text"
                            name="farm_name"
                            value={formData.farm_name}
                            onChange={handleChange}
                            placeholder="e.g., Green Valley Dairy"
                            className="w-full px-4 py-3 bg-emerald-900/30 border border-emerald-500/30 rounded-xl text-white placeholder-emerald-300/50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            required
                        />
                    </div>
                    
                    <div>
                        <label className="block text-sm font-medium text-emerald-200 mb-2">
                            Location *
                        </label>
                        <input
                            type="text"
                            name="location"
                            value={formData.location}
                            onChange={handleChange}
                            placeholder="City, Region"
                            className="w-full px-4 py-3 bg-emerald-900/30 border border-emerald-500/30 rounded-xl text-white placeholder-emerald-300/50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            required
                        />
                    </div>
                    
                    <div>
                        <label className="block text-sm font-medium text-emerald-200 mb-2">
                            Time Zone
                        </label>
                        <select
                            name="time_zone"
                            value={formData.time_zone}
                            onChange={handleChange}
                            className="w-full px-4 py-3 bg-emerald-900/30 border border-emerald-500/30 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                            <option value="UTC-12">UTC-12</option>
                            <option value="UTC-11">UTC-11</option>
                            <option value="UTC-10">UTC-10</option>
                            <option value="UTC-9">UTC-9</option>
                            <option value="UTC-8">UTC-8</option>
                            <option value="UTC-7">UTC-7</option>
                            <option value="UTC-6">UTC-6</option>
                            <option value="UTC-5">UTC-5</option>
                            <option value="UTC-4">UTC-4</option>
                            <option value="UTC-3">UTC-3</option>
                            <option value="UTC-2">UTC-2</option>
                            <option value="UTC-1">UTC-1</option>
                            <option value="UTC+0">UTC+0</option>
                            <option value="UTC+1">UTC+1</option>
                            <option value="UTC+2" selected>UTC+2</option>
                            <option value="UTC+3">UTC+3</option>
                            <option value="UTC+4">UTC+4</option>
                            <option value="UTC+5">UTC+5</option>
                            <option value="UTC+6">UTC+6</option>
                            <option value="UTC+7">UTC+7</option>
                            <option value="UTC+8">UTC+8</option>
                            <option value="UTC+9">UTC+9</option>
                            <option value="UTC+10">UTC+10</option>
                            <option value="UTC+11">UTC+11</option>
                            <option value="UTC+12">UTC+12</option>
                        </select>
                    </div>
                    
                    <div>
                        <label className="block text-sm font-medium text-emerald-200 mb-2">
                            Herd Size (Number of Cows) *
                        </label>
                        <input
                            type="number"
                            name="herd_size"
                            value={formData.herd_size}
                            onChange={handleChange}
                            min="0"
                            className="w-full px-4 py-3 bg-emerald-900/30 border border-emerald-500/30 rounded-xl text-white placeholder-emerald-300/50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            required
                        />
                    </div>
                    
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white py-3 rounded-xl font-semibold hover:from-emerald-600 hover:to-teal-700 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg mt-6"
                    >
                        {loading ? (
                            <div className="flex items-center justify-center">
                                <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Setting up your farm...
                            </div>
                        ) : 'Continue to Dashboard'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default FarmSetup;