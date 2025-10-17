import { useState, useEffect } from 'react';
import { api } from '@/App';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { LayoutDashboard, HardHat, ClipboardCheck, LogOut, Plus, Menu, X } from 'lucide-react';

export default function FieldManagement({ user, onLogout }) {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [stats, setStats] = useState({});
  const [selectedProject, setSelectedProject] = useState(null);
  const [inspections, setInspections] = useState([]);
  const [showInspectionDialog, setShowInspectionDialog] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newInspection, setNewInspection] = useState({
    date: '',
    status: 'pending_review',
    notes: ''
  });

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
      if (projectsRes.data.length > 0) {
        loadProjectInspections(projectsRes.data[0].id);
        setSelectedProject(projectsRes.data[0].id);
      }
    } catch (error) {
      toast.error('Failed to load data');
    }
  };

  const loadProjectInspections = async (projectId) => {
    try {
      const res = await api.get(`/inspections/${projectId}`);
      setInspections(res.data);
    } catch (error) {
      console.error('Failed to load inspections');
    }
  };

  const handleCreateInspection = async (e) => {
    e.preventDefault();
    if (!selectedProject) {
      toast.error('Please select a project first');
      return;
    }
    try {
      await api.post('/inspections', {
        ...newInspection,
        project_id: selectedProject,
        inspector_name: user.name
      });
      toast.success('Inspection created successfully');
      setShowInspectionDialog(false);
      setNewInspection({ date: '', status: 'pending_review', notes: '' });
      loadProjectInspections(selectedProject);
    } catch (error) {
      toast.error('Failed to create inspection');
    }
  };

  const handleProjectChange = (projectId) => {
    setSelectedProject(projectId);
    loadProjectInspections(projectId);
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
          <p className="text-slate-400 text-sm mt-1">Field Management</p>
        </div>
        <nav className="p-4">
          <a href="/" className="sidebar-item active" data-testid="nav-dashboard">
            <LayoutDashboard className="w-5 h-5" />
            Dashboard
          </a>
          <a href="/field" className="sidebar-item" data-testid="nav-field">
            <HardHat className="w-5 h-5" />
            Field Reports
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
          <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="field-management-title">
            Field Management
          </h1>
          <p className="text-slate-600">Manage site inspections and reports</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200 card-hover" data-testid="stat-assigned-projects">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                <HardHat className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-900">{stats.assigned_projects || 0}</div>
            <div className="text-slate-600 text-sm mt-1">Assigned Projects</div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200 card-hover" data-testid="stat-pending-inspections">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-orange-100 flex items-center justify-center">
                <ClipboardCheck className="w-6 h-6 text-orange-600" />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-900">{stats.pending_inspections || 0}</div>
            <div className="text-slate-600 text-sm mt-1">Pending Inspections</div>
          </div>
        </div>

        {/* My Projects */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
          <h2 className="text-xl font-bold text-slate-900 mb-4">My Projects</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="field-projects-list">
            {projects.length === 0 ? (
              <p className="text-slate-500 text-center py-4 col-span-full">No projects assigned yet</p>
            ) : (
              projects.map((project) => (
                <div
                  key={project.id}
                  className="border border-slate-200 rounded-lg p-4 hover:border-blue-500 cursor-pointer"
                  onClick={() => navigate(`/projects/${project.id}`)}
                  data-testid={`field-project-${project.id}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-slate-900">{project.name}</h3>
                    <span className={`status-badge status-${project.status}`}>
                      {project.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mb-2">{project.address}</p>
                  <p className="text-sm text-slate-600">Client: {project.client_name}</p>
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

        {/* Inspections Section */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-900">Site Inspections</h2>
            <div className="flex items-center gap-4">
              <select
                data-testid="project-select-dropdown"
                className="px-3 py-2 border border-slate-300 rounded-md"
                value={selectedProject || ''}
                onChange={(e) => handleProjectChange(e.target.value)}
              >
                <option value="">Select Project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <Dialog open={showInspectionDialog} onOpenChange={setShowInspectionDialog}>
                <DialogTrigger asChild>
                  <Button data-testid="create-inspection-button">
                    <Plus className="w-4 h-4 mr-2" />
                    New Inspection
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Inspection Report</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleCreateInspection} className="space-y-4 mt-4">
                    <div>
                      <Label>Inspection Date</Label>
                      <Input
                        type="date"
                        data-testid="field-inspection-date-input"
                        value={newInspection.date}
                        onChange={(e) => setNewInspection({ ...newInspection, date: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label>Status</Label>
                      <select
                        data-testid="field-inspection-status-select"
                        className="w-full px-3 py-2 border border-slate-300 rounded-md"
                        value={newInspection.status}
                        onChange={(e) => setNewInspection({ ...newInspection, status: e.target.value })}
                      >
                        <option value="passed">Passed</option>
                        <option value="failed">Failed</option>
                        <option value="pending_review">Pending Review</option>
                      </select>
                    </div>
                    <div>
                      <Label>Notes</Label>
                      <textarea
                        data-testid="field-inspection-notes-input"
                        className="w-full px-3 py-2 border border-slate-300 rounded-md"
                        rows="4"
                        value={newInspection.notes}
                        onChange={(e) => setNewInspection({ ...newInspection, notes: e.target.value })}
                        required
                      />
                    </div>
                    <Button type="submit" className="w-full" data-testid="submit-field-inspection-button">
                      Create Inspection
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </div>
          <div className="space-y-4" data-testid="field-inspections-list">
            {inspections.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No inspections yet. Select a project and create one.</p>
            ) : (
              inspections.map((inspection) => (
                <div key={inspection.id} className="border border-slate-200 rounded-lg p-4" data-testid={`field-inspection-${inspection.id}`}>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-slate-900">Inspection by {inspection.inspector_name}</h3>
                      <p className="text-sm text-slate-600 mt-1">Date: {inspection.date}</p>
                    </div>
                    <span className={`status-badge status-${inspection.status}`}>
                      {inspection.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">{inspection.notes}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}