import React, { useState, useEffect, useRef } from 'react';
import Sidebar from '../components/Sidebar';
import { getBotTestHistory, testBotMessage, clearBotTestHistory } from '../api';

const BotTester = () => {
    const [messages, setMessages] = useState([]);
    const [inputText, setInputText] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const fetchHistory = async () => {
        try {
            const res = await getBotTestHistory();
            setMessages(res.data);
            scrollToBottom();
        } catch (error) {
            console.error("Failed to load history", error);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    // Auto-scroll on new messages
    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = async (e) => {
        e.preventDefault();
        if (!inputText.trim()) return;

        const uMsg = inputText;
        setInputText('');
        setLoading(true);

        // Optimistic UI update
        const id = Date.now();
        setMessages(prev => [...prev, {
            id,
            direction: 'inbound',
            message_text: uMsg,
            timestamp: new Date().toISOString()
        }]);

        try {
            const res = await testBotMessage(uMsg);
            setMessages(prev => [...prev, {
                id: res.data.id,
                direction: 'outbound',
                message_text: res.data.reply,
                timestamp: res.data.timestamp
            }]);
        } catch (error) {
            console.error("Failed to send", error);
            // Revert optimistic update ideally, but we keep it simple here
        } finally {
            setLoading(false);
        }
    };

    const handleClear = async () => {
        if (confirm("Are you sure you want to clear the AI's conversation history?")) {
            try {
                await clearBotTestHistory();
                setMessages([]);
            } catch (error) {
                console.error("Failed to clear", error);
            }
        }
    };

    return (
        <div className="flex h-screen bg-grownk-dark font-sans text-slate-200">
            <Sidebar />
            
            <main className="flex-1 flex flex-col pt-10 px-8 pb-8">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-3xl font-bold text-white tracking-tight">AI Bot Sandbox</h1>
                        <p className="text-slate-400 text-sm mt-1">Test exactly how the bot behaves without triggering Meta APIs</p>
                    </div>
                    <button 
                        onClick={handleClear}
                        className="bg-red-500/10 hover:bg-red-500/20 text-red-500 px-4 py-2 rounded-lg transition-colors shadow-sm"
                    >
                        Clear History
                    </button>
                </div>

                <div className="glass flex-1 flex flex-col rounded-2xl overflow-hidden shadow-2xl border border-white/5">
                    
                    {/* Chat Area */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-black/20">
                        {messages.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-slate-500">
                                <span className="text-4xl mb-3">🤖</span>
                                <p>Send a message to start simulating.</p>
                            </div>
                        ) : (
                            messages.map((msg) => (
                                <div key={msg.id} className={`flex ${msg.direction === 'inbound' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[70%] p-4 rounded-2xl shadow-sm ${
                                        msg.direction === 'inbound' 
                                        ? 'bg-blue-600/80 text-white rounded-tr-none' 
                                        : 'bg-slate-800 text-slate-200 rounded-tl-none border border-white/10'
                                    }`}>
                                        <p className="whitespace-pre-wrap leading-relaxed">{msg.message_text}</p>
                                        <span className={`text-[10px] uppercase tracking-wide mt-2 block ${msg.direction === 'inbound' ? 'text-blue-200' : 'text-slate-500'}`}>
                                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute:'2-digit' })}
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                        {loading && (
                            <div className="flex justify-start">
                                <div className="bg-slate-800 p-4 rounded-2xl rounded-tl-none flex gap-2 border border-white/10 items-center">
                                    <div className="w-2 h-2 rounded-full bg-slate-500 animate-bounce" style={{animationDelay: '0ms'}}></div>
                                    <div className="w-2 h-2 rounded-full bg-slate-500 animate-bounce" style={{animationDelay: '150ms'}}></div>
                                    <div className="w-2 h-2 rounded-full bg-slate-500 animate-bounce" style={{animationDelay: '300ms'}}></div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Area */}
                    <div className="p-4 bg-slate-900 border-t border-white/5">
                        <form onSubmit={handleSend} className="flex gap-3">
                            <input
                                type="text"
                                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-5 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-shadow"
                                placeholder="Message the test bot..."
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                disabled={loading}
                            />
                            <button
                                type="submit"
                                disabled={loading || !inputText.trim()}
                                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-xl transition-colors shadow-lg shadow-blue-900/20"
                            >
                                Send
                            </button>
                        </form>
                    </div>

                </div>
            </main>
        </div>
    );
};

export default BotTester;
