import { useState, useEffect } from 'react';
import { api } from '@/App';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { LayoutDashboard, FolderKanban, Users, TrendingUp, LogOut, Menu, X, HardHat, Briefcase, FileText } from 'lucide-react';

export default function AdminDashboard({ user, onLogout }) {
  const navigate = useNavigate();
  const [stats, setStats] = useState({});
  const [projects, setProjects] = useState([]);
  const [leads, setLeads] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [statsRes, projectsRes, leadsRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/projects'),
        api.get('/leads')
      ]);
      setStats(statsRes.data);
      setProjects(projectsRes.data.slice(0, 5));
      setLeads(leadsRes.data.slice(0, 5));
    } catch (error) {
      toast.error('Failed to load dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile Menu Button */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-slate-900 text-white rounded-lg"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        data-testid="mobile-menu-button"
      >
        {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Sidebar */}
      <div className={`sidebar ${sidebarOpen ? 'w-64' : ''} lg:block ${!sidebarOpen && 'hidden lg:block'}`}>
        <div className="p-6 border-b border-slate-700">
          <h1 className="text-2xl font-bold text-white">ClickHome</h1>
          <p className="text-slate-400 text-sm mt-1">Construction Management</p>
        </div>
        <nav className="p-4">
          <a href="/" className="sidebar-item active" data-testid="nav-dashboard">
            <LayoutDashboard className="w-5 h-5" />
            Dashboard
          </a>
          <a href="/projects" className="sidebar-item" data-testid="nav-projects">
            <FolderKanban className="w-5 h-5" />
            Onsite Projects
          </a>
          <a href="/workflow-admin" className="sidebar-item" data-testid="nav-workflow">
            <HardHat className="w-5 h-5" />
            Workflow Admin
          </a>
          <a href="/crm" className="sidebar-item" data-testid="nav-crm">
            <TrendingUp className="w-5 h-5" />
            CRM & Leads
          </a>
          <a href="/new-deal-setup" className="sidebar-item" data-testid="nav-new-deal">
            <Briefcase className="w-5 h-5" />
            New Deal Set Up
          </a>
          <a href="/presite" className="sidebar-item" data-testid="nav-presite">
            <FileText className="w-5 h-5" />
            Presite
          </a>
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-700">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
              {user.name.charAt(0)}
            </div>
            <div className="flex-1">
              <div className="text-white font-medium text-sm">{user.name}</div>
              <div className="text-slate-400 text-xs capitalize">{user.role}</div>
            </div>
          </div>
          <Button
            onClick={onLogout}
            variant="outline"
            className="w-full text-slate-300 border-slate-600 hover:bg-slate-700"
            data-testid="logout-button"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="dashboard-title">
            Welcome back, {user.name}
          </h1>
          <p className="text-slate-600">Here's what's happening with your projects today.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200 card-hover" data-testid="stat-total-projects">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                <FolderKanban className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-900">{stats.total_projects || 0}</div>
            <div className="text-slate-600 text-sm mt-1">Total Projects</div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200 card-hover" data-testid="stat-active-projects">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-green-600" />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-900">{stats.active_projects || 0}</div>
            <div className="text-slate-600 text-sm mt-1">Active Projects</div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200 card-hover" data-testid="stat-total-leads">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-orange-100 flex items-center justify-center">
                <Users className="w-6 h-6 text-orange-600" />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-900">{stats.total_leads || 0}</div>
            <div className="text-slate-600 text-sm mt-1">Total Leads</div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200 card-hover" data-testid="stat-new-leads">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-900">{stats.new_leads || 0}</div>
            <div className="text-slate-600 text-sm mt-1">New Leads</div>
          </div>
        </div>

        {/* Recent Projects */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900">Recent Projects</h2>
              <Button onClick={() => navigate('/projects')} variant="outline" size="sm" data-testid="view-all-projects-button">
                View All
              </Button>
            </div>
            <div className="space-y-4" data-testid="recent-projects-list">
              {projects.length === 0 ? (
                <p className="text-slate-500 text-center py-4">No projects yet</p>
              ) : (
                projects.map((project) => (
                  <div
                    key={project.id}
                    className="p-4 border border-slate-200 rounded-lg hover:border-blue-500 cursor-pointer"
                    onClick={() => navigate(`/projects/${project.id}`)}
                    data-testid={`project-item-${project.id}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-slate-900">{project.name}</h3>
                        <p className="text-sm text-slate-600 mt-1">{project.address}</p>
                        <p className="text-sm text-slate-500 mt-1">{project.client_name}</p>
                      </div>
                      <span className={`status-badge status-${project.status}`}>
                        {project.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                        <span>Progress</span>
                        <span>{project.completion_percentage}%</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${project.completion_percentage}%` }}></div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Leads */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900">Recent Leads</h2>
              <Button onClick={() => navigate('/crm')} variant="outline" size="sm" data-testid="view-all-leads-button">
                View All
              </Button>
            </div>
            <div className="space-y-4" data-testid="recent-leads-list">
              {leads.length === 0 ? (
                <p className="text-slate-500 text-center py-4">No leads yet</p>
              ) : (
                leads.map((lead) => (
                  <div key={lead.id} className="p-4 border border-slate-200 rounded-lg" data-testid={`lead-item-${lead.id}`}>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-slate-900">{lead.name}</h3>
                        <p className="text-sm text-slate-600 mt-1">{lead.email}</p>
                        <p className="text-sm text-slate-500 mt-1">{lead.phone}</p>
                      </div>
                      <span className={`status-badge status-${lead.status}`}>
                        {lead.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                      <span className="font-medium">Source:</span>
                      <span>{lead.source}</span>
                    </div>
                    {lead.budget && (
                      <div className="mt-1 text-sm font-semibold text-blue-600">
                        Budget: ${lead.budget.toLocaleString()}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}