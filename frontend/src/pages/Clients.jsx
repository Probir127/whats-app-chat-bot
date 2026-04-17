import React, { useEffect, useState } from 'react';
import { getClients, createClient, getServices } from '../api';
import Sidebar from '../components/Sidebar';
import { Search, Filter, Plus, ChevronRight, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Clients = () => {
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const navigate = useNavigate();

  // Add Client Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [services, setServices] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    service_selected: '',
    status: 'lead',
    notes: ''
  });

  useEffect(() => {
    fetchClients();
  }, [statusFilter]);

  const fetchClients = async () => {
    try {
      const params = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      const res = await getClients(params);
      setClients(res.data.results || res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const openAddModal = async () => {
    setIsModalOpen(true);
    if (services.length === 0) {
      try {
        const res = await getServices();
        setServices(res.data.results || res.data);
      } catch (err) { console.error(err); }
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!formData.phone) {
      alert("WhatsApp Phone number is required.");
      return;
    }

    try {
      // Ensure the phone has country code if possible, simple validation
      await createClient(formData);
      setIsModalOpen(false);
      setFormData({ name: '', phone: '', service_selected: '', status: 'lead', notes: '' });
      fetchClients();
    } catch (err) {
      console.error(err);
      alert('Failed to add client. Check if number already exists.');
    }
  };

  const filteredClients = clients.filter(c => 
    c.name?.toLowerCase().includes(search.toLowerCase()) || 
    c.phone.includes(search)
  );

  const getStatusColor = (status) => {
    switch(status) {
      case 'active': return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'invoiced': return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'completed': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <div className="flex bg-[#0f172a] min-h-screen text-white relative">
      <Sidebar />
      <main className="flex-1 p-10">
        <div className="flex justify-between items-center mb-10">
          <h1 className="text-4xl font-bold">Clients</h1>
          <button 
            onClick={openAddModal}
            className="bg-blue-600 hover:bg-blue-700 font-semibold px-6 py-2 rounded-xl flex items-center gap-2 transition-colors">
            <Plus size={20} /> Add Client
          </button>
        </div>

        <div className="flex gap-4 mb-8">
          <div className="flex-1 glass flex items-center px-4 py-2 rounded-xl">
            <Search className="text-slate-400 mr-2" size={20} />
            <input 
              type="text" 
              placeholder="Search by name or phone..." 
              className="bg-transparent border-none outline-none w-full text-slate-200"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="glass flex items-center px-4 py-2 rounded-xl">
            <Filter className="text-slate-400 mr-2" size={20} />
            <select 
              className="bg-transparent border-none outline-none text-slate-200"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="lead">Lead</option>
              <option value="active">Active</option>
              <option value="invoiced">Invoiced</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="glass rounded-2xl overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-700 bg-slate-800/30">
                <th className="p-4 font-semibold text-slate-400">Client Info</th>
                <th className="p-4 font-semibold text-slate-400">Service</th>
                <th className="p-4 font-semibold text-slate-400">Status</th>
                <th className="p-4 font-semibold text-slate-400">Created</th>
                <th className="p-4 font-semibold text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredClients.map(client => (
                <tr key={client.id} className="border-b border-slate-700/50 hover:bg-slate-700/20 transition-colors cursor-pointer" onClick={() => navigate(`/clients/${client.id}`)}>
                  <td className="p-4">
                    <div className="font-semibold">{client.name || 'Unknown Name'}</div>
                    <div className="text-sm text-slate-400">{client.phone}</div>
                  </td>
                  <td className="p-4">{client.service_selected}</td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(client.status)}`}>
                      {client.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="p-4 text-slate-400 text-sm">
                    {new Date(client.created_at).toLocaleDateString()}
                  </td>
                  <td className="p-4">
                    <ChevronRight size={20} className="text-slate-500" />
                  </td>
                </tr>
              ))}
              {filteredClients.length === 0 && (
                <tr>
                  <td colSpan="5" className="text-center p-10 text-slate-500">
                    No clients discovered yet. Click "Add Client" to manually inject one, or wait for a WhatsApp message.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>

      {/* Add Client Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-[#1e293b] p-8 rounded-2xl w-full max-w-xl border border-slate-700 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Add New Client</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-slate-400 mb-1">Full Name</label>
                  <input 
                    type="text"
                    className="w-full bg-[#0f172a] border border-slate-700 rounded-xl p-3 text-white focus:outline-none focus:border-blue-500"
                    placeholder="e.g. John Doe"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-slate-400 mb-1">Phone (WhatsApp) *</label>
                  <input 
                    type="text"
                    className="w-full bg-[#0f172a] border border-slate-700 rounded-xl p-3 text-white focus:outline-none focus:border-blue-500"
                    placeholder="e.g. 8801712345678"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-slate-400 mb-1">Interest / Service</label>
                  <select 
                    className="w-full bg-[#0f172a] border border-slate-700 rounded-xl p-3 text-white focus:outline-none focus:border-blue-500"
                    value={formData.service_selected}
                    onChange={(e) => setFormData({...formData, service_selected: e.target.value})}
                  >
                    <option value="">-- Let them decide later --</option>
                    {services.map(s => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-slate-400 mb-1">Status</label>
                  <select 
                    className="w-full bg-[#0f172a] border border-slate-700 rounded-xl p-3 text-white focus:outline-none focus:border-blue-500"
                    value={formData.status}
                    onChange={(e) => setFormData({...formData, status: e.target.value})}
                  >
                    <option value="lead">Lead</option>
                    <option value="active">Active</option>
                    <option value="invoiced">Invoiced</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-400 mb-1">Internal Notes</label>
                <textarea 
                  className="w-full bg-[#0f172a] border border-slate-700 rounded-xl p-3 text-white focus:outline-none focus:border-blue-500"
                  rows="3"
                  placeholder="Where did they come from? Any specific budget?"
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                ></textarea>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2 text-slate-400 hover:text-white transition">
                  Cancel
                </button>
                <button type="submit" className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-xl font-bold text-white transition">
                  Create Client
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Clients;
