import { useState, useEffect } from 'react';
import { api } from '@/App';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { LayoutDashboard, HardHat, LogOut, Home, Menu, X } from 'lucide-react';

export default function CustomerPortal({ user, onLogout }) {
  const navigate = useNavigate();
  const [stats, setStats] = useState({});
  const [projects, setProjects] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, projectsRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/projects')
      ]);
      setStats(statsRes.data);
      setProjects(projectsRes.data);
    } catch (error) {
      toast.error('Failed to load data');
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
          <h1 className="text-2xl font-bold text-white">MyHome Portal</h1>
          <p className="text-slate-400 text-sm mt-1">Track Your Project</p>
        </div>
        <nav className="p-4">
          <a href="/" className="sidebar-item active" data-testid="nav-dashboard">
            <LayoutDashboard className="w-5 h-5" />
            Dashboard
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
          <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="customer-portal-title">
            Welcome, {user.name}
          </h1>
          <p className="text-slate-600">Track the progress of your dream home</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200 card-hover" data-testid="stat-my-projects">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                <Home className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-900">{stats.my_projects || 0}</div>
            <div className="text-slate-600 text-sm mt-1">My Projects</div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200 card-hover" data-testid="stat-pending-selections">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-orange-100 flex items-center justify-center">
                <HardHat className="w-6 h-6 text-orange-600" />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-900">{stats.pending_selections || 0}</div>
            <div className="text-slate-600 text-sm mt-1">Pending Selections</div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200 card-hover" data-testid="stat-documents">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                <LayoutDashboard className="w-6 h-6 text-green-600" />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-900">{stats.documents || 0}</div>
            <div className="text-slate-600 text-sm mt-1">Documents</div>
          </div>
        </div>

        {/* My Projects */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-xl font-bold text-slate-900 mb-6">My Projects</h2>
          <div className="space-y-6" data-testid="customer-projects-list">
            {projects.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No projects assigned yet</p>
            ) : (
              projects.map((project) => (
                <div
                  key={project.id}
                  className="border border-slate-200 rounded-xl p-6 hover:border-blue-500 cursor-pointer card-hover"
                  onClick={() => navigate(`/projects/${project.id}`)}
                  data-testid={`customer-project-${project.id}`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-2xl font-bold text-slate-900 mb-2">{project.name}</h3>
                      <p className="text-slate-600">{project.address}</p>
                    </div>
                    <span className={`status-badge status-${project.status}`}>
                      {project.status.replace('_', ' ')}
                    </span>
                  </div>

                  {project.description && (
                    <p className="text-slate-600 mb-4">{project.description}</p>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    {project.supervisor_name && (
                      <div>
                        <div className="text-sm text-slate-600 mb-1">Site Supervisor</div>
                        <div className="font-semibold text-slate-900">{project.supervisor_name}</div>
                      </div>
                    )}
                    {project.start_date && (
                      <div>
                        <div className="text-sm text-slate-600 mb-1">Start Date</div>
                        <div className="font-semibold text-slate-900">{project.start_date}</div>
                      </div>
                    )}
                    {project.end_date && (
                      <div>
                        <div className="text-sm text-slate-600 mb-1">Expected Completion</div>
                        <div className="font-semibold text-slate-900">{project.end_date}</div>
                      </div>
                    )}
                    <div>
                      <div className="text-sm text-slate-600 mb-1">Project Budget</div>
                      <div className="font-semibold text-blue-600">${project.budget.toLocaleString()}</div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-sm text-slate-600 mb-2">
                      <span className="font-medium">Overall Progress</span>
                      <span className="font-bold text-lg text-blue-600">{project.completion_percentage}%</span>
                    </div>
                    <div className="progress-bar h-4">
                      <div className="progress-fill" style={{ width: `${project.completion_percentage}%` }}></div>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-200">
                    <Button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/projects/${project.id}`);
                      }}
                      className="bg-blue-900 hover:bg-blue-800"
                      data-testid={`view-project-${project.id}-button`}
                    >
                      View Project Details
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}