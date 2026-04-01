import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { healthAPI, herdAPI } from '../../services/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { 
    Heart, 
    Syringe, 
    AlertTriangle, 
    Calendar, 
    Plus, 
    Search, 
    FileText,
    DollarSign,
    User,
    Clock
} from 'lucide-react';

const HealthManagement = () => {
    const queryClient = useQueryClient();
    const farmId = localStorage.getItem('currentFarm');
    const [selectedAnimal, setSelectedAnimal] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [formData, setFormData] = useState({
        animal_id: '',
        type: 'checkup',
        diagnosis: '',
        treatment: '',
        veterinarian: '',
        next_due_date: '',
        cost: '',
        notes: '',
        record_date: format(new Date(), 'yyyy-MM-dd')
    });

    // Fetch all animals for dropdown
    const { data: animalsData } = useQuery({
        queryKey: ['animals', farmId],
        queryFn: () => herdAPI.list(farmId, { limit: 500 }),
        enabled: !!farmId,
    });

    // Fetch health alerts
    const { data: alertsData, isLoading: alertsLoading } = useQuery({
        queryKey: ['health-alerts', farmId],
        queryFn: () => healthAPI.getAlerts(farmId),
        enabled: !!farmId,
        refetchInterval: 30000, // Refresh every 30 seconds
    });

    // Fetch health records for selected animal
    const { data: recordsData, refetch: refetchRecords } = useQuery({
        queryKey: ['health-records', selectedAnimal],
        queryFn: () => healthAPI.getRecords(selectedAnimal),
        enabled: !!selectedAnimal,
    });

    // Add health record mutation
    const addRecordMutation = useMutation({
        mutationFn: healthAPI.addRecord,
        onSuccess: () => {
            queryClient.invalidateQueries(['health-alerts']);
            if (selectedAnimal) {
                refetchRecords();
            }
            toast.success('Health record added successfully!');
            setShowAddModal(false);
            resetForm();
        },
        onError: (error) => {
            toast.error(error.response?.data?.error || 'Failed to add record');
        },
    });

    const resetForm = () => {
        setFormData({
            animal_id: '',
            type: 'checkup',
            diagnosis: '',
            treatment: '',
            veterinarian: '',
            next_due_date: '',
            cost: '',
            notes: '',
            record_date: format(new Date(), 'yyyy-MM-dd')
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!formData.animal_id) {
            toast.error('Please select an animal');
            return;
        }
        addRecordMutation.mutate(formData);
    };

    const getHealthTypeIcon = (type) => {
        switch(type) {
            case 'vaccination': return <Syringe size={16} className="text-blue-600" />;
            case 'treatment': return <Heart size={16} className="text-red-600" />;
            case 'emergency': return <AlertTriangle size={16} className="text-orange-600" />;
            default: return <FileText size={16} className="text-green-600" />;
        }
    };

    const animals = animalsData?.data || [];
    const filteredAnimals = animals.filter(animal =>
        animal.tag_id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const alerts = alertsData?.data;

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-800">Health Management</h1>
                <p className="text-gray-600">Herd preventative care and veterinary oversight</p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="bg-white rounded-lg shadow-md p-6">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-gray-500 text-sm">Upcoming Treatments</h3>
                        <Calendar size={20} className="text-blue-600" />
                    </div>
                    <p className="text-3xl font-bold text-gray-800">
                        {alerts?.data?.summary?.total_upcoming || 0}
                    </p>
                    <p className="text-sm text-gray-600 mt-2">Next 7 days</p>
                </div>

                <div className="bg-white rounded-lg shadow-md p-6">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-gray-500 text-sm">Recent Health Events</h3>
                        <Heart size={20} className="text-red-600" />
                    </div>
                    <p className="text-3xl font-bold text-gray-800">
                        {alerts?.data?.summary?.total_recent || 0}
                    </p>
                    <p className="text-sm text-gray-600 mt-2">Last 30 days</p>
                </div>

                <div className="bg-white rounded-lg shadow-md p-6">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-gray-500 text-sm">Needs Attention</h3>
                        <AlertTriangle size={20} className="text-orange-600" />
                    </div>
                    <p className="text-3xl font-bold text-gray-800">
                        {alerts?.data?.summary?.total_attention || 0}
                    </p>
                    <p className="text-sm text-gray-600 mt-2">Animals requiring care</p>
                </div>
            </div>

            {/* Main Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Animals List */}
                <div className="lg:col-span-1">
                    <div className="bg-white rounded-lg shadow-md p-4">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-semibold text-gray-800">Animals</h3>
                            <button
                                onClick={() => {
                                    resetForm();
                                    setShowAddModal(true);
                                }}
                                className="flex items-center space-x-1 text-green-600 hover:text-green-700"
                            >
                                <Plus size={18} />
                                <span className="text-sm">Add Record</span>
                            </button>
                        </div>

                        <div className="relative mb-4">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                            <input
                                type="text"
                                placeholder="Search animals..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm"
                            />
                        </div>

                        <div className="space-y-2 max-h-96 overflow-y-auto">
                            {filteredAnimals.map((animal) => (
                                <button
                                    key={animal.id}
                                    onClick={() => setSelectedAnimal(animal.id)}
                                    className={`w-full text-left p-3 rounded-lg transition ${
                                        selectedAnimal === animal.id
                                            ? 'bg-green-50 border-l-4 border-green-600'
                                            : 'hover:bg-gray-50'
                                    }`}
                                >
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-medium text-gray-800">{animal.tag_id}</p>
                                            <p className="text-xs text-gray-500">{animal.breed || 'Unknown breed'}</p>
                                        </div>
                                        <span className={`text-xs px-2 py-1 rounded ${
                                            animal.stage === 'lactating' ? 'bg-green-100 text-green-800' :
                                            animal.stage === 'dry' ? 'bg-yellow-100 text-yellow-800' :
                                            'bg-gray-100 text-gray-800'
                                        }`}>
                                            {animal.stage}
                                        </span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Health Records */}
                <div className="lg:col-span-2">
                    {selectedAnimal ? (
                        <div className="bg-white rounded-lg shadow-md p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-lg font-semibold text-gray-800">
                                    Health History & Treatment Logs
                                </h3>
                                <button
                                    onClick={() => {
                                        setFormData({ ...formData, animal_id: selectedAnimal });
                                        setShowAddModal(true);
                                    }}
                                    className="flex items-center space-x-2 bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                                >
                                    <Plus size={16} />
                                    <span>Add Record</span>
                                </button>
                            </div>

                            {recordsData?.data?.length === 0 ? (
                                <div className="text-center py-12 text-gray-500">
                                    <FileText size={48} className="mx-auto mb-3 text-gray-300" />
                                    <p>No health records found for this animal</p>
                                    <p className="text-sm mt-1">Click "Add Record" to create one</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {recordsData?.data?.map((record) => (
                                        <div key={record.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
                                            <div className="flex justify-between items-start mb-2">
                                                <div className="flex items-center space-x-2">
                                                    {getHealthTypeIcon(record.type)}
                                                    <span className="font-semibold text-gray-800 capitalize">
                                                        {record.type}
                                                    </span>
                                                    <span className="text-xs text-gray-500">
                                                        {format(new Date(record.record_date), 'MMM dd, yyyy')}
                                                    </span>
                                                </div>
                                                {record.cost > 0 && (
                                                    <div className="flex items-center text-sm text-gray-600">
                                                        <DollarSign size={14} />
                                                        <span>{record.cost}</span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="mt-2">
                                                <p className="text-sm text-gray-700">
                                                    <strong>Diagnosis:</strong> {record.diagnosis}
                                                </p>
                                                {record.treatment && (
                                                    <p className="text-sm text-gray-700 mt-1">
                                                        <strong>Treatment:</strong> {record.treatment}
                                                    </p>
                                                )}
                                                {record.veterinarian && (
                                                    <p className="text-sm text-gray-700 mt-1 flex items-center">
                                                        <User size={12} className="mr-1" />
                                                        {record.veterinarian}
                                                    </p>
                                                )}
                                                {record.next_due_date && (
                                                    <p className="text-sm text-blue-600 mt-2 flex items-center">
                                                        <Clock size={12} className="mr-1" />
                                                        Next due: {format(new Date(record.next_due_date), 'MMM dd, yyyy')}
                                                    </p>
                                                )}
                                                {record.notes && (
                                                    <p className="text-xs text-gray-500 mt-2 italic">
                                                        {record.notes}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="bg-white rounded-lg shadow-md p-12 text-center text-gray-500">
                            <Heart size={48} className="mx-auto mb-3 text-gray-300" />
                            <p>Select an animal from the list to view health records</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Upcoming Treatments Section */}
            {alerts?.data?.upcoming_treatments?.length > 0 && (
                <div className="mt-6 bg-white rounded-lg shadow-md p-6">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                        <Calendar size={20} className="mr-2 text-blue-600" />
                        Upcoming Treatments & Vaccinations
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {alerts.data.upcoming_treatments.map((treatment) => (
                            <div key={treatment.id} className="border border-blue-100 bg-blue-50 rounded-lg p-3">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <p className="font-semibold text-gray-800">{treatment.tag_id}</p>
                                        <p className="text-sm text-gray-600 capitalize">{treatment.type}</p>
                                    </div>
                                    <span className="text-xs bg-blue-200 text-blue-800 px-2 py-1 rounded">
                                        {format(new Date(treatment.next_due_date), 'MMM dd')}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-600 mt-2 line-clamp-2">{treatment.diagnosis}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Add Health Record Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-bold text-gray-800">Add Health Record</h2>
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
                                        Animal *
                                    </label>
                                    <select
                                        value={formData.animal_id}
                                        onChange={(e) => setFormData({ ...formData, animal_id: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                        required
                                    >
                                        <option value="">Select Animal</option>
                                        {animals.map(animal => (
                                            <option key={animal.id} value={animal.id}>
                                                {animal.tag_id} - {animal.breed || 'Unknown breed'}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Record Date *
                                        </label>
                                        <input
                                            type="date"
                                            value={formData.record_date}
                                            onChange={(e) => setFormData({ ...formData, record_date: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Type *
                                        </label>
                                        <select
                                            value={formData.type}
                                            onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                            required
                                        >
                                            <option value="checkup">Checkup</option>
                                            <option value="vaccination">Vaccination</option>
                                            <option value="treatment">Treatment</option>
                                            <option value="emergency">Emergency</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Diagnosis *
                                    </label>
                                    <textarea
                                        value={formData.diagnosis}
                                        onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                                        rows="2"
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Treatment
                                    </label>
                                    <textarea
                                        value={formData.treatment}
                                        onChange={(e) => setFormData({ ...formData, treatment: e.target.value })}
                                        rows="2"
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Veterinarian
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.veterinarian}
                                            onChange={(e) => setFormData({ ...formData, veterinarian: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                            placeholder="Dr. Name"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Cost (KES)
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={formData.cost}
                                            onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                            placeholder="0.00"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Next Due Date
                                    </label>
                                    <input
                                        type="date"
                                        value={formData.next_due_date}
                                        onChange={(e) => setFormData({ ...formData, next_due_date: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Additional Notes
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
                                        disabled={addRecordMutation.isLoading}
                                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                                    >
                                        {addRecordMutation.isLoading ? 'Saving...' : 'Save Record'}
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

export default HealthManagement;