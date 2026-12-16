import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import SafetyBanner from './components/SafetyBanner';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ReportEmergency from './pages/ReportEmergency';
import LiveMap from './pages/LiveMap';
import RequesterDashboard from './pages/RequesterDashboard';
import VolunteerDashboard from './pages/VolunteerDashboard';
import NGODashboard from './pages/NGODashboard';
import AdminDashboard from './pages/AdminDashboard';

function ProtectedRoute({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
          <SafetyBanner />
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/report" element={<ReportEmergency />} />
              <Route path="/map" element={<LiveMap />} />
              <Route
                path="/my-requests"
                element={
                  <ProtectedRoute>
                    <RequesterDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/volunteer"
                element={
                  <ProtectedRoute roles={['volunteer', 'admin']}>
                    <VolunteerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo"
                element={
                  <ProtectedRoute roles={['ngo', 'admin']}>
                    <NGODashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </main>
          <footer className="border-t border-slate-800 bg-slate-900/60 py-5 text-center text-xs text-slate-500">
            DisasterRelief — Community & NGO Emergency Coordination • Official Helplines:{' '}
            <a href="https://112.gov.in/" target="_blank" rel="noreferrer" className="text-sky-400 underline">
              112 ERSS
            </a>{' '}
            •{' '}
            <a href="https://ndma.gov.in/" target="_blank" rel="noreferrer" className="text-sky-400 underline">
              NDMA India
            </a>
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
