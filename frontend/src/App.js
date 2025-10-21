import { useState, useEffect } from 'react';
import '@/App.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import Login from '@/pages/Login';
import AdminDashboard from '@/pages/AdminDashboard';
import ProjectManagement from '@/pages/ProjectManagement';
import CustomerPortal from '@/pages/CustomerPortal';
import FieldManagement from '@/pages/FieldManagement';
import CRMPage from '@/pages/CRMPage';
import ProjectDetails from '@/pages/ProjectDetails';
import TaskManagement from '@/pages/TaskManagement';
import LeadDetails from '@/pages/LeadDetails';
import WorkflowAdmin from '@/pages/WorkflowAdmin';
import NewDealSetUp from '@/pages/NewDealSetUp';
import PresitePage from '@/pages/PresitePage';
import PresiteJobDetails from '@/pages/PresiteJobDetails';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const api = axios.create({
  baseURL: API,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.get('/auth/me')
        .then(res => {
          setUser(res.data);
          setLoading(false);
        })
        .catch(() => {
          localStorage.removeItem('token');
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const handleLogin = (token, userData) => {
    localStorage.setItem('token', token);
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    toast.success('Logged out successfully');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="text-xl text-slate-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="App">
      <Toaster position="top-right" richColors />
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={!user ? <Login onLogin={handleLogin} /> : <Navigate to="/" />}
          />
          <Route
            path="/"
            element={
              user ? (
                user.role === 'admin' ? (
                  <AdminDashboard user={user} onLogout={handleLogout} />
                ) : user.role === 'customer' ? (
                  <CustomerPortal user={user} onLogout={handleLogout} />
                ) : user.role === 'supervisor' ? (
                  <FieldManagement user={user} onLogout={handleLogout} />
                ) : user.role === 'staff' ? (
                  <TaskManagement user={user} onLogout={handleLogout} />
                ) : (
                  <AdminDashboard user={user} onLogout={handleLogout} />
                )
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/projects"
            element={user && user.role === 'admin' ? <ProjectManagement user={user} onLogout={handleLogout} /> : <Navigate to="/" />}
          />
          <Route
            path="/projects/:projectId"
            element={user ? <ProjectDetails user={user} onLogout={handleLogout} /> : <Navigate to="/login" />}
          />
          <Route
            path="/crm"
            element={user && user.role === 'admin' ? <CRMPage user={user} onLogout={handleLogout} /> : <Navigate to="/" />}
          />
          <Route
            path="/field"
            element={user && user.role === 'supervisor' ? <FieldManagement user={user} onLogout={handleLogout} /> : <Navigate to="/" />}
          />
          <Route
            path="/tasks"
            element={user ? <TaskManagement user={user} onLogout={handleLogout} /> : <Navigate to="/login" />}
          />
          <Route
            path="/leads/:leadId"
            element={user && user.role === 'admin' ? <LeadDetails user={user} onLogout={handleLogout} /> : <Navigate to="/" />}
          />
          <Route
            path="/workflow-admin"
            element={user && user.role === 'admin' ? <WorkflowAdmin user={user} onLogout={handleLogout} /> : <Navigate to="/" />}
          />
          <Route
            path="/new-deal-setup"
            element={user ? <NewDealSetUp user={user} onLogout={handleLogout} /> : <Navigate to="/login" />}
          />
          <Route
            path="/presite"
            element={user ? <PresitePage user={user} onLogout={handleLogout} /> : <Navigate to="/login" />}
          />
          <Route
            path="/presite/:jobId"
            element={user ? <PresiteJobDetails user={user} onLogout={handleLogout} /> : <Navigate to="/login" />}
          />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;