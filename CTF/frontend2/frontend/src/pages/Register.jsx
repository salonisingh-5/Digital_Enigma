import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

export default function Register() {
  const { register } = useAuth();
  const navigate     = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  const handleSubmit = async () => {
    setError('');

    // Frontend validation
    if (!username.trim()) { setError('Please enter a username'); return; }
    if (username.trim().length < 3) { setError('Username must be at least 3 characters'); return; }
    if (!password) { setError('Please enter a password'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return; }

    setLoading(true);
    try {
      await register(username.trim(), password);
      navigate('/');
    } catch (e) {
      const msg = e.response?.data?.error || e.message || 'Registration failed';
      setError(msg);
      console.error('Register error:', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-3xl">
            🛡️
          </div>
          <h1 className="text-2xl font-bold text-white tracking-widest uppercase">
            The Digital Enigma
          </h1>
          <p className="text-gray-500 text-sm mt-1 tracking-wider uppercase">
            CTF Challenge Platform
          </p>
        </div>

        {/* Form */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 space-y-4">
          <h2 className="text-white font-bold text-lg">Create Account</h2>
          <p className="text-gray-500 text-sm">Start with 100 🪙 tokens</p>

          <input
            value={username}
            onChange={e => setUsername(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSubmit()}
            placeholder="Choose a username (min 3 chars)"
            autoComplete="username"
            className="w-full bg-gray-800 text-white rounded-xl border border-gray-700 px-4 py-3 text-sm focus:outline-none focus:border-purple-500 transition"
          />

          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSubmit()}
            placeholder="Password (min 6 characters)"
            autoComplete="new-password"
            className="w-full bg-gray-800 text-white rounded-xl border border-gray-700 px-4 py-3 text-sm focus:outline-none focus:border-purple-500 transition"
          />

          {/* Error message */}
          {error && (
            <div className="bg-red-900/20 border border-red-600/30 rounded-xl px-4 py-3">
              <p className="text-red-400 text-sm">❌ {error}</p>
            </div>
          )}

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl py-3 transition tracking-wider uppercase text-sm"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Creating account...
              </span>
            ) : (
              'Create Account'
            )}
          </button>

          <p className="text-gray-600 text-center text-sm">
            Have an account?{' '}
            <Link to="/login" className="text-purple-400 hover:text-purple-300">
              Login here
            </Link>
          </p>
        </div>

        {/* Debug info — remove after testing */}
        <p className="text-gray-700 text-xs text-center mt-4">
          Backend: localhost:4000 | Frontend: localhost:5173
        </p>
      </div>
    </div>
  );
}