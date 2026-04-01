import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { herdAPI } from '../../services/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import {
    Search,
    Plus,
    Edit,
    Trash2,
    Filter,
    ChevronDown,
    ChevronUp,
    Activity,
    Droplet,
    Calendar
} from 'lucide-react';

const HerdManagement = () => {
    const queryClient = useQueryClient();
    const farmId = localStorage.getItem('currentFarm');
    const [searchTerm, setSearchTerm] = useState('');
    const [stageFilter, setStageFilter] = useState('All Stages');
    const [showAddModal, setShowAddModal] = useState(false);
    const [selectedAnimal, setSelectedAnimal] = useState(null);
    const [formData, setFormData] = useState({
        tag_id: '',
        breed: '',
        stage: 'heifer',
        birth_date: '',
        notes: ''
    });

    // Fetch animals
    const { data: animalsData, isLoading, refetch } = useQuery({
        queryKey: ['animals', farmId, stageFilter, searchTerm],
        queryFn: () => herdAPI.list(farmId, { 
            stage: stageFilter,
            search: searchTerm,
            limit: 100 
        }),
        enabled: !!farmId,
    });

    // Add animal mutation
    const addAnimalMutation = useMutation({
        mutationFn: herdAPI.add,
        onSuccess: () => {
            queryClient.invalidateQueries(['animals']);
            toast.success('Animal added successfully!');
            setShowAddModal(false);
            resetForm();
        },
        onError: (error) => {
            toast.error(error.response?.data?.error || 'Failed to add animal');
        },
    });

    const resetForm = () => {
        setFormData({
            tag_id: '',
            breed: '',
            stage: 'heifer',
            birth_date: '',
            notes: ''
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        addAnimalMutation.mutate({ ...formData, farm_id: farmId });
    };

    const animals = animalsData?.data || [];
    const totalAnimals = animalsData?.total || 0;

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-800">Herd Management</h1>
                <p className="text-gray-600">
                    Real-time status of your {totalAnimals} livestock members
                </p>
            </div>

            {/* Filters and Actions */}
            <div className="bg-white rounded-lg shadow-md p-4 mb-6">
                <div className="flex flex-wrap gap-4">
                    <div className="flex-1 min-w-[200px]">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="text"
                                placeholder="Search by Tag ID, Breed or Status..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                            />
                        </div>
                    </div>
                    
                    <select
                        value={stageFilter}
                        onChange={(e) => setStageFilter(e.target.value)}
                        className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    >
                        <option>All Stages</option>
                        <option>lactating</option>
                        <option>dry</option>
                        <option>heifer</option>
                        <option>calf</option>
                    </select>
                    
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                    >
                        <Plus size={20} />
                        <span>Add Animal</span>
                    </button>
                </div>
            </div>

            {/* Animals Grid */}
            {isLoading ? (
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {animals.map((animal) => (
                            <div key={animal.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition">
                                <div className="p-4">
                                    <div className="flex justify-between items-start mb-2">
                                        <div>
                                            <h3 className="text-lg font-bold text-gray-800">{animal.tag_id}</h3>
                                            <p className="text-sm text-gray-500">{animal.breed || 'Unknown breed'}</p>
                                        </div>
                                        <span className={`px-2 py-1 text-xs rounded-full ${
                                            animal.stage === 'lactating' ? 'bg-green-100 text-green-800' :
                                            animal.stage === 'dry' ? 'bg-yellow-100 text-yellow-800' :
                                            'bg-blue-100 text-blue-800'
                                        }`}>
                                            {animal.stage}
                                        </span>
                                    </div>
                                    
                                    <div className="mt-3 space-y-2">
                                        <div className="flex items-center text-sm text-gray-600">
                                            <Activity size={14} className="mr-2" />
                                            <span>Weekly yield: {animal.weekly_yield?.toFixed(1) || 0} L</span>
                                        </div>
                                        {animal.last_milk_date && (
                                            <div className="flex items-center text-sm text-gray-600">
                                                <Droplet size={14} className="mr-2" />
                                                <span>Last milked: {format(new Date(animal.last_milk_date), 'MMM dd')}</span>
                                            </div>
                                        )}
                                        {animal.birth_date && (
                                            <div className="flex items-center text-sm text-gray-600">
                                                <Calendar size={14} className="mr-2" />
                                                <span>Born: {format(new Date(animal.birth_date), 'MMM dd, yyyy')}</span>
                                            </div>
                                        )}
                                        {animal.recent_health_events > 0 && (
                                            <div className="text-xs text-red-600 bg-red-50 p-1 rounded">
                                                ⚠️ {animal.recent_health_events} health events in last 30 days
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div className="mt-4 flex justify-end space-x-2">
                                        <button
                                            onClick={() => setSelectedAnimal(animal)}
                                            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                                        >
                                            <Edit size={16} />
                                        </button>
                                        <button className="p-1 text-red-600 hover:bg-red-50 rounded">
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    
                    {animals.length === 0 && (
                        <div className="text-center py-12 bg-white rounded-lg shadow">
                            <p className="text-gray-500">No animals found</p>
                            <button
                                onClick={() => setShowAddModal(true)}
                                className="mt-2 text-green-600 hover:text-green-700"
                            >
                                Add your first animal
                            </button>
                        </div>
                    )}
                    
                    {totalAnimals > animals.length && (
                        <div className="mt-6 text-center">
                            <button className="text-green-600 hover:text-green-700 font-medium">
                                Load More Animals
                            </button>
                        </div>
                    )}
                </>
            )}

            {/* Add Animal Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-bold text-gray-800">Add New Animal</h2>
                                <button
                                    onClick={() => setShowAddModal(false)}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    ×
                                </button>
                            </div>
                            
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Tag ID *
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.tag_id}
                                        onChange={(e) => setFormData({ ...formData, tag_id: e.target.value.toUpperCase() })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                        placeholder="e.g., TX-401"
                                        required
                                    />
                                </div>
                                
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Breed
                                    </label>
                                    <select
                                        value={formData.breed}
                                        onChange={(e) => setFormData({ ...formData, breed: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                    >
                                        <option value="">Select breed</option>
                                        <option>Holstein</option>
                                        <option>Jersey</option>
                                        <option>Ayrshire</option>
                                        <option>Guernsey</option>
                                        <option>Brown Swiss</option>
                                    </select>
                                </div>
                                
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Stage
                                    </label>
                                    <select
                                        value={formData.stage}
                                        onChange={(e) => setFormData({ ...formData, stage: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                    >
                                        <option value="heifer">Heifer</option>
                                        <option value="lactating">Lactating</option>
                                        <option value="dry">Dry</option>
                                        <option value="calf">Calf</option>
                                    </select>
                                </div>
                                
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Birth Date
                                    </label>
                                    <input
                                        type="date"
                                        value={formData.birth_date}
                                        onChange={(e) => setFormData({ ...formData, birth_date: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                    />
                                </div>
                                
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Notes
                                    </label>
                                    <textarea
                                        value={formData.notes}
                                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                        rows="2"
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                    />
                                </div>
                                
                                <div className="flex justify-end space-x-3 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setShowAddModal(false)}
                                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={addAnimalMutation.isLoading}
                                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                                    >
                                        {addAnimalMutation.isLoading ? 'Adding...' : 'Add Animal'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HerdManagement;