import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import Layout from './components/Layout';
import { AuthProvider } from './context/auth';
import FanZone from './pages/FanZone';
import Home from './pages/Home';
import Leaderboard from './pages/Leaderboard';
import Login from './pages/Login';
import MatchCentre from './pages/MatchCentre';
import Predict from './pages/Predict';
import Profile from './pages/Profile';
import Ask from './pages/Ask';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/match" element={<MatchCentre />} />
            <Route path="/predict" element={<Predict />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/fanzone" element={<FanZone />} />
            <Route path="/ask" element={<Ask />} />
            <Route path="/login" element={<Login />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}