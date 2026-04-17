import React, { useEffect, useState } from 'react';
import { getInvoices, sendInvoice, getClients, getServices, createInvoice } from '../api';
import Sidebar from '../components/Sidebar';
import { CreditCard, Send, CheckCircle, FileText, Plus, X } from 'lucide-react';

const Invoices = () => {
  const [invoices, setInvoices] = useState([]);
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  
  const [formData, setFormData] = useState({
    client: '',
    items: [{ service: '', description: '', quantity: 1, unit_price: 0 }],
    notes: '',
  });

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      const res = await getInvoices();
      setInvoices(res.data.results || res.data);
    } catch (err) { console.error(err); }
  };

  const openCreateModal = async () => {
    setIsModalOpen(true);
    // Fetch clients and services if not already loaded
    if (clients.length === 0) {
      try {
        const cRes = await getClients();
        setClients(cRes.data.results || cRes.data);
      } catch (e) { console.error('Failed to load clients', e); }
    }
    if (services.length === 0) {
      try {
        const sRes = await getServices();
        setServices(sRes.data.results || sRes.data);
      } catch (e) { console.error('Failed to load services', e); }
    }
  };

  const handleDownloadPDF = async (id) => {
    try {
      // Use the existing api service to trigger backend PDF generation
      const { generatePDF } = await import('../api');
      const res = await generatePDF(id);
      if (res.data.pdf_path) {
        // Build the URL to the media file
        const baseURL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace('/api', '');
        const pdfUrl = `${baseURL}/media/${res.data.pdf_path}`;
        
        // Create an invisible anchor tag to automatically download the file
        const link = document.createElement('a');
        link.href = pdfUrl;
        link.target = '_blank';
        link.download = res.data.pdf_path.split('/').pop();
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to generate PDF. If you are on Windows, ensure GTK3 is installed for WeasyPrint, or check backend logs.');
    }
  };

  const handleSend = async (id) => {
    try {
      await sendInvoice(id);
      fetchInvoices();
      alert('Invoice sent via WhatsApp!');
    } catch (err) { console.error(err); }
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...formData.items];
    
    // Auto-fill price and description if service is selected from dropdown
    if (field === 'service') {
      const selectedService = services.find(s => s.name === value);
      if (selectedService) {
        newItems[index].description = selectedService.description;
        newItems[index].unit_price = parseFloat(selectedService.base_price);
      }
    }
    
    newItems[index][field] = value;
    setFormData({ ...formData, items: newItems });
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { service: '', description: '', quantity: 1, unit_price: 0 }]
    });
  };

  const removeItem = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const calculateTotal = () => {
    return formData.items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.client) {
      alert("Please select a client.");
      return;
    }

    const subtotal = calculateTotal();
    
    const payload = {
      client: formData.client,
      items: formData.items,
      subtotal: subtotal,
      total_amount: subtotal, // tax is 0 basically
      notes: formData.notes
    };

    try {
      await createInvoice(payload);
      setIsModalOpen(false);
      // Reset form
      setFormData({ client: '', items: [{ service: '', description: '', quantity: 1, unit_price: 0 }], notes: '' });
      fetchInvoices();
    } catch (err) {
      console.error(err);
      alert('Failed to create invoice');
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'paid': return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'sent': return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'overdue': return 'bg-red-500/10 text-red-500 border-red-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <div className="flex bg-[#0f172a] min-h-screen text-white relative">
      <Sidebar />
      <main className="flex-1 p-10">
        <div className="flex justify-between items-center mb-10">
          <h1 className="text-4xl font-bold">Invoices</h1>
          <button 
            onClick={openCreateModal}
            className="bg-blue-600 hover:bg-blue-700 font-semibold px-6 py-2 rounded-xl flex items-center gap-2 transition-colors">
            <CreditCard size={20} /> Create New Invoice
          </button>
        </div>

        <div className="glass rounded-2xl overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-700 bg-slate-800/30">
                <th className="p-4 font-semibold text-slate-400">Invoice #</th>
                <th className="p-4 font-semibold text-slate-400">Client</th>
                <th className="p-4 font-semibold text-slate-400">Total</th>
                <th className="p-4 font-semibold text-slate-400">Status</th>
                <th className="p-4 font-semibold text-slate-400">Created</th>
                <th className="p-4 font-semibold text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map(invoice => (
                <tr key={invoice.id} className="border-b border-slate-700/50 hover:bg-slate-700/20 transition-colors">
                  <td className="p-4 font-bold">{invoice.invoice_number}</td>
                  <td className="p-4">{invoice.client_name || 'Client Name'}</td>
                  <td className="p-4">{invoice.currency} {invoice.total_amount}</td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(invoice.status)}`}>
                      {invoice.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="p-4 text-slate-400 text-sm">
                    {new Date(invoice.created_at).toLocaleDateString()}
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2">
                       <button 
                         onClick={() => handleDownloadPDF(invoice.id)}
                         className="p-2 glass hover:bg-slate-700 text-blue-400 rounded-lg transition-colors" 
                         title="Auto-Download PDF">
                         <FileText size={18} />
                       </button>
                       {invoice.status === 'draft' && (
                         <button 
                           onClick={() => handleSend(invoice.id)}
                           className="p-2 glass hover:bg-slate-700 text-amber-500 rounded-lg transition-colors" 
                           title="Send WhatsApp">
                           <Send size={18} />
                         </button>
                       )}
                       {invoice.status !== 'paid' && (
                         <button className="p-2 glass hover:bg-slate-700 text-green-500 rounded-lg transition-colors" title="Mark Paid">
                           <CheckCircle size={18} />
                         </button>
                       )}
                    </div>
                  </td>
                </tr>
              ))}
              {invoices.length === 0 && (
                <tr>
                  <td colSpan="6" className="p-10 text-center text-slate-400">No invoices generated yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>

      {/* Create Invoice Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-[#1e293b] p-8 rounded-2xl w-full max-w-4xl border border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Create New Invoice</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              
              {/* Client Selection */}
              <div>
                <label className="block text-sm font-semibold text-slate-400 mb-2">Select Client</label>
                <select 
                  className="w-full bg-[#0f172a] border border-slate-700 rounded-xl p-3 text-white focus:outline-none focus:border-blue-500"
                  value={formData.client}
                  onChange={(e) => setFormData({...formData, client: e.target.value})}
                  required
                >
                  <option value="">-- Choose a Client --</option>
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.phone} {c.name ? `(${c.name})` : ''} - {c.service_selected}</option>
                  ))}
                </select>
              </div>

              {/* Line Items */}
              <div>
                <div className="flex justify-between items-center mb-4">
                  <label className="block text-sm font-semibold text-slate-400">Invoice Items (Services)</label>
                  <button type="button" onClick={addItem} className="text-sm bg-blue-600/20 text-blue-400 px-3 py-1 rounded-lg flex items-center gap-1 hover:bg-blue-600/40 transition">
                    <Plus size={16} /> Add Item
                  </button>
                </div>
                
                <div className="space-y-4">
                  {formData.items.map((item, index) => (
                    <div key={index} className="flex gap-4 items-start bg-[#0f172a]/50 p-4 rounded-xl border border-slate-700/50">
                      <div className="flex-1 space-y-3">
                        <div className="flex gap-4">
                          <div className="flex-2 w-1/2">
                            <label className="text-xs text-slate-500 uppercase font-bold">Service Category</label>
                            <select 
                              className="w-full bg-[#1e293b] border border-slate-700 rounded-lg p-2 mt-1 text-white focus:outline-none"
                              value={item.service}
                              onChange={(e) => handleItemChange(index, 'service', e.target.value)}
                              required
                            >
                              <option value="">-- Select Service --</option>
                              {services.map(s => (
                                <option key={s.id} value={s.name}>{s.name} (৳{s.base_price})</option>
                              ))}
                            </select>
                          </div>
                          <div className="flex-1 w-1/4">
                            <label className="text-xs text-slate-500 uppercase font-bold">Qty</label>
                            <input 
                              type="number" min="1"
                              className="w-full bg-[#1e293b] border border-slate-700 rounded-lg p-2 mt-1 text-white focus:outline-none"
                              value={item.quantity}
                              onChange={(e) => handleItemChange(index, 'quantity', parseFloat(e.target.value) || 1)}
                              required
                            />
                          </div>
                          <div className="flex-1 w-1/4">
                            <label className="text-xs text-slate-500 uppercase font-bold">Unit Price (BDT)</label>
                            <input 
                              type="number" step="0.01"
                              className="w-full bg-[#1e293b] border border-slate-700 rounded-lg p-2 mt-1 text-white focus:outline-none"
                              value={item.unit_price}
                              onChange={(e) => handleItemChange(index, 'unit_price', parseFloat(e.target.value) || 0)}
                              required
                            />
                          </div>
                        </div>
                        <div>
                          <label className="text-xs text-slate-500 uppercase font-bold">Item Description (Editable)</label>
                          <input 
                            type="text"
                            className="w-full bg-[#1e293b] border border-slate-700 rounded-lg p-2 mt-1 text-white focus:outline-none"
                            value={item.description}
                            onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                            placeholder="Add specific details for this client..."
                            required
                          />
                        </div>
                      </div>
                      
                      {formData.items.length > 1 && (
                        <button type="button" onClick={() => removeItem(index)} className="mt-6 p-2 text-slate-500 hover:text-red-400 bg-slate-800 rounded-lg transition">
                          <X size={20} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between items-start pt-4 border-t border-slate-800">
                <div className="w-1/2">
                  <label className="block text-sm font-semibold text-slate-400 mb-2">Internal/Client Notes</label>
                  <textarea 
                    className="w-full bg-[#0f172a] border border-slate-700 rounded-xl p-3 text-white focus:outline-none"
                    rows="3"
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    placeholder="E.g., 50% advance for Custom Web Dev..."
                  ></textarea>
                </div>
                <div className="w-1/3 bg-[#0f172a] p-6 rounded-xl border border-slate-700">
                  <div className="flex justify-between items-center text-slate-400 mb-2">
                    <span>Subtotal</span>
                    <span>৳ {calculateTotal().toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center text-2xl font-bold text-white mt-4 pt-4 border-t border-slate-700">
                    <span>Total</span>
                    <span>৳ {calculateTotal().toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-4 pb-4">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-3 font-semibold text-slate-300 hover:text-white transition"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-xl font-bold text-white transition flex items-center gap-2"
                >
                  Generate Invoice
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Invoices;
