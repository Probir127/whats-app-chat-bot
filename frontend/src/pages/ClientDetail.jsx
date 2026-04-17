import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getClient, getConversations, sendMessage, updateClient, toggleBot } from '../api';
import Sidebar from '../components/Sidebar';
import { Send, Phone, User, MessageSquare, Download, Bot, UserRound } from 'lucide-react';

const ClientDetail = () => {
  const { id } = useParams();
  const [client, setClient] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [id]);

  const fetchData = async () => {
    try {
      const c = await getClient(id);
      setClient(c.data);
      fetchMessages();
    } catch (err) { console.error(err); }
  };

  const fetchMessages = async () => {
    try {
      const m = await getConversations(id);
      setMessages(m.data.results || m.data);
    } catch (err) { console.error(err); }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    try {
      const res = await sendMessage(id, newMessage);
      setNewMessage('');
      // Update bot_enabled state from response (auto-disabled on manual send)
      if (res.data.bot_enabled !== undefined) {
        setClient(prev => ({ ...prev, bot_enabled: res.data.bot_enabled }));
      }
      fetchMessages();
    } catch (err) { console.error(err); }
  };

  const handleToggleBot = async () => {
    setToggling(true);
    try {
      const res = await toggleBot(id);
      setClient(prev => ({ ...prev, bot_enabled: res.data.bot_enabled }));
    } catch (err) { console.error(err); }
    setToggling(false);
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await updateClient(id, { status: newStatus });
      setClient({ ...client, status: newStatus });
    } catch (err) { console.error(err); }
  };

  const handleDownloadData = () => {
    let dataString = `=======================================\n`;
    dataString += `   GrownK Client Data Profile\n`;
    dataString += `=======================================\n\n`;
    dataString += `Client Name:      ${client.name || 'Unknown'}\n`;
    dataString += `Phone Number:     ${client.phone}\n`;
    dataString += `Current Status:   ${client.status.toUpperCase()}\n`;
    dataString += `Service Selected: ${client.service_selected}\n`;
    dataString += `Internal Notes:   ${client.notes || 'None'}\n`;
    dataString += `AI Bot:           ${client.bot_enabled ? 'ENABLED' : 'DISABLED'}\n`;
    dataString += `Created At:       ${new Date(client.created_at).toLocaleString()}\n\n`;
    dataString += `=======================================\n`;
    dataString += `   WhatsApp Conversation History\n`;
    dataString += `=======================================\n\n`;
    
    messages.forEach(m => {
      const time = new Date(m.timestamp).toLocaleString();
      const sender = m.direction === 'inbound' ? client.name || 'Client' : 'GrownK';
      dataString += `[${time}] ${sender}:\n${m.message_text}\n\n`;
    });

    const blob = new Blob([dataString], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `GrownK_ClientData_${client.phone}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!client) return <div className="text-white p-10">Loading...</div>;

  return (
    <div className="flex bg-[#0f172a] min-h-screen text-white">
      <Sidebar />
      <main className="flex-1 p-10 flex gap-6 h-screen overflow-hidden">
        {/* Left: Client Info */}
        <div className="w-1/3 flex flex-col gap-6">
          <div className="glass p-6 rounded-2xl">
            <div className="flex items-center gap-4 mb-6">
              <div className="bg-blue-600 p-4 rounded-2xl"><User size={32} /></div>
              <div>
                <h2 className="text-2xl font-bold">{client.name || 'Unknown'}</h2>
                <p className="text-slate-400">{client.phone}</p>
              </div>
              <button 
                 onClick={handleDownloadData} 
                 className="ml-auto glass hover:bg-slate-700/50 text-blue-400 p-3 rounded-xl transition-colors"
                 title="Download All Client Data"
              >
                 <Download size={22} />
              </button>
            </div>
            
            {/* ── AI Bot Toggle ──────────────────────── */}
            <div className="mb-5 p-4 rounded-xl border border-slate-700/50" 
                 style={{ background: client.bot_enabled ? 'rgba(34, 197, 94, 0.08)' : 'rgba(239, 68, 68, 0.08)' }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {client.bot_enabled 
                    ? <Bot size={20} className="text-green-400" /> 
                    : <UserRound size={20} className="text-orange-400" />
                  }
                  <div>
                    <p className="font-semibold text-sm">
                      {client.bot_enabled ? 'AI Bot Active' : 'Manual Mode'}
                    </p>
                    <p className="text-xs text-slate-400">
                      {client.bot_enabled 
                        ? 'Bot is auto-replying to messages' 
                        : 'Bot paused — team is handling'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleToggleBot}
                  disabled={toggling}
                  className={`relative w-12 h-6 rounded-full transition-colors duration-300 ${
                    client.bot_enabled ? 'bg-green-500' : 'bg-slate-600'
                  }`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-300 ${
                    client.bot_enabled ? 'translate-x-6' : 'translate-x-0'
                  }`} />
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs text-slate-500 font-bold uppercase tracking-wider">Status</label>
                <select 
                  className="w-full bg-slate-800 text-white rounded-lg px-3 py-2 mt-1 border border-slate-700 outline-none"
                  value={client.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                >
                  <option value="lead">Lead</option>
                  <option value="active">Active</option>
                  <option value="invoiced">Invoiced</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 font-bold uppercase tracking-wider">Service Selected</label>
                <p className="mt-1 font-semibold">{client.service_selected}</p>
              </div>
              <div>
                <label className="text-xs text-slate-500 font-bold uppercase tracking-wider">Internal Notes</label>
                <textarea 
                  className="w-full bg-slate-800 text-white rounded-lg px-3 py-2 mt-1 border border-slate-700 outline-none h-32"
                  defaultValue={client.notes}
                  onBlur={async (e) => await updateClient(id, { notes: e.target.value })}
                />
              </div>
            </div>
          </div>
          <button className="w-full py-4 glass hover:bg-slate-700/50 rounded-2xl font-bold text-blue-400 transition-all">
            CREATE INVOICE
          </button>
        </div>

        {/* Right: Chat History */}
        <div className="flex-1 glass rounded-2xl flex flex-col relative overflow-hidden">
          <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-800/30">
            <div className="flex items-center gap-2">
              <MessageSquare size={20} className="text-blue-400" />
              <span className="font-bold">WhatsApp Chat History</span>
            </div>
            <div className="flex items-center gap-3">
              {client.bot_enabled && (
                <span className="flex items-center gap-1.5 text-xs text-green-400 bg-green-400/10 px-2.5 py-1 rounded-full">
                  <Bot size={12} />
                  AI Active
                </span>
              )}
              <div className="text-xs text-slate-500">Live Updates Enabled</div>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4 scrollbar-hide">
            {messages.map(m => (
              <div key={m.id} className={m.direction === 'inbound' ? 'chat-bubble-inbound' : 'chat-bubble-outbound'}>
                {m.message_text}
                <div className="text-[10px] opacity-50 mt-1">{new Date(m.timestamp).toLocaleTimeString()}</div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSend} className="p-4 glass m-4 rounded-xl flex gap-2">
            <input 
              type="text" 
              placeholder="Type a response..." 
              className="flex-1 bg-transparent border-none outline-none text-slate-200"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
            />
            <button type="submit" className="bg-blue-600 p-2 rounded-lg text-white hover:bg-blue-700 transition-colors">
              <Send size={20} />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default ClientDetail;
