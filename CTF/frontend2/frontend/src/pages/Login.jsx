import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

export default function Login() {
  const { login }  = useAuth();
  const navigate   = useNavigate();
  const [u, setU]  = useState('');
  const [p, setP]  = useState('');
  const [err, setErr]     = useState('');
  const [loading, setLoad]= useState(false);

  const submit = async () => {
    if (!u || !p) return;
    setLoad(true); setErr('');
    try { await login(u, p); navigate('/'); }
    catch (e) { setErr(e.response?.data?.error || 'Login failed'); }
    finally   { setLoad(false); }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">🏁</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-widest uppercase">The Digital Enigma</h1>
          <p className="text-gray-500 text-sm mt-1 tracking-wider uppercase">CTF Challenge Platform</p>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 space-y-4">
          <h2 className="text-white font-bold text-lg">Sign In</h2>
          <input value={u} onChange={e => setU(e.target.value)}
            placeholder="Username"
            className="w-full bg-gray-800 text-white rounded-xl border border-gray-700 px-4 py-3 text-sm focus:outline-none focus:border-purple-500 transition"/>
          <input type="password" value={p} onChange={e => setP(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && submit()}
            placeholder="Password"
            className="w-full bg-gray-800 text-white rounded-xl border border-gray-700 px-4 py-3 text-sm focus:outline-none focus:border-purple-500 transition"/>
          {err && <p className="text-red-400 text-sm">{err}</p>}
          <button onClick={submit} disabled={loading}
            className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-bold rounded-xl py-3 transition tracking-wider uppercase text-sm">
            {loading ? 'Signing in...' : 'Enter Arena'}
          </button>
          <p className="text-gray-600 text-center text-sm">
            No account?{' '}
            <Link to="/register" className="text-purple-400 hover:text-purple-300">Register here</Link>
          </p>
        </div>
      </div>
    </div>
  );
}