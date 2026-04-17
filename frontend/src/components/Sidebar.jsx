import React from 'react';

const Sidebar = () => {
  return (
    <div className="w-64 glass h-screen sticky top-0 flex flex-col p-6">
      <h2 className="text-2xl font-bold text-white mb-10">GrownK</h2>
      <nav className="flex-1 space-y-4">
        <a href="/" className="block text-slate-300 hover:text-white transition-colors">Dashboard</a>
        <a href="/clients" className="block text-slate-300 hover:text-white transition-colors">Clients</a>
        <a href="/invoices" className="block text-slate-300 hover:text-white transition-colors">Invoices</a>
        <a href="/bot-tester" className="block text-blue-400 hover:text-blue-300 font-medium transition-colors mt-8">⚗️ Bot Sandbox</a>
      </nav>
      <div className="pt-6 border-t border-slate-700">
        <button className="text-slate-400 hover:text-white text-sm" onClick={() => {
          localStorage.removeItem('access_token');
          window.location.href = '/login';
        }}>Logout</button>
      </div>
    </div>
  );
};

export default Sidebar;
