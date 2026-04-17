import React, { useEffect, useState } from 'react';
import { getStats, getClients } from '../api';
import Sidebar from '../components/Sidebar';
import { Users, MessageSquare, CreditCard, TrendingUp, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [recentClients, setRecentClients] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, clientsRes] = await Promise.all([
          getStats(),
          getClients() // We fetch clients to show the recent ones
        ]);
        setStats(statsRes.data);
        
        const clientList = clientsRes.data.results || clientsRes.data;
        // Grab the 5 most recent clients (assuming backend sorts by -created_at)
        setRecentClients(clientList.slice(0, 5));
      } catch (err) {
        console.error(err);
      }
    };
    
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  if (!stats) return <div className="text-white p-10">Loading Dashboard...</div>;

  const cards = [
    { label: 'Total Clients', value: stats.total_clients, icon: <Users />, color: 'bg-blue-500' },
    { label: 'Active Leads', value: stats.leads, icon: <MessageSquare />, color: 'bg-green-500' },
    { label: 'Total Invoices', value: stats.total_invoices, icon: <CreditCard />, color: 'bg-amber-500' },
    { label: 'Revenue (BDT)', value: stats.total_revenue, icon: <TrendingUp />, color: 'bg-indigo-500' },
    { label: 'Messages Today', value: stats.messages_today, icon: <MessageSquare />, color: 'bg-purple-500' },
  ];

  const getStatusColor = (status) => {
    switch(status) {
      case 'active': return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'invoiced': return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'completed': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <div className="flex bg-[#0f172a] min-h-screen text-white">
      <Sidebar />
      <main className="flex-1 p-10">
        <h1 className="text-4xl font-bold mb-10">Dashboard Overview</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-12">
          {cards.map((card, i) => (
            <div key={i} className="glass p-6 rounded-2xl flex items-center justify-between shadow-lg">
              <div>
                <p className="text-slate-400 text-sm mb-2 font-medium">{card.label}</p>
                <h3 className="text-3xl font-bold">{card.value}</h3>
              </div>
              <div className={`${card.color} p-3 rounded-xl opacity-80 shadow-inner`}>{card.icon}</div>
            </div>
          ))}
        </div>

        <div className="glass rounded-2xl overflow-hidden shadow-lg border border-slate-800">
          <div className="p-6 border-b border-slate-700/50 flex justify-between items-center bg-slate-800/30">
            <h2 className="text-xl font-bold">Recent Leads & Clients</h2>
            <button onClick={() => navigate('/clients')} className="text-sm text-blue-400 hover:text-blue-300 transition-colors font-semibold">
              View All
            </button>
          </div>
          
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-700 bg-slate-800/20">
                <th className="p-4 font-semibold text-slate-400">Client Info</th>
                <th className="p-4 font-semibold text-slate-400 hidden md:table-cell">Interested Service</th>
                <th className="p-4 font-semibold text-slate-400">Status</th>
                <th className="p-4 font-semibold text-slate-400 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {recentClients.length > 0 ? (
                recentClients.map(client => (
                  <tr 
                    key={client.id} 
                    className="border-b border-slate-700/50 hover:bg-slate-700/30 transition-colors cursor-pointer"
                    onClick={() => navigate(`/clients/${client.id}`)}
                  >
                    <td className="p-4">
                      <div className="font-semibold text-white">{client.name || 'New Lead'}</div>
                      <div className="text-sm text-slate-400">{client.phone}</div>
                    </td>
                    <td className="p-4 text-slate-300 hidden md:table-cell">{client.service_selected || 'N/A'}</td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(client.status)}`}>
                        {client.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-700 transition-colors">
                        <ChevronRight size={20} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="p-10 text-center text-slate-500">
                    No clients discovered yet. They will appear here once they message the WhatsApp number!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
