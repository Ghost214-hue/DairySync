import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { staffAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { 
    Users, 
    Plus, 
    Mail, 
    Phone, 
    Calendar, 
    CheckCircle, 
    XCircle,
    Edit,
    Trash2,
    UserPlus,
    Shield,
    Activity
} from 'lucide-react';

const StaffManagement = () => {
    const queryClient = useQueryClient();
    const farmId = localStorage.getItem('currentFarm');
    const [showAddModal, setShowAddModal] = useState(false);
    const [selectedStaff, setSelectedStaff] = useState(null);
    const [formData, setFormData] = useState({
        email: '',
        full_name: '',
        phone: '',
        role: 'worker'
    });

    // Fetch staff list
    const { data: staffData, isLoading } = useQuery({
        queryKey: ['staff', farmId],
        queryFn: () => staffAPI.list(farmId),
        enabled: !!farmId,
    });

    // Add staff mutation
    const addStaffMutation = useMutation({
        mutationFn: staffAPI.add,
        onSuccess: () => {
            queryClient.invalidateQueries(['staff']);
            toast.success('Staff member added successfully!');
            setShowAddModal(false);
            resetForm();
        },
        onError: (error) => {
            toast.error(error.response?.data?.error || 'Failed to add staff member');
        },
    });

    // Update staff role mutation
    const updateRoleMutation = useMutation({
        mutationFn: staffAPI.updateRole,
        onSuccess: () => {
            queryClient.invalidateQueries(['staff']);
            toast.success('Role updated successfully!');
        },
        onError: (error) => {
            toast.error(error.response?.data?.error || 'Failed to update role');
        },
    });

    // Deactivate staff mutation
    const deactivateStaffMutation = useMutation({
        mutationFn: staffAPI.deactivate,
        onSuccess: () => {
            queryClient.invalidateQueries(['staff']);
            toast.success('Staff member deactivated');
        },
        onError: (error) => {
            toast.error(error.response?.data?.error || 'Failed to deactivate staff');
        },
    });

    const resetForm = () => {
        setFormData({
            email: '',
            full_name: '',
            phone: '',
            role: 'worker'
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        addStaffMutation.mutate({ ...formData, farm_id: farmId });
    };

    const getRoleBadge = (role) => {
        const badges = {
            owner: 'bg-purple-100 text-purple-800',
            manager: 'bg-blue-100 text-blue-800',
            worker: 'bg-green-100 text-green-800',
            veterinarian: 'bg-yellow-100 text-yellow-800'
        };
        return badges[role] || 'bg-gray-100 text-gray-800';
    };

    const getRoleIcon = (role) => {
        switch(role) {
            case 'owner': return <Shield size={14} />;
            case 'manager': return <Users size={14} />;
            case 'veterinarian': return <Activity size={14} />;
            default: return <UserPlus size={14} />;
        }
    };

    const staff = staffData?.data || [];

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-800">Staff Management</h1>
                <p className="text-gray-600">Manage your farm workers and their roles</p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-lg shadow p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">Total Staff</p>
                            <p className="text-2xl font-bold text-gray-800">{staff.length}</p>
                        </div>
                        <div className="p-3 bg-green-100 rounded-full">
                            <Users size={24} className="text-green-600" />
                        </div>
                    </div>
                </div>
                
                <div className="bg-white rounded-lg shadow p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">Managers</p>
                            <p className="text-2xl font-bold text-gray-800">
                                {staff.filter(s => s.role === 'manager').length}
                            </p>
                        </div>
                        <div className="p-3 bg-blue-100 rounded-full">
                            <Users size={24} className="text-blue-600" />
                        </div>
                    </div>
                </div>
                
                <div className="bg-white rounded-lg shadow p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">Workers</p>
                            <p className="text-2xl font-bold text-gray-800">
                                {staff.filter(s => s.role === 'worker').length}
                            </p>
                        </div>
                        <div className="p-3 bg-green-100 rounded-full">
                            <UserPlus size={24} className="text-green-600" />
                        </div>
                    </div>
                </div>
                
                <div className="bg-white rounded-lg shadow p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">Veterinarians</p>
                            <p className="text-2xl font-bold text-gray-800">
                                {staff.filter(s => s.role === 'veterinarian').length}
                            </p>
                        </div>
                        <div className="p-3 bg-yellow-100 rounded-full">
                            <Activity size={24} className="text-yellow-600" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Staff List */}
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
                <div className="p-4 border-b border-gray-200 flex justify-between items-center">
                    <h2 className="text-lg font-semibold text-gray-800">Staff Members</h2>
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                    >
                        <Plus size={18} />
                        <span>Add Staff</span>
                    </button>
                </div>

                {isLoading ? (
                    <div className="p-8 text-center">Loading...</div>
                ) : staff.length === 0 ? (
                    <div className="p-8 text-center text-gray-500">
                        <Users size={48} className="mx-auto mb-3 text-gray-300" />
                        <p>No staff members added yet</p>
                        <button
                            onClick={() => setShowAddModal(true)}
                            className="mt-2 text-green-600 hover:text-green-700"
                        >
                            Add your first staff member
                        </button>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-200">
                        {staff.map((member) => (
                            <div key={member.staff_id} className="p-4 hover:bg-gray-50 transition">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-start space-x-4">
                                        <div className="flex-shrink-0">
                                            {member.profile_image ? (
                                                <img 
                                                    src={member.profile_image} 
                                                    alt={member.full_name}
                                                    className="w-12 h-12 rounded-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                                                    <Users size={24} className="text-green-600" />
                                                </div>
                                            )}
                                        </div>
                                        <div>
                                            <div className="flex items-center space-x-2 mb-1">
                                                <h3 className="font-semibold text-gray-800">{member.full_name}</h3>
                                                <span className={`px-2 py-0.5 text-xs rounded-full flex items-center space-x-1 ${getRoleBadge(member.role)}`}>
                                                    {getRoleIcon(member.role)}
                                                    <span className="ml-1 capitalize">{member.role}</span>
                                                </span>
                                            </div>
                                            <div className="flex items-center space-x-3 text-sm text-gray-500">
                                                <div className="flex items-center">
                                                    <Mail size={14} className="mr-1" />
                                                    {member.email}
                                                </div>
                                                {member.phone && (
                                                    <div className="flex items-center">
                                                        <Phone size={14} className="mr-1" />
                                                        {member.phone}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex items-center space-x-4 mt-2 text-xs text-gray-400">
                                                <span className="flex items-center">
                                                    <Calendar size={12} className="mr-1" />
                                                    Joined: {new Date(member.assigned_at).toLocaleDateString()}
                                                </span>
                                                <span className="flex items-center">
                                                    <CheckCircle size={12} className="mr-1" />
                                                    {member.assigned_tasks || 0} active tasks
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="flex items-center space-x-2">
                                        <button
                                            onClick={() => setSelectedStaff(member)}
                                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                                            title="Edit role"
                                        >
                                            <Edit size={16} />
                                        </button>
                                        <button
                                            onClick={() => {
                                                if (window.confirm(`Are you sure you want to deactivate ${member.full_name}?`)) {
                                                    deactivateStaffMutation.mutate(member.staff_id);
                                                }
                                            }}
                                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                                            title="Deactivate"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Add Staff Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-bold text-gray-800">Add Staff Member</h2>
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
                                        Full Name *
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.full_name}
                                        onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                        required
                                    />
                                </div>
                                
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Email *
                                    </label>
                                    <input
                                        type="email"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                        required
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                        An account will be created if it doesn't exist
                                    </p>
                                </div>
                                
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Phone Number
                                    </label>
                                    <input
                                        type="tel"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                    />
                                </div>
                                
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Role *
                                    </label>
                                    <select
                                        value={formData.role}
                                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                    >
                                        <option value="worker">Worker</option>
                                        <option value="manager">Manager</option>
                                        <option value="veterinarian">Veterinarian</option>
                                    </select>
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
                                        disabled={addStaffMutation.isLoading}
                                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                                    >
                                        {addStaffMutation.isLoading ? 'Adding...' : 'Add Staff Member'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Role Modal */}
            {selectedStaff && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-bold text-gray-800">Update Staff Role</h2>
                                <button
                                    onClick={() => setSelectedStaff(null)}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    ×
                                </button>
                            </div>
                            
                            <div className="space-y-4">
                                <div>
                                    <p className="text-sm text-gray-600">Staff Member</p>
                                    <p className="font-medium text-gray-800">{selectedStaff.full_name}</p>
                                </div>
                                
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        New Role
                                    </label>
                                    <select
                                        value={selectedStaff.role}
                                        onChange={(e) => setSelectedStaff({ ...selectedStaff, role: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                    >
                                        <option value="worker">Worker</option>
                                        <option value="manager">Manager</option>
                                        <option value="veterinarian">Veterinarian</option>
                                    </select>
                                </div>
                                
                                <div className="flex justify-end space-x-3 pt-4">
                                    <button
                                        onClick={() => setSelectedStaff(null)}
                                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={() => {
                                            updateRoleMutation.mutate({
                                                staff_id: selectedStaff.staff_id,
                                                role: selectedStaff.role
                                            });
                                            setSelectedStaff(null);
                                        }}
                                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                                    >
                                        Update Role
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StaffManagement;