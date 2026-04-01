import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { milkAPI, herdAPI } from '../../services/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { Milk, Search, Save, Calendar, TrendingUp, Award } from 'lucide-react';

const MilkProduction = () => {
    const queryClient = useQueryClient();
    const farmId = localStorage.getItem('currentFarm');
    const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [sessionTime, setSessionTime] = useState('morning');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedAnimals, setSelectedAnimals] = useState({});

    // Fetch animals
    const { data: animalsData, isLoading: animalsLoading } = useQuery({
        queryKey: ['animals', farmId],
        queryFn: () => herdAPI.list(farmId, { stage: 'lactating', limit: 100 }),
        enabled: !!farmId,
    });

    // Fetch session summary
    const { data: sessionData } = useQuery({
        queryKey: ['session-summary', farmId, selectedDate, sessionTime],
        queryFn: () => milkAPI.getSessionSummary(farmId, selectedDate, sessionTime),
        enabled: !!farmId,
    });

    // Fetch analytics
    const { data: analyticsData } = useQuery({
        queryKey: ['milk-analytics', farmId],
        queryFn: () => milkAPI.getAnalytics(farmId, 'week'),
        enabled: !!farmId,
    });

    // Record milk mutation
    const recordMilkMutation = useMutation({
        mutationFn: milkAPI.record,
        onSuccess: () => {
            queryClient.invalidateQueries(['milk-analytics']);
            queryClient.invalidateQueries(['session-summary']);
            toast.success('Milk recorded successfully!');
            setSelectedAnimals({});
        },
        onError: (error) => {
            toast.error(error.response?.data?.error || 'Failed to record milk');
        },
    });

    const handleQuantityChange = (animalId, value) => {
        setSelectedAnimals(prev => ({
            ...prev,
            [animalId]: value
        }));
    };

    const handleSaveRecord = (animalId) => {
        const quantity = selectedAnimals[animalId];
        if (!quantity || quantity <= 0) {
            toast.error('Please enter a valid quantity');
            return;
        }

        recordMilkMutation.mutate({
            animal_id: animalId,
            quantity: parseFloat(quantity),
            session_time: sessionTime,
            notes: ''
        });
    };

    const handleSaveSession = async () => {
        // Save all pending records
        const pendingAnimals = Object.keys(selectedAnimals).filter(
            id => selectedAnimals[id] && selectedAnimals[id] > 0
        );

        if (pendingAnimals.length === 0) {
            toast.error('No milk records to save');
            return;
        }

        for (const animalId of pendingAnimals) {
            await recordMilkMutation.mutateAsync({
                animal_id: animalId,
                quantity: parseFloat(selectedAnimals[animalId]),
                session_time: sessionTime,
                notes: ''
            });
        }

        toast.success('Session saved successfully!');
    };

    const animals = animalsData?.data || [];
    const filteredAnimals = animals.filter(animal =>
        animal.tag_id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (animalsLoading) {
        return <div className="flex justify-center items-center h-64">Loading...</div>;
    }

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-800">Milk Production</h1>
                <p className="text-gray-600">Manage daily milking and analyze herd performance</p>
            </div>

            {/* Session Controls */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                <div className="flex justify-between items-center mb-4">
                    <div className="flex space-x-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                            <input
                                type="date"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                className="px-3 py-2 border border-gray-300 rounded-lg"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Session</label>
                            <select
                                value={sessionTime}
                                onChange={(e) => setSessionTime(e.target.value)}
                                className="px-3 py-2 border border-gray-300 rounded-lg"
                            >
                                <option value="morning">Morning Session</option>
                                <option value="evening">Evening Session</option>
                            </select>
                        </div>
                    </div>
                    
                    <button
                        onClick={handleSaveSession}
                        className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                    >
                        <Save size={20} />
                        <span>Save Session</span>
                    </button>
                </div>

                {/* Session Summary */}
                {sessionData?.data && (
                    <div className="bg-blue-50 rounded-lg p-4 mb-6">
                        <div className="grid grid-cols-3 gap-4">
                            <div>
                                <p className="text-sm text-gray-600">Total Milk Collected</p>
                                <p className="text-2xl font-bold text-gray-800">
                                    {sessionData.data.total_quantity || 0} L
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Cows Milked</p>
                                <p className="text-2xl font-bold text-gray-800">
                                    {sessionData.data.cows_milked || 0} / {animals.length}
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Average Yield</p>
                                <p className="text-2xl font-bold text-gray-800">
                                    {sessionData.data.average_yield || 0} L/cow
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Search */}
            <div className="mb-6">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                    <input
                        type="text"
                        placeholder="Search by Tag ID, Breed..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    />
                </div>
            </div>

            {/* Milking List */}
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tag ID</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Breed</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Previous Yield</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Today's Yield (L)</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {filteredAnimals.map((animal) => (
                                <tr key={animal.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 font-medium text-gray-900">{animal.tag_id}</td>
                                    <td className="px-6 py-4 text-gray-600">{animal.breed || 'N/A'}</td>
                                    <td className="px-6 py-4 text-gray-600">
                                        {animal.weekly_yield ? `${animal.weekly_yield} L` : 'N/A'}
                                    </td>
                                    <td className="px-6 py-4">
                                        <input
                                            type="number"
                                            step="0.1"
                                            value={selectedAnimals[animal.id] || ''}
                                            onChange={(e) => handleQuantityChange(animal.id, e.target.value)}
                                            className="w-24 px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-green-500"
                                            placeholder="0.0"
                                        />
                                    </td>
                                    <td className="px-6 py-4">
                                        <button
                                            onClick={() => handleSaveRecord(animal.id)}
                                            disabled={!selectedAnimals[animal.id]}
                                            className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            Record
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add Manual Entry */}
            <div className="mt-6">
                <button className="text-green-600 hover:text-green-700 font-medium">
                    + Add Manual Entry (Offline Cow)
                </button>
            </div>

            {/* Analytics Section */}
            {analyticsData?.data && (
                <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white rounded-lg shadow-md p-6">
                        <div className="flex items-center space-x-2 mb-4">
                            <TrendingUp className="text-green-600" size={24} />
                            <h3 className="text-lg font-semibold">Top Producers</h3>
                        </div>
                        <div className="space-y-3">
                            {analyticsData.data.top_cows?.map((cow, index) => (
                                <div key={index} className="flex justify-between items-center">
                                    <div className="flex items-center space-x-2">
                                        <Award size={16} className={index === 0 ? 'text-yellow-500' : 'text-gray-400'} />
                                        <span className="font-medium">{cow.tag_id}</span>
                                        <span className="text-sm text-gray-600">({cow.breed})</span>
                                    </div>
                                    <div className="text-right">
                                        <span className="font-bold">{cow.total_yield} L</span>
                                        <span className="text-sm text-gray-500 ml-2">this week</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-md p-6">
                        <div className="flex items-center space-x-2 mb-4">
                            <Calendar className="text-green-600" size={24} />
                            <h3 className="text-lg font-semibold">Weekly Trend</h3>
                        </div>
                        <div className="space-y-2">
                            {analyticsData.data.trend?.map((day, index) => (
                                <div key={index} className="flex justify-between items-center">
                                    <span className="text-sm text-gray-600">
                                        {format(new Date(day.date), 'EEE, MMM d')}
                                    </span>
                                    <div className="flex-1 mx-4">
                                        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                                            <div 
                                                className="h-full bg-green-600 rounded-full"
                                                style={{ width: `${(day.total_milk / 200) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                    <span className="font-medium">{day.total_milk} L</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MilkProduction;