import { useState, useRef, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function AIChatPanel() {
  const { player }      = useAuth();
  const [messages, setMessages] = useState([
    { role: 'ai', text: `Hey ${player?.username || 'hacker'}! I'm Enigma AI 🤖 Ask me anything about CTF, cybersecurity techniques, or what to solve next!` }
  ]);
  const [input,    setInput]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const [suggest,  setSuggest]  = useState(null);
  const [weakness, setWeakness] = useState(null);
  const [loadSug,  setLoadSug]  = useState(false);
  const [loadWeak, setLoadWeak] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);
    try {
      const res = await api.post('/ai/chat', { message: userMsg });
      setMessages(prev => [...prev, { role: 'ai', text: res.data.reply }]);
    } catch {
      setMessages(prev => [...prev, { role: 'ai', text: '⚠️ AI unavailable. Check your backend!' }]);
    } finally {
      setLoading(false);
    }
  };

  const getSuggestion = async () => {
    setLoadSug(true);
    try {
      const res = await api.get('/ai/suggestion');
      setSuggest(res.data);
    } catch {
      setSuggest({ message: 'Could not load suggestion. Try again!', nextChallenge: '', reason: '' });
    } finally {
      setLoadSug(false);
    }
  };

  const getWeakness = async () => {
    setLoadWeak(true);
    try {
      const res = await api.get('/ai/weakness');
      setWeakness(res.data);
    } catch {
      setWeakness({ analysis: 'Solve more challenges to get a weakness analysis!', tips: [] });
    } finally {
      setLoadWeak(false);
    }
  };

  return (
    <div className="bg-gray-900 border border-purple-500/30 rounded-2xl flex flex-col h-full">

      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
          <h3 className="text-purple-400 font-bold text-sm tracking-widest uppercase">Enigma AI</h3>
          <span className="bg-purple-600/20 border border-purple-500/30 text-purple-400 text-xs px-2 py-0.5 rounded-full">BETA</span>
        </div>
        <div className="flex gap-2">
          <button onClick={getSuggestion} disabled={loadSug}
            className="text-xs bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/30 text-cyan-400 rounded-lg px-2 py-1 transition disabled:opacity-40">
            {loadSug ? '...' : '💡 Next'}
          </button>
          <button onClick={getWeakness} disabled={loadWeak}
            className="text-xs bg-orange-600/20 hover:bg-orange-600/30 border border-orange-500/30 text-orange-400 rounded-lg px-2 py-1 transition disabled:opacity-40">
            {loadWeak ? '...' : '🎯 Weakness'}
          </button>
        </div>
      </div>

      {/* Suggestion card */}
      {suggest && (
        <div className="mx-4 mt-3 bg-cyan-900/20 border border-cyan-600/30 rounded-xl p-3 space-y-1">
          <p className="text-cyan-400 text-xs font-bold uppercase tracking-wider">💡 Next Challenge Suggestion</p>
          <p className="text-white text-sm font-semibold">{suggest.nextChallenge}
            <span className="text-gray-500 text-xs ml-2">({suggest.zone})</span>
          </p>
          <p className="text-gray-300 text-xs">{suggest.reason}</p>
          {suggest.weakness && (
            <p className="text-orange-400 text-xs">⚠️ Work on: {suggest.weakness}</p>
          )}
          <p className="text-cyan-300 text-xs italic">{suggest.message}</p>
          <button onClick={() => setSuggest(null)} className="text-gray-600 text-xs hover:text-gray-400">dismiss</button>
        </div>
      )}

      {/* Weakness card */}
      {weakness && (
        <div className="mx-4 mt-3 bg-orange-900/20 border border-orange-600/30 rounded-xl p-3 space-y-2">
          <p className="text-orange-400 text-xs font-bold uppercase tracking-wider">🎯 Weakness Analysis</p>
          <div className="flex gap-4 text-xs">
            <span className="text-red-400">Weakest: <b>{weakness.weakest_zone}</b></span>
            <span className="text-green-400">Strongest: <b>{weakness.strongest_zone}</b></span>
          </div>
          <p className="text-gray-300 text-xs">{weakness.analysis}</p>
          {weakness.tips?.length > 0 && (
            <ul className="space-y-1">
              {weakness.tips.map((tip, i) => (
                <li key={i} className="text-gray-400 text-xs flex items-start gap-1">
                  <span className="text-orange-400 mt-0.5">→</span> {tip}
                </li>
              ))}
            </ul>
          )}
          <button onClick={() => setWeakness(null)} className="text-gray-600 text-xs hover:text-gray-400">dismiss</button>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0 max-h-64">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-xs rounded-2xl px-3 py-2 text-sm leading-relaxed ${
              m.role === 'user'
                ? 'bg-purple-600 text-white rounded-br-none'
                : 'bg-gray-800 text-gray-200 rounded-bl-none'
            }`}>
              {m.role === 'ai' && <span className="text-purple-400 text-xs font-bold block mb-1">Enigma AI</span>}
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-800 rounded-2xl rounded-bl-none px-4 py-3">
              <div className="flex gap-1">
                {[0,1,2].map(i => (
                  <div key={i} className="w-2 h-2 rounded-full bg-purple-400 animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-800 flex gap-2">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && sendMessage()}
          placeholder="Ask about CTF, hints, techniques..."
          className="flex-1 bg-gray-800 text-white text-sm rounded-xl border border-gray-700 px-3 py-2 focus:outline-none focus:border-purple-500 transition"
        />
        <button onClick={sendMessage} disabled={loading || !input.trim()}
          className="bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white rounded-xl px-4 py-2 text-sm font-bold transition">
          →
        </button>
      </div>
    </div>
  );
}