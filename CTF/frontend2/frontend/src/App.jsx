import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Dashboard from './pages/Dashboard';
import Zone      from './pages/Zone';
import Login     from './pages/Login';
import Register  from './pages/Register';
import Profile   from './pages/Profile';
import Leaderboard from './pages/Leaderboard';

function Protected({ children }) {
  const { player, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <p className="text-purple-400 text-lg font-mono animate-pulse">Loading...</p>
    </div>
  );
  return player ? children : <Navigate to="/login" />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login"      element={<Login />} />
          <Route path="/register"   element={<Register />} />
          <Route path="/"           element={<Protected><Dashboard /></Protected>} />
          <Route path="/zone/:zone" element={<Protected><Zone /></Protected>} />
          <Route path="/leaderboard" element={<Protected><Leaderboard /></Protected>} /><Route
  path="/leaderboard"
  element={
    <Protected>
      <Leaderboard />
    </Protected>
  }
/>
          <Route path="/profile"    element={<Protected><Profile /></Protected>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}