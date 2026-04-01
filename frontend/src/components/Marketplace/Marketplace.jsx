import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { marketplaceAPI } from '../../services/api';
import { FaStore, FaSearch, FaMapMarkerAlt, FaStar, FaComment, FaPlus, FaImage, FaTimes, FaDollarSign, FaBox } from 'react-icons/fa';
import { GiCow } from 'react-icons/gi';
import { MdMessage } from 'react-icons/md';
import toast from 'react-hot-toast';

const Marketplace = () => {
  const queryClient = useQueryClient();
  const farmId = localStorage.getItem('currentFarm');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    category: 'cow',
    listing_type: 'sell',
    title: '',
    description: '',
    price: '',
    quantity: '',
    unit: 'kg',
    expires_days: 30,
    images: []
  });

  const { data: listingsData, isLoading, refetch } = useQuery({
    queryKey: ['marketplace', searchTerm, selectedCategory, selectedType],
    queryFn: () => marketplaceAPI.getListings({
      search: searchTerm,
      category: selectedCategory !== 'all' ? selectedCategory : '',
      type: selectedType !== 'all' ? selectedType : ''
    }),
    refetchInterval: 60000
  });

  const createListingMutation = useMutation({
    mutationFn: marketplaceAPI.createListing,
    onSuccess: () => {
      queryClient.invalidateQueries(['marketplace']);
      toast.success('Listing created successfully!');
      setShowCreateModal(false);
      resetForm();
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to create listing');
    }
  });

  const resetForm = () => {
    setFormData({
      category: 'cow',
      listing_type: 'sell',
      title: '',
      description: '',
      price: '',
      quantity: '',
      unit: 'kg',
      expires_days: 30,
      images: []
    });
  };

  const categories = [
    { id: 'all', name: 'All', icon: FaStore },
    { id: 'cow', name: 'Cows', icon: GiCow },
    { id: 'feed', name: 'Feed', icon: FaBox },
    { id: 'equipment', name: 'Equipment', icon: FaDollarSign }
  ];

  const listings = listingsData?.data || [];

  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Marketplace</h1>
          <p className="text-gray-600">Buy and sell farm products</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
        >
          <FaPlus size={18} />
          <span>Sell Item</span>
        </button>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search listings..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
          >
            <option value="all">All Types</option>
            <option value="sell">For Sale</option>
            <option value="buy">Wanted</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-full transition ${
                selectedCategory === cat.id
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <cat.icon size={14} />
              <span>{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Listings Grid */}
      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
        </div>
      ) : listings.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <FaStore size={64} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500">No listings found</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="mt-2 text-green-600 hover:text-green-700"
          >
            Create your first listing
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map((listing) => (
            <div key={listing.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition">
              <div className="relative h-48 bg-gray-200">
                {listing.images && listing.images[0] ? (
                  <img src={listing.images[0]} alt={listing.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <FaImage size={48} className="text-gray-400" />
                  </div>
                )}
                <span className={`absolute top-2 left-2 px-2 py-1 text-xs rounded ${
                  listing.listing_type === 'sell' ? 'bg-green-600' : 'bg-blue-600'
                } text-white`}>
                  {listing.listing_type === 'sell' ? 'For Sale' : 'Wanted'}
                </span>
              </div>
              <div className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold text-gray-800">{listing.title}</h3>
                    <p className="text-sm text-gray-500 capitalize">{listing.category}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-green-600">{listing.price.toLocaleString()} KES</p>
                    {listing.quantity && (
                      <p className="text-xs text-gray-500">{listing.quantity} {listing.unit}</p>
                    )}
                  </div>
                </div>
                <p className="text-sm text-gray-600 line-clamp-2">{listing.description}</p>
                <div className="flex items-center justify-between mt-3 text-xs text-gray-500">
                  <div className="flex items-center">
                    <FaMapMarkerAlt size={12} className="mr-1" />
                    {listing.location || 'Location not specified'}
                  </div>
                  <div className="flex items-center">
                    <FaStar size={12} className="mr-1 text-yellow-500" />
                    {listing.seller_rating ? listing.seller_rating.toFixed(1) : 'New'}
                  </div>
                </div>
                <div className="mt-4 flex space-x-2">
                  <button className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700">
                    Contact Seller
                  </button>
                  <button className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                    <MdMessage size={18} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Listing Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
              <h2 className="text-xl font-bold">Create New Listing</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-gray-400 hover:text-gray-600">
                <FaTimes size={20} />
              </button>
            </div>
            <div className="p-6">
              <form onSubmit={(e) => {
                e.preventDefault();
                createListingMutation.mutate({ ...formData, farm_id: farmId });
              }} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">Type *</label>
                    <select
                      value={formData.listing_type}
                      onChange={(e) => setFormData({ ...formData, listing_type: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg"
                      required
                    >
                      <option value="sell">For Sale</option>
                      <option value="buy">Wanted to Buy</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Category *</label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg"
                      required
                    >
                      <option value="cow">Cow</option>
                      <option value="feed">Feed</option>
                      <option value="equipment">Equipment</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Title *</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Description *</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows="3"
                    className="w-full px-3 py-2 border rounded-lg"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">Price (KES) *</label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Quantity</label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">Unit</label>
                    <select
                      value={formData.unit}
                      onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg"
                    >
                      <option value="kg">kg</option>
                      <option value="liters">Liters</option>
                      <option value="piece">Piece</option>
                      <option value="head">Head</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Expires in (days)</label>
                    <select
                      value={formData.expires_days}
                      onChange={(e) => setFormData({ ...formData, expires_days: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg"
                    >
                      <option value="7">7 days</option>
                      <option value="14">14 days</option>
                      <option value="30">30 days</option>
                      <option value="60">60 days</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Image URLs (one per line)</label>
                  <textarea
                    value={formData.images.join('\n')}
                    onChange={(e) => setFormData({ ...formData, images: e.target.value.split('\n').filter(url => url.trim()) })}
                    rows="2"
                    placeholder="https://example.com/image.jpg"
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div className="flex justify-end space-x-3 pt-4">
                  <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                  <button type="submit" disabled={createListingMutation.isLoading} className="px-4 py-2 bg-green-600 text-white rounded-lg disabled:opacity-50">
                    {createListingMutation.isLoading ? 'Creating...' : 'Create Listing'}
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

export default Marketplace;